// @vitest-environment jsdom
/**
 * Die KI füllt das offene Profil aus (DEFINITION 13.12): Das offene Profil bietet
 * der KI zwei Werkzeuge an. Ihr Vorschlag erscheint markiert an seinem Platz,
 * die Leiste darunter sagt, was noch nicht gespeichert ist; gespeichert wird
 * erst mit dem Klick des Menschen, vom zuletzt Gespeicherten aus.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { kiAngebotFuer, kiPlatz, kiWidgetBereitSetzen, projektProfil, type KiModulAngebot } from "@trustdonation/core"
import { musterItems } from "@trustdonation/core/musterdaten"
import { ProjektProfilVoll } from "@trustdonation/ui/projekt-profil"
import { PersonProfilVoll } from "@trustdonation/ui/person-profil"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => {
  act(() => { wurzeln.forEach((w) => w.unmount()) })
  wurzeln.length = 0
  document.body.innerHTML = ""
  kiWidgetBereitSetzen(false)
})

const knopf = (name: string) => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === name || b.getAttribute("aria-label") === name)

function tippen(el: HTMLInputElement | HTMLTextAreaElement, wert: string) {
  const setzen = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!
  act(() => {
    setzen.call(el, wert)
    el.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

const projekt = musterItems.find((i) => i.id === "projekt-gruenes-klassenzimmer")!
const daten: Record<string, unknown> = { ...(projekt.data as Record<string, unknown>), fremd: { bleibt: true } }

function zeigen(onOffen = vi.fn(), speichern = vi.fn(async () => ({}))) {
  const ort = document.createElement("div")
  document.body.appendChild(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  act(() => w.render(<ProjektProfilVoll profil={projektProfil(daten, [])} offen onOffen={onOffen} bearbeitung={{ daten, eintrag: { tags: ["garten"] }, speichern }} />))
  return { onOffen, speichern }
}

const werkzeug = (name: string) => {
  const a = kiAngebotFuer("profil") as KiModulAngebot
  return a.werkzeuge.find((w) => w.name === name)!
}

describe("KI im Profil", () => {
  it("das offene Profil mit Recht bietet sich an und gibt der KI einen Platz", () => {
    expect(kiAngebotFuer("profil")).toBeNull()
    zeigen()
    const a = kiAngebotFuer("profil")!
    expect(a.modul).toBe(`Profil „${String(daten.title)}“`)
    expect(a.werkzeuge.map((w) => [w.name, w.schreibt])).toEqual([["profil_lesen", false], ["profil_ausfuellen", false]])
    expect((kiPlatz() as HTMLElement).dataset.kiPlatz).toBe("")
    // „Mit KI ausfüllen“ nur, wenn das Widget im Space steht.
    expect(knopf("Mit KI ausfüllen")).toBeUndefined()
    act(() => kiWidgetBereitSetzen(true))
    expect(knopf("Mit KI ausfüllen")).toBeDefined()
  })

  it("liest jedes Feld mit seinem Wert", async () => {
    zeigen()
    const { felder } = await werkzeug("profil_lesen").ausfuehren({}) as { felder: { id: string; wert?: unknown }[] }
    expect(felder.find((f) => f.id === "title")?.wert).toBe(daten.title)
  })

  it("der Vorschlag erscheint markiert, gespeichert wird erst mit dem Klick", async () => {
    const { speichern } = zeigen()
    let bericht: Record<string, unknown> = {}
    await act(async () => { bericht = await werkzeug("profil_ausfuellen").ausfuehren({ felder: { wirkung: ["Kinder ernten selbst", "Die Schule kocht mit"], unbekannt: 1 } }) as Record<string, unknown> })
    expect(bericht).toMatchObject({ uebernommen: ["wirkung"], gespeichert: false })
    expect(speichern).not.toHaveBeenCalled()
    const leiste = document.querySelector('[aria-label="Vorschlag der KI"]')!
    expect(leiste.textContent).toContain("1 Angabe von der KI")
    expect(leiste.textContent).toContain("Was sich ändert")
    expect(document.body.textContent).toContain("Kinder ernten selbst")
    expect(document.body.textContent).toContain("Vorschlag der KI")

    await act(async () => { knopf("Speichern")!.click() })
    expect(speichern).toHaveBeenCalledTimes(1)
    const [aenderung] = speichern.mock.calls[0] as unknown as [{ data: Record<string, unknown> }]
    expect(aenderung.data.wirkung).toEqual(["Kinder ernten selbst", "Die Schule kocht mit"])
    expect(aenderung.data.fremd).toEqual({ bleibt: true })
    expect(aenderung.data.title).toBe(daten.title)
    expect("unbekannt" in aenderung.data).toBe(false)
    expect(document.querySelector('[aria-label="Vorschlag der KI"]')).toBeNull()
  })

  it("Verwerfen nimmt den Vorschlag zurück, nichts wird geschrieben", async () => {
    const { speichern } = zeigen()
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { kurz: "Ein neuer Satz" } }) })
    expect(document.body.textContent).toContain("Ein neuer Satz")
    act(() => knopf("Verwerfen")!.click())
    expect(document.body.textContent).not.toContain("Ein neuer Satz")
    expect(speichern).not.toHaveBeenCalled()
  })

  it("was der Mensch selbst geändert hat, überschreibt die KI nur nach Rückfrage (Regel 3)", async () => {
    zeigen()
    act(() => knopf("Profil bearbeiten")!.click())
    act(() => knopf("Was sich ändert bearbeiten")!.click())
    tippen(document.querySelector<HTMLInputElement>('input[aria-label="Was sich ändert 1"]')!, "Meine Worte")
    let r: { verworfen: string[]; uebernommen: string[] } = { verworfen: [], uebernommen: [] }
    await act(async () => { r = await werkzeug("profil_ausfuellen").ausfuehren({ felder: { wirkung: ["KI-Worte"] } }) as typeof r })
    expect(r.uebernommen).toEqual([])
    expect(r.verworfen[0]).toContain("selbst geändert")
    expect(document.querySelector<HTMLInputElement>('input[aria-label="Was sich ändert 1"]')!.value).toBe("Meine Worte")
  })

  it("bei offenem Formular lässt sich der Vorschlag weder verwerfen noch speichern", async () => {
    zeigen()
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { wirkung: ["Von der KI"] } }) })
    act(() => knopf("Profil bearbeiten")!.click())
    act(() => knopf("Was sich ändert bearbeiten")!.click())
    const leiste = document.querySelector('[aria-label="Vorschlag der KI"]')!
    const inLeiste = (name: string) => [...leiste.querySelectorAll("button")].find((b) => b.textContent?.trim() === name) as HTMLButtonElement
    expect(inLeiste("Verwerfen").disabled).toBe(true)
    expect(inLeiste("Speichern").disabled).toBe(true)
  })

  it("was anderswo geschrieben wird, liegt unter dem Vorschlag und bleibt beim Speichern", async () => {
    const speichern = vi.fn(async () => ({}))
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    const zeichnen = (d: Record<string, unknown>) => act(() => w.render(<ProjektProfilVoll profil={projektProfil(d, [])} offen onOffen={() => {}} bearbeitung={{ daten: d, eintrag: { tags: [] }, speichern }} />))
    zeichnen(daten)
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { kurz: "Satz der KI" } }) })
    const vonAussen = { ...daten, description: "Von außen neu geschrieben" }
    zeichnen(vonAussen)
    expect(document.body.textContent).toContain("Von außen neu geschrieben")
    expect(document.body.textContent).toContain("Satz der KI")
    await act(async () => { knopf("Speichern")!.click() })
    const [aenderung] = speichern.mock.calls[0] as unknown as [{ data: Record<string, unknown> }]
    expect(aenderung.data.description).toBe("Von außen neu geschrieben")
    expect(aenderung.data.kurz).toBe("Satz der KI")
  })

  it("ein Vorschlag, der während des Speicherns kommt, bleibt stehen", async () => {
    let fertig!: () => void
    const speichern = vi.fn(() => new Promise<{}>((r) => { fertig = () => r({}) }))
    zeigen(vi.fn(), speichern)
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { kurz: "Erster Satz" } }) })
    act(() => knopf("Speichern")!.click())
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { wirkung: ["Zweiter Vorschlag"] } }) })
    await act(async () => { fertig() })
    const leiste = document.querySelector('[aria-label="Vorschlag der KI"]')
    expect(leiste?.textContent).toContain("1 Angabe von der KI")
    expect(leiste?.textContent).toContain("Was sich ändert")
    expect(document.body.textContent).toContain("Zweiter Vorschlag")
  })

  it("setzt der Mensch eine Stufe selbst, gilt seine Wahl, nicht die der KI (Prüfung Runde 2)", async () => {
    const onSichtbarkeit = vi.fn(async () => {})
    const speichern = vi.fn(async () => ({}))
    const person = { displayName: "Ada", mail: "ada@beispiel.de", sichtbar: { mail: "privat" } }
    const ort = document.createElement("div")
    document.body.appendChild(ort)
    const w = createRoot(ort)
    wurzeln.push(w)
    act(() => w.render(<PersonProfilVoll daten={person} offen onOffen={() => {}} bearbeitung={{ daten: person, speichern }} onSichtbarkeit={onSichtbarkeit} did="did:key:z6Mk" profilLink="https://x.org/?profile=1" />))
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { bio: "Ich baue Netzwerke." }, sichtbar: { mail: "kontakte" } }) })
    const mail = document.querySelector('[aria-label="Wer sieht „Mail“"]')!
    expect(mail.querySelector('[aria-checked="true"]')?.textContent).toContain("Kontakte")
    await act(async () => { [...mail.querySelectorAll("button")].find((b) => b.textContent?.includes("Nur ich"))!.click() })
    expect(onSichtbarkeit).toHaveBeenCalledWith("mail", "privat")
    expect(mail.querySelector('[aria-checked="true"]')?.textContent).toContain("Nur ich")
    await act(async () => { knopf("Speichern")!.click() })
    const [aenderung] = speichern.mock.calls[0] as unknown as [{ data: Record<string, unknown> }]
    expect(aenderung.data.bio).toBe("Ich baue Netzwerke.")
    expect((aenderung.data.sichtbar as Record<string, unknown>).mail).toBe("privat")
  })

  it("mit offenem Vorschlag warnt das erste Schließen, das zweite verwirft (Regel 5)", async () => {
    const { onOffen } = zeigen()
    await act(async () => { await werkzeug("profil_ausfuellen").ausfuehren({ felder: { kurz: "Ein neuer Satz" } }) })
    const esc = () => act(() => { document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })) ?? document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })) })
    esc()
    expect(onOffen).not.toHaveBeenCalledWith(false)
    expect(document.querySelector('[aria-label="Vorschlag der KI"]')?.textContent).toContain("Schließt du noch einmal")
    esc()
    expect(onOffen).toHaveBeenCalledWith(false)
  })
})
