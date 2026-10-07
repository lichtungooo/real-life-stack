// @vitest-environment jsdom
/**
 * TaxForge im Space gegen einen nachgebildeten Dienst (DEFINITION 16.3 und 16.6).
 * Fehlt der Dienst, steht der Weg zum Start. Läuft er, zeigt „Der Weg“ die nächste Frage in klarer Sprache;
 * eine Antwort geht mit Kategorie an den Dienst. „Die Buchungen“ filtert und öffnet den Inspektor.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { taxforge } from "@steuer/core"
import { TaxForge } from "../src/taxforge"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => {
  act(() => { wurzeln.forEach((w) => w.unmount()) })
  wurzeln.length = 0
  document.body.innerHTML = ""
})

async function ruhe(n = 10) {
  for (let i = 0; i < n; i++) await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
}

const KATEGORIEN = [
  { id: "spenden", name: "Spenden", art: "einnahme", bereich: "ideell", erklaerung: "" },
  { id: "it_hosting", name: "Website, Server, Domains", art: "ausgabe", bereich: "ideell", erklaerung: "" },
  { id: "privat", name: "Private Zahlung über das Konto", art: "neutral", bereich: "keiner", erklaerung: "" },
]
const ZEILEN = [
  { id: "a", datum: "2025-02-24", art: "Lastschrift", text: "Hetzner Online GmbH", betrag: "-153.05", auszug: "x.pdf", kategorie: "it_hosting", beschreibung: "Hosting Hetzner", grund: "Regel „hetzner“", quelle: "regel" },
  { id: "b", datum: "2025-04-08", art: "Überweisung", text: "Gerichtskasse X1", betrag: "-71.67", auszug: "y.pdf", kategorie: "", beschreibung: "Gerichtskasse X1", grund: "Keine Regel passt.", quelle: "offen" },
]
const FRAGE = { id: "b", datum: "2025-04-08", betrag: "-71.67", frage: "Am 08.04.2025 ging hinaus: 71,67 € (Gerichtskasse X1). Wozu gehört das?", grund: "Keine Regel und keine frühere Antwort passt zu dieser Buchung.", vorschlaege: ["it_hosting", "privat"] }

function nachgebildet(o: { offen?: boolean; scheitert?: string[] } = {}) {
  const aufrufe: { name: string; angaben: Record<string, unknown> }[] = []
  const holen = vi.fn(async (url: string, init?: RequestInit) => {
    const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } })
    if (url.endsWith("/gesundheit")) return json({ name: "TaxForge Werkstatt", version: "0.1.0", werkzeuge: [] })
    const name = url.split("/werkzeug/")[1]
    const angaben = init?.body ? JSON.parse(String(init.body)) : {}
    aufrufe.push({ name, angaben })
    if (o.scheitert?.includes(name) && (name !== "rechnen" || angaben.schreiben)) return new Response("Ablage nicht beschreibbar", { status: 500 })
    const offen = o.offen !== false
    switch (name) {
      case "zustand": return json({ name: "TaxForge", version: "0.1.0", mandanten: ["verein"], kategorien: KATEGORIEN, schritte: [] })
      case "mandanten": return json([{ id: "verein", name: "Muster e.V.", art: "verein", steuernummer: "", finanzamt: "", konten: [] }])
      case "bestand": return json({ mandant: "verein", jahr: "2025", auszuege: 12, monate_mit_buchungen: [], monate_ohne_auszug: [], kette: "geht auf den Cent auf", fremde_auszuege: [], buchungen: 2, offen: offen ? 1 : 0 })
      case "fragen": return json(offen ? [FRAGE] : [])
      case "zuordnen": return json(ZEILEN)
      case "rechnen": return json(offen ? { gerechnet: true, entwurf: true, einnahmen: "0", ausgaben: "153.05", ergebnis: "-153.05", neutral: "0", offen: ["b"] }
        : { gerechnet: true, entwurf: false, einnahmen: "534.22", ausgaben: "643.38", ergebnis: "-109.16", neutral: "0", bestand_ende: "17.36" })
      case "ausfuellzettel": return json({ jahr: "2025", bereiche: { ideell: { einnahmen: "534.22", ausgaben: "643.38" } }, je_kategorie: {}, hinweis: "Kennzahlen folgen." })
      case "antworten": return json({ gespeichert: true })
      default: return new Response("unbekannt", { status: 404 })
    }
  })
  return { dienst: taxforge("http://127.0.0.1:8766", holen as unknown as typeof fetch), aufrufe }
}

async function zeigen(dienst: ReturnType<typeof taxforge>) {
  const ort = document.createElement("div")
  document.body.append(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  await act(async () => { w.render(<TaxForge dienst={dienst} anfangsJahr="2025" />) })
  await ruhe()
  return ort
}

function knopf(ort: HTMLElement, text: string) {
  const k = [...ort.querySelectorAll("button")].find((b) => b.textContent?.trim().startsWith(text) || b.getAttribute("aria-label") === text)
  if (!k) throw new Error(`Kein Knopf „${text}“ in: ${ort.textContent}`)
  return k
}

describe("TaxForge", () => {
  it("zeigt ohne Dienst den Weg zum Start", async () => {
    const ort = await zeigen(taxforge("http://127.0.0.1:8766", (async () => { throw new Error("weg") }) as typeof fetch))
    expect(ort.textContent).toContain("TaxForge läuft auf deinem Rechner")
    expect(ort.textContent).toContain("python -m taxforge")
  })

  it("führt mit einer Frage in klarer Sprache, nie mit einem Formular", async () => {
    const { dienst } = nachgebildet()
    const ort = await zeigen(dienst)
    expect(ort.textContent).toContain("Frage 1 von 1")
    expect(ort.textContent).toContain("Gerichtskasse X1")
    expect(ort.textContent).toContain("Warum wir fragen")
    expect(ort.querySelector('[aria-current="step"]')?.textContent).toContain("Fragen")
  })

  it("schickt die Antwort mit Kategorie und auf Wunsch als Regel", async () => {
    const { dienst, aufrufe } = nachgebildet()
    const ort = await zeigen(dienst)
    const merken = ort.querySelector('input[type="checkbox"]') as HTMLInputElement
    await act(async () => { merken.click() })
    await act(async () => { knopf(ort, "Private Zahlung über das Konto").click() })
    await ruhe()
    const a = aufrufe.find((x) => x.name === "antworten")
    expect(a?.angaben).toMatchObject({ mandant: "verein", buchung: "b", kategorie: "privat", als_regel: "gerichtskasse x1" })
  })

  it("zeigt nach der letzten Antwort die Summen und den Ausfüllzettel", async () => {
    const { dienst } = nachgebildet({ offen: false })
    const ort = await zeigen(dienst)
    expect(ort.textContent).toContain("534,22 €")
    expect(ort.textContent).toContain("-109,16 €")
    expect(ort.textContent).toContain("Ideeller Bereich")
    expect(ort.querySelector('[aria-current="step"]')?.textContent).toContain("Erklären")
  })

  it("zeigt ein gescheitertes Speichern im Inspektor sichtbar (Kimi Runde 1, Befund 2)", async () => {
    const { dienst } = nachgebildet({ scheitert: ["antworten"] })
    const ort = await zeigen(dienst)
    await act(async () => { knopf(ort, "Die Buchungen").click() })
    await ruhe()
    await act(async () => { (ort.querySelector("tbody tr") as HTMLElement).click() })
    await act(async () => { knopf(ort, "Zuordnung speichern").click() })
    await ruhe()
    expect(ort.querySelector('aside [role="alert"]')?.textContent).toContain("Nicht gespeichert")
  })

  it("zeigt ein gescheitertes Ablegen der Rechnung sichtbar (Kimi Runde 1, Befund 3)", async () => {
    const { dienst } = nachgebildet({ offen: false, scheitert: ["rechnen"] })
    const ort = await zeigen(dienst)
    await act(async () => { knopf(ort, "Rechnung als Datei ablegen").click() })
    await ruhe()
    expect(ort.querySelector('[role="alert"]')?.textContent).toContain("Nicht abgelegt")
  })

  it("filtert die Buchungen und öffnet den Inspektor mit dem Grund", async () => {
    const { dienst } = nachgebildet()
    const ort = await zeigen(dienst)
    await act(async () => { knopf(ort, "Die Buchungen").click() })
    await ruhe()
    expect(ort.querySelectorAll("tbody tr").length).toBe(2)
    await act(async () => { knopf(ort, "Offen").click() })
    expect(ort.querySelectorAll("tbody tr").length).toBe(1)
    await act(async () => { (ort.querySelector("tbody tr") as HTMLElement).click() })
    expect(ort.querySelector('aside[aria-label="Buchung"]')?.textContent).toContain("Keine Regel passt.")
  })
})
