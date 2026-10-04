/** Folgequests und Reihen (DEFINITION 14.10): gelesen aus den Verweisen, nie gespeichert. */
import { describe, expect, it } from "vitest"
import { erfolge } from "../src/erfolge"
import { darfAnnehmen, reiheFuer, reihen } from "../src/reihen"
import { questAus, questLog, spielstand, teilnahmeAus, type Bestaetigung, type Quest } from "../src/spiel"

const quest = (id: string, extra: Record<string, unknown> = {}, gastgeber: string | null = "gast") =>
  questAus(id, { title: id, taetigkeit: "hochbeet-bauen@1", stunden: 4, ...extra }, gastgeber)!

// Hochbeet: Rahmen, füllen, bepflanzen; Rahmen ist die erste.
const rahmen = quest("rahmen")
const fuellen = quest("fuellen", { nach: "item:rahmen" })
const bepflanzen = quest("bepflanzen", { nach: "fuellen" })
const einzeln = quest("einzeln")

/** Spielstand von Mira: je Quest-Id ihr Stand; „bestaetigt“ heißt gemeldet und bestätigt. */
function mira(quests: Quest[], staende: Record<string, "beobachtet" | "angenommen" | "gemeldet" | "bestaetigt">) {
  const teilnahmen = Object.entries(staende).map(([q, st]) =>
    teilnahmeAus(`t-${q}`, { quest: q, person: "mira", stand: st === "bestaetigt" ? "gemeldet" : st, rolle: "allein" })!)
  const bestaetigungen: Bestaetigung[] = Object.entries(staende).filter(([, st]) => st === "bestaetigt")
    .map(([q]) => ({ subjectId: `t-${q}`, issuerId: "gast", trustLevel: "signed-attested" }))
  return spielstand({ person: "mira", quests, teilnahmen, bestaetigungen })
}

describe("Die Quest trägt nach und abStufe (14.10)", () => {
  it("nach aus Antons item-ref oder blanker Id, abStufe als ganze Stufe über 1", () => {
    expect(fuellen.nach).toBe("rahmen")
    expect(bepflanzen.nach).toBe("fuellen")
    expect(rahmen.nach).toBeNull()
    expect(quest("x", { abStufe: 3 }).abStufe).toBe(3)
    expect(quest("x", { abStufe: 1 }).abStufe).toBeNull()
    expect(quest("x", { abStufe: 2.5 }).abStufe).toBeNull()
    expect(quest("x", { nach: "item:" }).nach).toBeNull()
  })
})

describe("Reihen aus den Verweisen (14.10, Regeln 1 und 5)", () => {
  it("eine Reihe heißt wie ihre erste Quest, jede Quest kennt ihren Platz", () => {
    const b = reihen([bepflanzen, einzeln, fuellen, rahmen])
    expect(b.reihen.map((r) => [r.id, r.name, r.quests.map((q) => q.id)])).toEqual([["rahmen", "rahmen", ["rahmen", "fuellen", "bepflanzen"]]])
    expect(b.platz.fuellen).toMatchObject({ teil: 2, von: 3 })
    expect(b.platz.bepflanzen.teil).toBe(3)
    expect(b.platz.einzeln).toBeUndefined()
  })

  it("eine Verzweigung gehört ganz dazu", () => {
    const giessen = quest("giessen", { nach: "fuellen" })
    const b = reihen([rahmen, fuellen, bepflanzen, giessen])
    expect(b.platz.giessen).toMatchObject({ teil: 3, von: 4 })
  })

  it("fehlt die Quest davor, bleibt die Quest einzeln mit Hinweis", () => {
    const b = reihen([quest("waise", { nach: "weg" })])
    expect(b.hinweise.waise).toBe("davor-fehlt")
    expect(b.reihen).toEqual([])
  })

  it("ein Kreis bildet keine Reihe; die Quests bleiben einzeln mit Hinweis", () => {
    const a = quest("a", { nach: "b" })
    const bb = quest("b", { nach: "a" })
    const c = quest("c", { nach: "a" })
    const b = reihen([a, bb, c])
    expect(b.reihen).toEqual([])
    expect(b.hinweise).toEqual({ a: "kreis", b: "kreis", c: "kreis" })
  })

  it("der Spielstand trägt die Reihen aus allen Quests, auch ohne Teilnahme", () => {
    expect(mira([rahmen, fuellen, bepflanzen], {}).reihen.reihen).toHaveLength(1)
  })
})

