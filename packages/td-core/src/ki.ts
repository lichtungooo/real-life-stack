// Das KI-Modul (DEFINITION 13.10, freigegeben von Timo am 03.10.2026), der
// gemeinsame Kern von Dienst und App.
//
// Timo: *"So ähnlich wie GPT … in der Mitte ein Chat-Fenster, wo man
// reinsprechen kann, und dann arbeitet es. Man sieht, wie es arbeitet, und
// nachher steht das fertige ausgefüllte Profil."* Gearbeitet wird wie in VS
// Code: ein Agent (Claude Code) mit den Werkzeugen eines MCP-Servers.
//
// Hier: was im Chat hin und her geht, wie der Datenstrom gelesen wird, wann
// ein Entwurf fertig ist und welche MCP-Adresse erlaubt ist.

/** Eine Nachricht im Verlauf. */
export interface KiNachricht {
  rolle: "mensch" | "ki"
  text: string
}

/**
 * Was der Dienst während einer Antwort schickt. `gespraech` und `aufruf` gibt
 * es nur, wenn der Browser ein Angebot mitschickt (13.11): Der Browser führt
 * das Werkzeug aus und antwortet unter `/ki/ergebnis`.
 */
export type KiEreignis =
  | { typ: "text"; text: string }
  | { typ: "schritt"; werkzeug: string; titel: string }
  | { typ: "entwurf"; fragment: string }
  | { typ: "fertig" }
  | { typ: "fehler"; text: string }
  | { typ: "gespraech"; id: string }
  | { typ: "aufruf"; id: string; werkzeug: string; angaben: Record<string, unknown> }

/** Ein Werkzeug, das ein Modul der KI anbietet, wie es zum Dienst geht (13.11). */
export interface KiWerkzeugBeschreibung {
  name: string
  /** Wie der Schritt im Chat heißt, solange es arbeitet. */
  titel: string
  beschreibung: string
  /** JSON-Schema der Angaben, immer `type: "object"`. */
  parameter: Record<string, unknown>
  /** Schreibt es? Dann fragt das Widget den Menschen vorher. */
  schreibt: boolean
}

/** Was das offene Modul der KI anbietet, ohne die Ausführung (die bleibt im Browser). */
export interface KiAngebotBeschreibung {
  modul: string
  kontext: string
  werkzeuge: KiWerkzeugBeschreibung[]
}

/** Die Antwort des Browsers auf einen Aufruf. */
export interface KiErgebnis {
  text: string
  fehler: boolean
}

/** Grenzen eines Angebots (13.11, Regeln 1 und 5). */
export const KI_ANGEBOT_GRENZEN = Object.freeze({ werkzeuge: 20, beschreibung: 600, kontext: 2_000, schema: 4_000, ergebnis: 30_000, wartenMs: 120_000 })

const WERKZEUG_NAME = /^[a-z][a-z0-9_]{0,39}$/

/**
 * Ein Angebot aus dem Browser prüfen und zuschneiden. Was nicht passt, fällt
 * weg; bleibt kein Werkzeug, gibt es kein Angebot (`null`).
 */
export function kiAngebot(roh: unknown): KiAngebotBeschreibung | null {
  if (!roh || typeof roh !== "object") return null
  const r = roh as Record<string, unknown>
  const modul = typeof r.modul === "string" ? r.modul.trim().slice(0, 60) : ""
  if (!modul || !Array.isArray(r.werkzeuge)) return null
  const namen = new Set<string>()
  const werkzeuge: KiWerkzeugBeschreibung[] = []
  for (const w of r.werkzeuge.slice(0, KI_ANGEBOT_GRENZEN.werkzeuge)) {
    if (!w || typeof w !== "object") continue
    const x = w as Record<string, unknown>
    if (typeof x.name !== "string" || !WERKZEUG_NAME.test(x.name) || namen.has(x.name)) continue
    let parameter: Record<string, unknown> = { type: "object", properties: {} }
    if (x.parameter && typeof x.parameter === "object" && (x.parameter as { type?: unknown }).type === "object"
      && JSON.stringify(x.parameter).length <= KI_ANGEBOT_GRENZEN.schema) parameter = x.parameter as Record<string, unknown>
    namen.add(x.name)
    werkzeuge.push({
      name: x.name,
      titel: typeof x.titel === "string" && x.titel.trim() ? x.titel.trim().slice(0, 80) : `Nutzt ${x.name.replace(/_/g, " ")}`,
      beschreibung: typeof x.beschreibung === "string" ? x.beschreibung.slice(0, KI_ANGEBOT_GRENZEN.beschreibung) : "",
      parameter,
      schreibt: x.schreibt === true,
    })
  }
  if (!werkzeuge.length) return null
  const kontext = typeof r.kontext === "string" ? r.kontext.slice(0, KI_ANGEBOT_GRENZEN.kontext) : ""
  return { modul, kontext, werkzeuge }
}

/** Ein Ergebnis für die KI in Text fassen und kürzen. */
export function kiErgebnisText(wert: unknown): string {
  const text = typeof wert === "string" ? wert : JSON.stringify(wert ?? null)
  return text.length > KI_ANGEBOT_GRENZEN.ergebnis ? `${text.slice(0, KI_ANGEBOT_GRENZEN.ergebnis)} … (gekürzt)` : text
}

