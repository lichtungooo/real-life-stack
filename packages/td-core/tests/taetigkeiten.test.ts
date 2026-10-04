/** Der Tätigkeits-Katalog (DEFINITION 14.6): eine Quelle, gleich an jedem Ort, ein Space ergänzt additiv. */
import { describe, expect, it } from "vitest"
import { TAETIGKEITEN, TAETIGKEIT_AUSWAHL, katalogPruefen, taetigkeitAus, taetigkeitenAusSpace, type Taetigkeit } from "../src/taetigkeiten"
import { SPIELPAKET_MACHER } from "../src/spiel"

const basis: Taetigkeit = {
  id: "probe", version: 1, name: "Probe", aliase: [], compendium: "00000", met: 2,
  geistZusatz: 0, innen: 0, bereiche: {},
}

describe("Tätigkeits-Katalog (14.6)", () => {
  it("der erste Katalog besteht seine Prüfung gegen das Macher-Paket", () => {
    expect(TAETIGKEITEN.map((t) => `${t.id}@${t.version}`)).toEqual([
      "bogenschiessen@1", "hochbeet-bauen@1", "loeten@1", "schmieden@1", "qigong@1",
    ])
    expect(katalogPruefen(TAETIGKEITEN, [SPIELPAKET_MACHER])).toEqual([])
  })

  it("die Prüfung findet schiefe Anteile, fremde Bereiche, doppelte Kennungen und Innen ohne Ziel", () => {
    const probleme = katalogPruefen([
      { ...basis, id: "vier", bereiche: { macher: { holz: 0.4, metall: 0.2, garten: 0.2, textil: 0.2 } } },
      { ...basis, id: "summe", bereiche: { macher: { holz: 0.5, metall: 0.4 } } },
      { ...basis, id: "zehntel", bereiche: { macher: { holz: 0.55, metall: 0.45 } } },
      { ...basis, id: "haupt", bereiche: { macher: { holz: 0.4, metall: 0.3, garten: 0.3 } } },
      { ...basis, id: "fremd", bereiche: { macher: { mond: 1 } } },
      { ...basis, id: "doppelt" },
      { ...basis, id: "doppelt" },
      { ...basis, id: "innen", innen: 1 },
    ], [SPIELPAKET_MACHER])
    for (const id of ["vier", "summe", "zehntel", "haupt", "mond", "doppelt@1", "innen"]) {
      expect(probleme.some((p) => p.includes(id))).toBe(true)
    }
  })

  it("die Auswahl im Formular kommt aus dem Katalog, nie aus einer zweiten Liste", () => {
    expect(TAETIGKEIT_AUSWAHL).toEqual(TAETIGKEITEN.map((t) => ({ id: `${t.id}@${t.version}`, label: t.name })))
  })

  it("eine Quest zeigt auf id@version; unbekannte Version oder ohne Version ergibt nichts", () => {
    expect(taetigkeitAus("bogenschiessen@1")?.met).toBe(4.3)
    expect(taetigkeitAus("bogenschiessen@2")).toBeNull()
    expect(taetigkeitAus("bogenschiessen")).toBeNull()
    expect(taetigkeitAus(null)).toBeNull()
  })

  it("ein Space ergänzt additiv und überschreibt nie den Kern", () => {
    const { eigene, abgewiesen } = taetigkeitenAusSpace([
      { id: "kraeuterwanderung", version: 1, name: "Kräuterwanderung", met: 3.5, innen: 1, innenZiel: "bewusstsein", bereiche: { macher: { garten: 1 } } },
      { id: "bogenschiessen", version: 1, name: "Falsch", met: 9 },
      { id: "ohne-met", version: 1, name: "Ohne MET" },
      "Unsinn",
    ])
    expect(eigene.map((t) => t.id)).toEqual(["kraeuterwanderung"])
    expect(abgewiesen).toHaveLength(3)
    expect(taetigkeitAus("kraeuterwanderung@1", eigene)?.name).toBe("Kräuterwanderung")
    expect(taetigkeitAus("bogenschiessen@1", [{ ...basis, id: "bogenschiessen", met: 9 }])?.met).toBe(4.3)
  })
})
