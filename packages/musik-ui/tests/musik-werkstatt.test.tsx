// @vitest-environment jsdom
/**
 * Die Fläche der Musik-Werkstatt gegen einen nachgebauten Dienst (DEFINITION Teil 15).
 * Fehlt der Dienst, steht die Fläche und sagt, wie man ihn startet. Läuft er, führt der
 * Ordnerbaum zum Bestand, der Lauf zeigt Fortschritt und endet in der Prüfung.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { werkstatt, type Werkstatt } from "@musik/core"
import { MusikWerkstatt } from "../src/musik-werkstatt"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => {
  act(() => { wurzeln.forEach((w) => w.unmount()) })
  wurzeln.length = 0
  document.body.innerHTML = ""
})

async function zeigen(dienst: Werkstatt) {
  const ort = document.createElement("div")
  document.body.append(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  await act(async () => { w.render(<MusikWerkstatt dienst={dienst} />) })
  await ruhe()
  return ort
}

async function ruhe() {
  for (let i = 0; i < 5; i++) await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
}

async function klicken(ort: HTMLElement, text: string) {
  const knopf = [...ort.querySelectorAll("button")].find((b) => b.textContent?.includes(text) || b.getAttribute("aria-label") === text)
  if (!knopf) throw new Error(`Kein Knopf „${text}“ in: ${ort.textContent}`)
  await act(async () => { knopf.click() })
  await ruhe()
}

function antwort(daten: unknown) {
  return new Response(JSON.stringify(daten), { status: 200, headers: { "Content-Type": "application/json" } })
}

function nachgebauterDienst() {
  const pruefung = {
    pfad: "D:\\Music\\Beat (432 Hz)",
    tracks: [{ datei: "Moby - Porcelain.mp3", interpret: "Moby", titel: "Porcelain", jahr: 1999, stil: "Downtempo / Ambient", cover_px: 600, in_432: true }],
    luecken: { ohne_jahr: [], ohne_stil: [], ohne_cover: [] },
  }
  const holen = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const angaben = init?.body ? JSON.parse(String(init.body)) : {}
    if (u.endsWith("/gesundheit")) return antwort({ name: "track-forge-werkstatt", version: "1.0", werkzeuge: [] })
    if (u.endsWith("/werkzeug/ordner")) {
      if (!angaben.pfad) return antwort({ pfad: "", tracks: 0, unterordner: [{ name: "D:", pfad: "D:\\", hat_unterordner: true, tracks: 0 }] })
      return antwort({
        pfad: angaben.pfad,
        tracks: 0,
        unterordner: [
          { name: "Beat", pfad: "D:\\Music\\Beat", hat_unterordner: false, tracks: 40 },
          { name: "Beat (432 Hz)", pfad: "D:\\Music\\Beat (432 Hz)", hat_unterordner: false, tracks: 40 },
        ],
      })
    }
    if (u.endsWith("/werkzeug/bestand")) {
      return antwort({ pfad: angaben.pfad, tracks: 40, formate: { mp3: 40 }, in_432: 0, ohne_jahr: 2, ohne_stil: 0, ohne_cover: 0, stil_uneinheitlich: 0, ergebnis_ordner: "" })
    }
    if (u.endsWith("/werkzeug/pruefung")) return antwort(pruefung)
    if (u.endsWith("/werkzeug/lauf/strom")) {
      const zeilen = [
        { fortschritt: { schritt: "klartext", nr: 1, gesamt: 1, datei: "Moby - Porcelain.mp3", cover: "Discogs" } },
        { ergebnis: { pfad: angaben.pfad, ziel: "D:\\Music\\Beat (432 Hz)", tracks: 1, doppel: 0, pruefung } },
      ]
      return new Response(zeilen.map((z) => JSON.stringify(z)).join("\n") + "\n", { status: 200 })
    }
    return new Response("unbekannt", { status: 422 })
  })
  return { dienst: werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch), holen }
}

describe("MusikWerkstatt", () => {
  it("zeigt ohne Dienst den Weg zum Start und verbindet erneut", async () => {
    const holen = vi.fn(async () => { throw new TypeError("Failed to fetch") })
    const ort = await zeigen(werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch))
    expect(ort.textContent).toContain("Die Musik-Werkstatt läuft auf deinem Rechner")
    expect(ort.textContent).toContain("python forge.py --werkstatt")
    expect(ort.textContent).toContain("http://127.0.0.1:8765")
    await klicken(ort, "Erneut verbinden")
    expect(holen).toHaveBeenCalledTimes(2)
  })

  it("gibt eine neue Adresse an die App weiter", async () => {
    const holen = vi.fn(async () => { throw new TypeError("Failed to fetch") })
    const onAdresse = vi.fn()
    const stelle = document.createElement("div")
    document.body.append(stelle)
    const w = createRoot(stelle)
    wurzeln.push(w)
    await act(async () => { w.render(<MusikWerkstatt dienst={werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch)} onAdresse={onAdresse} />) })
    await ruhe()
    const feld = stelle.querySelector<HTMLInputElement>('input[aria-label="Adresse der Werkstatt"]')!
    expect(feld.value).toBe("http://127.0.0.1:8765")
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(feld, "http://127.0.0.1:9000")
      feld.dispatchEvent(new Event("input", { bubbles: true }))
    })
    await klicken(stelle, "Übernehmen")
    expect(onAdresse).toHaveBeenCalledWith("http://127.0.0.1:9000")
  })

  it("führt vom Ordnerbaum über Bestand und Lauf in die Prüfung", async () => {
    const { dienst, holen } = nachgebauterDienst()
    const ort = await zeigen(dienst)
    expect(ort.textContent).toContain("Dieser Rechner")
    await klicken(ort, "D:")
    expect(ort.textContent).toContain("Beat (432 Hz)")

    await klicken(ort, "Beat40")
    expect(ort.textContent).toContain("ohne Jahr")
    expect(ort.textContent).toContain("40 × MP3")

    await klicken(ort, "Aufräumen in")
    await klicken(ort, "Aufräumen starten")
    expect(ort.textContent).toContain("1/1  Moby - Porcelain.mp3  ·  Discogs")
    expect(ort.textContent).toContain("Fertig.")

    await klicken(ort, "Prüfung ansehen")
    expect(ort.textContent).toContain("Alle 1 Tracks haben Jahr, Stil und Cover.")
    expect(ort.textContent).toContain("Downtempo / Ambient")
    const lauf = holen.mock.calls.find(([u]) => String(u).endsWith("/lauf/strom"))
    expect(JSON.parse(String(lauf?.[1]?.body))).toEqual({ pfad: "D:\\Music\\Beat", rekursiv: true })
  })

  it("bietet bei einem fertigen Ordner keinen Lauf an", async () => {
    const { dienst } = nachgebauterDienst()
    const ort = await zeigen(dienst)
    await klicken(ort, "D:")
    await klicken(ort, "Beat (432 Hz)40")
    expect(ort.textContent).toContain("Das ist ein fertiger Ordner.")
    expect(ort.textContent).not.toContain("Aufräumen in")
    expect(ort.textContent).not.toContain("Original löschen")
  })
})
