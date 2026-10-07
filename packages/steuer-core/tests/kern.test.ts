/**
 * TaxForge, Kern (DEFINITION Teil 16): der Weg zum Dienst, der Stand auf dem Weg, die Filter, das Angebot an die KI.
 * Jede Liste aus der Definition bekommt einen Test.
 */
import { describe, expect, it, vi } from "vitest"
import {
  FILTER, SCHRITTE, TaxForgeFehler, euro, filterZahlen, passt, regelAus, schrittStand, steuerKiAngebot, taxforge,
  type Bestand, type Zeile,
} from "../src/index"

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } })

function bestand(teil: Partial<Bestand> = {}): Bestand {
  return { mandant: "m", jahr: "2025", auszuege: 13, monate_mit_buchungen: [], monate_ohne_auszug: [], kette: "geht auf den Cent auf", fremde_auszuege: [], buchungen: 66, offen: 0, ...teil }
}

function zeile(teil: Partial<Zeile>): Zeile {
  return { id: "x", datum: "2025-01-01", art: "", text: "", betrag: "0", auszug: "", kategorie: "", beschreibung: "", grund: "", quelle: "regel", ...teil }
}

describe("der Weg zum Dienst", () => {
  it("ruft Werkzeuge per POST mit den Angaben und liest die Antwort", async () => {
    const holen = vi.fn(async () => ok({ gerechnet: true, einnahmen: "534.22" }))
    const d = taxforge("http://127.0.0.1:8766/", holen as unknown as typeof fetch)
    const r = await d.rechnen("kollektiv-lichtung", "2025")
    expect(r.einnahmen).toBe("534.22")
    expect(holen).toHaveBeenCalledWith("http://127.0.0.1:8766/werkzeug/rechnen", expect.objectContaining({ method: "POST" }))
    expect(JSON.parse((holen.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ mandant: "kollektiv-lichtung", jahr: "2025", schreiben: false })
  })

  it("macht aus einer Ablehnung einen Fehler mit Status", async () => {
    const d = taxforge(undefined, (async () => new Response("Mandant fehlt", { status: 404 })) as typeof fetch)
    await expect(d.bestand("x", "2025")).rejects.toBeInstanceOf(TaxForgeFehler)
  })

  it("bewahrt unbekannte Angaben einer Antwort (16.9.6)", async () => {
    const d = taxforge(undefined, (async () => ok({ gerechnet: true, kuenftig: { a: 1 } })) as typeof fetch)
    expect((await d.rechnen("m", "2025")).kuenftig).toEqual({ a: 1 })
  })
})

describe("der Stand auf dem Weg (16.3)", () => {
  it("kennt genau fünf Schritte in fester Reihenfolge", () => {
    expect(SCHRITTE.map((s) => s.titel)).toEqual(["Sammeln", "Sichten", "Fragen", "Rechnen", "Erklären"])
  })

  it("beginnt beim Sammeln, wenn keine Auszüge da sind", () => {
    expect(schrittStand(bestand({ auszuege: 0 }), [], null).jetzt).toBe("sammeln")
    expect(schrittStand(null, null, null).knopf).toBe("Unterlagen sammeln")
  })

  it("hält beim Sichten, solange eine Kette nicht aufgeht (16.9.3)", () => {
    const s = schrittStand(bestand({ kette: ["Lücke zwischen a und b"] }), [], null)
    expect(s.jetzt).toBe("sichten")
    expect(s.schritte.find((x) => x.id === "sichten")?.zahl).toBe(1)
  })

  it("zählt die offenen Fragen und sagt es im Knopf", () => {
    const fragen = [{ id: "1", datum: "", betrag: "", frage: "", grund: "", vorschlaege: [] }, { id: "2", datum: "", betrag: "", frage: "", grund: "", vorschlaege: [] }]
    const s = schrittStand(bestand(), fragen, null)
    expect(s.jetzt).toBe("fragen")
    expect(s.knopf).toBe("2 Fragen beantworten")
    expect(s.schritte.map((x) => x.zustand)).toEqual(["erledigt", "erledigt", "jetzt", "spaeter", "spaeter"])
  })

  it("führt nach dem Rechnen zur Erklärung", () => {
    expect(schrittStand(bestand(), [], null).jetzt).toBe("rechnen")
    expect(schrittStand(bestand(), [], { gerechnet: true, entwurf: false }).jetzt).toBe("erklaeren")
  })
})

describe("Zahlen und Filter (16.6)", () => {
  it("schreibt Beträge deutsch", () => {
    expect(euro("-109.16")).toBe("-109,16 €")
    expect(euro("1234.5")).toBe("1.234,50 €")
    expect(euro("kaputt")).toBe("0,00 €")
  })

  it("jeder Filter hat eine eindeutige Id, und jede Zeile passt zu Alle", () => {
    expect(new Set(FILTER.map((f) => f.id)).size).toBe(FILTER.length)
    const arten = { spenden: "einnahme", it_hosting: "ausgabe", darlehen: "neutral" }
    const zeilen = [zeile({ kategorie: "spenden" }), zeile({ kategorie: "it_hosting" }), zeile({ kategorie: "darlehen" }), zeile({ kategorie: "", quelle: "offen" })]
    expect(filterZahlen(zeilen, arten)).toEqual({ alle: 4, offen: 1, einnahmen: 1, ausgaben: 1, neutral: 1 })
    expect(passt(zeile({ kategorie: "unbekannt" }), "alle", arten)).toBe(true)
  })

  it("macht aus einer Buchung ein schlichtes Suchwort für gleiche Buchungen", () => {
    expect(regelAus("Hetzner Online GmbH Industriestrasse 25")).toBe("hetzner online")
    expect(regelAus("Städtische Werke AG 200100722978")).toBe("städtische werke")
    expect(regelAus("(*)")).toBe("")
  })
})

describe("das Angebot an die KI (16.7)", () => {
  const d = taxforge(undefined, (async () => ok([])) as typeof fetch)
  const angebot = steuerKiAngebot(d, () => ({ mandant: "m", jahr: "2025" }))

  it("fragt nur bei Sammeln und Antworten, lesen geht ohne Frage", () => {
    expect(angebot.werkzeuge.filter((w) => w.schreibt).map((w) => w.name).sort()).toEqual(["antworten", "sammeln"])
    expect(angebot.werkzeuge.filter((w) => w.schreibt).every((w) => typeof w.frage === "function")).toBe(true)
  })

  it("trägt jedes Werkzeug einmal und höchstens 20 (13.11)", () => {
    const namen = angebot.werkzeuge.map((w) => w.name)
    expect(new Set(namen).size).toBe(namen.length)
    expect(namen.length).toBeLessThanOrEqual(20)
  })

  it("nimmt Mandant und Jahr aus der Fläche, wenn die KI sie nicht nennt", async () => {
    const holen = vi.fn(async () => ok({}))
    const a = steuerKiAngebot(taxforge(undefined, holen as unknown as typeof fetch), () => ({ mandant: "kollektiv-lichtung", jahr: "2026" }))
    await a.werkzeuge.find((w) => w.name === "bestand")!.ausfuehren({})
    expect(JSON.parse((holen.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ mandant: "kollektiv-lichtung", jahr: "2026" })
  })

  it("sagt klar, wenn Mandant oder Jahr fehlen", async () => {
    const a = steuerKiAngebot(d, () => ({}))
    expect(() => a.werkzeuge.find((w) => w.name === "rechnen")!.ausfuehren({})).toThrow(/Mandant und Jahr/)
  })
})
