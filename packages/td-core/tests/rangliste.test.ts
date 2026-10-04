/** Quests im Space und der nächste Schritt (DEFINITION 14.12): Rangliste über Quests, nie über Menschen. */
import { describe, expect, it } from "vitest"
import { naechsteQuests, questRangliste } from "../src/rangliste"
import { questAus, spielstand, teilnahmeAus, type Bestaetigung, type Quest } from "../src/spiel"

const quest = (id: string, extra: Record<string, unknown> = {}, gastgeber = "gast") =>
  questAus(id, { title: id, taetigkeit: "qigong@1", stunden: 1, ...extra }, gastgeber)!
const teil = (q: string, person: string, stand = "angenommen") => teilnahmeAus(`${q}-${person}`, { quest: q, person, stand, rolle: "allein" })!

describe("Quests im Space (14.12, Regel 3)", () => {
  const quests = [quest("bogen"), quest("beet"), quest("loeten"), quest("still")]

  it("zählt Menschen je Quest, beobachten zählt nicht, jeder Mensch einmal", () => {
    const r = questRangliste(quests, [
      teil("beet", "a"), teil("beet", "b"), teil("beet", "b", "gemeldet"),
      teil("bogen", "a", "gemeldet"),
      teil("loeten", "c", "beobachtet"),
    ])
    expect(r.map((x) => [x.quest.id, x.menschen])).toEqual([["beet", 2], ["bogen", 1]])
  })

  it("Gleichstand nach Titel, höchstens fünf", () => {
    const viele = ["e", "d", "c", "b", "a", "f"].map((id) => quest(id))
    const r = questRangliste(viele, viele.map((q) => teil(q.id, "x")))
    expect(r.map((x) => x.quest.id)).toEqual(["a", "b", "c", "d", "e"])
  })

  it("das Ergebnis trägt nur Quest und Zahl, keinen Menschen", () => {
    const [eins] = questRangliste(quests, [teil("beet", "mira")])
    expect(Object.keys(eins).sort()).toEqual(["menschen", "quest"])
  })
})

describe("Als Nächstes für dich (14.12)", () => {
  function mira(alle: Quest[], staende: Record<string, "angenommen" | "bestaetigt" | "beobachtet">) {
    const teilnahmen = Object.entries(staende).map(([q, st]) => teil(q, "mira", st === "bestaetigt" ? "gemeldet" : st))
    const bestaetigungen: Bestaetigung[] = Object.entries(staende).filter(([, st]) => st === "bestaetigt")
      .map(([q]) => ({ subjectId: `${q}-mira`, issuerId: "gast", trustLevel: "signed-attested" }))
    return spielstand({ person: "mira", quests: alle, teilnahmen, bestaetigungen })
  }

  it("frei, unberührt, nicht die eigenen; freigeschaltete Folgequests zuerst; höchstens drei", () => {
    const rahmen = quest("rahmen")
    const fuellen = quest("fuellen", { nach: "rahmen" })
    const eigene = quest("eigene", {}, "mira")
    const schwer = quest("schwer", { abStufe: 9 })
    const a = quest("a")
    const b = quest("b")
    const c = quest("c")
    const alle = [a, b, c, eigene, schwer, rahmen, fuellen]
    expect(naechsteQuests(mira(alle, {}), "mira").map((q) => q.id)).toEqual(["a", "b", "c"])
    expect(naechsteQuests(mira(alle, { rahmen: "bestaetigt", a: "beobachtet" }), "mira").map((q) => q.id)).toEqual(["fuellen", "b", "c"])
  })

  it("ohne Anmeldung nichts", () => {
    expect(naechsteQuests(mira([quest("a")], {}), null)).toEqual([])
  })
})
