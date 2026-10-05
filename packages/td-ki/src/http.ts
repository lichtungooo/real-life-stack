#!/usr/bin/env node
/**
 * Der Agent-Dienst des KI-Moduls über HTTP (DEFINITION 13.10), unter
 * https://trustdonation.org/ki.
 *
 *   POST /ki          { verlauf, mcp, angebot? } → Ereignisse als Server-Sent Events
 *   POST /ki/ergebnis { gespraech, id, ergebnis | fehler } → Antwort des Browsers auf einen Aufruf (13.11)
 *   GET  /ki/stand    { bereit }        ob der Dienst eingerichtet ist
 *
 * Ein Abo gilt für einen Menschen (Anthropics Bedingungen). Darum fragt der
 * Dienst nach einem Zugangswort, das nur sein Mensch kennt. Höchstens zwei
 * Gespräche zugleich: Jedes startet Claude Code mit rund einem Gigabyte.
 *
 *   PORT                     Standard 8788
 *   TD_KI_ZUGANG             das Zugangswort (ohne: nicht eingerichtet)
 *   CLAUDE_CODE_OAUTH_TOKEN  die Anmeldung von Claude Code (claude setup-token)
 *   TD_KI_HERKUNFT           erlaubte Seiten, mit Komma (Standard trustdonation.org, wir.ooo)
 */
import { createServer as httpServer, type IncomingMessage, type Server } from "node:http"
import { randomUUID, timingSafeEqual } from "node:crypto"
import { KI_ANGEBOT_GRENZEN, kiAngebot, kiErgebnisText, kiMcpAdresse, kiVerlauf, kiZeile, type KiErgebnis } from "@trustdonation/core"
import { kiAntwort, type Abfrage } from "./agent.js"

const HOECHSTENS_BYTES = 120_000
const ERGEBNIS_BYTES = 64_000
const ZUGLEICH = 2
const LAUFZEIT_MS = 4 * 60_000

async function koerper(req: IncomingMessage, hoechstens = HOECHSTENS_BYTES): Promise<unknown> {
  const teile: Buffer[] = []
  let laenge = 0
  for await (const t of req) {
    laenge += (t as Buffer).length
    if (laenge > hoechstens) throw Object.assign(new Error("zu groß"), { status: 413 })
    teile.push(t as Buffer)
  }
  return JSON.parse(Buffer.concat(teile).toString("utf8") || "null")
}

