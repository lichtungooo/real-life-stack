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
const NL = String.fromCharCode(10)

function dienstNachbau(o: { soulseek?: boolean } = {}) {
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
    if (u.endsWith("/werkzeug/zustand")) return antwort({ version: "0.1.0", rezept: REZEPT, discogs: true, soulseek: Boolean(o.soulseek), ffmpeg: true, bpm_messung: true, korrekturliste: "D:\\Music\\k.csv", musikordner: "D:\\Music\\Beat" })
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
    if (u.endsWith("/werkzeug/liste_lesen")) return antwort({ tracks: String(a.text).split(NL).filter(Boolean), name: "" })
    if (u.endsWith("/werkzeug/wunschliste")) return antwort({ pfad: "x", tracks: [{ track: "Air - Unbekannt", versuche: 2, letzter: "", grund: "", quelle: "" }] })
    if (u.endsWith("/werkzeug/wunschliste_entfernen")) return antwort({ track: a.track, entfernt: true })
    if (u.endsWith("/werkzeug/laden/strom")) {
      const zeilen = [
        { fortschritt: { schritt: "laden", nr: 1, gesamt: 2, datei: "Moby - Porcelain" } },
        { ergebnis: { ordner: String.raw`D:\Music\Mein Set`, ziel: String.raw`D:\Music\Mein Set (432 Hz)`, tracks: 2, geladen: 1, fehlt: ["Air - Unbekannt"], lauf: { ziel: String.raw`D:\Music\Beat (432 Hz)`, tracks: 1, doppel: 0, pfad: "", pruefung: pruefungZiel } } },
      ]
      return new Response(zeilen.map((z) => JSON.stringify(z)).join(NL) + NL, { status: 200 })
    }
    if (u.endsWith("/werkzeug/stil_jahr/strom")) {
      const zeilen = [{ fortschritt: { schritt: "stil_jahr", nr: 1, gesamt: 1, datei: "Air - La Femme.mp3", stil: "Downtempo", jahr: 1998 } }, { ergebnis: { pfad: a.pfad } }]
      return new Response(zeilen.map((z) => JSON.stringify(z)).join(NL) + NL, { status: 200 })
    }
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
    const links = [...ort.querySelectorAll("a")].map((x) => x.getAttribute("href"))
    expect(links).toContain("https://trustdonation.org/downloads/trackforge-werkstatt-windows.exe")
    expect(links).toContain("https://trustdonation.org/downloads/trackforge-werkstatt-linux-x64.tar.gz")
  })

  it("ein roter Punkt am Zahnrad zeigt, wenn ein Werkzeug fehlt", async () => {
    const { dienst, holen } = dienstNachbau()
    const echt = holen.getMockImplementation()!
    holen.mockImplementation(async (url, init) => {
      const r = await echt(url, init)
      if (!String(url).endsWith("/werkzeug/zustand")) return r
      return antwort({ ...(await r.json()), ffmpeg: false, werkzeuge: { ffmpeg: false, sldl: true, yt_dlp: true } })
    })
    const ort = await zeigen(dienst)
    expect(ort.querySelector('[aria-label="Es fehlt etwas"]')).not.toBeNull()
    await klicken(ort, "Werkstatt-Einstellungen")
    expect(ort.textContent).toContain("ffmpeg fehlt")
    expect(ort.textContent).toContain("Fehlende Werkzeuge nachladen")
  })

  it("im Inspektor blättert ↓, Esc schließt; angeheftet springt ein Cover zum nächsten Track ohne Cover", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    await klicken(ort, "Moby - Porcelain.mp3")
    const titel = () => ort.querySelector('[aria-label="Inspektor"] header p')?.textContent
    expect(titel()).toBe("Moby - Porcelain.mp3")
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })) })
    await ruhe()
    expect(titel()).toBe("Air - La Femme.mp3")
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })) })
    await ruhe()
    expect(ort.querySelector('[aria-label="Inspektor"]')).toBeNull()

    // Angeheftet: der Inspektor öffnet mit der ersten Zeile und springt nach dem Setzen weiter.
    const anheften = [...ort.querySelectorAll("label")].find((l) => l.textContent?.includes("Inspektor anheften"))!.querySelector("input")!
    await act(async () => { anheften.click() })
    await ruhe()
    expect(titel()).toBe("Moby - Porcelain.mp3")
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })) })
    await ruhe()
    const inspektor = ort.querySelector('[aria-label="Inspektor"]') as HTMLElement
    await klicken(inspektor, "Cover von Discogs setzen: Moon Safari, 1998")
    expect(koerper(holen, "/werkzeug/cover_setzen")).toHaveLength(1)
    expect(ort.querySelector('[aria-label="Inspektor"]')).not.toBeNull()
  })

  it("öffnet den Musikordner, zeigt Rezept und alt → neu und schreibt mit dem gewählten Rezept", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst)
    expect(ort.querySelector('[aria-current="location"]')?.textContent).toBe("Beat")
    // Die Rezeptleiste: je Teil ein Schalter mit einem Wort, die Erklärung im Tooltip.
    const rezept = ort.querySelector('[aria-label="Rezept"]') as HTMLElement
    expect(rezept.textContent).toContain("Klarnamen")
    expect(knopf(rezept, "BPM").getAttribute("aria-pressed")).toBe("false")
    expect(knopf(rezept, "432 Hz").getAttribute("title")).toBe("Tonhöhe auf 432.")
    expect(ort.textContent).toContain("Moby - Porcelain.mp3")
    expect(ort.textContent).toContain("01_moby.mp3")
    expect(ort.textContent).toContain("Beat (432 Hz)")
    // Einstellungen liegen in der Schublade hinter dem Zahnrad; der rote Punkt fehlt, weil nichts fehlt.
    expect(ort.textContent).not.toContain("Discogs-Schlüssel hinterlegt")
    await klicken(ort, "Werkstatt-Einstellungen")
    const schublade = ort.querySelector('[aria-label="Werkstatt-Einstellungen"][class*="fixed"]') as HTMLElement
    expect(schublade.textContent).toContain("Discogs-Schlüssel hinterlegt")
    expect(schublade.textContent).toContain("Soulseek nicht eingerichtet")
    await klicken(schublade, "Schließen")

    // BPM dazunehmen: die Vorschau plant neu, der Lauf trägt das Rezept.
    await act(async () => { knopf(rezept, "BPM").click() })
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

  it("ein Lauf der KI im offenen Ordner führt Balken und Zeilen wie ein Lauf von Hand (DEFINITION 13.12)", async () => {
    const { dienst } = dienstNachbau()
    const ort = await zeigen(dienst)
    let weiter!: () => void
    const tor = new Promise<void>((r) => { weiter = r })
    const ziel = String.raw`D:\Music\Beat (432 Hz)`
    async function* strom() {
      yield { art: "fortschritt" as const, schritt: "klartext", nr: 1, gesamt: 2, datei: "Moby - Porcelain.mp3", mehr: { status: "ok" } }
      await tor
      const p = await dienst.pruefung(ziel)
      yield { art: "ergebnis" as const, ergebnis: { pfad: String.raw`D:\Music\Beat`, ziel, tracks: 1, doppel: 0, pruefung: p } }
    }
    await act(async () => { dienst.hintergrund.starten("lauf", String.raw`D:\Music\Beat`, () => strom()) })
    await ruhe()
    expect(ort.textContent).toContain("Die KI räumt auf")
    expect(ort.querySelector('[role="progressbar"][aria-label="Fortschritt"]')?.getAttribute("aria-valuenow")).toBe("50")
    expect(ort.querySelector('[aria-label="Lauf der KI"]')).toBeNull()
    // Von Hand startet derweil kein zweiter Lauf: Der Knopf zeigt den Balken, nicht „schreiben“.
    expect(ort.textContent).not.toContain("Tracks schreiben")
    await act(async () => { weiter() })
    await ruhe()
    expect(ort.textContent).toContain("Ergebnis öffnen")
    expect(ort.textContent).not.toContain("Die KI räumt auf")
  })

  it("ein Lauf der KI anderswo steht als Zeile mit Balken und Anhalten da", async () => {
    const { dienst } = dienstNachbau()
    const ort = await zeigen(dienst)
    async function* strom(signal: AbortSignal) {
      yield { art: "fortschritt" as const, schritt: "klartext", nr: 3, gesamt: 12, datei: "x.mp3", mehr: {} }
      await new Promise<void>((_, nein) => signal.addEventListener("abort", () => nein(new DOMException("ab", "AbortError")), { once: true }))
    }
    await act(async () => { dienst.hintergrund.starten("lauf", String.raw`D:\Music\Downtempo`, (s) => strom(s)) })
    await ruhe()
    const zeile = ort.querySelector('[aria-label="Lauf der KI"]') as HTMLElement
    expect(zeile.textContent).toContain("Die KI räumt „Downtempo“ auf · 3 von 12")
    expect((knopf(ort, "1 Tracks schreiben") as HTMLButtonElement).disabled).toBe(true)
    await klicken(zeile, "Anhalten")
    expect(ort.querySelector('[aria-label="Lauf der KI"]')).toBeNull()
    expect(dienst.hintergrund.stand()?.fehler).toContain("Angehalten")
    expect((knopf(ort, "1 Tracks schreiben") as HTMLButtonElement).disabled).toBe(false)
  })

  it("im fertigen Ordner warten „Stil und Jahr neu“ und „Cover neu prüfen“, bis die KI fertig ist", async () => {
    const { dienst } = dienstNachbau()
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    async function* strom(signal: AbortSignal) {
      yield { art: "fortschritt" as const, schritt: "klartext", nr: 1, gesamt: 4, datei: "x.mp3", mehr: {} }
      await new Promise<void>((_, nein) => signal.addEventListener("abort", () => nein(new DOMException("ab", "AbortError")), { once: true }))
    }
    expect((knopf(ort, "Stil und Jahr neu") as HTMLButtonElement).disabled).toBe(false)
    await act(async () => { dienst.hintergrund.starten("lauf", String.raw`D:\Music\Downtempo`, (s) => strom(s)) })
    await ruhe()
    expect((knopf(ort, "Stil und Jahr neu") as HTMLButtonElement).disabled).toBe(true)
    expect((knopf(ort, "Cover neu prüfen") as HTMLButtonElement).disabled).toBe(true)
    await klicken(ort.querySelector('[aria-label="Lauf der KI"]') as HTMLElement, "Anhalten")
    expect((knopf(ort, "Stil und Jahr neu") as HTMLButtonElement).disabled).toBe(false)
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
    await klicken(inspektor, "Name berichtigen")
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

  it("eine Liste wird gelesen, ohne Soulseek-Zugang steht der Hinweis, mit Zugang lädt der Knopf und führt ins Ergebnis", async () => {
    const setze = (feld: HTMLTextAreaElement | HTMLInputElement, wert: string) => {
      const proto = feld instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(feld, wert)
      feld.dispatchEvent(new Event("input", { bubbles: true }))
    }
    const ohne = dienstNachbau()
    let ort = await zeigen(ohne.dienst)
    await klicken(ort, "Liste")
    await klicken(ort, "Liste einfügen")
    await act(async () => { setze(ort.querySelector<HTMLTextAreaElement>('textarea[aria-label="Trackliste"]')!, ["Moby - Porcelain", "Air - Unbekannt"].join(NL)) })
    await klicken(ort, "Liste lesen")
    expect(ort.textContent).toContain("Soulseek-Zugang")
    expect(knopf(ort, "2 Tracks laden und schreiben").disabled).toBe(true)
    act(() => { wurzeln.forEach((w) => w.unmount()) })
    document.body.innerHTML = ""

    const mit = dienstNachbau({ soulseek: true })
    ort = await zeigen(mit.dienst)
    await klicken(ort, "Liste")
    await klicken(ort, "Liste einfügen")
    await act(async () => { setze(ort.querySelector<HTMLTextAreaElement>('textarea[aria-label="Trackliste"]')!, ["Moby - Porcelain", "Air - Unbekannt"].join(NL)) })
    await klicken(ort, "Liste lesen")
    await act(async () => { setze(ort.querySelector<HTMLInputElement>('input[aria-label="Name des Ordners"]')!, "Mein Set") })
    expect(ort.textContent).toContain("Mein Set (432 Hz)")
    await klicken(ort, "2 Tracks laden und schreiben")
    expect(koerper(mit.holen, "/werkzeug/laden/strom")[0]).toEqual({ tracks: ["Moby - Porcelain", "Air - Unbekannt"], name: "Mein Set", rezept: { hz432: true, cover: true, stil_jahr: true, bpm: false } })
    expect(ort.textContent).toContain("1 geladen · 1 in die Wunschliste")
    expect(ort.querySelector('[aria-label="nicht gefunden"]')).not.toBeNull()
    await klicken(ort, "Ergebnis öffnen")
    expect(ort.querySelector('[aria-current="location"]')?.textContent).toBe("Beat (432 Hz)")
  })

  it("die Wunschliste bringt ihre Tracks mit und streicht einen", async () => {
    const { dienst, holen } = dienstNachbau({ soulseek: true })
    const ort = await zeigen(dienst)
    await klicken(ort, "Wunschliste")
    expect(ort.textContent).toContain("2× versucht")
    expect(ort.textContent).toContain("1 Tracks laden und schreiben")
    await klicken(ort, "Air - Unbekannt aus der Wunschliste streichen")
    expect(koerper(holen, "/werkzeug/wunschliste_entfernen")).toEqual([{ track: "Air - Unbekannt" }])
  })

  it("im fertigen Ordner zieht ein Knopf Stil und Jahr nach", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    await klicken(ort, "Stil und Jahr neu")
    expect(koerper(holen, "/werkzeug/stil_jahr/strom")).toEqual([{ pfad: String.raw`D:\Music\Beat (432 Hz)` }])
    expect(ort.textContent).toContain("fertiger Ordner")
  })

  it("wechselt der Ordner während „Stil und Jahr neu“, bleibt die Maske beim neuen Ordner (Kimi, 06.10.2026)", async () => {
    const { dienst, holen } = dienstNachbau()
    const echt = holen.getMockImplementation()!
    let freigeben: () => void = () => {}
    holen.mockImplementation(async (url, init) => {
      if (String(url).endsWith("/werkzeug/stil_jahr/strom")) {
        await new Promise<void>((r) => { freigeben = r })
      }
      return echt(url, init)
    })
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    await klicken(ort, "Stil und Jahr neu")
    const quelle = ort.querySelector('[aria-label="Quelle"]') as HTMLElement
    await klicken(quelle, "Music")
    const vorher = koerper(holen, "/werkzeug/pruefung").length
    freigeben()
    await ruhe()
    expect(ort.querySelector('[aria-current="location"]')?.textContent).toBe("Music")
    expect(koerper(holen, "/werkzeug/pruefung").length).toBe(vorher)
  })

  it("ein Häkchen kurz vor dem Ordnerwechsel lässt keine Vorschau drehen (Kimi, Runde 2)", async () => {
    const { dienst, holen } = dienstNachbau()
    const ort = await zeigen(dienst)
    const fuerBeat = () => koerper(holen, "/werkzeug/vorschau").filter((k) => k.pfad === String.raw`D:\Music\Beat`).length
    const vorher = fuerBeat()
    const rezept = ort.querySelector('[aria-label="Rezept"]') as HTMLElement
    await act(async () => { knopf(rezept, "BPM").click() })
    const quelle = ort.querySelector('[aria-label="Quelle"]') as HTMLElement
    await klicken(quelle, "Music")
    await act(async () => { await new Promise((r) => setTimeout(r, 450)) })
    await ruhe()
    expect(fuerBeat()).toBe(vorher)
    expect(ort.textContent).not.toContain("Plane die neuen Namen")
  })

  it("bei offener Schublade bleibt der Inspektor bei Esc und ↓ stehen (Kimi, 06.10.2026)", async () => {
    const { dienst } = dienstNachbau()
    const ort = await zeigen(dienst, { anfangsOrt: String.raw`D:\Music\Beat (432 Hz)` })
    await klicken(ort, "Moby - Porcelain.mp3")
    await klicken(ort, "Werkstatt-Einstellungen")
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" })) })
    await act(async () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })) })
    await ruhe()
    expect(ort.querySelector('[aria-label="Werkstatt-Einstellungen"][class*="fixed"]')).toBeNull()
    expect(ort.querySelector('[aria-label="Inspektor"] header p')?.textContent).toBe("Moby - Porcelain.mp3")
  })

  it("scheitert das Nachladen der Werkzeuge, steht der Grund da (Kimi, 06.10.2026)", async () => {
    const { dienst, holen } = dienstNachbau()
    const echt = holen.getMockImplementation()!
    holen.mockImplementation(async (url, init) => {
      if (String(url).endsWith("/werkzeug/werkzeuge_laden/strom")) throw new TypeError("Failed to fetch")
      const r = await echt(url, init)
      if (!String(url).endsWith("/werkzeug/zustand")) return r
      return antwort({ ...(await r.json()), werkzeuge: { ffmpeg: true, sldl: false, yt_dlp: true } })
    })
    const ort = await zeigen(dienst)
    await klicken(ort, "Werkstatt-Einstellungen")
    await klicken(ort, "Fehlende Werkzeuge nachladen")
    expect(ort.textContent).toContain("Das Nachladen ging nicht: Failed to fetch")
  })

  it("eine unlesbare Wunschliste sagt es, statt „leer“ zu zeigen (Kimi, 06.10.2026)", async () => {
    const { dienst, holen } = dienstNachbau({ soulseek: true })
    const echt = holen.getMockImplementation()!
    holen.mockImplementation(async (url, init) => {
      if (String(url).endsWith("/werkzeug/wunschliste")) return new Response("kaputt", { status: 500 })
      return echt(url, init)
    })
    const ort = await zeigen(dienst)
    await klicken(ort, "Wunschliste")
    expect(ort.textContent).toContain("Die Wunschliste ließ sich nicht lesen")
  })

  it("eine Vorlage setzt die Häkchen auf einen Schlag", async () => {
    const { dienst } = dienstNachbau()
    const onRezept = vi.fn()
    const ort = await zeigen(dienst, { onRezept })
    const vorlage = ort.querySelector<HTMLSelectElement>('select[aria-label="Vorlage"]')!
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(vorlage, "tags")
      vorlage.dispatchEvent(new Event("change", { bubbles: true }))
    })
    await ruhe()
    expect(onRezept).toHaveBeenLastCalledWith({ hz432: false, cover: true, stil_jahr: true, bpm: false })
    expect(ort.textContent).toContain("Beat (Klartext)")
  })
})
