/** Das Real Life Game (DEFINITION Teil 14): Kurve, Wertung, Quest, Spielstand nur aus bestätigten Teilnahmen. */
import { describe, expect, it } from "vitest"
import {
  LEBENS_ATTRIBUTE, SPIELPAKET_MACHER, beispielBestaetigungAus, bereichsKette, bereichsXp, bezeugt, darfBeispielBestaetigen,
  darfBestaetigen, darfMelden, groesseAus, koerperKlasse, paketPruefen, questAus, questLog, rechenweg, spielstand, stufeAus, stufeVon,
  teilnahmeAus, teilnahmeAusRecord, wertung, wertungFuer, xpFuerStufe, type Bestaetigung, type Spielpaket,
} from "../src/spiel"
import { taetigkeitAus } from "../src/taetigkeiten"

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

describe("Quest und Teilnahme (14.6)", () => {
  it("die Quest trägt Tätigkeit, Stunden, Niveau; alte belohnung bleibt in data und zählt nicht", () => {
    const q = questAus("q1", { title: "Hochbeet bauen", taetigkeit: "hochbeet-bauen@1", stunden: 12, tage: 2, niveau: "fortgeschritten", belohnung: [{ bereich: "holz", xp: 9999 }], lohn: ["Gemüse", ""], bestaetigtVon: "boese" })!
    expect(q).toMatchObject({ taetigkeit: "hochbeet-bauen@1", stunden: 12, tage: 2, niveau: "fortgeschritten", lohn: ["Gemüse"], bestaetigtVon: "gastgeber" })
    expect("belohnung" in q).toBe(false)
    const mitBild = questAus("q3", { title: "Mit Bild", media: [{ url: "javascript:alert(1)" }, { url: "https://example.org/beet.jpg" }, "Unsinn"] })!
    expect(mitBild.bilder).toEqual(["https://example.org/beet.jpg"])
    expect(questAus("q2", { title: "Ohne alles" })).toMatchObject({ taetigkeit: null, stunden: null, tage: null, niveau: "einsteiger" })
    expect(questAus("x", { beschreibung: "ohne Titel" })).toBeNull()
  })

  it("die Teilnahme trägt ihre Rolle, Unbekanntes wird null", () => {
    expect(teilnahmeAus("t", { quest: "q1", person: "mira", rolle: "traegt" })!.rolle).toBe("traegt")
    expect(teilnahmeAus("t", { quest: "q1", person: "mira", rolle: "chef" })!.rolle).toBeNull()
    expect(teilnahmeAus("t", { quest: "q1" })).toBeNull()
  })

  it("ein Bereich kennt seine Oberbereiche", () => {
    expect(bereichsKette(SPIELPAKET_MACHER, "holz-moebelbau")).toEqual(["holz-moebelbau", "holz"])
    expect(bereichsKette(SPIELPAKET_MACHER, "unbekannt")).toEqual([])
  })
})

describe("Wertung aus der Tätigkeit (14.6)", () => {
  const t = (ref: string) => taetigkeitAus(ref)!
  const ein = (stunden: number, tage = 1) => ({ stunden, tage, niveau: "einsteiger" as const })

  it("die fünf Beispiele der Recherche", () => {
    expect(wertungFuer(t("bogenschiessen@1"), ein(2), "mit-anderen").xp).toBe(100)
    expect(wertungFuer(t("hochbeet-bauen@1"), ein(12, 2), "allein").xp).toBe(600)
    expect(wertungFuer(t("loeten@1"), ein(1), "traegt").xp).toBe(50)
    expect(wertungFuer(t("loeten@1"), ein(1), "mit-anderen").xp).toBe(30)
    expect(wertungFuer(t("schmieden@1"), ein(21, 3), "mit-anderen").xp).toBe(1260)
    expect(wertungFuer(t("qigong@1"), ein(1), "mit-anderen").xp).toBe(60)
  })

  it("Geist höchstens 3, wer trägt, mindestens 2", () => {
    expect(wertungFuer(t("hochbeet-bauen@1"), { stunden: 1, tage: 1, niveau: "meister" }, "allein").punkte).toBe(6)
    expect(wertungFuer(t("bogenschiessen@1"), ein(1), "traegt").punkte).toBe(2 + 2 + 2 + 1)
  })

  it("Bereichs-XP nach größtem Rest, Summe bleibt", () => {
    expect(bereichsXp(600, { holz: 0.5, garten: 0.5 })).toEqual({ holz: 300, garten: 300 })
    expect(bereichsXp(25, { holz: 0.5, garten: 0.5 })).toEqual({ holz: 13, garten: 12 })
    expect(bereichsXp(55, { metall: 0.7, holz: 0.3 })).toEqual({ metall: 39, holz: 16 })
    expect(bereichsXp(100, {})).toEqual({})
  })
})