function gleich(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export interface KiServerOptionen {
  zugang?: string
  herkunft?: readonly string[]
  abfrage?: Abfrage
}

export function kiServer(o: KiServerOptionen = {}): Server {
  const zugang = o.zugang ?? process.env.TD_KI_ZUGANG ?? ""
  const herkunft = o.herkunft ?? (process.env.TD_KI_HERKUNFT ?? "https://trustdonation.org,https://wir.ooo").split(",").map((s) => s.trim()).filter(Boolean)
  let laufend = 0
  // Offene Aufrufe je Gespräch (13.11): Kennung des Aufrufs → wie er endet.
  const gespraeche = new Map<string, Map<string, (e: KiErgebnis) => void>>()

  /** Auf das Ergebnis des Browsers warten, höchstens zwei Minuten. */
  const warten = (gespraech: string, aufruf: string) => new Promise<KiErgebnis>((fertig) => {
    const offen = gespraeche.get(gespraech)
    if (!offen) { fertig({ text: "Das Gespräch ist schon beendet.", fehler: true }); return }
    const uhr = setTimeout(() => { offen.delete(aufruf); fertig({ text: "Der Browser hat nicht geantwortet.", fehler: true }) }, KI_ANGEBOT_GRENZEN.wartenMs)
    offen.set(aufruf, (e) => { clearTimeout(uhr); offen.delete(aufruf); fertig(e) })
  })

  return httpServer(async (req, res) => {
    const pfad = (req.url ?? "/").split("?")[0].replace(/\/+$/, "") || "/"
    const von = req.headers.origin
    const cors: Record<string, string> = von && herkunft.includes(von)
      ? { "Access-Control-Allow-Origin": von, "Access-Control-Allow-Headers": "Content-Type, X-KI-Zugang", "Access-Control-Allow-Methods": "GET, POST", Vary: "Origin" }
      : {}
    const json = (status: number, wert: unknown) => res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...cors }).end(JSON.stringify(wert))

    if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return }
    if (pfad === "/ki/stand" && req.method === "GET") { json(200, { bereit: Boolean(zugang) }); return }
    const ergebnisWeg = pfad === "/ki/ergebnis"
    if (pfad !== "/ki" && pfad !== "/" && !ergebnisWeg) { json(404, { fehler: "Unbekannter Weg." }); return }
    if (req.method !== "POST") { json(405, { fehler: "Nur POST." }); return }
    if (von && !cors["Access-Control-Allow-Origin"]) { json(403, { fehler: "Diese Seite ist hier nicht eingetragen." }); return }
    if (!zugang) { json(503, { fehler: "Die KI ist auf diesem Server noch nicht eingerichtet." }); return }
    const wort = req.headers["x-ki-zugang"]
    if (typeof wort !== "string" || !gleich(wort, zugang)) { json(401, { fehler: "Das Zugangswort fehlt oder stimmt nicht. Trag es in den Einstellungen der KI ein." }); return }

    if (ergebnisWeg) {
      let e: { gespraech?: unknown; id?: unknown; ergebnis?: unknown; fehler?: unknown }
      try { e = ((await koerper(req, ERGEBNIS_BYTES)) ?? {}) as typeof e } catch (f) {
        json((f as { status?: number }).status ?? 400, { fehler: "Das Ergebnis ist nicht lesbar." })
        return
      }
      const fertig = typeof e.gespraech === "string" && typeof e.id === "string" ? gespraeche.get(e.gespraech)?.get(e.id) : undefined
      if (!fertig) { json(404, { fehler: "Diesen Aufruf gibt es nicht mehr." }); return }
      fertig(typeof e.fehler === "string" ? { text: e.fehler.slice(0, 2_000), fehler: true } : { text: kiErgebnisText(e.ergebnis), fehler: false })
      res.writeHead(204, cors).end()
      return
    }

    let anfrage: { verlauf?: unknown; mcp?: unknown; angebot?: unknown }
    try { anfrage = ((await koerper(req)) ?? {}) as typeof anfrage } catch (e) {
      json((e as { status?: number }).status ?? 400, { fehler: "Die Anfrage ist nicht lesbar." })
      return
    }
    const verlauf = kiVerlauf(anfrage.verlauf)
    if (!verlauf) { json(400, { fehler: "Es fehlt eine Nachricht." }); return }
    if (laufend >= ZUGLEICH) { json(429, { fehler: "Gerade arbeiten schon zwei Gespräche. Gleich noch einmal versuchen." }); return }

    laufend++
    const abbruch = new AbortController()
    const uhr = setTimeout(() => abbruch.abort(), LAUFZEIT_MS)
    const angebot = kiAngebot(anfrage.angebot)
    const gespraech = angebot ? randomUUID() : null
    // Endet das Gespräch, enden auch seine offenen Aufrufe (13.11, Regel 5).
    const beenden = () => {
      if (!gespraech) return
      const offen = gespraeche.get(gespraech)
      gespraeche.delete(gespraech)
      for (const fertig of offen?.values() ?? []) fertig({ text: "Das Gespräch ist beendet.", fehler: true })
    }
    res.on("close", () => { abbruch.abort(); beenden() })
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", ...cors })
    try {
      if (gespraech) {
        gespraeche.set(gespraech, new Map())
        res.write(kiZeile({ typ: "gespraech", id: gespraech }))
      }
      const modul = angebot && gespraech ? { angebot, warten: (aufruf: string) => warten(gespraech, aufruf) } : undefined
      for await (const e of kiAntwort({ verlauf, mcp: kiMcpAdresse(anfrage.mcp), abbruch, abfrage: o.abfrage, modul })) {
        if (res.writableEnded) break
        res.write(kiZeile(e))
      }
    } finally {
      clearTimeout(uhr)
      beenden()
      laufend--
      res.end()
    }
  })
}

// Direkt gestartet: lauschen.
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("http.js")) {
  const port = Number(process.env.PORT ?? 8788)
  kiServer().listen(port, () => console.log(`td-ki auf :${port}${process.env.TD_KI_ZUGANG ? "" : " (ohne Zugangswort: nicht eingerichtet)"}`))
}
