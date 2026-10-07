/** Die Spielwelt (DEFINITION 14.14): Formen, Plätze, Wörter, Anordnung, Kaskade, Gefährten, Stimme. */
import { describe, expect, it } from "vitest"
import {
  gefaehrten, kaskade, kaskadeSeit, STUFEN_GRENZEN, stimme, stufenwort, WELT_ATTRIBUTE, WELT_RADIUS, weltAnordnung, weltAttribut, weltZurueck,
} from "../src/spiel-welt"
import { taetigkeitAus } from "../src/taetigkeiten"
import { LEBENS_ATTRIBUTE, questAus, SPIELPAKET_MACHER, spielstand, stufeAus, teilnahmeAus, type Bestaetigung, type Spielpaket } from "../src/spiel"

describe("Formen, Plätze, Farben, Wörter", () => {
  it("jedes Lebens-Attribut hat genau einen Eintrag, eigene Form und eigenen Platz (Regel 1)", () => {
    expect(WELT_ATTRIBUTE.map((a) => a.id).sort()).toEqual(LEBENS_ATTRIBUTE.map((l) => l.id).sort())
    expect(new Set(WELT_ATTRIBUTE.map((a) => a.form)).size).toBe(6)
    expect(new Set(WELT_ATTRIBUTE.map((a) => a.winkel)).size).toBe(6)
    for (const a of WELT_ATTRIBUTE) {
      expect(a.worte).toHaveLength(STUFEN_GRENZEN.length)
      expect(a.farbe.tag).toMatch(/^#[0-9A-F]{6}$/i)
      expect(a.farbe.nacht).toMatch(/^#[0-9A-F]{6}$/i)
    }
  })

  it("die inneren stehen oben, die äußeren unten", () => {
    const oben = (w: number) => w >= 270 || w <= 90
    for (const id of ["seele", "bewusstsein", "geist"]) expect(oben(weltAttribut(id).winkel)).toBe(true)
    for (const id of ["koerper", "soziales", "gemeinschaft"]) expect(oben(weltAttribut(id).winkel)).toBe(false)
  })

  it("das Stufenwort folgt den Grenzen, ab 35 bleibt es", () => {
    expect(stufenwort("gemeinschaft", 1)).toBe("dabei")
    expect(stufenwort("gemeinschaft", 4)).toBe("dabei")
    expect(stufenwort("gemeinschaft", 5)).toBe("mitwirkend")
    expect(stufenwort("gemeinschaft", 11)).toBe("tragend")
    expect(stufenwort("gemeinschaft", 34)).toBe("verbindend")
    expect(stufenwort("gemeinschaft", 35)).toBe("wegbereitend")
    expect(stufenwort("gemeinschaft", 900)).toBe("wegbereitend")
    expect(stufenwort("geist", 10)).toBe("wach")
  })

  it("Unbekanntes erscheint mit neutraler Form und seinem Namen (Regel 4)", () => {
    expect(weltAttribut("mut", "Mut")).toMatchObject({ id: "mut", name: "Mut", form: "neutral" })
    expect(stufenwort("mut", 10)).toBe("")
  })
})

describe("Anordnung, zwei Ebenen", () => {
  const paket: Spielpaket = {
    id: "p", name: "P", attribute: [],
    bereiche: [
      { id: "holz", name: "Holz" },
      { id: "moebel", name: "Möbelbau", eltern: "holz" },
      { id: "hocker", name: "Hocker", eltern: "moebel" },
      { id: "schnitzen", name: "Schnitzen", eltern: "holz" },
      { id: "metall", name: "Metall" },
      { id: "schweissen", name: "Schweißen", eltern: "metall" },
      { id: "garten", name: "Garten" },
      { id: "waise", name: "Waise", eltern: "gibtsnicht" },
    ],
  }
  const xp = { holz: stufeAus(900), moebel: stufeAus(600), hocker: stufeAus(600), schnitzen: stufeAus(300), garten: stufeAus(100) }

  it("um das Ich: jede Wurzel auf der ersten Ebene, Kinder nur unter Gelebtem (Regel 3)", () => {
    const a = weltAnordnung(paket, xp)
    expect(a.mitte).toBeNull()
    const erste = a.knoten.filter((k) => k.ebene === 1)
    expect(erste.map((k) => [k.id, k.zustand])).toEqual([["holz", "gelebt"], ["metall", "silhouette"], ["garten", "gelebt"], ["waise", "silhouette"]])
    const zweite = a.knoten.filter((k) => k.ebene === 2)
    // Schweißen liegt unter dem ungelebten Metall im Nebel; Hocker ist die dritte Ebene.
    expect(zweite.map((k) => k.id)).toEqual(["moebel", "schnitzen"])
    expect(a.knoten.every((k) => k.radius === (k.ebene === 1 ? WELT_RADIUS.ebene1 : WELT_RADIUS.ebene2))).toBe(true)
    expect(a.knoten.find((k) => k.id === "holz")?.tiefer).toBe(true)
  })

  it("die Abschnitte teilen den Kreis, Kinder liegen im Abschnitt ihres Elternteils", () => {
    const a = weltAnordnung(paket, xp)
    const holz = a.knoten.find((k) => k.id === "holz")!
    for (const k of a.knoten.filter((x) => x.eltern === "holz")) expect(Math.abs(k.winkel - holz.winkel)).toBeLessThan(90)
    expect(a.knoten.every((k) => k.winkel >= 0 && k.winkel < 360)).toBe(true)
  })

  it("Tiefergehen rückt einen Bereich in die Mitte, zurück führt zum Elternteil", () => {
    const a = weltAnordnung(paket, xp, "holz")
    expect(a.mitte).toMatchObject({ id: "holz", name: "Holz" })
    expect(a.knoten.filter((k) => k.ebene === 1).map((k) => k.id)).toEqual(["moebel", "schnitzen"])
    expect(a.knoten.filter((k) => k.ebene === 2).map((k) => k.id)).toEqual(["hocker"])
    expect(weltZurueck(paket, "moebel")).toBe("holz")
    expect(weltZurueck(paket, "holz")).toBeNull()
    // Ein unbekannter Fokus zeigt das Ich.
    expect(weltAnordnung(paket, xp, "gibtsnicht").mitte).toBeNull()
  })
})

describe("Kaskade, Gefährten, Stimme", () => {
  const quests = [
    questAus("q1", { title: "Hochbeet für die Grundschule", taetigkeit: "hochbeet-bauen@1", stunden: 4 })!,
    questAus("q2", { title: "Löten im Repair-Café", taetigkeit: "loeten@1", stunden: 2 })!,
  ]
  const teilnahmen = [
    teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "traegt" })!,
    teilnahmeAus("t2", { quest: "q2", person: "mira", stand: "gemeldet", rolle: "mit-anderen" })!,
  ]
  const b = (subjectId: string, issuerId: string): Bestaetigung => ({ subjectId, issuerId, trustLevel: "signed-attested" })
  const bestaetigungen = [b("t1", "anna"), b("t1", "jonas"), b("t2", "anna"), b("t2", "mira")]
  const eingabe = { person: "mira", quests, teilnahmen, bestaetigungen }

  it("die Kaskade ist der Unterschied zweier Spielstände, von unten nach oben (Regel 2)", () => {
    const vorher = spielstand({ ...eingabe, teilnahmen: [teilnahmen[1]] })
    const nachher = spielstand(eingabe)
    const k = kaskade(SPIELPAKET_MACHER, vorher, nachher)
    const plusLeben = k.leben.reduce((s, x) => s + x.plus, 0)
    expect(plusLeben).toBe(k.gesamt.plus)
    expect(k.gesamt.plus).toBe(nachher.quests.find((q) => q.quest.id === "q1")!.wertung!.xp)
    // Der tiefste Bereich zuerst, jeder Schritt passt zu stufeAus.
    for (let i = 1; i < k.bereiche.length; i++) expect(k.bereiche[i - 1].tiefe).toBeGreaterThanOrEqual(k.bereiche[i].tiefe)
    for (const s of [...k.bereiche, ...k.leben]) expect(s.nachher).toEqual(stufeAus(s.vorher.xp + s.plus))
  })

  it("kaskadeSeit zeigt nur, was neu ist, und nichts, wenn alles gesehen ist", () => {
    const k = kaskadeSeit(eingabe, new Set(["q2"]))!
    expect(k.neu.map((q) => q.quest.id)).toEqual(["q1"])
    expect(k.kaskade.gesamt.plus).toBe(k.neu[0].wertung!.xp)
    expect(kaskadeSeit(eingabe, new Set(["q1", "q2"]))).toBeNull()
  })

  it("zwei bestätigte Teilnahmen an derselben Quest erscheinen einmal, wie sie zählen (Kimi, 07.10.2026)", () => {
    const doppelt = { ...eingabe, teilnahmen: [...teilnahmen, teilnahmeAus("t1b", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "allein" })!], bestaetigungen: [...bestaetigungen, b("t1b", "jonas")] }
    const k = kaskadeSeit(doppelt, new Set(["q2"]))!
    expect(k.neu.map((q) => q.teilnahme.id)).toEqual(["t1"])
    expect(k.kaskade.gesamt.plus).toBe(k.neu[0].wertung!.xp)
  })

  it("Gefährten: wer bestätigt hat, die meisten gemeinsamen Taten zuerst, nie man selbst", () => {
    expect(gefaehrten(eingabe)).toEqual([
      // Anna: Hochbeet (Holz und Garten je halb) und Löten (Elektro ganz): Elektro trägt am meisten.
      { id: "anna", taten: 2, zuletzt: "Löten im Repair-Café", bereich: "elektro" },
      { id: "jonas", taten: 1, zuletzt: "Hochbeet für die Grundschule", bereich: "holz" },
    ])
  })

  it("die Zeit ordnet, nicht die Reihenfolge der Records (Kimi, 07.10.2026)", () => {
    const mitZeit = [
      { ...teilnahmen[0], zeit: "2026-10-07T10:00:00Z" },
      { ...teilnahmen[1], zeit: "2026-10-01T10:00:00Z" },
    ]
    const s = spielstand({ ...eingabe, teilnahmen: mitZeit })
    expect(s.quests.map((q) => q.quest.id)).toEqual(["q2", "q1"])
    expect(gefaehrten({ ...eingabe, teilnahmen: mitZeit })[0]).toMatchObject({ id: "anna", taten: 2, zuletzt: "Hochbeet für die Grundschule" })
  })

  it("ein Bereich, den das Paket nicht kennt, gewinnt nie den Platz eines Gefährten (Prüfung vom 07.10.2026)", () => {
    const eigen = { ...taetigkeitAus("hochbeet-bauen@1")!, id: "eigen", bereiche: { macher: { unbekannt: 1, holz: 0.2 } } }
    const q = questAus("qe", { title: "Eigenes", taetigkeit: "eigen@1", stunden: 2 })!
    const t = teilnahmeAus("te", { quest: "qe", person: "mira", stand: "gemeldet", rolle: "allein" })!
    const g = gefaehrten({ person: "mira", quests: [q], teilnahmen: [t], bestaetigungen: [b("te", "anna")], eigene: [eigen] })
    expect(g[0].bereich).toBe("holz")
    // Ohne Stunden keine Wertung, also auch kein Bereich; die Tat zählt trotzdem als gemeinsame.
    const ohne = questAus("qo", { title: "Ohne Stunden", taetigkeit: "hochbeet-bauen@1" })!
    const to = teilnahmeAus("to", { quest: "qo", person: "mira", stand: "gemeldet", rolle: "allein" })!
    expect(gefaehrten({ person: "mira", quests: [ohne], teilnahmen: [to], bestaetigungen: [b("to", "anna")] })[0]).toMatchObject({ taten: 1, bereich: null })
  })

  it("die Stimme nennt das stärkste Attribut und die jüngsten Taten", () => {
    const s = spielstand(eingabe)
    expect(stimme(s)).toMatch(/wächst gerade am stärksten: Löten im Repair-Café, Hochbeet für die Grundschule\.$/)
    expect(stimme(spielstand({ ...eingabe, bestaetigungen: [] }))).toBe("")
  })
})
