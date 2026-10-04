// @vitest-environment jsdom
/**
 * Die Quest in ihrer Reihe (DEFINITION 14.10, Regeln 2, 5 und 6): Sperre mit
 * Grund statt Annehmen, Beobachten bleibt, alle Teile der Reihe, die
 * Folgequest für den Gastgeber. Im Browser legt jeder seine Quests selbst an
 * und darf sie darum immer annehmen; die Sperre prüft dieser Test.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { QuestSeite } from "@trustdonation/ui/quest"
import type { ReiheAnzeige } from "@trustdonation/core"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => { act(() => { wurzeln.forEach((w) => w.unmount()) }); wurzeln.length = 0; document.body.innerHTML = "" })

function zeigen(el: React.ReactElement) {
  const ort = document.createElement("div")
  document.body.appendChild(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  act(() => w.render(el))
  return ort
}

const reihe: ReiheAnzeige = {
  name: "Hochbeet: Rahmen", item: "gaertnerhut@1", teil: 2, von: 3,
  teile: [
    { id: "rahmen", titel: "Hochbeet: Rahmen", teil: 1, stand: "abgeschlossen", diese: false },
    { id: "fuellen", titel: "Hochbeet: füllen", teil: 2, stand: "offen", diese: true },
    { id: "pflanzen", titel: "Hochbeet: bepflanzen", teil: 3, stand: "offen", diese: false },
  ],
}
const handlungen = { annehmen: vi.fn(async () => undefined), beobachten: vi.fn(async () => undefined) }
const basis = {
  questId: "fuellen", daten: { title: "Hochbeet: füllen", taetigkeit: "hochbeet-bauen@1", stunden: 4 }, gastgeber: "gast",
  ich: "mira", teilnahmen: [], bestaetigungen: [], ohneBestaetiger: true, handlungen,
}
const knopf = (ort: HTMLElement, name: string) => [...ort.querySelectorAll("button")].find((b) => b.textContent?.includes(name))

describe("Quest in der Reihe", () => {
  it("gesperrt: der Grund statt Annehmen, Beobachten bleibt", () => {
    const ort = zeigen(<QuestSeite {...basis} reihe={reihe} sperre="Erst „Hochbeet: Rahmen“ abschließen." />)
    expect(ort.textContent).toContain("Erst „Hochbeet: Rahmen“ abschließen.")
    expect(knopf(ort, "Quest annehmen")).toBeUndefined()
    expect(knopf(ort, "Beobachten")).toBeDefined()
  })

  it("frei: Annehmen steht da", () => {
    const ort = zeigen(<QuestSeite {...basis} reihe={reihe} sperre={null} />)
    expect(knopf(ort, "Quest annehmen")).toBeDefined()
  })

  it("alle Teile mit Stand; ein Tipp öffnet einen anderen Teil, die eigene steht ohne Knopf", () => {
    const zurQuest = vi.fn()
    const ort = zeigen(<QuestSeite {...basis} reihe={reihe} zurQuest={zurQuest} />)
    const karte = ort.querySelector("section[aria-label='Reihe']")!
    expect(karte.textContent).toContain("Reihe · Teil 2 von 3")
    expect([...karte.querySelectorAll("li")].map((li) => li.textContent)).toEqual([
      "1. Hochbeet: Rahmenabgeschlossen", "2. Hochbeet: füllendiese", "3. Hochbeet: bepflanzenoffen",
    ])
    act(() => knopf(karte as HTMLElement, "bepflanzen")!.click())
    expect(zurQuest).toHaveBeenCalledWith("pflanzen")
    expect(knopf(karte as HTMLElement, "füllen")).toBeUndefined()
  })

  it("Folgequest nur mit Handlung; ohne Reihe und ohne Handlung keine Karte", () => {
    const anlegen = vi.fn()
    const ort = zeigen(<QuestSeite {...basis} folgequestAnlegen={anlegen} />)
    expect(ort.textContent).toContain("Diese Quest steht allein.")
    act(() => knopf(ort, "Folgequest anlegen")!.click())
    expect(anlegen).toHaveBeenCalled()
    const ohne = zeigen(<QuestSeite {...basis} />)
    expect(ohne.querySelector("section[aria-label='Reihe']")).toBeNull()
  })

  it("der Lohn der Reihe steht da; ein unbekanntes Item heißt so (14.11)", () => {
    const karte = zeigen(<QuestSeite {...basis} reihe={reihe} />).querySelector("section[aria-label='Reihe']")!
    expect(karte.textContent).toContain("Lohn der Reihe: Gärtnerhut")
    const fremd = zeigen(<QuestSeite {...basis} reihe={{ ...reihe, item: "drache@1" }} />)
    expect(fremd.textContent).toContain("Lohn der Reihe: Item unbekannt")
  })

  it("Unbekanntes bleibt sichtbar: fehlende Quest davor, Kreis", () => {
    expect(zeigen(<QuestSeite {...basis} reihenHinweis="davor-fehlt" />).textContent).toContain("Quest davor nicht gefunden.")
    expect(zeigen(<QuestSeite {...basis} reihenHinweis="kreis" />).textContent).toContain("Kreis in der Reihe")
  })
})
