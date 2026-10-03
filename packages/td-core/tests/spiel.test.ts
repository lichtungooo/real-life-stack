/** Das Real Life Game (DEFINITION Teil 14): Kurve, Wertung, Quest, Spielstand nur aus bestätigten Teilnahmen. */
import { describe, expect, it } from "vitest"
import {
  LEBENS_ATTRIBUTE, SPIELPAKET_MACHER, bereichsKette, bezeugt, groesseAus, koerperKlasse, paketPruefen, questAus,
  spielstand, stufeAus, stufeVon, teilnahmeAus, wertung, xpFuerStufe, type Bestaetigung, type Spielpaket,
} from "../src/spiel"

describe("Stufe aus XP (14.5)", () => {
  it("die Kurve mit Exponent 1,6", () => {
    expect([1, 2, 3, 5, 11].map(xpFuerStufe)).toEqual([0, 100, 304, 919, 3982])
    expect(stufeAus(0)).toMatchObject({ stufe: 1, inStufe: 0, stufeBreite: 100, anteil: 0 })
    expect(stufeAus(150)).toMatchObject({ stufe: 2, inStufe: 50, stufeBreite: 204 })
    expect(stufeAus(-5).stufe).toBe(1)
    expect(stufeAus(Number.NaN).xp).toBe(0)
  })

  it("genau auf jeder Schwelle beginnt die Stufe, eins darunter endet die vorige", () => {
    for (let n = 1; n <= 200; n++) {
      expect(stufeVon(xpFuerStufe(n))).toBe(n)
      if (n > 1) expect(stufeVon(xpFuerStufe(n) - 1)).toBe(n - 1)
    }
  })
})

describe("Wertung regel_v1 (14.5)", () => {
  const summe = (r: Record<string, number>) => Object.values(r).reduce((s, x) => s + x, 0)

  it("die Beispiele aus der Recherche", () => {
    expect(wertung({ stunden: 2, K: 2, G: 1, S: 1, I: 1, innenZiel: "bewusstsein" }).xp).toBe(100)
    expect(wertung({ stunden: 12, tage: 2, K: 3, G: 2, S: 0, I: 0 }).xp).toBe(600)
    expect(wertung({ stunden: 1, K: 1, G: 2, S: 2, I: 0 }).xp).toBe(50)
    expect(wertung({ stunden: 1, K: 1, G: 1, S: 1, I: 0 }).xp).toBe(30)
    expect(wertung({ stunden: 21, tage: 3, K: 3, G: 2, S: 1, I: 0 }).xp).toBe(1260)
    expect(wertung({ stunden: 1, K: 2, G: 1, S: 1, I: 2, innenZiel: "bewusstsein" }).xp).toBe(60)
  })

  it("die Lebens-Anteile ergeben ohne Rundung die XP", () => {
    const bogen = wertung({ stunden: 2, K: 2, G: 1, S: 1, I: 1, innenZiel: "bewusstsein" })
    expect(bogen.leben).toEqual({ seele: 0, geist: 20, bewusstsein: 20, koerper: 40, soziales: 20, gemeinschaft: 0 })
    const mentor = wertung({ stunden: 1, K: 1, G: 2, S: 2, I: 1, innenZiel: "seele" })
    expect(mentor.leben).toMatchObject({ gemeinschaft: 20, soziales: 0, seele: 10 })
    for (const w of [bogen, mentor, wertung({ stunden: 7.5, K: 3, G: 3, S: 2, I: 2, innenZiel: "seele" })]) {
      expect(summe(w.leben)).toBe(w.xp)
    }
  })

  it("Stunden: auf halbe abgerundet, je Tag höchstens acht", () => {
    expect(wertung({ stunden: 2.7, K: 1, G: 1, S: 0, I: 0 }).stunden).toBe(2.5)
    expect(wertung({ stunden: 30, tage: 2, K: 1, G: 1, S: 0, I: 0 }).stunden).toBe(16)
    expect(wertung({ stunden: -3, K: 1, G: 1, S: 0, I: 0 }).xp).toBe(0)
  })

  it("Körper aus MET, Größe nur als Anzeige", () => {
    expect([2.9, 3, 5.9, 6, 7].map(koerperKlasse)).toEqual([1, 2, 2, 3, 3])
    expect([120, 121, 360, 361, 1080, 1081].map(groesseAus)).toEqual(["klein", "mittel", "mittel", "gross", "gross", "episch"])
  })
})

