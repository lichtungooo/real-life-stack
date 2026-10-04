/** Demo und Login getrennt (Timo, 03.10.2026), Konto zuerst (Timo, 04.10.2026). */
import { describe, expect, it } from "vitest"
import { BEISPIELWELTEN, connectorWahl, wahlMerken } from "./connector-wahl"

const bekannt = ["local", "wot", "mock"]

describe("Connector beim Start", () => {
  it("wer zum ersten Mal kommt, landet in der Vorgabe der Instanz (Demo)", () => {
    expect(connectorWahl({ url: null, gespeichert: null, vorgabe: "local", bekannt })).toBe("local")
  })
  it("wer eingeloggt war, bleibt nach dem Neuladen im Login", () => {
    expect(connectorWahl({ url: null, gespeichert: "wot", vorgabe: "local", bekannt })).toBe("wot")
  })
  it("die Adresse sticht alles (Spec 11)", () => {
    expect(connectorWahl({ url: "local", gespeichert: "wot", vorgabe: "wot", bekannt })).toBe("local")
  })
  it("Unbekanntes fällt durch", () => {
    expect(connectorWahl({ url: "tippfehler", gespeichert: "alt", vorgabe: undefined, bekannt })).toBe("wot")
  })
  it("eine gemerkte Beispielwelt zählt nicht: alter Stand fällt auf die Vorgabe", () => {
    expect(connectorWahl({ url: null, gespeichert: "local", vorgabe: "local", bekannt })).toBe("local")
    expect(connectorWahl({ url: null, gespeichert: "mock", vorgabe: "wot", bekannt })).toBe("wot")
  })
})

describe("Was der Browser sich merkt", () => {
  it("jede Beispielwelt nie, das Konto immer", () => {
    for (const welt of BEISPIELWELTEN) expect(wahlMerken(welt)).toBe(false)
    expect(wahlMerken("wot")).toBe(true)
    expect(wahlMerken("supabase")).toBe(true)
  })
  it("ein Besuch in der Demo überschreibt das Konto nicht", () => {
    let gespeichert: string | null = "wot"
    const besuch = connectorWahl({ url: "local", gespeichert, vorgabe: "local", bekannt })
    if (wahlMerken(besuch)) gespeichert = besuch
    expect(connectorWahl({ url: null, gespeichert, vorgabe: "local", bekannt })).toBe("wot")
  })
})
