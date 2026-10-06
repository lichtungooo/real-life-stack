/**
 * Die Listen der Maske (DEFINITION 15.2, zweite Fassung): Zeilen aus Prüfung und Vorschau, ihr
 * Zustand im Lauf, Filter, Vorlagen, Adresszeile.
 */
import { describe, expect, it } from "vitest"
import type { Pruefung, RezeptTeil, Vorschau } from "@musik/core"
import {
  ohneRaedchen, schrittName,
  aktiveVorlage, filterZahlen, mitCover, mitErgebnis, mitMeldung, mitVorlage, mitVorschau, pfadStuecke, VORLAGEN, zeilenAusPruefung, zielName,
} from "../src/trackforge-logik"

const PRUEFUNG: Pruefung = {
  pfad: "D:\\Music\\Beat",
  tracks: [
    { datei: "01_moby_porcelain.mp3", interpret: "", titel: "", jahr: 0, stil: "", cover_px: 0, in_432: false },
    { datei: "bonobo-kerala.flac", interpret: "Bonobo", titel: "Kerala", jahr: 2016, stil: "Downtempo", cover_px: 600, in_432: false },
  ],
  luecken: {},
}

const VORSCHAU: Vorschau = {
  pfad: "D:\\Music\\Beat", ziel: "D:\\Music\\Beat (432 Hz)",
  tracks: [
    { alt: "01_moby_porcelain.mp3", neu: "Moby - Porcelain.mp3", ordner: ".", interpret: "Moby", titel: "Porcelain", album: false, laenge: 240, doppel_von: "", cover_schrott: true },
    { alt: "bonobo-kerala.flac", neu: "Bonobo - Kerala.flac", ordner: ".", interpret: "Bonobo", titel: "Kerala", album: false, laenge: 300, doppel_von: "", cover_schrott: false },
    { alt: "bonobo-kerala (1).mp3", neu: "Bonobo - Kerala.mp3", ordner: ".", interpret: "Bonobo", titel: "Kerala", album: false, laenge: 300, doppel_von: "bonobo-kerala.flac", cover_schrott: false },
  ],
}

const TEILE: RezeptTeil[] = [
  { id: "klarnamen", titel: "Klarnamen", satz: "x", immer: true },
  { id: "hz432", titel: "432 Hz", satz: "x", vorgabe: true },
  { id: "cover", titel: "Cover", satz: "x", vorgabe: true },
  { id: "stil_jahr", titel: "Stil und Jahr", satz: "x", vorgabe: true },
  { id: "bpm", titel: "BPM", satz: "x", vorgabe: false },
  { id: "doppel_beste", titel: "Doppel", satz: "x", vorgabe: true },
  { id: "flach", titel: "Flach", satz: "x", vorgabe: false },
]

