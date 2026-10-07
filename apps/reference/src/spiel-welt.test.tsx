// @vitest-environment jsdom
/**
 * Die Spielwelt, der Raum „Ich“ (DEFINITION 14.14): sechs Attribute an festen
 * Plätzen mit Stufenwort, Bereiche zwei Ebenen tief, Silhouetten am Rand,
 * Tiefergehen und zurück, die Zahl erklärt sich in der Tafel.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it } from "vitest"
import { kaskadeSeit, questAus, SPIELPAKET_MACHER, spielstand, teilnahmeAus } from "@trustdonation/core"
import { SpielHud, SpielWelt, verfolgteQuest } from "@trustdonation/ui/spiel-hud"
import { gesehenIn } from "./views/spiel-hud-daten"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => { act(() => { wurzeln.forEach((w) => w.unmount()) }); wurzeln.length = 0; document.body.innerHTML = ""; document.documentElement.classList.remove("dark") })

function zeigen() {
  const quests = [questAus("q1", { title: "Hochbeet für die Grundschule", taetigkeit: "hochbeet-bauen@1", stunden: 4 })!]
  const teilnahmen = [teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "traegt" })!]
  const stand = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [{ subjectId: "t1", issuerId: "anna", trustLevel: "signed-attested" }] })
  const ort = document.createElement("div")
  document.body.appendChild(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  act(() => w.render(<SpielWelt stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} person={{ name: "Mira", bild: null }} />))
  return stand
}

const knoepfe = () => [...document.querySelectorAll('[role="button"]')].map((b) => b.getAttribute("aria-label") ?? "")
const klicken = (anfang: string) => {
  const b = [...document.querySelectorAll<SVGGElement>('[role="button"]')].find((x) => (x.getAttribute("aria-label") ?? "").startsWith(anfang))
  if (!b) throw new Error(`Kein Knopf „${anfang}“ in ${knoepfe().join(" | ")}`)
  act(() => b.dispatchEvent(new MouseEvent("click", { bubbles: true })))
}

describe("Der Raum „Ich“", () => {
  it("zeigt die sechs Lebens-Attribute mit Stufenwort und die Bereiche um das Ich", () => {
    const stand = zeigen()
    const labels = knoepfe()
    for (const name of ["Seele", "Bewusstsein", "Geist", "Körper", "Soziales", "Gemeinschaft"]) {
      expect(labels.some((l) => l.startsWith(`${name}: `))).toBe(true)
    }
    const garten = stand.bereiche.garten
    expect(labels).toContain(`Garten, Stufe ${garten.stufe}, ${garten.xp.toLocaleString("de-DE")} XP, tiefer gehen`)
    // Was noch keine XP hat, steht als Silhouette da.
    expect(labels).toContain("Metall, noch unentdeckt")
    expect(labels).toContain(`Du: Stufe ${stand.leben.gesamt.stufe} im Leben`)
  })

  it("die Zahl erklärt sich: ein Attribut zeigt seine Schwelle", () => {
    zeigen()
    klicken("Gemeinschaft: ")
    expect(document.querySelector("aside")?.textContent).toMatch(/Stufe \d+ beginnt bei [\d.]+ XP: 100 × \d+\^1,6/)
  })

  it("Tiefergehen rückt einen Bereich in die Mitte, zurück führt ins Ich", () => {
    zeigen()
    klicken("Garten, ")
    expect(knoepfe()).toContain("Zurück aus Garten")
    expect(knoepfe().some((l) => l.startsWith("Gemüsebau"))).toBe(true)
    // In einem Bereich stehen keine Attribute.
    expect(knoepfe().some((l) => l.startsWith("Körper: "))).toBe(false)
    klicken("Zurück aus Garten")
    expect(knoepfe().some((l) => l.startsWith("Körper: "))).toBe(true)
  })

  it("wechselt die Haut mit dem Modus der App, Plätze und Zahlen bleiben", () => {
    zeigen()
    const tag = knoepfe()
    act(() => document.documentElement.classList.add("dark"))
    return new Promise<void>((fertig) => setTimeout(() => {
      expect(knoepfe()).toEqual(tag)
      expect(document.querySelector("svg")?.parentElement?.getAttribute("style")).toContain("rgb(16, 26, 46)")
      fertig()
    }, 0))
  })

  it("die Kapsel verfolgt die jüngste offene Quest, sonst die erste aus „Als Nächstes“ (14.14)", () => {
    const q = (id: string) => questAus(id, { title: id, taetigkeit: "qigong@1", stunden: 1 })!
    const quests = [q("a"), q("b"), q("c")]
    const teilnahmen = [
      teilnahmeAus("t1", { quest: "a", person: "mira", stand: "angenommen" })!,
      teilnahmeAus("t2", { quest: "b", person: "mira", stand: "gemeldet", rolle: "allein" })!,
    ]
    const stand = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [] })
    expect(verfolgteQuest(stand, [quests[2]])).toEqual({ quest: quests[1], art: "offen" })
    const leer = spielstand({ person: "mira", quests, teilnahmen: [], bestaetigungen: [] })
    expect(verfolgteQuest(leer, [quests[2]])).toEqual({ quest: quests[2], art: "naechste" })
    expect(verfolgteQuest(leer, [])).toBeNull()
  })

  it("Hochziehen der Kapsel öffnet nur die Welt, ein Klick nur das Blatt (Kimi, 07.10.2026)", () => {
    const stand = spielstand({ person: "mira", quests: [], teilnahmen: [], bestaetigungen: [] })
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    act(() => w.render(<SpielHud stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} angemeldet />))
    const kapsel = document.querySelector<HTMLButtonElement>('button[aria-label^="Spielstand öffnen"]')!
    const zug = (art: string, y: number) => new MouseEvent(art, { bubbles: true, clientY: y, button: 0 })
    act(() => { kapsel.dispatchEvent(zug("pointerdown", 300)); kapsel.dispatchEvent(zug("pointerup", 200)); kapsel.click() })
    const titel = () => [...document.querySelectorAll('[role="dialog"]')].map((d) => d.querySelector("h2")?.textContent)
    expect(titel()).toEqual(["Stufe 1 im Leben"])
    act(() => w.render(<></>))
    act(() => w.render(<SpielHud stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} angemeldet />))
    const neu = document.querySelector<HTMLButtonElement>('button[aria-label^="Spielstand öffnen"]')!
    act(() => { neu.dispatchEvent(zug("pointerdown", 300)); neu.dispatchEvent(zug("pointerup", 298)); neu.click() })
    expect(titel()).toEqual(["Heute für dich"])
  })

  it("die Kaskade erzählt, was die Tat bewirkt hat, und meldet „gesehen“ (14.14, Schritt 4)", () => {
    const quests = [questAus("q1", { title: "Hochbeet für die Grundschule", taetigkeit: "hochbeet-bauen@1", stunden: 4 })!]
    const teilnahmen = [teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "traegt" })!]
    const eingabe = { person: "mira", quests, teilnahmen, bestaetigungen: [{ subjectId: "t1", issuerId: "anna", trustLevel: "signed-attested" as const }] }
    const k = kaskadeSeit(eingabe, new Set())!
    let gesehen = 0
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    act(() => w.render(<SpielWelt stand={k.nachher} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} kaskade={k} onGesehen={() => { gesehen++ }} />))
    const tafel = () => document.querySelector('aside[aria-label="Neu bestätigt"]')!
    expect(tafel().textContent).toContain("Hochbeet für die Grundschule")
    expect(tafel().textContent).toContain("4 h ×")
    const knopf = (name: string) => [...tafel().querySelectorAll("button")].find((b) => b.textContent === name)!
    act(() => knopf("Alles zeigen").click())
    for (const s of k.kaskade.leben) expect(tafel().textContent).toContain(`${s.name} +${s.plus.toLocaleString("de-DE")}`)
    expect(tafel().textContent).toContain(`+${k.kaskade.gesamt.plus.toLocaleString("de-DE")} XP für dein Leben`)
    act(() => knopf("Weiter").click())
    expect(gesehen).toBe(1)
  })

  it("gesehen ist, was vor dem ersten Besuch begann, egal wann die Daten eintreffen (Kimi, 07.10.2026)", () => {
    const quests = ["alt", "neu"].map((id) => questAus(id, { title: id, taetigkeit: "qigong@1", stunden: 1 })!)
    const teilnahmen = [
      { ...teilnahmeAus("t1", { quest: "alt", person: "mira", stand: "gemeldet", rolle: "allein" })!, zeit: "2026-10-01T10:00:00Z" },
      { ...teilnahmeAus("t2", { quest: "neu", person: "mira", stand: "gemeldet", rolle: "allein" })!, zeit: "2026-10-07T12:00:00Z" },
    ]
    const bestaetigungen = ["t1", "t2"].map((subjectId) => ({ subjectId, issuerId: "anna", trustLevel: "signed-attested" as const }))
    const stand = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen })
    const erster = { ab: "2026-10-07T08:00:00Z", ids: new Set<string>() }
    expect([...gesehenIn(stand, erster)]).toEqual(["alt"])
    expect([...gesehenIn(stand, { ...erster, ids: new Set(["neu"]) })].sort()).toEqual(["alt", "neu"])
    // Noch keine Daten: nichts gilt als gesehen, und nichts Falsches wird gemerkt.
    expect([...gesehenIn(spielstand({ person: "mira", quests: [], teilnahmen: [], bestaetigungen: [] }), erster)]).toEqual([])
  })

  it("Gefährten stehen an ihrem Bereich, das Band trägt die Erfolge (14.14, Schritt 5)", () => {
    const quests = [questAus("q1", { title: "Hochbeet für die Grundschule", taetigkeit: "hochbeet-bauen@1", stunden: 4 })!]
    const teilnahmen = [teilnahmeAus("t1", { quest: "q1", person: "mira", stand: "gemeldet", rolle: "traegt" })!]
    const stand = spielstand({ person: "mira", quests, teilnahmen, bestaetigungen: [{ subjectId: "t1", issuerId: "anna", trustLevel: "signed-attested" }] })
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    act(() => w.render(<SpielWelt stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche} person={{ name: "Mira", bild: null }}
      gefaehrten={[{ id: "anna", name: "Anna Berg", taten: 1, zuletzt: "Hochbeet für die Grundschule", bereich: "holz" }, { id: "x", name: "Ohne Bereich", taten: 1, zuletzt: "", bereich: null }]}
      erfolge={["Erster Schritt", "Gemeinsam"]} />))
    expect(document.querySelector("aside")?.textContent).toContain("Dein Band trägt 2 Zeichen: Erster Schritt, Gemeinsam.")
    expect(knoepfe()).toContain("Anna Berg, eine gemeinsame Tat")
    // Ohne Bereich steht ein Gefährte nicht in der Welt (im Raum Gefährten schon).
    expect(knoepfe().some((l) => l.startsWith("Ohne Bereich"))).toBe(false)
    klicken("Anna Berg")
    expect(document.querySelector("aside")?.textContent).toContain("Zuletzt: Hochbeet für die Grundschule")
    // Ein leerer Name steht als „Jemand“ da, nie leer.
    act(() => w.render(<SpielWelt stand={stand} paketName="Macher" bereiche={SPIELPAKET_MACHER.bereiche}
      gefaehrten={[{ id: "leer", name: "  ", taten: 2, zuletzt: "x", bereich: "holz" }]} />))
    expect(knoepfe()).toContain("Jemand, 2 gemeinsame Taten")
  })
})