/** Der MCP-Server des Netzwerks, wenn ein Space keinen eigenen nennt. */
export const KI_MCP_VORGABE = "https://trustdonation.org/mcp"

/** Grenzen je Anfrage (DEFINITION 13.10, Regel 3). */
export const KI_GRENZEN = Object.freeze({ nachrichten: 40, zeichen: 40_000, schritte: 24 })

/** Wie ein Werkzeug im Chat heißt, solange es arbeitet. */
const TITEL: Record<string, string> = {
  profil_art_klaeren: "Klärt, welche Art Profil entsteht",
  projekt_profil_vorgabe: "Holt die Vorlage für ein Projekt",
  stiftung_profil_vorgabe: "Holt die Vorlage für eine Stiftung",
  einrichtung_profil_vorgabe: "Holt die Vorlage für eine Einrichtung",
  projekt_profil_pruefen: "Prüft den Entwurf",
  stiftung_profil_pruefen: "Prüft den Entwurf",
  einrichtung_profil_pruefen: "Prüft den Entwurf",
  projekt_profil_link: "Stellt das Profil fertig",
  stiftung_profil_link: "Stellt das Profil fertig",
  einrichtung_profil_link: "Stellt das Profil fertig",
  person_profil_vorgabe: "Holt die Vorlage für dein Profil",
  person_profil_pruefen: "Prüft den Entwurf",
  person_profil_link: "Stellt das Profil fertig",
}

/** `mcp__profil__stiftung_profil_link` → `stiftung_profil_link`. */
export function werkzeugName(roh: string): string {
  return roh.startsWith("mcp__") ? roh.split("__").slice(2).join("__") : roh
}

export function schrittTitel(werkzeug: string): string {
  const name = werkzeugName(werkzeug)
  return TITEL[name] ?? `Nutzt ${name.replace(/_/g, " ")}`
}

const FRAGMENT = /#((?:projekt|stiftung|einrichtung|person)-entwurf=[A-Za-z0-9_-]+)/

/** Der Entwurf im Ergebnis eines Link-Werkzeugs (der Teil nach `#`), sonst `null`. */
export function entwurfAusText(text: string): string | null {
  return FRAGMENT.exec(text)?.[1] ?? null
}

/**
 * Die MCP-Adresse, mit der die KI arbeiten darf: nur https, kein eigener
 * Rechner, kein privates Netz (der Dienst ruft sie von unserem Server auf).
 * Leer oder ungültig: die Vorgabe des Netzwerks.
 */
export function kiMcpAdresse(roh: unknown): string {
  if (typeof roh !== "string" || !roh.trim()) return KI_MCP_VORGABE
  let u: URL
  try { u = new URL(roh.trim()) } catch { return KI_MCP_VORGABE }
  if (u.protocol !== "https:" || u.username || u.password) return KI_MCP_VORGABE
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "")
  const privat = h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")
    || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    || h === "::1" || /^f[cd][0-9a-f]{2}:/.test(h) || /^fe80:/.test(h) || !h.includes(".")
  return privat ? KI_MCP_VORGABE : u.toString()
}

/** Den Verlauf für eine Anfrage kürzen: die letzten Nachrichten, höchstens so viele Zeichen. */
export function kiVerlauf(roh: unknown): KiNachricht[] | null {
  if (!Array.isArray(roh)) return null
  const n = roh
    .filter((x): x is KiNachricht => !!x && typeof x === "object" && (x.rolle === "mensch" || x.rolle === "ki") && typeof x.text === "string" && x.text.trim() !== "")
    .map((x) => ({ rolle: x.rolle, text: x.text.slice(0, 8_000) }))
    .slice(-KI_GRENZEN.nachrichten)
  let summe = 0
  const aus: KiNachricht[] = []
  for (let i = n.length - 1; i >= 0; i--) {
    summe += n[i].text.length
    if (summe > KI_GRENZEN.zeichen) break
    aus.unshift(n[i])
  }
  return aus.length && aus[aus.length - 1].rolle === "mensch" ? aus : null
}

/** Ein Ereignis als Zeile im Datenstrom (Server-Sent Events). */
export function kiZeile(e: KiEreignis): string {
  return `data: ${JSON.stringify(e)}\n\n`
}

/**
 * Einen Datenstrom lesen: Stücke hinein, Ereignisse heraus. Unvollständige
 * Zeilen bleiben bis zum nächsten Stück liegen; Unlesbares fällt weg.
 */
export function kiLeser(): (stueck: string) => KiEreignis[] {
  let rest = ""
  return (stueck) => {
    rest += stueck
    const bloecke = rest.split("\n\n")
    rest = bloecke.pop() ?? ""
    const aus: KiEreignis[] = []
    for (const b of bloecke) {
      const zeile = b.split("\n").find((z) => z.startsWith("data: "))
      if (!zeile) continue
      try {
        const e = JSON.parse(zeile.slice(6)) as KiEreignis
        if (e && typeof e === "object" && typeof (e as { typ?: unknown }).typ === "string") aus.push(e)
      } catch { /* unlesbar: fällt weg */ }
    }
    return aus
  }
}