describe("Zeilen", () => {
  it("die Vorschau legt neuen Namen und Marken über die Prüfung und bringt neue Tracks mit", () => {
    const z = mitVorschau(zeilenAusPruefung(PRUEFUNG), VORSCHAU)
    expect(z.map((x) => [x.alt, x.neu, x.zustand])).toEqual([
      ["01_moby_porcelain.mp3", "Moby - Porcelain.mp3", "wartet"],
      ["bonobo-kerala.flac", "Bonobo - Kerala.flac", "wartet"],
      ["bonobo-kerala (1).mp3", "Bonobo - Kerala.mp3", "wartet"],
    ])
    expect(z[0].logoCover).toBe(true)
    expect(z[1]).toMatchObject({ jahr: 2016, stil: "Downtempo", coverPx: 600 })
    expect(z[2].doppelVon).toBe("bonobo-kerala.flac")
  })

  it("ein fertiger Ordner zeigt seine Dateien als fertig oder mit Lücke", () => {
    expect(zeilenAusPruefung(PRUEFUNG, true).map((z) => z.zustand)).toEqual(["blick", "fertig"])
  })

  it("der Lauf führt jede Zeile über ihren neuen Namen fort und endet mit der Prüfung des Ziels", () => {
    let z = mitVorschau(zeilenAusPruefung(PRUEFUNG), VORSCHAU)
    z = mitMeldung(z, { art: "fortschritt", schritt: "klartext", nr: 1, gesamt: 3, datei: "Moby - Porcelain.mp3", mehr: { status: "ok", cover: "Discogs" } })
    expect(z[0]).toMatchObject({ zustand: "laeuft", meldung: "Discogs" })
    z = mitMeldung(z, { art: "fortschritt", schritt: "stil_jahr", nr: 1, gesamt: 2, datei: "Moby - Porcelain.mp3", mehr: { stil: "Downtempo / Ambient", jahr: 1999 } })
    expect(z[0]).toMatchObject({ stil: "Downtempo / Ambient", jahr: 1999 })
    z = mitErgebnis(z, {
      pfad: "x", luecken: {},
      tracks: [
        { datei: "Moby - Porcelain.mp3", interpret: "Moby", titel: "Porcelain", jahr: 1999, stil: "Downtempo / Ambient", cover_px: 1400, in_432: true },
        { datei: "Bonobo - Kerala.flac", interpret: "Bonobo", titel: "Kerala", jahr: 2016, stil: "Downtempo", cover_px: 0, in_432: true },
      ],
    })
    expect(z.map((x) => x.zustand)).toEqual(["fertig", "blick", "fertig"])
    expect(z[2].meldung).toContain("Doppel")
  })

  it("die Filter zählen Lücken, Doppel und Fehler", () => {
    const z = mitVorschau(zeilenAusPruefung(PRUEFUNG), VORSCHAU)
    expect(filterZahlen(z)).toEqual({ alle: 3, luecken: 2, doppel: 1, fehler: 0 })
  })
})

describe("Rezept", () => {
  it("eine Vorlage setzt ihre Häkchen, der Rest folgt der Vorgabe", () => {
    const tags = VORLAGEN.find((v) => v.id === "tags")!
    expect(mitVorlage(TEILE, tags)).toEqual({ hz432: false, cover: true, stil_jahr: true, bpm: false, doppel_beste: true, flach: false })
    expect(aktiveVorlage(TEILE, mitVorlage(TEILE, tags))).toBe("tags")
    expect(aktiveVorlage(TEILE, { ...mitVorlage(TEILE, tags), flach: true })).toBeNull()
  })

  it("ohne 432 Hz heißt das Ziel „(Klartext)“", () => {
    expect(zielName("D:\\Music\\Beat", { hz432: true })).toBe("Beat (432 Hz)")
    expect(zielName("D:\\Music\\Beat", { hz432: false })).toBe("Beat (Klartext)")
  })
})

describe("Adresszeile", () => {
  it("zerlegt einen Windows-Pfad in anklickbare Stücke", () => {
    expect(pfadStuecke("D:\\Music\\Downtempo")).toEqual([
      { name: "D:\\", pfad: "D:\\" },
      { name: "Music", pfad: "D:\\Music" },
      { name: "Downtempo", pfad: "D:\\Music\\Downtempo" },
    ])
    expect(pfadStuecke("")).toEqual([])
  })
})

