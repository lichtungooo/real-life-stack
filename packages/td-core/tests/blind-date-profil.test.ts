/** Blind Date (DEFINITION 9.2): Felder, Sichtbarkeit, Vertrauens-Haken. */
import { describe, expect, it } from "vitest"
import {
  BLIND_DATE_FELDER,
  BLIND_DATE_VORGABE,
  MUSTER_BLIND_DATE,
  blindDateProfil,
  blindDateSichtbarkeit,
  blindDateSichtbarkeitSetzen,
  darfEinladen,
  oeffentlichesBlindDate,
  traegtBlindDateProfil,
} from "../src/blind-date-profil"

describe("Blind Date: Felder", () => {
  it("jedes Feld hat eine Vorgabe-Stufe", () => {
    for (const f of BLIND_DATE_FELDER) {
      expect(BLIND_DATE_VORGABE[f.id]).toBeDefined()
    }
  })

  it("die Vorgabe für Bilder und Namen steht bei „Kontakte“, nie öffentlich", () => {
    expect(BLIND_DATE_VORGABE.rufname).toBe("kontakte")
    expect(BLIND_DATE_VORGABE.bilder).toBe("kontakte")
    expect(BLIND_DATE_VORGABE.jahrzehnt).toBe("kontakte")
  })

  it("hat Felder für Rufname, einen Satz, Jahrzehnt, Bilder, was mich bewegt, was ich gerne teile, Klang, Region, was ich suche", () => {
    const ids = BLIND_DATE_FELDER.map((f) => f.id)
    expect(ids).toEqual([
      "rufname", "einSatz", "jahrzehnt", "bilder",
      "wasMichBewegt", "wasIchGerneTeile", "klingt",
      "woIchGeradeBin", "wasIchSuche",
    ])
  })
})

describe("Blind Date: Sichtbarkeit", () => {
  it("gelesene Stufe folgt der Vorgabe, bis der Mensch es anders setzt", () => {
    expect(blindDateSichtbarkeit({}, "einSatz")).toBe("oeffentlich")
    expect(blindDateSichtbarkeit({}, "bilder")).toBe("kontakte")
    expect(blindDateSichtbarkeit({ sichtbar: { bilder: "oeffentlich" } }, "bilder")).toBe("oeffentlich")
    expect(blindDateSichtbarkeit({ sichtbar: { bilder: "quatsch" } }, "bilder")).toBe("kontakte")
  })

  it("Setzen schreibt die Stufe und lässt andere Daten unberührt", () => {
    expect(blindDateSichtbarkeitSetzen({ a: 1 }, "bilder", "oeffentlich")).toEqual({ a: 1, sichtbar: { bilder: "oeffentlich" } })
    expect(blindDateSichtbarkeitSetzen({}, "unbekannt", "oeffentlich")).toEqual({})
  })
})

describe("Blind Date: Ansicht", () => {
  it("die öffentliche Ansicht zeigt nur, was öffentlich steht", () => {
    const o = blindDateProfil(MUSTER_BLIND_DATE, "oeffentlich")
    expect(o.einSatz).toBeTruthy()
    expect(o.wasIchGerneTeile.length).toBeGreaterThan(0)
    expect(o.bilder).toEqual([])
    expect(o.wasIchSuche).toBeNull()
  })

  it("die Kontakte-Ansicht zeigt zusätzlich, was auf Kontakte steht", () => {
    const k = blindDateProfil(MUSTER_BLIND_DATE, "kontakte")
    expect(k.bilder.length).toBeGreaterThan(0)
    expect(k.wasIchSuche).toBeTruthy()
    expect(k.woIchGeradeBin).toBeTruthy()
  })

  it("ein unbekanntes Jahrzehnt fällt leise auf null", () => {
    expect(blindDateProfil({ rufname: "x", jahrzehnt: "99er", sichtbar: { jahrzehnt: "oeffentlich" } }, "oeffentlich").jahrzehnt).toBeNull()
  })

  it("öffentlichesBlindDate nutzt den Rufnamen und das erste öffentlich stehende Bild", () => {
    expect(oeffentlichesBlindDate({ rufname: "Nora", einSatz: "Hallo", sichtbar: { einSatz: "oeffentlich" } })).toEqual({ name: "Nora", bio: "Hallo" })
    expect(oeffentlichesBlindDate({ rufname: "Nora", bilder: ["https://x.org/a.jpg"], sichtbar: { bilder: "oeffentlich" } })).toMatchObject({ name: "Nora", avatar: "https://x.org/a.jpg" })
  })
})

describe("Blind Date: ein Profil erkennt sich am Rufnamen", () => {
  it("ohne Rufnamen trägt der Eintrag kein Blind-Date-Profil", () => {
    expect(traegtBlindDateProfil({ displayName: "Mira" })).toBe(false)
    expect(traegtBlindDateProfil({ rufname: "Nora" })).toBe(true)
  })
})

describe("Blind Date: Einladen braucht Vertrauen (DEFINITION 9.2, Regel 3)", () => {
  const vertraute = new Map<string, Set<string>>([
    ["a", new Set(["b"])],
    ["b", new Set(["a", "c"])],
    ["c", new Set(["b", "d"])],
    ["d", new Set(["c"])],
    ["z", new Set([])],
  ])

  it("direkter Kontakt darf einladen", () => {
    expect(darfEinladen("a", "b", vertraute)).toBe(true)
  })

  it("über zwei Schritte darf einladen, wenn die Tiefe reicht", () => {
    expect(darfEinladen("a", "c", vertraute, 2)).toBe(true)
    expect(darfEinladen("a", "c", vertraute, 1)).toBe(false)
  })

  it("über drei Schritte darf einladen", () => {
    expect(darfEinladen("a", "d", vertraute, 3)).toBe(true)
    expect(darfEinladen("a", "d", vertraute, 2)).toBe(false)
  })

  it("ohne Pfad kein Einladen", () => {
    expect(darfEinladen("a", "z", vertraute)).toBe(false)
    expect(darfEinladen("z", "a", vertraute)).toBe(false)
  })

  it("niemand lädt sich selbst ein, und ohne Kennung keine Einladung", () => {
    expect(darfEinladen("a", "a", vertraute)).toBe(false)
    expect(darfEinladen(null, "a", vertraute)).toBe(false)
    expect(darfEinladen("a", null, vertraute)).toBe(false)
  })
})
