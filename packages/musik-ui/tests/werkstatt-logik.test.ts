/**
 * Die Listen der Fläche (DEFINITION Teil 15): Kacheln des Bestands, Lücken der Prüfung, Fortschritt
 * des Laufs. Unbekannte Zahlen vom Dienst bleiben sichtbar (Regel 15.5.4).
 */
import { describe, expect, it } from "vitest"
import type { Bestand, Pruefung } from "@musik/core"
import { allesSauber, bestandKacheln, LAUF_ANFANG, laufWeiter, lueckenZeilen, prozent } from "../src/werkstatt-logik"

const BESTAND: Bestand = {
  pfad: "D:\\Music\\Beat", tracks: 40, formate: { mp3: 38, flac: 2 }, in_432: 0,
  ohne_jahr: 3, ohne_stil: 0, ohne_cover: 1, stil_uneinheitlich: 0, ergebnis_ordner: "D:\\Music\\Beat (432 Hz)",
}

describe("bestandKacheln", () => {
  it("zeigt die bekannten Zahlen in fester Reihenfolge und markiert Lücken", () => {
    const k = bestandKacheln(BESTAND)
    expect(k.map((x) => x.schluessel)).toEqual(["tracks", "in_432", "ohne_jahr", "ohne_stil", "ohne_cover", "stil_uneinheitlich"])
    expect(k.filter((x) => x.luecke).map((x) => x.schluessel)).toEqual(["ohne_jahr", "ohne_cover"])
  })

  it("behält eine unbekannte Zahl vom Dienst", () => {
    const k = bestandKacheln({ ...BESTAND, ohne_text: 5 })
    expect(k.at(-1)).toEqual({ schluessel: "ohne_text", label: "ohne text", wert: 5, luecke: false })
  })
})

describe("Prüfung", () => {
  const sauber: Pruefung = { pfad: "x", tracks: [], luecken: { ohne_jahr: [], ohne_stil: [] } }
  it("ist sauber, wenn keine Liste eine Datei trägt", () => {
    expect(allesSauber(sauber)).toBe(true)
    expect(allesSauber({ ...sauber, luecken: { ohne_jahr: ["a.mp3"] } })).toBe(false)
  })
  it("benennt bekannte Lücken und behält unbekannte", () => {
    const z = lueckenZeilen({ ...sauber, luecken: { ohne_stil: ["a.mp3"], ohne_bpm: ["b.mp3"] } })
    expect(z).toEqual([
      { schluessel: "ohne_stil", text: "ohne Stil", dateien: ["a.mp3"] },
      { schluessel: "ohne_bpm", text: "ohne bpm", dateien: ["b.mp3"] },
    ])
  })
})

describe("laufWeiter", () => {
  it("zählt mit, schreibt Zeilen und endet mit dem Ergebnis", () => {
    let s = laufWeiter(LAUF_ANFANG, { art: "fortschritt", schritt: "klartext", nr: 1, gesamt: 4, datei: "a.mp3", mehr: { cover: "Beatport" } })
    s = laufWeiter(s, { art: "fortschritt", schritt: "stil_jahr", nr: 2, gesamt: 4, datei: "b.mp3", mehr: { stil: "House / Deep House" } })
    expect(s.zeilen).toEqual(["1/4  a.mp3  ·  Beatport", "2/4  b.mp3  ·  House / Deep House"])
    expect(prozent(s)).toBe(50)
    expect(s.fertig).toBe(false)
    const ende = laufWeiter(s, { art: "ergebnis", ergebnis: { pfad: "x", ziel: "y", tracks: 4, doppel: 0, pruefung: { pfad: "y", tracks: [], luecken: {} } } })
    expect(ende.fertig).toBe(true)
  })

  it("hält einen Fehler fest und behält nur die letzten 200 Zeilen", () => {
    let s = LAUF_ANFANG
    for (let i = 1; i <= 250; i++) s = laufWeiter(s, { art: "fortschritt", schritt: "klartext", nr: i, gesamt: 250, datei: `${i}.mp3`, mehr: {} })
    expect(s.zeilen).toHaveLength(200)
    expect(s.zeilen[0]).toBe("51/250  51.mp3")
    const f = laufWeiter(s, { art: "fehler", text: "Ordner fehlt" })
    expect(f).toMatchObject({ fehler: "Ordner fehlt", fertig: true })
  })

  it("gibt bei null Tracks null Prozent", () => {
    expect(prozent(LAUF_ANFANG)).toBe(0)
  })
})
