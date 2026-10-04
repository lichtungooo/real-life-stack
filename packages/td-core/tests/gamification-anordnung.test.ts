/** Das Gamification Dashboard nach eigener Wahl (DEFINITION 14.13): eine Liste, eine Wahl, Unbekanntes bleibt erhalten. */
import { describe, expect, it } from "vitest"
import {
  GAMIFICATION_BAUSTEINE, einordnen, gamificationAnordnung, gamificationReihenfolge, gamificationWahlAus, gamificationWahlNeu, verschieben,
} from "../src/gamification-anordnung"

const ALLE = ["stufe", "naechste", "rangliste", "quest-log", "erfolge", "charakter", "skilltree"]

describe("Die Bausteine (14.13, Regel 1)", () => {
  it("sieben, jeder einmal, in dieser Reihenfolge", () => {
    expect(GAMIFICATION_BAUSTEINE.map((b) => b.id)).toEqual(ALLE)
  })
})

describe("Anordnung (14.13, Regeln 2 bis 4)", () => {
  it("ohne Wahl alle in der Reihenfolge der Liste", () => {
    expect(gamificationAnordnung(null)).toEqual(ALLE)
    expect(gamificationAnordnung(undefined)).toEqual(ALLE)
  })

  it("die gewählte Reihenfolge, neue Bausteine am Ende, ohne die ausgeblendeten", () => {
    const wahl = { reihenfolge: ["skilltree", "stufe", "erfolge"], aus: ["rangliste", "charakter"] }
    expect(gamificationAnordnung(wahl)).toEqual(["skilltree", "stufe", "erfolge", "naechste", "quest-log"])
    expect(gamificationReihenfolge(wahl)).toEqual(["skilltree", "stufe", "erfolge", "naechste", "rangliste", "quest-log", "charakter"])
  })

  it("eine unbekannte Kennung wird nicht gezeigt; doppelte zählen einmal", () => {
    expect(gamificationAnordnung({ reihenfolge: ["kalender", "erfolge", "erfolge"], aus: ["karte"] })).toEqual(
      ["erfolge", "stufe", "naechste", "rangliste", "quest-log", "charakter", "skilltree"],
    )
  })

  it("alles ausgeblendet ergibt eine leere Anordnung", () => {
    expect(gamificationAnordnung({ reihenfolge: [], aus: ALLE })).toEqual([])
  })
})

describe("Speichern und Lesen (14.13, Regeln 3 und 5)", () => {
  it("liest, was trägt; anderes fällt auf keine Wahl zurück", () => {
    expect(gamificationWahlAus({ reihenfolge: ["stufe", 7, null], aus: "x" })).toEqual({ reihenfolge: ["stufe"], aus: [] })
    expect(gamificationWahlAus(null)).toBeNull()
    expect(gamificationWahlAus("kaputt")).toBeNull()
  })

  it("eine neue Wahl behält die unbekannten Kennungen der alten", () => {
    const alt = { reihenfolge: ["kalender", "stufe"], aus: ["karte", "erfolge"] }
    expect(gamificationWahlNeu(alt, ["erfolge", "stufe", "erfunden"], ["skilltree"])).toEqual({
      reihenfolge: ["erfolge", "stufe", "kalender"],
      aus: ["skilltree", "karte"],
    })
  })
})

describe("Sortieren wie in Antons Space-Dialog", () => {
  it("verschieben um eine Stelle, am Rand bleibt es", () => {
    expect(verschieben(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"])
    expect(verschieben(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"])
    expect(verschieben(["a", "b", "c"], "a", -1)).toEqual(["a", "b", "c"])
    expect(verschieben(["a", "b", "c"], "c", 1)).toEqual(["a", "b", "c"])
  })

  it("einordnen an der Stelle, wie die Reihe vor dem Ziehen stand", () => {
    expect(einordnen(["a", "b", "c", "d"], "a", 3)).toEqual(["b", "c", "a", "d"])
    expect(einordnen(["a", "b", "c", "d"], "d", 0)).toEqual(["d", "a", "b", "c"])
    expect(einordnen(["a", "b", "c", "d"], "b", 4)).toEqual(["a", "c", "d", "b"])
    expect(einordnen(["a", "b", "c", "d"], "b", 1)).toEqual(["a", "b", "c", "d"])
  })
})
