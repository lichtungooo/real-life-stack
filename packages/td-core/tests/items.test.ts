/** Die Items (DEFINITION 14.11): die Gestalt eines Erfolgs, verdient, nie gespeichert. */
import { describe, expect, it } from "vitest"
import { ERFOLGE, erfolge, erfolgeAusSpace } from "../src/erfolge"
import { ITEMS, ITEM_AUSWAHL, ITEM_PLAETZE, ITEM_STUFEN, itemAus, itemPlatzName, items, itemsAusSpace, itemsKatalogPruefen, itemStufe, itemVon } from "../src/items"
import { reiheFuer } from "../src/reihen"
import { questAus, spielstand, teilnahmeAus, type Bestaetigung, type Quest } from "../src/spiel"

/** Spielstand von Mira: je Quest-Id bestätigt. */
function bestaetigt(quests: Quest[], ids: string[]) {
  const teilnahmen = ids.map((q) => teilnahmeAus(`t-${q}`, { quest: q, person: "mira", stand: "gemeldet", rolle: "allein" })!)
  const bestaetigungen: Bestaetigung[] = ids.map((q) => ({ subjectId: `t-${q}`, issuerId: "gast", trustLevel: "signed-attested" }))
  return spielstand({ person: "mira", quests, teilnahmen, bestaetigungen })
}
const quest = (id: string, extra: Record<string, unknown> = {}) => questAus(id, { title: id, taetigkeit: "bogenschiessen@1", stunden: 2, ...extra }, "gast")!

describe("Katalog (14.11)", () => {
  it("die erste Fassung: fünf Items, jeder Platz und jede Stufe bekannt", () => {
    expect(ITEMS.map((i) => `${i.id}@${i.version}`)).toEqual(["goldener-bogen@1", "gaertnerhut@1", "schmiedehammer@1", "saege@1", "teeschale@1"])
    expect(itemsKatalogPruefen(ITEMS)).toEqual([])
    expect(itemsKatalogPruefen([...ITEMS, ITEMS[0], { ...ITEMS[1], id: "x", platz: "schwanz", stufe: "mythisch" }])).toEqual([
      "goldener-bogen@1 steht doppelt", "x@1: Platz schwanz unbekannt", "x@1: Stufe mythisch unbekannt",
    ])
    expect(ITEM_PLAETZE.map((p) => p.id)).toEqual(["kopf", "haar", "gesicht", "oberteil", "beine", "schuhe", "hand", "begleiter"])
    expect(ITEM_STUFEN.map((s) => s.id)).toEqual(["gewoehnlich", "ungewoehnlich", "selten", "episch", "legendaer", "einmalig"])
  })

  it("die Auswahl für Reihen leitet sich aus dem Katalog ab; der Goldene Bogen gehört dem Bogenschützen", () => {
    expect(ITEM_AUSWAHL.map((a) => a.id)).toEqual(["gaertnerhut@1", "schmiedehammer@1", "saege@1", "teeschale@1"])
    expect(ERFOLGE.find((e) => e.id === "bogenschuetze")!.item).toBe("goldener-bogen@1")
    // Jeder Verweis im Kern-Katalog der Erfolge trifft ein Item.
    expect(ERFOLGE.filter((e) => e.item && !itemAus(e.item)).map((e) => e.id)).toEqual([])
  })

  it("Unbekanntes fällt sichtbar zurück: Stufe gewöhnlich, Platz Sonstiges", () => {
    expect(itemStufe({ stufe: "mythisch" }).id).toBe("gewoehnlich")
    expect(itemStufe({ stufe: "episch" }).farbe).toBe("#a335ee")
    expect(itemPlatzName({ platz: "schwanz" })).toBe("Sonstiges")
    expect(itemPlatzName({ platz: "hand" })).toBe("Hand")
  })
})