describe("Gleiche Namen in zwei Ordnern (Kimi, 06.10.2026)", () => {
  const A = "D:/M/Album A/01 - Intro.mp3"
  const B = "D:/M/Album B/01 - Intro.mp3"
  const pruefung: Pruefung = {
    pfad: "D:/M", luecken: {},
    tracks: [
      { datei: "01 - Intro.mp3", pfad: A, interpret: "", titel: "", jahr: 0, stil: "", cover_px: 0, in_432: false },
      { datei: "01 - Intro.mp3", pfad: B, interpret: "", titel: "", jahr: 0, stil: "", cover_px: 0, in_432: false },
    ],
  }
  const vorschau: Vorschau = {
    pfad: "D:/M", ziel: "D:/M (432 Hz)",
    tracks: [
      { alt: "01 - Intro.mp3", neu: "01 - Intro.mp3", ordner: "Album A", quelle_pfad: A, ziel_pfad: "D:/M (432 Hz)/Album A/01 - Intro.mp3", interpret: "X", titel: "Intro", album: true, laenge: 1, doppel_von: "", cover_schrott: false },
      { alt: "01 - Intro.mp3", neu: "01 - Intro.mp3", ordner: "Album B", quelle_pfad: B, ziel_pfad: "D:/M (432 Hz)/Album B/01 - Intro.mp3", interpret: "Y", titel: "Intro", album: true, laenge: 1, doppel_von: "", cover_schrott: false },
    ],
  }

  it("bleiben zwei Zeilen mit eigener Identität", () => {
    const z = mitVorschau(zeilenAusPruefung(pruefung), vorschau)
    expect(z.map((x) => x.id)).toEqual([A, B])
    expect(z.map((x) => x.interpret)).toEqual(["X", "Y"])
  })

  it("eine Meldung und ein Cover treffen nur die eine Zeile", () => {
    let z = mitVorschau(zeilenAusPruefung(pruefung), vorschau)
    z = mitMeldung(z, { art: "fortschritt", schritt: "klartext", nr: 1, gesamt: 2, datei: "01 - Intro.mp3", mehr: { ziel: "D:/M (432 Hz)/Album B/01 - Intro.mp3", status: "ok" } })
    expect(z.map((x) => x.zustand)).toEqual(["wartet", "laeuft"])
    z = mitCover(z, A, 1400)
    expect(z.map((x) => x.coverPx)).toEqual([1400, 0])
  })

  it("nur die Zeile in Arbeit dreht ihr Rädchen, die davor tragen den Haken (Timo, 06.10.2026)", () => {
    let z = mitVorschau(zeilenAusPruefung(pruefung), vorschau)
    const meldung = (datei: string, ziel: string, schritt = "klartext", mehr: Record<string, unknown> = {}) =>
      ({ art: "fortschritt" as const, schritt, nr: 1, gesamt: 2, datei, mehr: { ziel, pfad: ziel, status: "ok", ...mehr } })
    z = mitMeldung(z, meldung("01 - Intro.mp3", "D:/M (432 Hz)/Album B/01 - Intro.mp3"))
    expect(z.map((x) => x.zustand)).toEqual(["wartet", "laeuft"])
    z = mitMeldung(z, meldung(z[0].datei, z[0].zielPfad || z[0].id))
    expect(z.map((x) => x.zustand)).toEqual(["laeuft", "fertig"])
    // Ein Fehler im BPM-Schritt trifft nur seine Zeile und sagt, was war.
    z = mitMeldung(z, meldung("01 - Intro.mp3", "D:/M (432 Hz)/Album B/01 - Intro.mp3", "bpm", { status: "fehler", meldung: "BPM: kaputt" }))
    expect(z.map((x) => x.zustand)).toEqual(["fertig", "fehler"])
    expect(z[1].meldung).toBe("BPM: kaputt")
    // Endet der Lauf ohne Ergebnis, steht kein Rädchen mehr.
    z = mitMeldung(z, meldung(z[0].datei, z[0].zielPfad || z[0].id, "stil_jahr"))
    expect(ohneRaedchen(z).map((x) => x.zustand)).toEqual(["wartet", "fehler"])
    expect(schrittName("stil_jahr")).toBe("Stil und Jahr")
    expect(schrittName("neu")).toBe("Arbeitet")
  })
})

describe("Adresszeile unter Linux", () => {
  it("zerlegt einen Pfad mit / und verbindet mit /", () => {
    expect(pfadStuecke("/home/emil/Music")).toEqual([
      { name: "/", pfad: "/" },
      { name: "home", pfad: "/home" },
      { name: "emil", pfad: "/home/emil" },
      { name: "Music", pfad: "/home/emil/Music" },
    ])
  })
})
