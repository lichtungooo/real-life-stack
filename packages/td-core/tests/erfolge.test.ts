/** Die Erfolge des Real Life Game (DEFINITION 14.9): gerechnet, nie gespeichert; der Space ergänzt, er überschattet nie. */
import { describe, expect, it } from "vitest"
import { ERFOLGE, ERFOLGS_ARTEN, erfolge, erfolgeAusSpace, erfolgeKatalogPruefen, erfolgSchluessel, type Erfolg } from "../src/erfolge"
import { questAus, questLog, spielstand, teilnahmeAus, type Bestaetigung, type Quest, type Teilnahme } from "../src/spiel"

/** Ein Spielstand aus `n` Quests je Eintrag: eine Tätigkeit, eine Rolle, bestätigt oder nur gemeldet. */
function stand(eintraege: { taetigkeit: string; rolle: string; n: number; stunden?: number; bestaetigt?: boolean }[]) {
  const quests: Quest[] = []
  const teilnahmen: Teilnahme[] = []
  const bestaetigungen: Bestaetigung[] = []
  let i = 0
  for (const e of eintraege) {
    for (let k = 0; k < e.n; k++, i++) {
      quests.push(questAus(`q${i}`, { title: `Quest ${i}`, taetigkeit: e.taetigkeit, stunden: e.stunden ?? 1 })!)
      teilnahmen.push(teilnahmeAus(`t${i}`, { quest: `q${i}`, person: "mira", stand: "gemeldet", rolle: e.rolle })!)
      if (e.bestaetigt !== false) bestaetigungen.push({ subjectId: `t${i}`, issuerId: "jan", trustLevel: "signed-attested" })
    }
  }
  return spielstand({ person: "mira", quests, teilnahmen, bestaetigungen })
}
const je = (s: ReturnType<typeof stand>, eigene: readonly Erfolg[] = []) =>
  Object.fromEntries(erfolge(s, eigene).map((e) => [e.erfolg.id, e]))

describe("Katalog (14.9)", () => {
  it("die erste Fassung: sieben Erfolge, jeder Schlüssel einmal, jede Art bekannt", () => {
    expect(ERFOLGE.map(erfolgSchluessel)).toEqual([
      "erste-quest@1", "zehn-quests@1", "gemeinsam@1", "gastgeber@1", "stufe-5@1", "stufe-10@1", "bogenschuetze@1",
    ])
    expect(erfolgeKatalogPruefen(ERFOLGE)).toEqual([])
    expect(erfolgeKatalogPruefen([...ERFOLGE, ERFOLGE[0], { ...ERFOLGE[1], id: "x", bedingung: { art: "glueck" } }])).toEqual([
      "erste-quest@1 steht doppelt", "x@1: Art glueck unbekannt",
    ])
    expect(ERFOLGS_ARTEN).toEqual(["quests", "taetigkeit", "rolle", "lebens-stufe", "lebens-attribut", "bereich", "reihe"])
  })
})

describe("Erfolge aus dem Spielstand (14.9, Regel 2)", () => {
  it("ohne Quest ist nichts erreicht, jeder Weg steht am Anfang", () => {
    const leer = stand([])
    expect(erfolge(leer).every((x) => !x.erreicht && !x.unbekannt)).toBe(true)
    expect(je(leer)["zehn-quests"]).toMatchObject({ ist: 0, soll: 10 })
    expect(je(leer)["stufe-5"]).toMatchObject({ ist: 1, soll: 5 })
  })

  it("Anzahl der Quests, Tätigkeit und Rolle", () => {
    const e = je(stand([
      { taetigkeit: "bogenschiessen@1", rolle: "mit-anderen", n: 3 },
      { taetigkeit: "qigong@1", rolle: "traegt", n: 1 },
    ]))
    expect(e["erste-quest"].erreicht).toBe(true)
    expect(e["zehn-quests"]).toMatchObject({ erreicht: false, ist: 4, soll: 10 })
    expect(e.gemeinsam).toMatchObject({ erreicht: false, ist: 3, soll: 5 })
    expect(e.gastgeber.erreicht).toBe(true)
    expect(e.bogenschuetze).toMatchObject({ erreicht: false, ist: 3, soll: 10 })
  })

  it("zwölf Mal Bogenschießen ergibt Bogenschütze und Zehn Taten; der Weg bleibt beim Soll stehen", () => {
    const e = je(stand([{ taetigkeit: "bogenschiessen@1", rolle: "allein", n: 12 }]))
    expect(e.bogenschuetze).toMatchObject({ erreicht: true, ist: 10, soll: 10 })
    expect(e["zehn-quests"].erreicht).toBe(true)
  })

  it("Stufe im Leben aus den XP", () => {
    // Hochbeet allein an einem Tag: höchstens 8 h, also 400 XP; drei ergeben 1200 XP, Stufe 5 reicht von 919 bis 1313.
    const zwei = stand([{ taetigkeit: "hochbeet-bauen@1", rolle: "allein", n: 3, stunden: 12 }])
    expect(zwei.leben.gesamt.stufe).toBe(5)
    expect(je(zwei)["stufe-5"]).toMatchObject({ erreicht: true, ist: 5, soll: 5 })
    expect(je(zwei)["stufe-10"]).toMatchObject({ erreicht: false, ist: 5, soll: 10 })
  })

  it("nur bestätigte Quests zählen; gemeldete bringen keinen Erfolg", () => {
    const e = je(stand([{ taetigkeit: "qigong@1", rolle: "allein", n: 3, bestaetigt: false }]))
    expect(e["erste-quest"]).toMatchObject({ erreicht: false, ist: 0 })
  })

  it("eine Quest ohne Tätigkeit zählt nicht, wie bei den XP", () => {
    const quests = [questAus("q", { title: "frei", stunden: 2 })!]
    const teilnahmen = [teilnahmeAus("t", { quest: "q", person: "mira", stand: "gemeldet", rolle: "allein" })!]
    const s = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [{ subjectId: "t", issuerId: "jan", trustLevel: "signed-attested" }] })
    expect(je(s)["erste-quest"].erreicht).toBe(false)
  })

  it("Reihenfolge: erst erreicht, dann offen, je wie im Katalog (Regel 4); das Quest-Log trägt sie", () => {
    const s = stand([{ taetigkeit: "qigong@1", rolle: "traegt", n: 1 }])
    expect(erfolge(s).map((e) => e.erfolg.id)).toEqual([
      "erste-quest", "gastgeber", "zehn-quests", "gemeinsam", "stufe-5", "stufe-10", "bogenschuetze",
    ])
    expect(questLog(s).erfolge).toEqual(erfolge(s))
  })
})

