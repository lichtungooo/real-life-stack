// @vitest-environment jsdom
/**
 * TrackForge als eine Maske gegen einen nachgebildeten Dienst (DEFINITION 15.2, zweite Fassung).
 * Fehlt der Dienst, steht der Weg zum Start. Läuft er, öffnet die Maske den Musikordner, das Rezept
 * steht als Häkchen, die Liste zeigt alt und neu, der Knopf schreibt mit dem gewählten Rezept.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"
import { werkstatt, type Werkstatt } from "@musik/core"
import { TrackForge } from "../src/trackforge"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const wurzeln: Root[] = []
afterEach(() => {
  act(() => { wurzeln.forEach((w) => w.unmount()) })
  wurzeln.length = 0
  document.body.innerHTML = ""
})

async function ruhe(n = 8) {
  for (let i = 0; i < n; i++) await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
}

async function zeigen(dienst: Werkstatt, props: Record<string, unknown> = {}) {
  const ort = document.createElement("div")
  document.body.append(ort)
  const w = createRoot(ort)
  wurzeln.push(w)
  await act(async () => { w.render(<TrackForge dienst={dienst} {...props} />) })
  await ruhe()
  return ort
}

function knopf(ort: HTMLElement, text: string) {
  const k = [...ort.querySelectorAll("button")].find((b) => b.textContent?.includes(text) || b.getAttribute("aria-label") === text)
  if (!k) throw new Error(`Kein Knopf „${text}“ in: ${ort.textContent}`)
  return k
}

async function klicken(ort: HTMLElement, text: string) {
  await act(async () => { knopf(ort, text).click() })
  await ruhe()
}

const antwort = (d: unknown) => new Response(JSON.stringify(d), { status: 200, headers: { "Content-Type": "application/json" } })

const REZEPT = [
  { id: "klarnamen", titel: "Klarnamen", satz: "Interpret - Titel.", immer: true },
  { id: "hz432", titel: "432 Hz", satz: "Tonhöhe auf 432.", vorgabe: true },
  { id: "cover", titel: "Cover", satz: "Das richtige Cover.", vorgabe: true },
  { id: "stil_jahr", titel: "Stil und Jahr", satz: "Stil / Stil.", vorgabe: true },
  { id: "bpm", titel: "BPM", satz: "Tempo messen.", vorgabe: false },
]

const AIR = String.raw`D:\Music\Beat (432 Hz)\Air - La Femme.mp3`

function dienstNachbau() {
  const pruefungZiel = {
    pfad: "D:\\Music\\Beat (432 Hz)", luecken: {},
    tracks: [
      { datei: "Moby - Porcelain.mp3", pfad: String.raw`D:\Music\Beat (432 Hz)\Moby - Porcelain.mp3`, interpret: "Moby", titel: "Porcelain", jahr: 1999, stil: "Downtempo / Ambient", cover_px: 1400, in_432: true },
      { datei: "Air - La Femme.mp3", pfad: AIR, interpret: "Air", titel: "La Femme", jahr: 1998, stil: "Downtempo", cover_px: 0, in_432: true },
    ],
  }
  const holen = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    const a = init?.body ? JSON.parse(String(init.body)) : {}
    if (u.endsWith("/gesundheit")) return antwort({ name: "w", version: "0.1.0", werkzeuge: [] })
    if (u.endsWith("/werkzeug/zustand")) return antwort({ version: "0.1.0", rezept: REZEPT, discogs: true, soulseek: false, ffmpeg: true, bpm_messung: true, korrekturliste: "D:\\Music\\k.csv", musikordner: "D:\\Music\\Beat" })
    if (u.endsWith("/werkzeug/ordner")) return antwort({ pfad: a.pfad, tracks: a.pfad === "D:\\Music\\Beat" ? 1 : 0, unterordner: [] })
    if (u.endsWith("/werkzeug/pruefung")) {
      if (a.pfad.endsWith("(432 Hz)")) return antwort(pruefungZiel)
      return antwort({ pfad: a.pfad, luecken: {}, tracks: [{ datei: "01_moby.mp3", interpret: "", titel: "", jahr: 0, stil: "", cover_px: 0, in_432: false }] })
    }
    if (u.endsWith("/werkzeug/vorschau")) {
      return antwort({ pfad: a.pfad, ziel: "D:\\Music\\Beat (432 Hz)", tracks: [{ alt: "01_moby.mp3", neu: "Moby - Porcelain.mp3", ordner: ".", interpret: "Moby", titel: "Porcelain", album: false, laenge: 1, doppel_von: "", cover_schrott: false }] })
    }
    if (u.endsWith("/werkzeug/lauf/strom")) {
      const zeilen = [
        { fortschritt: { schritt: "klartext", nr: 1, gesamt: 1, datei: "Moby - Porcelain.mp3", status: "ok", cover: "Discogs" } },
        { ergebnis: { pfad: a.pfad, ziel: "D:\\Music\\Beat (432 Hz)", tracks: 1, doppel: 0, pruefung: pruefungZiel } },
      ]
      return new Response(zeilen.map((z) => JSON.stringify(z)).join("\n") + "\n", { status: 200 })
    }
    if (u.endsWith("/werkzeug/korrektur")) return antwort({ ...a })
    if (u.endsWith("/werkzeug/cover_bild")) return antwort({ datei: a.datei, px: 0, bild: "" })
    if (u.endsWith("/werkzeug/cover_kandidaten")) {
      return antwort({ datei: a.datei, kandidaten: [
        { quelle: "Discogs", release: "Moon Safari", jahr: 1998, url: "https://i.discogs.com/gross.jpg", vorschau: "https://i.discogs.com/klein.jpg" },
        { quelle: "iTunes", release: "Moon Safari (Deluxe)", jahr: 2008, url: "https://is1.mzstatic.com/gross.jpg", vorschau: "https://is1.mzstatic.com/klein.jpg" },
      ] })
    }
    if (u.endsWith("/werkzeug/cover_setzen")) return antwort({ gesetzt: true, datei: a.datei, px: 1200 })
    return new Response("unbekannt", { status: 422 })
  })
  return { dienst: werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch), holen }
}

const koerper = (holen: ReturnType<typeof vi.fn>, endung: string) =>
  holen.mock.calls.filter(([u]) => String(u).endsWith(endung)).map(([, i]) => JSON.parse(String((i as RequestInit).body)))

describe("TrackForge", () => {
  it("zeigt ohne Dienst den Weg zum Start", async () => {
    const holen = vi.fn(async () => { throw new TypeError("Failed to fetch") })
    const ort = await zeigen(werkstatt("http://127.0.0.1:8765", holen as unknown as typeof fetch))
    expect(ort.textContent).toContain("TrackForge läuft auf deinem Rechner")
    expect(ort.textContent).toContain("python forge.py --werkstatt")
  })

  it("öffnet den Musikordner, zeigt Rezept und alt → neu und schreibt mit dem gewählten Rezept", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst)
    expect(ort.querySelector('[aria-current="location"]')?.textContent).toBe("Beat")
    expect(ort.textContent).toContain("Klarnamen")
    expect(ort.textContent).toContain("immer")
    expect(ort.textContent).toContain("Moby - Porcelain.mp3")
    expect(ort.textContent).toContain("aus 01_moby.mp3")
    expect(ort.textContent).toContain("Beat (432 Hz)")
    expect(ort.textContent).toContain("Discogs-Schlüssel hinterlegt")
    expect(ort.textContent).toContain("Soulseek nicht eingerichtet")

    // BPM dazunehmen: die Vorschau plant neu, der Lauf trägt das Rezept.
    const bpm = [...ort.querySelectorAll("label")].find((l) => l.textContent?.startsWith("BPM"))!.querySelector("input")!
    await act(async () => { bpm.click() })
    await act(async () => { await new Promise((r) => setTimeout(r, 400)) })
    await ruhe()
    expect(koerper(holen, "/werkzeug/vorschau").at(-1)).toMatchObject({ rezept: { bpm: true, hz432: true } })

    await klicken(ort, "1 Tracks schreiben")
    expect(koerper(holen, "/werkzeug/lauf/strom")[0]).toEqual({ pfad: "D:\\Music\\Beat", rekursiv: true, rezept: { hz432: true, cover: true, stil_jahr: true, bpm: true } })
    expect(ort.textContent).toContain("Ergebnis öffnen")
    expect(ort.querySelector('[aria-label="fertig"]')).not.toBeNull()

    await klicken(ort, "Ergebnis öffnen")
    expect(ort.querySelector('[aria-current="location"]')?.textContent).toBe("Beat (432 Hz)")
    expect(ort.textContent).toContain("fertiger Ordner")
    expect(ort.textContent).not.toContain("Tracks schreiben")
  })

  it("der Inspektor zeigt eine Zeile im Einzelnen und merkt einen berichtigten Namen", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst)
    await klicken(ort, "Moby - Porcelain.mp3")
    const inspektor = ort.querySelector('[aria-label="Inspektor"]') as HTMLElement
    expect(inspektor.textContent).toContain("Jahr")
    expect(inspektor.textContent).toContain("fehlt")
    const setze = (label: string, wert: string) => {
      const f = inspektor.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(f, wert)
      f.dispatchEvent(new Event("input", { bubbles: true }))
    }
    await act(async () => { setze("Interpret", "Moby"); setze("Titel", "Porcelain (Radio Edit)") })
    await klicken(inspektor, "Merken")
    expect(koerper(holen, "/werkzeug/korrektur")[0]).toEqual({ datei: "01_moby.mp3", interpret: "Moby", titel: "Porcelain (Radio Edit)" })
    expect(inspektor.textContent).toContain("Gemerkt in der Korrekturliste")
  })

  it("ein Ordner mit Unterordnern lädt erst auf Wunsch, wahlweise nur die Tracks hier", async () => {
    const { dienst, holen } = dienstNachbau()
    const echt = holen.getMockImplementation()!
    holen.mockImplementation(async (url, init) => {
      const a = init?.body ? JSON.parse(String(init.body)) : {}
      if (String(url).endsWith("/werkzeug/ordner") && a.pfad === "D:\\Music\\Beat") {
        return antwort({ pfad: a.pfad, tracks: 1, unterordner: [{ name: "CD1", pfad: "D:\\Music\\Beat\\CD1", hat_unterordner: false, tracks: 9 }] })
      }
      return echt(url, init)
    })
    const ort = await zeigen(dienst)
    expect(ort.textContent).toContain("CD1")
    expect(koerper(holen, "/werkzeug/pruefung")).toEqual([])
    await klicken(ort, "Nur die 1 Tracks hier")
    expect(koerper(holen, "/werkzeug/pruefung")).toEqual([{ pfad: "D:\\Music\\Beat", rekursiv: false }])
    expect(ort.textContent).toContain("Moby - Porcelain.mp3")
  })

  it("im fertigen Ordner wählt der Inspektor ein Cover aus den Kandidaten", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    expect(ort.textContent).toContain("Lücken 1")
    await klicken(ort, "Air - La Femme.mp3")
    const inspektor = ort.querySelector('[aria-label="Inspektor"]') as HTMLElement
    expect(inspektor.textContent).toContain("kein Cover")
    expect(koerper(holen, "/werkzeug/cover_kandidaten")).toEqual([{ datei: AIR }])
    await klicken(inspektor, "Cover von Discogs setzen: Moon Safari, 1998")
    expect(koerper(holen, "/werkzeug/cover_setzen")).toEqual([{ datei: AIR, url: "https://i.discogs.com/gross.jpg" }])
    expect(inspektor.textContent).toContain("Cover gesetzt, 1200 px.")
    expect(ort.textContent).toContain("Lücken 0")
  })

  it("vor dem Schreiben verweist der Inspektor auf das Cover danach", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst)
    await klicken(ort, "Moby - Porcelain.mp3")
    expect(ort.textContent).toContain("Nach dem Schreiben wählst du hier das Cover")
    expect(koerper(holen, "/werkzeug/cover_kandidaten")).toEqual([])
  })

  it("eine Vorlage setzt die Häkchen auf einen Schlag", async () => {
    const { dienst } = dienstNachbau()
    const onRezept = vi.fn()
    const ort = await zeigen(dienst, { onRezept })
    await klicken(ort, "Nur Tags")
    expect(onRezept).toHaveBeenLastCalledWith({ hz432: false, cover: true, stil_jahr: true, bpm: false })
    expect(ort.textContent).toContain("Beat (Klartext)")
  })
})
