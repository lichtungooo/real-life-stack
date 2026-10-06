/** Der Lauf im Hintergrund (DEFINITION 13.12, Regel 7): ein Stand, gehört von allen, anhaltbar. */
import { describe, expect, it, vi } from "vitest"
import { gleicherOrt, hintergrundLauf, type HintergrundMeldung } from "../src/index"

async function* zeilen(liste: HintergrundMeldung[], signal?: AbortSignal, halt?: Promise<void>) {
  for (const m of liste) {
    if (halt) await halt
    if (signal?.aborted) throw new DOMException("abgebrochen", "AbortError")
    yield m
  }
}

const A = String.raw`D:\a`

describe("hintergrundLauf", () => {
  it("meldet Start, Fortschritt und Ergebnis und hält den Stand danach", async () => {
    const h = hintergrundLauf()
    const arten: string[] = []
    h.abonnieren((m, s) => arten.push(`${m ? m.art : "start"}:${s.nr}`))
    const ergebnis = { pfad: A, ziel: `${A} (432 Hz)`, tracks: 1, doppel: 0, pruefung: { pfad: "", tracks: [], luecken: {} } }
    expect(h.starten("lauf", A, () => zeilen([
      { art: "fortschritt", schritt: "klartext", nr: 1, gesamt: 1, datei: "x.mp3", mehr: {} },
      { art: "ergebnis", ergebnis },
    ]))).toBe(true)
    expect(h.laeuft()).toBe(true)
    await vi.waitFor(() => expect(h.stand()?.fertig).toBe(true))
    expect(arten).toEqual(["start:0", "fortschritt:1", "ergebnis:1"])
    expect(h.stand()).toMatchObject({ art: "lauf", pfad: A, nr: 1, gesamt: 1, ergebnis, fehler: "" })
  })

  it("ein Strom ohne Ergebnis endet als Fehler, Anhalten sagt, dass Geschriebenes bleibt", async () => {
    const h = hintergrundLauf()
    h.starten("lauf", A, () => zeilen([]))
    await vi.waitFor(() => expect(h.stand()?.fehler).toBe("Der Lauf endete ohne Ergebnis."))
    let los!: () => void
    const halt = new Promise<void>((r) => { los = r })
    h.starten("laden", "Liste", (signal) => zeilen([{ art: "fortschritt", schritt: "", nr: 1, gesamt: 2, datei: "", mehr: {} }], signal, halt))
    h.anhalten()
    los()
    await vi.waitFor(() => expect(h.stand()?.fertig).toBe(true))
    expect(h.stand()?.fehler).toContain("Angehalten")
  })

  it("vergleicht Orte ohne Groß und Klein und ohne Schrägstrich am Ende", () => {
    expect(gleicherOrt(String.raw`D:\Music\Beat\ `.trim(), String.raw`d:\music\beat`)).toBe(true)
    expect(gleicherOrt("", "")).toBe(false)
    expect(gleicherOrt(String.raw`D:\Music\Beat`, String.raw`D:\Music\Beat (432 Hz)`)).toBe(false)
  })
})
