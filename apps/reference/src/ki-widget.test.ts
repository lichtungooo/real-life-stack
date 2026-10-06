/**
 * Die KI als Widget (DEFINITION 13.11): Der Browser schickt das Angebot des
 * offenen Moduls mit, führt die Aufrufe der KI aus und antwortet unter
 * `/ki/ergebnis`. Schreibt ein Werkzeug, fragt er vorher den Menschen.
 */
import { describe, expect, it, vi } from "vitest"
import { kiAngebotFuer, kiAngebotSetzen, kiZeile, type KiEreignis, type KiModulAngebot } from "@trustdonation/core"
import { widgetSenden } from "./views/ki-widget-senden"

function angebot(): KiModulAngebot & { lesen: ReturnType<typeof vi.fn>; schreiben: ReturnType<typeof vi.fn> } {
  const lesen = vi.fn(async (a: Record<string, unknown>) => ({ tracks: 55, pfad: a.pfad }))
  const schreiben = vi.fn(async () => ({ gestartet: true }))
  return {
    modul: "Musik-Werkstatt", kontext: "x", beispiele: [], lesen, schreiben,
    werkzeuge: [
      { name: "bestand", beschreibung: "Zahlen", schreibt: false, ausfuehren: lesen },
      { name: "lauf", beschreibung: "Aufräumen", schreibt: true, frage: (a) => `Darf ich ${String(a.pfad)} aufräumen?`, ausfuehren: schreiben },
    ],
  }
}

/** Ein Dienst, der die gegebenen Ereignisse streamt und Ergebnisse sammelt. */
function dienst(ereignisse: KiEreignis[]) {
  const ergebnisse: Record<string, unknown>[] = []
  let anfrage: Record<string, unknown> = {}
  const holen = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).endsWith("/ergebnis")) {
      ergebnisse.push(JSON.parse(String(init?.body)))
      return new Response(null, { status: 204 })
    }
    anfrage = JSON.parse(String(init?.body))
    return new Response(ereignisse.map(kiZeile).join(""), { status: 200, headers: { "Content-Type": "text/event-stream" } })
  })
  return { holen: holen as unknown as typeof fetch, ergebnisse, anfrage: () => anfrage }
}

async function alle(it: AsyncIterable<KiEreignis>) {
  const aus: KiEreignis[] = []
  for await (const e of it) aus.push(e)
  return aus
}

const STROM: KiEreignis[] = [
  { typ: "gespraech", id: "g1" },
  { typ: "schritt", werkzeug: "bestand", titel: "Zählt" },
  { typ: "aufruf", id: "a1", werkzeug: "bestand", angaben: { pfad: "D:\\Music" } },
  { typ: "aufruf", id: "a2", werkzeug: "lauf", angaben: { pfad: "D:\\Music\\Beat" } },
  { typ: "text", text: "Fertig." },
  { typ: "fertig" },
]

