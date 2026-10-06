/**
 * TrackForge, was die Maske zeigt, ohne React (DEFINITION 15.2, zweite Fassung): Zeilen aus
 * Prüfung und Vorschau, ihr Zustand im Lauf, Filter, Vorlagen, die Stücke der Adresszeile.
 * Keine Regel über Musik steht hier; die Regeln und die Liste des Rezepts hält der Dienst.
 */
import type { LaufMeldung, Pruefung, Rezept, RezeptTeil, Vorschau } from "@musik/core"

/** wartet: noch nicht geschrieben · laeuft · fertig · blick: fertig mit Lücke · fehler */
export type ZeilenZustand = "wartet" | "laeuft" | "fertig" | "blick" | "fehler"

export interface Zeile {
  /**
   * Die Identität der Zeile: der volle Pfad der Quelldatei, sonst ihr Name. Zwei Alben tragen oft
   * dieselbe „01 - Intro.mp3“; nur der volle Pfad hält sie auseinander (Kimi, 06.10.2026).
   */
  id: string
  /** Der Name im Original; im fertigen Ordner der Name selbst. */
  alt: string
  /** Der neue Name nach der Vorschau, sonst leer. */
  neu: string
  /** Der volle Pfad der Datei, die heute auf der Platte liegt (für das Cover im Inspektor). */
  pfad: string
  /** Der volle Pfad, unter dem der Lauf die Datei schreibt (aus der Vorschau). */
  zielPfad: string
  ordner: string
  interpret: string
  titel: string
  jahr: number
  stil: string
  bpm: number
  coverPx: number
  album: boolean
  doppelVon: string
  logoCover: boolean
  zustand: ZeilenZustand
  meldung: string
}

const LEER: Omit<Zeile, "id" | "alt"> = {
  neu: "", pfad: "", zielPfad: "", ordner: "", interpret: "", titel: "", jahr: 0, stil: "", bpm: 0, coverPx: 0,
  album: false, doppelVon: "", logoCover: false, zustand: "wartet", meldung: "",
}

/** Die Zeilen eines Ordners aus seiner Prüfung (was die Dateien heute tragen). */
export function zeilenAusPruefung(p: Pruefung, fertigerOrdner = false): Zeile[] {
  return p.tracks.map((t) => {
    const z: Zeile = {
      ...LEER, id: t.pfad || t.datei, alt: t.datei, pfad: t.pfad ?? "", interpret: t.interpret ?? "", titel: t.titel ?? "",
      jahr: t.jahr || 0, stil: t.stil || "", bpm: Number(t.bpm ?? 0) || 0, coverPx: t.cover_px || 0,
    }
    if (fertigerOrdner) {
      z.neu = t.datei
      z.zielPfad = t.pfad ?? ""
      z.zustand = hatLuecke(z) ? "blick" : "fertig"
    }
    return z
  })
}

/**
 * Die Vorschau legt sich über die Zeilen: neuer Name, Ziel, Album, Doppel, Logo-Cover. Zugeordnet
 * wird über den vollen Pfad der Quelle; ein Dienst ohne ihn fällt auf den Namen zurück.
 */
export function mitVorschau(zeilen: readonly Zeile[], v: Vorschau): Zeile[] {
  const jePfad = new Map(zeilen.map((z) => [z.id, z]))
  const jeName = new Map(zeilen.map((z) => [z.alt, z]))
  return v.tracks.map((t) => {
    const quelle = typeof t.quelle_pfad === "string" ? t.quelle_pfad : ""
    const vorher = (quelle ? jePfad.get(quelle) : jeName.get(t.alt)) ?? { ...LEER, id: quelle || t.alt, alt: t.alt }
    return {
      ...vorher, id: quelle || vorher.id,
      neu: t.neu, zielPfad: typeof t.ziel_pfad === "string" ? t.ziel_pfad : "", ordner: t.ordner === "." ? "" : t.ordner,
      interpret: t.interpret, titel: t.titel,
      album: Boolean(t.album), doppelVon: t.doppel_von || "", logoCover: Boolean(t.cover_schrott),
    }
  })
}

