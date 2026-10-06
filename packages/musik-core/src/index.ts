/**
 * Musik-Werkstatt, Kern: die Formen der Antworten und der Weg zum Werkstatt-Dienst.
 *
 * Definition: docs/DEFINITION.md Teil 15 (freigegeben von Timo am 05.10.2026).
 * Der Dienst ist Track-Forge auf dem eigenen Rechner (http://127.0.0.1:8765). Er hält alle Regeln
 * (track-forge/REGELN.md); dieser Kern wiederholt keine. Er kennt nur die Formen und den Weg.
 * Unbekannte Angaben in einer Antwort bleiben erhalten (Regel 15.5.4).
 */

import { hintergrundLauf } from "./hintergrund.js"
export { hintergrundLauf, gleicherOrt, type HintergrundStand, type HintergrundMeldung, type HintergrundLauf, type HintergrundErgebnis, type HintergrundHoerer } from "./hintergrund.js"

export const WERKSTATT_VORGABE = "http://127.0.0.1:8765"

/** Eine Antwort darf mehr tragen, als wir kennen; nichts davon wird verworfen. */
type Offen = { [weitere: string]: unknown }

export type WerkzeugBeschreibung = Offen & {
  name: string
  beschreibung: string
  schreibt: boolean
  parameter: { name: string; pflicht: boolean; vorgabe: unknown; typ: string }[]
}

export type Gesundheit = Offen & { name: string; version: string; werkzeuge: string[] }

export type Unterordner = Offen & { name: string; pfad: string; hat_unterordner: boolean; tracks: number }
export type Ordner = Offen & { pfad: string; unterordner: Unterordner[]; tracks: number; fehler?: string }

export type Bestand = Offen & {
  pfad: string
  tracks: number
  formate: Record<string, number>
  in_432: number
  ohne_jahr: number
  ohne_stil: number
  ohne_cover: number
  stil_uneinheitlich: number
  ergebnis_ordner: string
}

export type VorschauTrack = Offen & {
  alt: string
  neu: string
  ordner: string
  interpret: string
  titel: string
  album: boolean
  laenge: number
  doppel_von: string
  /** Volle Pfade von Quelle und Ziel, damit gleiche Namen in zwei Ordnern nie verwechselt werden. */
  quelle_pfad?: string
  ziel_pfad?: string
  cover_schrott: boolean
}
export type Vorschau = Offen & { pfad: string; ziel: string; tracks: VorschauTrack[] }

export type PruefTrack = Offen & {
  datei: string
  /** Der volle Pfad, für Werkzeuge an einer einzelnen Datei (Cover). */
  pfad?: string
  bpm?: number
  interpret: string
  titel: string
  jahr: number
  stil: string
  cover_px: number
  in_432: boolean
}
export type Pruefung = Offen & {
  pfad: string
  tracks: PruefTrack[]
  luecken: Record<string, string[]>
}

/** Ein Cover zur Wahl (15.3): `url` groß, `vorschau` klein, beides öffentliche https-Adressen. */
export type CoverKandidat = Offen & { quelle: string; release: string; jahr: number; url: string; vorschau: string }
export type CoverKandidaten = Offen & { datei: string; kandidaten: CoverKandidat[]; grund?: string }
export type CoverBild = Offen & { datei: string; px: number; bild: string }
export type CoverGesetzt = Offen & { gesetzt: boolean; px?: number; grund?: string }

export type LaufErgebnis = Offen & { pfad: string; ziel: string; tracks: number; doppel: number; pruefung: Pruefung; rezept?: Rezept }

/** Ein Teil des Rezepts, wie der Dienst ihn nennt (die eine Liste, DEFINITION 15.2). `immer`: gehört zu jedem Lauf. */
export type RezeptTeil = Offen & { id: string; titel: string; satz: string; immer?: boolean; vorgabe?: boolean }
/** Die Häkchen eines Laufs: Id des Teils → an oder aus. Unbekannte Ids verwirft der Dienst. */
export type Rezept = Record<string, boolean>

export type Zustand = Offen & {
  version: string
  rezept: RezeptTeil[]
  discogs: boolean
  soulseek: boolean
  ffmpeg: boolean
  bpm_messung: boolean
  korrekturliste: string
  musikordner: string
  /** Welche Werkzeuge bereitliegen: ffmpeg (432 Hz), sldl (Soulseek), yt_dlp (Mixe). */
  werkzeuge?: Record<string, boolean>
}

/** Die Vorgaben eines Rezepts aus den Teilen des Dienstes. */
export function rezeptVorgabe(teile: readonly RezeptTeil[]): Rezept {
  return Object.fromEntries(teile.filter((t) => !t.immer).map((t) => [t.id, t.vorgabe !== false]))
}

