/**
 * TaxForge, der Weg (DEFINITION 16.3 und 16.6): welche Schritte es gibt, wo der Mensch gerade steht,
 * und was der eine Hauptknopf als Nächstes anbietet. Dazu die Filter der Buchungen und die Zahlen
 * in deutscher Schreibweise. Rein, ohne React.
 */
import type { Bestand, Frage, Rechnung, Zeile } from "./index.js"

/** Die fünf Schritte, eine Liste (16.5). */
export const SCHRITTE = [
  { id: "sammeln", titel: "Sammeln" },
  { id: "sichten", titel: "Sichten" },
  { id: "fragen", titel: "Fragen" },
  { id: "rechnen", titel: "Rechnen" },
  { id: "erklaeren", titel: "Erklären" },
] as const

export type SchrittId = (typeof SCHRITTE)[number]["id"]

export type SchrittStand = {
  /** Der Schritt, an dem der Mensch gerade steht. */
  jetzt: SchrittId
  /** Je Schritt: erledigt, jetzt oder später, mit einer Zahl, wo eine passt. */
  schritte: { id: SchrittId; titel: string; zustand: "erledigt" | "jetzt" | "spaeter"; zahl?: number }[]
  /** Was der Hauptknopf sagt. */
  knopf: string
  /** Ein Satz über dem Knopf, warum dieser Schritt dran ist. */
  satz: string
}

const kettenBruch = (b: Bestand) => (Array.isArray(b.kette) ? b.kette : [])

/** Wo steht der Mensch? Der erste Schritt, der noch nicht erledigt ist. */
export function schrittStand(b: Bestand | null, fragen: Frage[] | null, r: Rechnung | null): SchrittStand {
  const brueche = b ? kettenBruch(b) : []
  const offen = fragen?.length ?? b?.offen ?? 0
  let jetzt: SchrittId
  let knopf: string
  let satz: string
  if (!b || b.auszuege === 0) {
    jetzt = "sammeln"
    knopf = "Unterlagen sammeln"
    satz = "Für dieses Jahr liegen noch keine Kontoauszüge vor."
  } else if (brueche.length > 0) {
    jetzt = "sichten"
    knopf = "Auszüge prüfen"
    satz = `Die Kontostände gehen an ${brueche.length === 1 ? "einer Stelle" : `${brueche.length} Stellen`} nicht auf. Erst wenn jeder Cent stimmt, wird gerechnet.`
  } else if (offen > 0) {
    jetzt = "fragen"
    knopf = offen === 1 ? "1 Frage beantworten" : `${offen} Fragen beantworten`
    satz = `Noch ${offen === 1 ? "eine Frage" : `${offen} Fragen`} bis zur Rechnung ${b.jahr}.`
  } else if (!r || !r.gerechnet || r.entwurf) {
    jetzt = "rechnen"
    knopf = `Rechnung ${b.jahr} aufstellen`
    satz = "Alle Buchungen sind zugeordnet."
  } else {
    jetzt = "erklaeren"
    knopf = "Ausfüllzettel öffnen"
    satz = `Die Rechnung ${b.jahr} steht. Jetzt geht es in die Erklärung.`
  }
  const reihe = SCHRITTE.map((s) => s.id)
  const i = reihe.indexOf(jetzt)
  return {
    jetzt, knopf, satz,
    schritte: SCHRITTE.map((s, k) => ({
      id: s.id, titel: s.titel,
      zustand: k < i ? "erledigt" : k === i ? "jetzt" : "spaeter",
      ...(s.id === "fragen" && offen > 0 ? { zahl: offen } : {}),
      ...(s.id === "sichten" && brueche.length > 0 ? { zahl: brueche.length } : {}),
    })),
  }
}

/** Ein Dezimaltext des Dienstes ("-104.86") als Zahl. Unlesbares wird 0, nie ein Absturz. */
export function betragZahl(text: string | null | undefined): number {
  const n = Number(text)
  return Number.isFinite(n) ? n : 0
}

/** 1234.5 → „1.234,50 €“ */
export function euro(wert: string | number | null | undefined): string {
  const n = typeof wert === "number" ? wert : betragZahl(wert)
  return `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
}

/** Die Filter der Buchungen, eine Liste (16.6). */
export const FILTER = [
  { id: "alle", titel: "Alle" },
  { id: "offen", titel: "Offen" },
  { id: "einnahmen", titel: "Einnahmen" },
  { id: "ausgaben", titel: "Ausgaben" },
  { id: "neutral", titel: "Neutral" },
] as const

export type FilterId = (typeof FILTER)[number]["id"]

/** Passt eine Zeile zum Filter? Die Art einer Kategorie kommt vom Dienst (`arten`: Id → Art). */
export function passt(z: Zeile, f: FilterId, arten: Record<string, string>): boolean {
  if (f === "alle") return true
  if (f === "offen") return z.quelle === "offen" || !z.kategorie
  const art = arten[z.kategorie]
  if (f === "neutral") return art === "neutral"
  if (f === "einnahmen") return art === "einnahme"
  return art === "ausgabe"
}

export function filterZahlen(zeilen: Zeile[], arten: Record<string, string>): Record<FilterId, number> {
  return Object.fromEntries(FILTER.map((f) => [f.id, zeilen.filter((z) => passt(z, f.id, arten)).length])) as Record<FilterId, number>
}

/**
 * Eine Regel aus einer Buchung, für „bei gleichen Buchungen merken“: die ersten Wörter des Gegenübers,
 * als regulärer Ausdruck ohne Sonderzeichen. Leer, wenn nichts Tragfähiges da ist.
 */
export function regelAus(text: string): string {
  const woerter = text.split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}-]/gu, "")).filter((w) => w.length > 1)
  return woerter.slice(0, 2).join(" ").toLowerCase()
}