export function hatLuecke(z: Zeile): boolean {
  return !z.jahr || !z.stil || !z.coverPx
}

/** Ein neues Cover in eine Zeile übernehmen; eine fertige Zeile ohne Lücke wird grün. */
export function mitCover(zeilen: readonly Zeile[], id: string, px: number): Zeile[] {
  return zeilen.map((z) => {
    if (z.id !== id) return z
    const neu = { ...z, coverPx: px }
    return z.zustand === "blick" || z.zustand === "fertig" ? { ...neu, zustand: hatLuecke(neu) ? "blick" : "fertig" } : neu
  })
}

/** Trifft eine Meldung oder geprüfte Datei diese Zeile? Über den vollen Zielpfad, sonst über den neuen Namen. */
function trifft(z: Zeile, voll: unknown, name: string): boolean {
  return typeof voll === "string" && voll !== "" && z.zielPfad !== "" ? z.zielPfad === voll : z.neu === name
}

/**
 * Eine Meldung des Laufs führt den Zustand der passenden Zeile fort. Nur die Zeile, an der die
 * Werkstatt gerade arbeitet, dreht ihr Rädchen; was sie davor bearbeitet hat, trägt den Haken
 * (Timo, 06.10.2026: „wirklich schön durchlaufen“). Ein Fehler trifft nur seine Zeile.
 */
export function mitMeldung(zeilen: readonly Zeile[], m: LaufMeldung): Zeile[] {
  if (m.art !== "fortschritt") return zeilen as Zeile[]
  const mehr = m.mehr as Record<string, unknown>
  const fehler = String(mehr.status ?? "").toLowerCase().includes("fehler")
  return zeilen.map((z) => {
    if (!trifft(z, mehr.ziel ?? mehr.pfad, m.datei)) return z.zustand === "laeuft" ? { ...z, zustand: "fertig" } : z
    const zustand: ZeilenZustand = fehler || z.zustand === "fehler" ? "fehler" : "laeuft"
    if (m.schritt === "klartext") return { ...z, zustand, meldung: String(mehr.meldung ?? mehr.cover ?? "") }
    const meldung = fehler ? String(mehr.meldung ?? "") : z.meldung
    if (m.schritt === "stil_jahr") return { ...z, zustand, meldung, stil: String(mehr.stil ?? z.stil), jahr: Number(mehr.jahr ?? z.jahr) || z.jahr }
    if (m.schritt === "bpm") return { ...z, zustand, meldung, bpm: Number(mehr.bpm ?? z.bpm) || z.bpm }
    return z
  })
}

/** Endet ein Lauf ohne Ergebnis, hört das letzte Rädchen auf: Diese Zeile ist nicht sicher fertig. */
export function ohneRaedchen(zeilen: readonly Zeile[]): Zeile[] {
  return zeilen.map((z) => (z.zustand === "laeuft" ? { ...z, zustand: "wartet" } : z))
}

/** Was der Balken gerade tut, in einem Wort. */
export function schrittName(schritt: string): string {
  return ({ klartext: "Schreibt", stil_jahr: "Stil und Jahr", bpm: "BPM", cover: "Cover", laden: "Lädt", "": "Beginnt" } as Record<string, string>)[schritt] ?? "Arbeitet"
}

/** Nach dem Lauf: die Prüfung des Ziels gibt jeder Zeile ihren Stand. */
export function mitErgebnis(zeilen: readonly Zeile[], p: Pruefung): Zeile[] {
  return zeilen.map((z) => {
    const t = p.tracks.find((x) => trifft(z, x.pfad, x.datei))
    if (!t) return z.doppelVon ? { ...z, zustand: "fertig", meldung: "Doppel, die bessere Fassung bleibt" } : z
    const neu = { ...z, pfad: t.pfad ?? z.pfad, jahr: t.jahr || 0, stil: t.stil || "", coverPx: t.cover_px || 0, bpm: Number(t.bpm ?? z.bpm) || 0 }
    return { ...neu, zustand: z.zustand === "fehler" ? "fehler" : hatLuecke(neu) ? "blick" : "fertig" }
  })
}