describe("Verdient, nie gespeichert (14.11, Regel 2)", () => {
  it("zehn bestätigte Bogenkurse bringen den Goldenen Bogen; neun nicht", () => {
    const zehn = Array.from({ length: 10 }, (_, i) => quest(`b${i}`))
    const neun = bestaetigt(zehn, zehn.slice(0, 9).map((q) => q.id))
    expect(items(erfolge(neun))).toEqual([])
    const alle = bestaetigt(zehn, zehn.map((q) => q.id))
    expect(items(erfolge(alle)).map((x) => [x.item.name, x.von])).toEqual([["Goldener Bogen", "Bogenschütze"]])
  })

  it("die Reihe trägt das Item ihrer ersten Quest; ihr Erfolg bringt es", () => {
    const rahmen = quest("rahmen", { reiheItem: "gaertnerhut@1" })
    const fuellen = quest("fuellen", { nach: "rahmen", reiheItem: "saege@1" })
    const s = bestaetigt([rahmen, fuellen], ["rahmen", "fuellen"])
    expect(reiheFuer("fuellen", s)!.item).toBe("gaertnerhut@1")
    expect(items(erfolge(s)).map((x) => [x.item.id, x.von])).toEqual([["gaertnerhut", "Reihe: rahmen"]])
    const halb = bestaetigt([rahmen, fuellen], ["rahmen"])
    expect(items(erfolge(halb))).toEqual([])
  })

  it("nach Platz geordnet, jedes Item einmal", () => {
    const e = [
      { erfolg: { name: "A", item: "teeschale@1" }, erreicht: true },
      { erfolg: { name: "B", item: "gaertnerhut@1" }, erreicht: true },
      { erfolg: { name: "C", item: "gaertnerhut@1" }, erreicht: true },
      { erfolg: { name: "D", item: "saege@1" }, erreicht: false },
    ]
    expect(items(e).map((x) => [x.item.id, x.von])).toEqual([["gaertnerhut", "B"], ["teeschale", "A"]])
  })
})

describe("Eigene Items des Space (14.11, Regeln 1 und 5)", () => {
  const roh = [
    { id: "kranich", version: 1, name: "Kranich", platz: "begleiter", symbol: "🕊️", stufe: "selten" },
    { id: "umhang", version: 1, name: "Umhang", platz: "ruecken" },
    { id: "goldener-bogen", version: 2, name: "Falscher Bogen" },
    { id: "ohne-name", version: 1 },
  ]

  it("ergänzt additiv; ein Schlüssel des Kerns und Unvollständiges werden abgewiesen und benannt", () => {
    const { eigene, abgewiesen } = itemsAusSpace(roh)
    expect(eigene.map((i) => i.id)).toEqual(["kranich", "umhang"])
    expect(eigene[1]).toMatchObject({ symbol: "🎁", stufe: "gewoehnlich", fuerReihen: false })
    expect(abgewiesen).toEqual([
      "goldener-bogen: die Kennung gehört dem Kern",
      "ohne-name: Kennung, Version und Name fehlen oder tragen nicht",
    ])
  })

  it("ein Erfolg des Space trägt ein eigenes Item; ein unbekannter Schlüssel heißt „unbekannt“ und gibt nichts", () => {
    const { eigene } = itemsAusSpace(roh)
    expect(itemVon({ item: "kranich@1" }, eigene)).toMatchObject({ name: "Kranich" })
    expect(itemVon({ item: "drache@1" }, eigene)).toBe("unbekannt")
    expect(itemVon({}, eigene)).toBeNull()
    const { eigene: eigeneErfolge } = erfolgeAusSpace([{ id: "flug", version: 1, name: "Flug", item: "drache@1", bedingung: { art: "quests", anzahl: 1 } }])
    expect(eigeneErfolge[0].item).toBe("drache@1")
    const s = bestaetigt([quest("q")], ["q"])
    expect(items(erfolge(s, eigeneErfolge), eigene)).toEqual([])
    expect(itemPlatzName(eigene[1])).toBe("Sonstiges")
  })
})
