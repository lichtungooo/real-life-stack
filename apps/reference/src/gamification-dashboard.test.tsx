// @vitest-environment jsdom
/**
 * Das Gamification Dashboard nach eigener Wahl (DEFINITION 14.13): Anpassen
 * blendet aus, sortiert und setzt zurück; alles ausgeblendet führt zurück
 * zu „Anpassen“. Die Fläche zeigt, was `gamificationAnordnung` liefert.
 */
import { act, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it } from "vitest"
import GamificationDashboard from "@trustdonation/ui/gamification-dashboard"
import { SPIELPAKET_MACHER, spielstand, type GamificationWahl } from "@trustdonation/core"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => { act(() => { wurzeln.forEach((w) => w.unmount()) }); wurzeln.length = 0; document.body.innerHTML = "" })

const stand = spielstand({ person: "mira", quests: [], teilnahmen: [], bestaetigungen: [] })

function MitWahl({ start = null }: { start?: GamificationWahl | null }) {
  const [wahl, setWahl] = useState<GamificationWahl | null>(start)
  return (
    <GamificationDashboard stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} angemeldet
      rangliste={[]} naechste={[]} wahl={wahl} onWahl={setWahl} />
  )
}

function zeigen(start?: GamificationWahl | null) {
  const ort = document.createElement("div")
  document.body.appendChild(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  act(() => w.render(<MitWahl start={start} />))
  return ort
}

const knopf = (ort: HTMLElement, name: string) =>
  [...ort.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim() === name)
const karten = (ort: HTMLElement) =>
  [...ort.querySelectorAll("section h2")].map((h) => h.textContent?.trim()).filter((t) => t !== "Gamification Dashboard anpassen")
const klick = (b: HTMLElement | undefined) => act(() => b!.click())

describe("Gamification Dashboard nach eigener Wahl", () => {
  it("ohne Wahl alle Karten in der Reihenfolge der Liste", () => {
    const ort = zeigen()
    expect(ort.querySelector("header h1")?.textContent).toContain("Stufe 1 im Leben")
    expect(karten(ort)).toEqual(["Als Nächstes für dich", "Quests im Space", "Quest-Log", "Erfolge", "Charakter", "Skilltree"])
  })

  it("ausblenden, nach oben, zurücksetzen", () => {
    const ort = zeigen()
    klick(knopf(ort, "Anpassen"))
    const schalter = knopf(ort, "Erfolge zeigen")!
    expect(schalter.getAttribute("aria-checked")).toBe("true")
    klick(schalter)
    expect(knopf(ort, "Erfolge zeigen")!.getAttribute("aria-checked")).toBe("false")
    expect(karten(ort)).not.toContain("Erfolge")
    klick(knopf(ort, "Skilltree nach oben"))
    expect(karten(ort)).toEqual(["Als Nächstes für dich", "Quests im Space", "Quest-Log", "Skilltree", "Charakter"])
    klick(knopf(ort, "Stufe nach oben"))
    klick(knopf(ort, "Zurücksetzen"))
    expect(karten(ort)).toEqual(["Als Nächstes für dich", "Quests im Space", "Quest-Log", "Erfolge", "Charakter", "Skilltree"])
    klick(knopf(ort, "Fertig"))
    expect(ort.textContent).not.toContain("Gamification Dashboard anpassen")
  })

  it("am Rand gibt es kein Weiter: Stufe nicht nach oben, Skilltree nicht nach unten", () => {
    const ort = zeigen()
    klick(knopf(ort, "Anpassen"))
    expect(knopf(ort, "Stufe nach oben")!.hasAttribute("disabled")).toBe(true)
    expect(knopf(ort, "Skilltree nach unten")!.hasAttribute("disabled")).toBe(true)
  })

  it("alles ausgeblendet führt zu „Anpassen“", () => {
    const ort = zeigen({ reihenfolge: [], aus: ["stufe", "naechste", "rangliste", "quest-log", "erfolge", "charakter", "skilltree"] })
    expect(ort.textContent).toContain("Alle Bausteine sind ausgeblendet.")
    expect(karten(ort)).toEqual([])
    expect(ort.querySelector("header h1")).toBeNull()
  })

  it("ohne Handlung zum Merken gibt es kein „Anpassen“", () => {
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    act(() => w.render(<GamificationDashboard stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} angemeldet rangliste={[]} naechste={[]} />))
    expect(knopf(ort, "Anpassen")).toBeUndefined()
  })
})