export type Filter = "alle" | "luecken" | "doppel" | "fehler"

export const FILTER: { id: Filter; label: string }[] = [
  { id: "alle", label: "Alle" },
  { id: "luecken", label: "Lücken" },
  { id: "doppel", label: "Doppel" },
  { id: "fehler", label: "Fehler" },
]

export function passt(z: Zeile, f: Filter): boolean {
  if (f === "luecken") return hatLuecke(z)
  if (f === "doppel") return Boolean(z.doppelVon)
  if (f === "fehler") return z.zustand === "fehler"
  return true
}

export function filterZahlen(zeilen: readonly Zeile[]): Record<Filter, number> {
  return Object.fromEntries(FILTER.map((f) => [f.id, zeilen.filter((z) => passt(z, f.id)).length])) as Record<Filter, number>
}

/**
 * Vorlagen setzen Häkchen. Sie nennen Ids aus dem Rezept des Dienstes; eine Id, die der Dienst
 * nicht kennt, bleibt wirkungslos. Was die Vorlage nicht nennt, folgt der Vorgabe.
 */
export interface Vorlage { id: string; label: string; setzt: Rezept }

export const VORLAGEN: Vorlage[] = [
  { id: "alles", label: "Alles", setzt: { hz432: true, cover: true, stil_jahr: true, doppel_beste: true } },
  { id: "tags", label: "Nur Tags", setzt: { hz432: false, cover: true, stil_jahr: true, bpm: false } },
  { id: "432", label: "Nur 432 Hz", setzt: { hz432: true, cover: false, stil_jahr: false, bpm: false } },
]

export function mitVorlage(teile: readonly RezeptTeil[], v: Vorlage): Rezept {
  return Object.fromEntries(teile.filter((t) => !t.immer).map((t) => [t.id, v.setzt[t.id] ?? t.vorgabe !== false]))
}

/** Welche Vorlage gerade gilt, sonst `null` (eigene Auswahl). */
export function aktiveVorlage(teile: readonly RezeptTeil[], r: Rezept, vorlagen: readonly Vorlage[] = VORLAGEN): string | null {
  const gleich = (a: Rezept) => Object.keys(a).every((k) => a[k] === r[k])
  return vorlagen.find((v) => gleich(mitVorlage(teile, v)))?.id ?? null
}

/** Die Stücke der Adresszeile: jedes mit seinem Pfad. `D:\Music\Beat` → `D:\`, `Music`, `Beat`. */
export function pfadStuecke(pfad: string): { name: string; pfad: string }[] {
  // Linux und Mac: „/home/emil/Music“ → „/“, „home“, „emil“, „Music“, verbunden mit „/“.
  if (pfad.startsWith("/")) {
    const stuecke = pfad.split("/").filter(Boolean)
    return [{ name: "/", pfad: "/" }, ...stuecke.map((name, i) => ({ name, pfad: "/" + stuecke.slice(0, i + 1).join("/") }))]
  }
  const teile = pfad.split(/[\\/]+/).filter(Boolean)
  return teile.map((name, i) => {
    const bis = teile.slice(0, i + 1)
    const p = /^[A-Za-z]:$/.test(bis[0]) ? `${bis[0]}\\${bis.slice(1).join("\\")}` : bis.join("\\")
    return { name: i === 0 && /^[A-Za-z]:$/.test(name) ? `${name}\\` : name, pfad: p }
  })
}

/** Der Name des Ziels neben dem Original, wie der Dienst ihn bildet. */
export function zielName(pfad: string, r: Rezept): string {
  const name = pfad.split(/[\\/]/).filter(Boolean).pop() ?? pfad
  return `${name} ${r.hz432 === false ? "(Klartext)" : "(432 Hz)"}`
}

/** Ab so vielen Tracks lädt ein Ordner erst auf Wunsch (Vorschau fragt Beatport, das dauert). */
export const SOFORT_BIS = 400
