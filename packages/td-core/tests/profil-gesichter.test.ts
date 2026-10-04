/** Ein Mensch, ein Profil, viele Gesichter (DEFINITION 9.3). */
import { describe, expect, it } from "vitest"
import { ERWEITERUNGEN, BLIND_DATE, PERSON_PROFIL } from "../src/erweiterungen"
import { feldUeberschneidungen, gesichterFuer, profilGesichter } from "../src/profil-gesichter"

describe("Gesichter des einen Profils", () => {
  it("die Feld-Ids der Gesichter überschneiden sich nie (Regel 1)", () => {
    expect(feldUeberschneidungen()).toEqual([])
    expect(feldUeberschneidungen([{ felder: [{ id: "a", frage: "", form: "text", hinweis: "" }] }, { felder: [{ id: "a", frage: "", form: "text", hinweis: "" }] }])).toEqual(["a"])
  })

  it("jede Komponente für Menschen im Verzeichnis hat ein Gesicht, und umgekehrt", () => {
    const imVerzeichnis = ERWEITERUNGEN.filter((e) => e.art === "komponente" && e.fuerTyp === "person").map((e) => e.id).sort()
    expect(profilGesichter().map((g) => g.id).sort()).toEqual(imVerzeichnis)
  })

  it("der Name kommt aus dem Verzeichnis", () => {
    expect(profilGesichter().find((g) => g.id === BLIND_DATE)?.name).toBe("Blind Date")
  })

  it("Reiter: Real Life Profil immer, Blind Date nur mit einem Space, der es führt", () => {
    expect(gesichterFuer([]).map((g) => g.id)).toEqual([PERSON_PROFIL])
    expect(gesichterFuer(null).map((g) => g.id)).toEqual([PERSON_PROFIL])
    expect(gesichterFuer([{ data: { komponenten: ["projekt-profil"] } }, { data: { komponenten: [BLIND_DATE] } }]).map((g) => g.id)).toEqual([PERSON_PROFIL, BLIND_DATE])
    expect(gesichterFuer([{ data: null }]).map((g) => g.id)).toEqual([PERSON_PROFIL])
  })
})