/** Eine Zeile aus einem Datenstrom des Dienstes: Fortschritt, am Ende Ergebnis oder Fehler. */
export type StromMeldung<E> =
  | { art: "fortschritt"; schritt: string; nr: number; gesamt: number; datei: string; mehr: Offen }
  | { art: "ergebnis"; ergebnis: E }
  | { art: "fehler"; text: string }
export type LaufMeldung = StromMeldung<LaufErgebnis>

/** Eine Liste „Interpret - Titel“ aus einer Quelle (DEFINITION 15.8). */
export type TrackListe = Offen & { tracks: string[]; name?: string; grund?: string; quelle?: string; sicherheit?: string; url?: string }
export type LadenErgebnis = Offen & { ordner?: string; ziel?: string; tracks?: number; geladen: number; fehlt?: string[]; lauf?: LaufErgebnis | null; grund?: string }
export type WunschTrack = Offen & { track: string; versuche: number; letzter: string; grund: string; quelle: string }
export type SoulseekStand = Offen & { eingerichtet: boolean; benutzer: string; suche: Record<string, number | string | boolean> }

export class WerkstattFehler extends Error {
  constructor(public readonly status: number, text: string) {
    super(text)
  }
}

/** Liest einen NDJSON-Datenstrom Zeile für Zeile; unlesbare Zeilen fallen sichtbar als Fehler-Meldung an. */
export async function* zeilenLesen<E = LaufErgebnis>(strom: ReadableStream<Uint8Array>): AsyncGenerator<StromMeldung<E>> {
  const leser = strom.pipeThrough(new TextDecoderStream()).getReader()
  let rest = ""
  for (;;) {
    const { value, done } = await leser.read()
    if (value) rest += value
    const zeilen = rest.split("\n")
    rest = done ? "" : zeilen.pop() ?? ""
    for (const zeile of zeilen) {
      if (zeile.trim()) yield meldungAus<E>(zeile)
    }
    if (done) return
  }
}

export function meldungAus<E = LaufErgebnis>(zeile: string): StromMeldung<E> {
  let daten: Offen
  try {
    daten = JSON.parse(zeile) as Offen
  } catch {
    return { art: "fehler", text: `Unlesbare Zeile vom Dienst: ${zeile.slice(0, 80)}` }
  }
  if (daten.fortschritt && typeof daten.fortschritt === "object") {
    const f = daten.fortschritt as Offen
    return {
      art: "fortschritt",
      schritt: String(f.schritt ?? ""),
      nr: Number(f.nr ?? 0),
      gesamt: Number(f.gesamt ?? 0),
      datei: String(f.datei ?? ""),
      mehr: f,
    }
  }
  if (daten.ergebnis) return { art: "ergebnis", ergebnis: daten.ergebnis as E }
  if (daten.fehler) return { art: "fehler", text: String(daten.fehler) }
  return { art: "fehler", text: `Unbekannte Zeile vom Dienst: ${zeile.slice(0, 80)}` }
}