describe("Teilnahme als Record attends (14.7)", () => {
  const record = (fields: Record<string, unknown>, predicate = "attends") =>
    ({ id: "r1", predicate, from: "global:mira", to: "item:q1", fields, createdBy: "mira", createdAt: "2026-10-04T10:00:00Z" })

  it("liest Person, Quest, Stand und Rolle; fremde Prädikate sind keine Teilnahme", () => {
    expect(teilnahmeAusRecord(record({ stand: "gemeldet", rolle: "traegt" }))).toEqual({ id: "r1", quest: "q1", person: "mira", stand: "gemeldet", rolle: "traegt", zeit: "2026-10-04T10:00:00Z" })
    // Die Zeit des Records trägt sich in die Teilnahme (Kimi, 07.10.2026).
    expect(teilnahmeAusRecord({ ...record({}), createdAt: "2026-10-07T08:00:00Z" })?.zeit).toBe("2026-10-07T08:00:00Z")
    expect(teilnahmeAusRecord(record({})).stand).toBe("beobachtet")
    expect(teilnahmeAusRecord(record({ stand: "gemeldet" }, "invited"))).toBeNull()
    expect(teilnahmeAusRecord({ ...record({}), to: "global:jan" })).toBeNull()
  })

  it("die Beispiel-Bestätigung kommt von der Beispielwelt und zählt nur dort", () => {
    const b = beispielBestaetigungAus(record({ stand: "gemeldet", demoBestaetigung: "2026-10-04" }))!
    expect(b).toEqual({ subjectId: "r1", issuerId: "beispielwelt", trustLevel: "demo" })
    expect(beispielBestaetigungAus(record({ stand: "gemeldet" }))).toBeNull()
  })

  it("wer melden, wer bestätigen darf", () => {
    const t = (stand: string, person = "mira") => teilnahmeAus("r1", { quest: "q1", person, stand })!
    const q = questAus("q1", { title: "Bogen" }, "gastgeber")!
    expect(darfMelden(t("angenommen"), "mira")).toBe(true)
    expect(darfMelden(t("beobachtet"), "mira")).toBe(false)
    expect(darfMelden(t("angenommen"), "jan")).toBe(false)
    expect(darfBestaetigen(q, t("gemeldet"), "gastgeber", false)).toBe(true)
    expect(darfBestaetigen(q, t("gemeldet"), "gastgeber", true)).toBe(false)
    expect(darfBestaetigen(q, t("gemeldet"), "jan", false)).toBe(false)
    expect(darfBestaetigen(q, t("gemeldet", "gastgeber"), "gastgeber", false)).toBe(false)
    expect(darfBestaetigen(q, t("angenommen"), "gastgeber", false)).toBe(false)
    expect(darfBeispielBestaetigen(t("gemeldet"), true, false)).toBe(true)
    expect(darfBeispielBestaetigen(t("gemeldet"), false, false)).toBe(false)
  })

  it("der Rechenweg in einer Zeile", () => {
    const w = wertungFuer(taetigkeitAus("bogenschiessen@1")!, { stunden: 2, tage: 1, niveau: "einsteiger" }, "mit-anderen")
    expect(rechenweg(w)).toBe("2 h × (Körper 2 + Geist 1 + Sozial 1 + Innen 1) = 10 Punkte → 100 XP")
  })

  it("Beobachten bringt keine XP und wartet nicht", () => {
    const q = questAus("q1", { title: "Bogen", taetigkeit: "bogenschiessen@1", stunden: 2 })!
    const t = teilnahmeAus("r1", { quest: "q1", person: "mira", stand: "beobachtet" })!
    const s = spielstand({ person: "mira", quests: [q], teilnahmen: [t], bestaetigungen: [] })
    expect(s.wartend).toBe(0)
    expect(s.quests[0].stand).toBe("beobachtet")
    expect(s.leben.gesamt.xp).toBe(0)
  })
})