describe("widgetSenden", () => {
  it("schickt das Angebot ohne Ausführung mit, führt aus und antwortet", async () => {
    const a = angebot()
    const d = dienst(STROM)
    const fragen = vi.fn(async () => true)
    const e = await alle(widgetSenden([{ rolle: "mensch", text: "Los" }], new AbortController().signal, { dienst: "https://x.org/ki", zugang: "z", mcp: "https://x.org/mcp", angebot: a, fragen, holen: d.holen }))

    expect(e).toEqual([{ typ: "schritt", werkzeug: "bestand", titel: "Zählt" }, { typ: "text", text: "Fertig." }, { typ: "fertig" }])
    const geschickt = d.anfrage().angebot as { werkzeuge: Record<string, unknown>[] }
    expect(geschickt.werkzeuge.map((w) => w.name)).toEqual(["bestand", "lauf"])
    expect(geschickt.werkzeuge[0]).not.toHaveProperty("ausfuehren")
    expect(a.lesen).toHaveBeenCalledWith({ pfad: "D:\\Music" })
    expect(fragen).toHaveBeenCalledWith("Darf ich D:\\Music\\Beat aufräumen?", expect.any(AbortSignal))
    expect(a.schreiben).toHaveBeenCalledOnce()
    expect(d.ergebnisse).toEqual([
      { gespraech: "g1", id: "a1", ergebnis: { tracks: 55, pfad: "D:\\Music" } },
      { gespraech: "g1", id: "a2", ergebnis: { gestartet: true } },
    ])
  })

  it("ein abgelehntes Schreiben läuft nicht und geht als Fehler an die KI", async () => {
    const a = angebot()
    const d = dienst(STROM)
    await alle(widgetSenden([{ rolle: "mensch", text: "Los" }], new AbortController().signal, { dienst: "https://x.org/ki", zugang: "z", mcp: "m", angebot: a, fragen: async () => false, holen: d.holen }))
    expect(a.schreiben).not.toHaveBeenCalled()
    expect(d.ergebnisse[1]).toEqual({ gespraech: "g1", id: "a2", fehler: "Der Mensch hat das nicht erlaubt." })
  })

  it("ein Werkzeug, das das Modul nicht anbietet, und ein Fehler beim Ausführen gehen als Fehler zurück", async () => {
    const a = angebot()
    a.lesen.mockRejectedValueOnce(new Error("Die Werkstatt läuft nicht."))
    const d = dienst([{ typ: "gespraech", id: "g" }, { typ: "aufruf", id: "1", werkzeug: "bestand", angaben: {} }, { typ: "aufruf", id: "2", werkzeug: "loeschen", angaben: {} }, { typ: "fertig" }])
    await alle(widgetSenden([{ rolle: "mensch", text: "x" }], new AbortController().signal, { dienst: "https://x.org/ki", zugang: "z", mcp: "m", angebot: a, fragen: async () => true, holen: d.holen }))
    expect(d.ergebnisse).toEqual([
      { gespraech: "g", id: "1", fehler: "Die Werkstatt läuft nicht." },
      { gespraech: "g", id: "2", fehler: "Das Modul bietet „loeschen“ nicht an." },
    ])
  })

  it("ohne Angebot geht nichts vom Modul mit", async () => {
    const d = dienst([{ typ: "fertig" }])
    await alle(widgetSenden([{ rolle: "mensch", text: "x" }], new AbortController().signal, { dienst: "https://x.org/ki", zugang: "z", mcp: "m", angebot: null, fragen: async () => true, holen: d.holen }))
    expect(d.anfrage()).not.toHaveProperty("angebot")
  })
})

describe("Die Ablage der Angebote", () => {
  it("hält je Modul ein Angebot und räumt es ab", () => {
    const a = angebot()
    kiAngebotSetzen("musik-werkstatt", a)
    expect(kiAngebotFuer("musik-werkstatt")).toBe(a)
    expect(kiAngebotFuer("feed")).toBeNull()
    kiAngebotSetzen("musik-werkstatt", null)
    expect(kiAngebotFuer("musik-werkstatt")).toBeNull()
  })
})

describe("Anhalten während einer Frage (Kimi, 06.10.2026)", () => {
  it("ein späteres Erlauben schreibt nichts mehr", async () => {
    const a = angebot()
    const d = dienst([{ typ: "gespraech", id: "g1" }, { typ: "aufruf", id: "a2", werkzeug: "lauf", angaben: { pfad: "D:/Beat" } }, { typ: "fertig" }])
    const abbruch = new AbortController()
    let spaeterErlauben: (ja: boolean) => void = () => {}
    const fragen = vi.fn((_text: string) => new Promise<boolean>((r) => { spaeterErlauben = r; abbruch.abort() }))
    await alle(widgetSenden([{ rolle: "mensch", text: "Los" }], abbruch.signal, { dienst: "https://x.org/ki", zugang: "z", mcp: "m", angebot: a, fragen, holen: d.holen }))
    spaeterErlauben(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(fragen).toHaveBeenCalledOnce()
    expect(a.schreiben).not.toHaveBeenCalled()
    expect(d.ergebnisse).toEqual([])
  })
})
