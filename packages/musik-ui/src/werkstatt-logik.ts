/**
 * Was die Fläche zeigt, ohne React: Kacheln des Bestands, Lücken der Prüfung, Fortschritt des Laufs.
 * Keine Regel über Musik steht hier; die Regeln hält der Werkstatt-Dienst (REGELN.md).
 */
import type { Bestand, LaufMeldung, Pruefung } from "@musik/core"

export type Kachel = { schluessel: string; label: string; wert: number; luecke: boolean }

/** Die bekannten Zahlen des Bestands in fester Reihenfolge; unbekannte Zahlen folgen, nichts geht verloren. */
const BESTAND_KACHELN: [string, string, boolean][] = [
  ["tracks", "Tracks", false],
  ["in_432", "in 432 Hz", false],
  ["ohne_jahr", "ohne Jahr", true],
  ["ohne_stil", "ohne Stil", true],
  ["ohne_cover", "ohne Cover", true],
  ["stil_uneinheitlich", "Stil uneinheitlich", true],
]

export function bestandKacheln(b: Bestand): Kachel[] {
  const bekannt = BESTAND_KACHELN.map(([schluessel, label, istLuecke]) => {
    const wert = Number(b[schluessel] ?? 0)
    return { schluessel, label, wert, luecke: istLuecke && wert > 0 }
  })
  const unbekannt = Object.entries(b)
    .filter(([k, v]) => typeof v === "number" && !BESTAND_KACHELN.some(([s]) => s === k))
    .map(([k, v]) => ({ schluessel: k, label: k.replace(/_/g, " "), wert: v as number, luecke: false }))
  return [...bekannt, ...unbekannt]
}

export const LUECKEN_TEXT: Record<string, string> = {
  ohne_jahr: "ohne Jahr",
  ohne_stil: "ohne Stil",
  ohne_cover: "ohne Cover",
  stil_uneinheitlich: "Stil nicht im Format „Stil / Stil“",
}

export function lueckenZeilen(p: Pruefung): { schluessel: string; text: string; dateien: string[] }[] {
  return Object.entries(p.luecken ?? {}).map(([schluessel, dateien]) => ({
    schluessel,
    text: LUECKEN_TEXT[schluessel] ?? schluessel.replace(/_/g, " "),
    dateien,
  }))
}

export function allesSauber(p: Pruefung): boolean {
  return Object.values(p.luecken ?? {}).every((d) => d.length === 0)
}

export const SCHRITT_TEXT: Record<string, string> = {
  klartext: "Namen, 432 Hz, Tags, Cover",
  stil_jahr: "Stil und Jahr",
}

export type LaufStand = {
  schritt: string
  nr: number
  gesamt: number
  zeilen: string[]
  fertig: boolean
  fehler: string
}

export const LAUF_ANFANG: LaufStand = { schritt: "", nr: 0, gesamt: 0, zeilen: [], fertig: false, fehler: "" }

/** Führt den Stand des Laufs mit jeder Meldung fort; die letzten 200 Zeilen bleiben sichtbar. */
export function laufWeiter(stand: LaufStand, m: LaufMeldung): LaufStand {
  if (m.art === "fehler") return { ...stand, fehler: m.text, fertig: true }
  if (m.art === "ergebnis") return { ...stand, fertig: true }
  const extra = m.schritt === "klartext" ? String(m.mehr.cover ?? "") : String(m.mehr.stil ?? "")
  const zeile = `${m.nr}/${m.gesamt}  ${m.datei}${extra ? `  ·  ${extra}` : ""}`
  return { ...stand, schritt: m.schritt, nr: m.nr, gesamt: m.gesamt, zeilen: [...stand.zeilen, zeile].slice(-200) }
}

export function prozent(stand: LaufStand): number {
  return stand.gesamt ? Math.round((stand.nr / stand.gesamt) * 100) : 0
}