describe("Quest-Log (14.8)", () => {
  it("offen und abgeschlossen aus dem Spielstand, Erfolge aus dem Katalog (14.9)", () => {
    const quests = ["q1", "q2", "q3"].map((id) => questAus(id, { title: id, taetigkeit: "qigong@1", stunden: 1 })!)
    const teilnahmen = [
      teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "beobachtet" })!,
      teilnahmeAus("t2", { quest: "q2", person: "mira", stand: "gemeldet", rolle: "mit-anderen" })!,
      teilnahmeAus("t3", { quest: "q3", person: "mira", stand: "gemeldet", rolle: "allein" })!,
    ]
    const s = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [{ subjectId: "t3", issuerId: "jan", trustLevel: "signed-attested" }] })
    const log = questLog(s)
    expect(log.offen.map((e) => e.quest.id)).toEqual(["q1", "q2"])
    expect(log.abgeschlossen.map((e) => e.quest.id)).toEqual(["q3"])
    expect(log.erfolge.filter((e) => e.erreicht).map((e) => e.erfolg.id)).toEqual(["erste-quest"])
  })
})

describe("Spielstand (14.6)", () => {
  const quests = [
    questAus("q1", { title: "Hochbeet", taetigkeit: "hochbeet-bauen@1", stunden: 12, tage: 2 })!,
    questAus("q2", { title: "Bogen in Hamburg", taetigkeit: "bogenschiessen@1", stunden: 2, ort: "Hamburg" })!,
    questAus("q3", { title: "Bogen in München", taetigkeit: "bogenschiessen@1", stunden: 2, ort: "München" })!,
    questAus("q4", { title: "Ohne Tätigkeit", stunden: 3, belohnung: [{ bereich: "holz", xp: 500 }] })!,
    questAus("q5", { title: "Löten zeigen", taetigkeit: "loeten@1", stunden: 1 })!,
  ]
  const teilnahmen = [
    teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "allein" })!,
    teilnahmeAus("t2", { quest: "q2", person: "mira", stand: "gemeldet", rolle: "mit-anderen" })!,
    teilnahmeAus("t3", { quest: "q3", person: "jan", stand: "gemeldet", rolle: "mit-anderen" })!,
    teilnahmeAus("t4", { quest: "q4", person: "mira", stand: "gemeldet", rolle: "allein" })!,
    teilnahmeAus("t5", { quest: "q5", person: "mira", stand: "gemeldet" })!,
  ]
  const signiert = (subjectId: string, issuerId = "gastgeber"): Bestaetigung => ({ subjectId, issuerId, trustLevel: "signed-attested" })
  const alle = ["t1", "t2", "t3", "t4", "t5"].map((id) => signiert(id))

  it("Hamburg und München bringen dieselben XP", () => {
    const mira = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: alle })
    const jan = spielstand({ person: "jan", quests, teilnahmen, bestaetigungen: alle })
    const hamburg = mira.quests.find((e) => e.quest.id === "q2")!.wertung!
    const muenchen = jan.quests.find((e) => e.quest.id === "q3")!.wertung!
    expect(hamburg).toEqual(muenchen)
    expect(jan.leben.gesamt.xp).toBe(100)
  })

  it("das Universum zählt seine Bereiche, das Leben zählt alles", () => {
    const s = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: alle })
    expect(s.bereiche.holz.xp).toBe(300)
    expect(s.bereiche.garten.xp).toBe(300)
    expect(s.bereiche.elektro.xp).toBe(20)
    expect(s.gesamt.xp).toBe(620)
    expect(s.attribute.find((a) => a.id === "handwerk")!.stand.xp).toBe(320)
    expect(s.leben.gesamt.xp).toBe(600 + 100 + 20)
    const leben = Object.fromEntries(s.leben.attribute.map((a) => [a.id, a.stand.xp]))
    expect(leben).toEqual({ seele: 0, geist: 240 + 20 + 10, bewusstsein: 20, koerper: 360 + 40 + 10, soziales: 20, gemeinschaft: 0 })
  })

  it("Unbekanntes bleibt sichtbar: Tätigkeit fehlt, Rolle fehlt", () => {
    const s = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: alle })
    const ohne = s.quests.find((e) => e.quest.id === "q4")!
    expect(ohne.wertung).toBeNull()
    expect(ohne.hinweise).toEqual(["taetigkeit-fehlt"])
    const ohneRolle = s.quests.find((e) => e.quest.id === "q5")!
    expect(ohneRolle.hinweise).toEqual(["rolle-fehlt"])
    expect(ohneRolle.wertung!.xp).toBe(20)
  })

  it("nur bestätigte Teilnahmen zählen; niemand bestätigt sich selbst; Demo nur in der Beispielwelt", () => {
    const nurEine = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [signiert("t2")] })
    expect(nurEine.leben.gesamt.xp).toBe(100)
    expect(nurEine.wartend).toBe(3)
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [signiert("t2", "mira")] }).leben.gesamt.xp).toBe(0)
    const demo: Bestaetigung = { subjectId: "t2", issuerId: "x", trustLevel: "demo" }
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [demo] }).leben.gesamt.xp).toBe(0)
    expect(spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [demo], beispielwelt: true }).leben.gesamt.xp).toBe(100)
    expect(bezeugt({ subjectId: "mira", issuerId: "x", trustLevel: "signed-attested", relations: [{ predicate: "attests", target: "t1" }] }, teilnahmen[0])).toBe(true)
  })

  it("eine Quest zählt einmal, auch bei doppelter Teilnahme", () => {
    const doppelt = [...teilnahmen, teilnahmeAus("t6", { quest: "q2", person: "mira", stand: "gemeldet", rolle: "mit-anderen" })!]
    const s = spielstand({ person: "mira", quests, teilnahmen: doppelt, bestaetigungen: [signiert("t2"), signiert("t6")] })
    expect(s.leben.gesamt.xp).toBe(100)
  })

  it("eine eigene Tätigkeit des Space zählt wie eine des Kerns", () => {
    const eigene = [{ id: "kraeuterwanderung", version: 1, name: "Kräuterwanderung", aliase: [], compendium: "17080", met: 3.5, geistZusatz: 0 as const, innen: 1 as const, innenZiel: "bewusstsein" as const, bereiche: { macher: { garten: 1 } } }]
    const q = questAus("k1", { title: "Kräuter", taetigkeit: "kraeuterwanderung@1", stunden: 2 })!
    const tn = teilnahmeAus("k", { quest: "k1", person: "mira", stand: "gemeldet", rolle: "mit-anderen" })!
    const s = spielstand({ person: "mira", quests: [q], teilnahmen: [tn], bestaetigungen: [signiert("k")], eigene })
    expect(s.bereiche.garten.xp).toBe(100)
  })
})