describe("Eigene Erfolge des Space (14.9, Regeln 1 und 3)", () => {
  const roh = [
    { id: "garten-5", version: 1, name: "Gärtnerin", beschreibung: "Stufe 5 im Garten.", symbol: "garden", bedingung: { art: "bereich", bereich: "garten", stufe: 5 } },
    { id: "stille", version: 1, name: "Stille", bedingung: { art: "lebens-attribut", attribut: "bewusstsein", stufe: 2 } },
    { id: "zauber", version: 1, name: "Zauber", bedingung: { art: "zauberei", anzahl: 1 } },
    { id: "irgendwo", version: 1, name: "Irgendwo", bedingung: { art: "bereich", bereich: "mond", stufe: 1 } },
    { id: "erste-quest", version: 2, name: "Überschatten", bedingung: { art: "quests", anzahl: 1 } },
    { id: "ohne-bedingung", version: 1, name: "Leer" },
    { id: "garten-5", version: 1, name: "doppelt", bedingung: { art: "quests", anzahl: 1 } },
  ]

  it("ergänzt additiv; ein Schlüssel des Kerns und Unvollständiges werden abgewiesen und benannt", () => {
    const { eigene, abgewiesen } = erfolgeAusSpace(roh)
    expect(eigene.map((e) => e.id)).toEqual(["garten-5", "stille", "zauber", "irgendwo"])
    expect(abgewiesen).toEqual([
      "erste-quest: die Kennung gehört dem Kern",
      "ohne-bedingung: Kennung, Version, Name und Bedingung fehlen oder tragen nicht",
      "garten-5@1: steht doppelt",
    ])
    expect(eigene[1]).toMatchObject({ beschreibung: "", symbol: "🏅" })
    expect(erfolgeAusSpace(null)).toEqual({ eigene: [], abgewiesen: [] })
  })

  it("Unbekanntes bleibt sichtbar und wird nie erreicht", () => {
    const { eigene } = erfolgeAusSpace(roh)
    const e = je(stand([{ taetigkeit: "hochbeet-bauen@1", rolle: "allein", n: 2, stunden: 12 }]), eigene)
    expect(e.zauber).toMatchObject({ erreicht: false, unbekannt: true, ist: 0, soll: 0 })
    expect(e.irgendwo).toMatchObject({ erreicht: false, unbekannt: true })
    expect(e["garten-5"]).toMatchObject({ unbekannt: false, soll: 5 })
    expect(e.stille.unbekannt).toBe(false)
    expect(erfolge(stand([]), eigene)).toHaveLength(ERFOLGE.length + 4)
  })

  it("ein Erfolg mit Kern-Schlüssel, der am Lesen vorbeikommt, überschattet trotzdem nicht", () => {
    const fremd: Erfolg = { ...ERFOLGE[0], version: 9, name: "Fremd" }
    expect(erfolge(stand([]), [fremd]).filter((e) => e.erfolg.id === "erste-quest").map((e) => e.erfolg.name)).toEqual(["Erster Schritt"])
  })
})
