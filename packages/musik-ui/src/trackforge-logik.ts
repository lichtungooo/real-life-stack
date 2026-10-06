/**
 * TrackForge, was die Maske zeigt, ohne React (DEFINITION 15.2, zweite Fassung): Zeilen aus
 * Prüfung und Vorschau, ihr Zustand im Lauf, Filter, Vorlagen, die Stücke der Adresszeile.
 * Keine Regel über Musik steht hier; die Regeln und die Liste des Rezepts hält der Dienst.
 */
import type { LaufMeldung, Pruefung, Rezept, RezeptTeil, Vorschau } from "@musik/core"

/** wartet: noch nicht geschrieben · laeuft · fertig · blick: fertig mit Lücke · fehler */
export type ZeilenZustand = "wartet" | "laeuft" | "fertig" | "blick" | "fehler"

export interface Zeile {
  /** Der Name im Original; im fertigen Ordner der Name selbst. */
  alt: string
  /** Der neue Name nach der Vorschau, sonst leer. */
  neu: string
  /** Der volle Pfad der Datei, die heute auf der Platte liegt (für das Cover im Inspektor). */
  pfad: string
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

const LEER: Omit<Zeile, "alt"> = {
  neu: "", pfad: "", ordner: "", interpret: "", titel: "", jahr: 0, stil: "", bpm: 0, coverPx: 0,
  album: false, doppelVon: "", logoCover: false, zustand: "wartet", meldung: "",
}

/** Die Zeilen eines Ordners aus seiner Prüfung (was die Dateien heute tragen). */
export function zeilenAusPruefung(p: Pruefung, fertigerOrdner = false): Zeile[] {
  return p.tracks.map((t) => {
    const z: Zeile = {
      ...LEER, alt: t.datei, pfad: t.pfad ?? "", interpret: t.interpret ?? "", titel: t.titel ?? "", jahr: t.jahr || 0,
      stil: t.stil || "", bpm: Number(t.bpm ?? 0) || 0, coverPx: t.cover_px || 0,
    }
    if (fertigerOrdner) {
      z.neu = t.datei
      z.zustand = hatLuecke(z) ? "blick" : "fertig"
    }
    return z
  })
}

/** Die Vorschau legt sich über die Zeilen: neuer Name, Album, Doppel, Logo-Cover. Neue Tracks kommen dazu. */
export function mitVorschau(zeilen: readonly Zeile[], v: Vorschau): Zeile[] {
  const je = new Map(zeilen.map((z) => [z.alt, z]))
  return v.tracks.map((t) => ({
    ...(je.get(t.alt) ?? { ...LEER, alt: t.alt }),
    neu: t.neu, ordner: t.ordner === "." ? "" : t.ordner, interpret: t.interpret, titel: t.titel,
    album: Boolean(t.album), doppelVon: t.doppel_von || "", logoCover: Boolean(t.cover_schrott),
  }))
}

export function hatLuecke(z: Zeile): boolean {
  return !z.jahr || !z.stil || !z.coverPx
}

/** Ein neues Cover in eine Zeile übernehmen; eine fertige Zeile ohne Lücke wird grün. */
export function mitCover(zeilen: readonly Zeile[], alt: string, px: number): Zeile[] {
  return zeilen.map((z) => {
    if (z.alt !== alt) return z
    const neu = { ...z, coverPx: px }
    return z.zustand === "blick" || z.zustand === "fertig" ? { ...neu, zustand: hatLuecke(neu) ? "blick" : "fertig" } : neu
  })
}

/** Eine Meldung des Laufs trägt den neuen Namen; sie führt den Zustand der passenden Zeile fort. */
export function mitMeldung(zeilen: readonly Zeile[], m: LaufMeldung): Zeile[] {
  if (m.art !== "fortschritt") return zeilen as Zeile[]
  return zeilen.map((z) => {
    if (z.neu !== m.datei) return z
    const mehr = m.mehr as Record<string, unknown>
    if (m.schritt === "klartext") {
      const fehler = String(mehr.status ?? "").toLowerCase().includes("fehler")
      return { ...z, zustand: fehler ? "fehler" : "laeuft", meldung: String(mehr.meldung ?? mehr.cover ?? "") }
    }
    if (m.schritt === "stil_jahr") return { ...z, stil: String(mehr.stil ?? z.stil), jahr: Number(mehr.jahr ?? z.jahr) || z.jahr }
    if (m.schritt === "bpm") return { ...z, bpm: Number(mehr.bpm ?? z.bpm) || z.bpm }
    return z
  })
}

/** Nach dem Lauf: die Prüfung des Ziels gibt jeder Zeile ihren Stand. */
export function mitErgebnis(zeilen: readonly Zeile[], p: Pruefung): Zeile[] {
  const je = new Map(p.tracks.map((t) => [t.datei, t]))
  return zeilen.map((z) => {
    const t = je.get(z.neu)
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