describe("Spielpaket (14.5)", () => {
  it("das Macher-Paket trägt keinen Lebens-Namen und jede Wurzel in genau einem Attribut", () => {
    expect(paketPruefen(SPIELPAKET_MACHER)).toEqual([])
    expect(SPIELPAKET_MACHER.attribute.map((a) => a.id)).toEqual(["handwerk", "natur", "wissen", "zusammenarbeit"])
  })

  it("ein Paket mit Lebens-Namen oder doppelter Wurzel fällt auf", () => {
    const schief: Spielpaket = {
      id: "x", name: "X",
      bereiche: [{ id: "seele", name: "Seele" }, { id: "holz", name: "Holz" }],
      attribute: [{ id: "a", name: "A", aus: ["holz"] }, { id: "b", name: "B", aus: ["holz", "seele"] }],
    }
    const probleme = paketPruefen(schief)
    expect(probleme.some((p) => p.includes("seele"))).toBe(true)
    expect(probleme.some((p) => p.includes("holz"))).toBe(true)
    expect(LEBENS_ATTRIBUTE.map((a) => a.id)).toEqual(["seele", "geist", "bewusstsein", "koerper", "soziales", "gemeinschaft"])
  })
})

describe("Quest und Teilnahme", () => {
  it("unbekannte Bereiche und Unsinn fallen weg, XP gedeckelt", () => {
    const q = questAus("q1", { title: "Hochbeet bauen", belohnung: [{ bereich: "holz-moebelbau", xp: 25 }, { bereich: "mond", xp: 99 }, { bereich: "garten", xp: 9999 }, { bereich: "holz", xp: -3 }], lohn: ["Gemüse", ""], bestaetigtVon: "boese" })!
    expect(q.belohnung).toEqual([{ bereich: "holz-moebelbau", xp: 25 }, { bereich: "garten", xp: 500 }])
    expect(q.lohn).toEqual(["Gemüse"])
    expect(q.bestaetigtVon).toBe("gastgeber")
    expect(questAus("x", { beschreibung: "ohne Titel" })).toBeNull()
    expect(teilnahmeAus("t", { quest: "q1" })).toBeNull()
  })
  it("ein Bereich kennt seine Oberbereiche", () => {
    expect(bereichsKette(SPIELPAKET_MACHER, "holz-moebelbau")).toEqual(["holz-moebelbau", "holz"])
    expect(bereichsKette(SPIELPAKET_MACHER, "unbekannt")).toEqual([])
  })
})

describe("Spielstand", () => {
  const quests = [
    questAus("q1", { title: "Hochbeet", belohnung: [{ bereich: "holz-moebelbau", xp: 25 }, { bereich: "garten-gemuese", xp: 10 }] })!,
    questAus("q2", { title: "Workshop leiten", belohnung: [{ bereich: "zusammenarbeit-lehren", xp: 50 }] })!,
  ]
  const teilnahmen = [
    teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet" })!,
    teilnahmeAus("t2", { quest: "q2", person: "mira", stand: "gemeldet" })!,
    teilnahmeAus("t3", { quest: "q1", person: "jan", stand: "gemeldet" })!,
  ]
  const signiert = (subjectId: string, issuerId = "gastgeber"): Bestaetigung => ({ subjectId, issuerId, trustLevel: "signed-attested" })

  it("nur bestätigte Teilnahmen zählen, in Bereich, Oberbereich, gesamt und Attribut", () => {
    const s = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [signiert("t1")] })
    expect(s.gesamt.xp).toBe(35)
    expect(s.bereiche["holz-moebelbau"].xp).toBe(25)
    expect(s.bereiche.holz.xp).toBe(25)
    expect(s.bereiche.garten.xp).toBe(10)
    expect(s.attribute.find((a) => a.id === "handwerk")!.stand.xp).toBe(25)
    expect(s.wartend).toBe(1)
    expect(s.quests.map((q) => q.stand)).toEqual(["bestaetigt", "gemeldet"])
  })

  it("niemand bestätigt sich selbst; Demo zählt nur in der Beispielwelt; attests über Relation", () => {
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [signiert("t1", "mira")] }).gesamt.xp).toBe(0)
    const demo: Bestaetigung = { subjectId: "t2", issuerId: "x", trustLevel: "demo" }
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [demo] }).gesamt.xp).toBe(0)
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [demo], beispielwelt: true }).gesamt.xp).toBe(50)
    expect(bezeugt({ subjectId: "mira", issuerId: "x", trustLevel: "signed-attested", relations: [{ predicate: "attests", target: "t1" }] }, teilnahmen[0])).toBe(true)
  })

  it("eine Quest zählt einmal, auch bei doppelter Teilnahme", () => {
    const doppelt = [...teilnahmen, teilnahmeAus("t4", { quest: "q1", person: "mira", stand: "gemeldet" })!]
    expect(spielstand({ person: "mira", quests, teilnahmen: doppelt, bestaetigungen: [signiert("t1"), signiert("t4")] }).gesamt.xp).toBe(35)
  })
})