/** Der Weg zur Werkstatt. `holen` ist austauschbar, damit Tests keinen Dienst brauchen. */
export function werkstatt(basis: string = WERKSTATT_VORGABE, holen: typeof fetch = (...a) => fetch(...a)) {
  const adresse = basis.replace(/\/+$/, "")

  async function rufen<T>(name: string, angaben: Record<string, unknown> = {}): Promise<T> {
    const r = await holen(`${adresse}/werkzeug/${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(angaben),
    })
    if (!r.ok) throw new WerkstattFehler(r.status, await r.text())
    return (await r.json()) as T
  }

  /** Ein Werkzeug mit Fortschritt: der Datenstrom unter `/werkzeug/<name>/strom`. */
  async function* strom<E>(name: string, angaben: Record<string, unknown>, signal?: AbortSignal): AsyncGenerator<StromMeldung<E>> {
    const r = await holen(`${adresse}/werkzeug/${encodeURIComponent(name)}/strom`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(angaben),
      signal,
    })
    if (!r.ok || !r.body) {
      yield { art: "fehler", text: r.ok ? "Der Dienst gab keinen Datenstrom." : await r.text() }
      return
    }
    yield* zeilenLesen<E>(r.body)
  }

  return {
    adresse,
    /** Ein Lauf, den die KI startet; Maske und Widget lesen ihn mit (DEFINITION 13.12). */
    hintergrund: hintergrundLauf(),
    async gesundheit(): Promise<Gesundheit> {
      const r = await holen(`${adresse}/gesundheit`)
      if (!r.ok) throw new WerkstattFehler(r.status, await r.text())
      return (await r.json()) as Gesundheit
    },
    werkzeuge: async (): Promise<WerkzeugBeschreibung[]> => {
      const r = await holen(`${adresse}/werkzeuge`)
      if (!r.ok) throw new WerkstattFehler(r.status, await r.text())
      return (await r.json()) as WerkzeugBeschreibung[]
    },
    ordner: (pfad = "") => rufen<Ordner>("ordner", { pfad }),
    bestand: (pfad: string, rekursiv = true) => rufen<Bestand>("bestand", { pfad, rekursiv }),
    zustand: () => rufen<Zustand>("zustand"),
    einstellungen: (e: { korrekturliste?: string; musikordner?: string; discogs_schluessel?: string }) =>
      rufen<Offen & { korrekturliste: string; musikordner: string; discogs: boolean }>("einstellungen", e),
    vorschau: (pfad: string, rekursiv = true, rezept?: Rezept) => rufen<Vorschau>("vorschau", { pfad, rekursiv, ...(rezept ? { rezept } : {}) }),
    pruefung: (pfad: string, rekursiv = true) => rufen<Pruefung>("pruefung", { pfad, rekursiv }),
    korrektur: (datei: string, interpret: string, titel: string) =>
      rufen<Offen>("korrektur", { datei, interpret, titel }),
    coverKandidaten: (datei: string) => rufen<CoverKandidaten>("cover_kandidaten", { datei }),
    coverBild: (datei: string) => rufen<CoverBild>("cover_bild", { datei }),
    /** Aus einer Adresse (`url`) oder einem eigenen Bild (`bild` als data-URL); nur in fertigen Ordnern. */
    coverSetzen: (datei: string, quelle: { url: string } | { bild: string }) => rufen<CoverGesetzt>("cover_setzen", { datei, ...quelle }),
    aufraeumen: (pfad: string, bestaetigt = false) => rufen<Offen>("aufraeumen", { pfad, bestaetigt }),
    lauf: (pfad: string, rekursiv = true, signal?: AbortSignal, rezept?: Rezept) =>
      strom<LaufErgebnis>("lauf", { pfad, rekursiv, ...(rezept ? { rezept } : {}) }, signal),
    // Die Quellen (DEFINITION 15.8)
    liste: (text: string, dateiname = "") => rufen<TrackListe>("liste_lesen", { text, dateiname }),
    mix: (url: string, klang = false, signal?: AbortSignal) => strom<TrackListe>("mix_tracklist", { url, klang }, signal),
    shazam: (cookies = "") => rufen<TrackListe>("shazam_bibliothek", { cookies }),
    laden: (tracks: string[], name: string, rezept?: Rezept, signal?: AbortSignal) =>
      strom<LadenErgebnis>("laden", { tracks, name, ...(rezept ? { rezept } : {}) }, signal),
    wunschliste: () => rufen<Offen & { pfad: string; tracks: WunschTrack[] }>("wunschliste"),
    wunschlisteEntfernen: (track: string) => rufen<Offen & { entfernt: boolean }>("wunschliste_entfernen", { track }),
    soulseek: (werte?: Record<string, unknown>) => rufen<SoulseekStand>("soulseek_einstellungen", werte ? { werte } : {}),
    stilJahr: (pfad: string, signal?: AbortSignal) => strom<Offen & { pruefung?: Pruefung; grund?: string }>("stil_jahr", { pfad }, signal),
    /** Fehlende Werkzeuge für dieses System nachladen (ffmpeg, sldl, yt-dlp), mit Fortschritt. */
    werkzeugeLaden: (welche = "alle", signal?: AbortSignal) =>
      strom<Offen & { werkzeuge: Record<string, boolean>; fehler: Record<string, string> }>("werkzeuge_laden", { welche }, signal),
    coverNachzug: (pfad: string) => rufen<Offen & { geaendert?: number; pruefung?: Pruefung; grund?: string }>("cover_nachzug", { pfad }),
  }
}

export type Werkstatt = ReturnType<typeof werkstatt>

/** Der Elternordner eines Pfads, für den Weg zurück im Ordnerbaum; "" heißt: die Laufwerke. */
export function elternPfad(pfad: string): string {
  const ohne = pfad.replace(/[\\/]+$/, "")
  if (/^[A-Za-z]:$/.test(ohne)) return ""
  const i = Math.max(ohne.lastIndexOf("\\"), ohne.lastIndexOf("/"))
  if (i < 0) return ""
  const eltern = ohne.slice(0, i)
  if (eltern === "" && ohne.startsWith("/")) return "/"
  return /^[A-Za-z]:$/.test(eltern) ? `${eltern}\\` : eltern
}

/** Ein fertiger Ordner trägt „(432 Hz)“ oder, ohne 432 Hz, „(Klartext)“ im Namen; die Werkstatt löscht ihn nie (Regel 15.5.2). */
export function istErgebnisOrdner(pfad: string): boolean {
  return /\((432 Hz|Klartext)\)[\\/]*$/.test(pfad)
}

export { musikKiAngebot, type MusikKiAngebot, type MusikKiWerkzeug } from "./ki-angebot.js"

/** Liegt eine Datei in einem fertigen Ordner? Nur dort setzt die Werkstatt ein Cover (15.3). */
export function liegtImErgebnis(datei: string): boolean {
  return /\((432 Hz|Klartext)\)[\\/]/.test(datei)
}
