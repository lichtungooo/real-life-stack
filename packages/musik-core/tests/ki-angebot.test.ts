/**
 * Was die Musik-Werkstatt der KI anbietet (DEFINITION 13.11): lesen ohne
 * Frage, schreiben mit Frage, Löschen nie; ein Lauf kehrt sofort zurück.
 */
import { describe, expect, it, vi } from "vitest"
import { musikKiAngebot, werkstatt } from "../src/index"

function antwort(daten: unknown) {
  return new Response(JSON.stringify(daten), { status: 200, headers: { "Content-Type": "application/json" } })
}

function dienst() {
  const holen = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const angaben = init?.body ? JSON.parse(String(init.body)) : {}
    if (u.endsWith("/werkzeug/bestand")) return antwort({ pfad: angaben.pfad, tracks: 3 })
    if (u.endsWith("/werkzeug/lauf/strom")) {
      const zeilen = [
        { fortschritt: { schritt: "klartext", nr: 1, gesamt: 3, datei: "a.mp3" } },
        { ergebnis: { pfad: angaben.pfad, ziel: `${angaben.pfad} (432 Hz)`, tracks: 3, doppel: 0, pruefung: { pfad: "", tracks: [], luecken: { ohne_cover: [] } } } },
      ]
      return new Response(zeilen.map((z) => JSON.stringify(z)).join("\n") + "\n", { status: 200 })
    }
    return new Response("?", { status: 422 })
  })
  return { d: werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch), holen }
}

describe("musikKiAngebot", () => {
  it("bietet lesende und schreibende Werkzeuge an, Löschen nie", () => {
    const a = musikKiAngebot(dienst().d)
    expect(a.werkzeuge.map((w) => w.name)).toEqual(["ordner", "bestand", "vorschau", "pruefung", "korrektur", "lauf", "lauf_stand", "liste_lesen", "mix_tracklist", "wunschliste", "laden", "cover_kandidaten", "cover_setzen"])
    expect(a.werkzeuge.filter((w) => w.schreibt).map((w) => w.name)).toEqual(["korrektur", "lauf", "laden", "cover_setzen"])
    expect(a.werkzeuge.some((w) => /aufraeumen|loesch/.test(w.name))).toBe(false)
    for (const w of a.werkzeuge) expect(w.parameter.type).toBe("object")
  })

  it("liest über den Dienst", async () => {
    const { d, holen } = dienst()
    const bestand = musikKiAngebot(d).werkzeuge.find((w) => w.name === "bestand")!
    expect(await bestand.ausfuehren({ pfad: "D:\\Music\\Beat" })).toEqual({ pfad: "D:\\Music\\Beat", tracks: 3 })
    expect(JSON.parse(String(holen.mock.calls[0][1]?.body))).toEqual({ pfad: "D:\\Music\\Beat", rekursiv: true })
  })

  it("ein Lauf kehrt sofort zurück, lauf_stand liest ihn bis zum Ende", async () => {
    const a = musikKiAngebot(dienst().d)
    const lauf = a.werkzeuge.find((w) => w.name === "lauf")!
    const stand = a.werkzeuge.find((w) => w.name === "lauf_stand")!
    expect(await stand.ausfuehren({})).toEqual({ lauf: "keiner" })
    expect(lauf.frage?.({ pfad: "D:\\Music\\Beat" })).toContain("„Beat (432 Hz)“")
    expect(await lauf.ausfuehren({ pfad: "D:\\Music\\Beat" })).toMatchObject({ gestartet: "D:\\Music\\Beat" })
    await vi.waitFor(async () => expect(await stand.ausfuehren({})).toMatchObject({ fertig: true, ziel: "D:\\Music\\Beat (432 Hz)", tracks: 3 }))
  })

  it("ein Lauf der KI nimmt das Rezept, das der Mensch in der Maske gewählt hat", async () => {
    const { d, holen } = dienst()
    const lauf = musikKiAngebot(d, { rezept: () => ({ hz432: false, bpm: true }) }).werkzeuge.find((w) => w.name === "lauf")!
    await lauf.ausfuehren({ pfad: "D:\\Music\\Beat" })
    await vi.waitFor(() => expect(d.hintergrund.stand()?.fertig).toBe(true))
    const koerper = holen.mock.calls.filter(([u]) => String(u).endsWith("/werkzeug/lauf/strom")).map(([, i]) => JSON.parse(String(i?.body)))
    expect(koerper[0]).toEqual({ pfad: "D:\\Music\\Beat", rekursiv: true, rezept: { hz432: false, bpm: true } })
  })

  it("ein Lauf der KI geht über den Hintergrund des Dienstes, ein zweiter wartet (DEFINITION 13.12)", async () => {
    const { d } = dienst()
    const lauf = musikKiAngebot(d).werkzeuge.find((w) => w.name === "lauf")!
    const gehoert: string[] = []
    d.hintergrund.abonnieren((m) => { gehoert.push(m ? m.art : "start") })
    // Läuft einer von Hand, startet die KI keinen zweiten.
    const frei = d.hintergrund.vonHand("D:\\Music\\Hand")
    expect(await lauf.ausfuehren({ pfad: "D:\\Music\\Beat" })).toEqual({ laeuft_schon: "D:\\Music\\Hand" })
    frei()
    await lauf.ausfuehren({ pfad: "D:\\Music\\Beat" })
    expect(await lauf.ausfuehren({ pfad: "D:\\Music\\Anders" })).toEqual({ laeuft_schon: "D:\\Music\\Beat" })
    await vi.waitFor(() => expect(d.hintergrund.stand()?.fertig).toBe(true))
    expect(gehoert).toEqual(["start", "fortschritt", "ergebnis"])
    expect(d.hintergrund.laeuft()).toBe(false)
  })
})