describe("Annehmen (14.10, Regel 2)", () => {
  const alle = [rahmen, fuellen, bepflanzen]

  it("die Folgequest erst nach der bestätigten Quest davor, mit Grund", () => {
    expect(darfAnnehmen(fuellen, mira(alle, {}), "mira")).toEqual({ ja: false, grund: "Erst „rahmen“ abschließen." })
    expect(darfAnnehmen(fuellen, mira(alle, { rahmen: "gemeldet" }), "mira").ja).toBe(false)
    expect(darfAnnehmen(fuellen, mira(alle, { rahmen: "bestaetigt" }), "mira")).toEqual({ ja: true })
    expect(darfAnnehmen(rahmen, mira(alle, {}), "mira")).toEqual({ ja: true })
  })

  it("ab einer Stufe im Leben, mit Grund", () => {
    const schwer = quest("schwer", { abStufe: 3 })
    expect(darfAnnehmen(schwer, mira([schwer], {}), "mira")).toEqual({ ja: false, grund: "Ab Stufe 3 im Leben. Du stehst bei Stufe 1." })
    // Hochbeet 4 h allein: 4 × (K 3 + G 2) × 10 = 200 XP, Stufe 2; zweimal 400 XP, Stufe 3 ab 304.
    const zwei = [quest("h1"), quest("h2"), schwer]
    expect(darfAnnehmen(schwer, mira(zwei, { h1: "bestaetigt", h2: "bestaetigt" }), "mira")).toEqual({ ja: true })
  })

  it("wer die Quest angelegt hat, darf immer; fehlt die Quest davor, bleibt sie annehmbar", () => {
    expect(darfAnnehmen(fuellen, mira(alle, {}), "gast")).toEqual({ ja: true })
    const waise = quest("waise", { nach: "weg" })
    expect(darfAnnehmen(waise, mira([waise], {}), "mira")).toEqual({ ja: true })
  })

  it("XP zählen aus der Bestätigung, auch wenn die Quest davor offen ist (Regel 3)", () => {
    expect(mira(alle, { fuellen: "bestaetigt" }).leben.gesamt.xp).toBe(200)
  })
})

describe("Die Reihe in der Quest und im Erfolg (14.10, Regeln 4 und 6)", () => {
  const alle = [rahmen, fuellen, bepflanzen, einzeln]

  it("jeder Teil mit seinem Stand für mich", () => {
    const s = mira(alle, { rahmen: "bestaetigt", fuellen: "angenommen" })
    expect(reiheFuer("fuellen", s)).toEqual({
      name: "rahmen", item: null, teil: 2, von: 3,
      teile: [
        { id: "rahmen", titel: "rahmen", teil: 1, stand: "abgeschlossen", diese: false },
        { id: "fuellen", titel: "fuellen", teil: 2, stand: "dabei", diese: true },
        { id: "bepflanzen", titel: "bepflanzen", teil: 3, stand: "offen", diese: false },
      ],
    })
    expect(reiheFuer("einzeln", s)).toBeNull()
  })

  it("der Erfolg der Reihe erscheint mit dem ersten Schritt hinein und ist erreicht mit allen Teilen", () => {
    const id = (e: ReturnType<typeof erfolge>[number]) => e.erfolg.id
    expect(erfolge(mira(alle, {})).map(id)).not.toContain("reihe-rahmen")
    const beobachtet = erfolge(mira(alle, { bepflanzen: "beobachtet" })).find((e) => id(e) === "reihe-rahmen")!
    expect(beobachtet).toMatchObject({ erreicht: false, ist: 0, soll: 3, unbekannt: false })
    expect(beobachtet.erfolg).toMatchObject({ name: "Reihe: rahmen", beschreibung: "Alle 3 Teile abgeschlossen.", symbol: "🏆" })
    const fertig = mira(alle, { rahmen: "bestaetigt", fuellen: "bestaetigt", bepflanzen: "bestaetigt" })
    expect(questLog(fertig).erfolge.find((e) => id(e) === "reihe-rahmen")).toMatchObject({ erreicht: true, ist: 3, soll: 3 })
  })
})
