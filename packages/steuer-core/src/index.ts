/**
 * TaxForge, Kern: die Formen der Antworten und der Weg zum Werkstatt-Dienst.
 *
 * Definition: docs/DEFINITION.md Teil 16 (freigegeben von Timo am 07.10.2026, Stufe 1).
 * Der Dienst liegt im Stack unter `werkstatt/taxforge/` und läuft auf dem eigenen Rechner
 * (http://127.0.0.1:8766). Er hält alle Regeln: Kategorien, Rechnen, Fragen. Dieser Kern
 * wiederholt keine; er kennt die Formen, den Weg und die Reihenfolge der Schritte.
 * Unbekannte Angaben in einer Antwort bleiben erhalten (Regel 16.9.6).
 */

export const TAXFORGE_VORGABE = "http://127.0.0.1:8766"

/** Eine Antwort darf mehr tragen, als wir kennen; nichts davon wird verworfen. */
type Offen = { [weitere: string]: unknown }

export type Gesundheit = Offen & { name: string; version: string; werkzeuge: string[] }

export type Kategorie = Offen & {
  id: string
  name: string
  art: "einnahme" | "ausgabe" | "neutral" | string
  bereich: string
  erklaerung: string
}

export type Zustand = Offen & { name: string; version: string; mandanten: string[]; kategorien: Kategorie[]; schritte: string[] }

export type MandantKurz = Offen & { id: string; name: string; art: string; steuernummer: string; finanzamt: string; konten: string[] }

export type Bestand = Offen & {
  mandant: string
  jahr: string
  auszuege: number
  monate_mit_buchungen: string[]
  monate_ohne_auszug: string[]
  /** „geht auf den Cent auf“ oder die Liste der Brüche. */
  kette: string | string[]
  fremde_auszuege: string[]
  buchungen: number
  offen: number
}

export type Zeile = Offen & {
  id: string
  datum: string
  art: string
  text: string
  /** Betrag als Dezimaltext mit Punkt, etwa "-104.86". */
  betrag: string
  auszug: string
  kategorie: string
  beschreibung: string
  grund: string
  quelle: "antwort" | "regel" | "offen" | string
}

export type Frage = Offen & { id: string; datum: string; betrag: string; frage: string; grund: string; vorschlaege: string[] }

export type Rechnung = Offen & {
  gerechnet: boolean
  grund?: string[]
  jahr?: string
  einnahmen?: string
  ausgaben?: string
  ergebnis?: string
  neutral?: string
  uebertrag?: string | null
  bestand_ende?: string | null
  je_kategorie?: Record<string, string>
  offen?: string[]
  entwurf?: boolean
  datei?: string
}

export type Zettel = Offen & {
  jahr?: string
  gerechnet?: boolean
  bereiche?: Record<string, { einnahmen: string; ausgaben: string }>
  je_kategorie?: Record<string, string>
  hinweis?: string
}

export type Sammelbericht = Offen & { mandant: string; jahr: string; bericht: Offen[] }

export class TaxForgeFehler extends Error {
  constructor(public readonly status: number, text: string) {
    super(text)
  }
}

/** Der Weg zur Werkstatt. `holen` ist austauschbar, damit Tests keinen Dienst brauchen. */
export function taxforge(basis: string = TAXFORGE_VORGABE, holen: typeof fetch = (...a) => fetch(...a)) {
  const adresse = basis.replace(/\/+$/, "")

  async function rufen<T>(name: string, angaben: Record<string, unknown> = {}): Promise<T> {
    const r = await holen(`${adresse}/werkzeug/${encodeURIComponent(name)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(angaben),
    })
    if (!r.ok) throw new TaxForgeFehler(r.status, await r.text())
    return (await r.json()) as T
  }

  return {
    adresse,
    async gesundheit(): Promise<Gesundheit> {
      const r = await holen(`${adresse}/gesundheit`)
      if (!r.ok) throw new TaxForgeFehler(r.status, await r.text())
      return (await r.json()) as Gesundheit
    },
    zustand: () => rufen<Zustand>("zustand"),
    mandanten: () => rufen<MandantKurz[]>("mandanten"),
    mandantEinstellen: (id: string, angaben: Record<string, unknown>) => rufen<Offen>("mandant_einstellen", { id, angaben }),
    bestand: (mandant: string, jahr: string) => rufen<Bestand>("bestand", { mandant, jahr }),
    zuordnen: (mandant: string, jahr: string) => rufen<Zeile[]>("zuordnen", { mandant, jahr }),
    fragen: (mandant: string, jahr: string) => rufen<Frage[]>("fragen", { mandant, jahr }),
    antworten: (mandant: string, buchung: string, kategorie: string, o: { text?: string; notiz?: string; als_regel?: string } = {}) =>
      rufen<Offen & { gespeichert: boolean }>("antworten", { mandant, buchung, kategorie, ...o }),
    rechnen: (mandant: string, jahr: string, schreiben = false) => rufen<Rechnung>("rechnen", { mandant, jahr, schreiben }),
    sammeln: (mandant: string, jahr: string) => rufen<Sammelbericht>("sammeln", { mandant, jahr }),
    ausfuellzettel: (mandant: string, jahr: string) => rufen<Zettel>("ausfuellzettel", { mandant, jahr }),
    kategorien: () => rufen<Kategorie[]>("kategorien_liste"),
  }
}

export type TaxForge = ReturnType<typeof taxforge>

export {
  SCHRITTE, schrittStand, euro, betragZahl, FILTER, passt, filterZahlen, regelAus,
  type SchrittId, type SchrittStand, type FilterId,
} from "./weg.js"
export { steuerKiAngebot, type SteuerKiAngebot, type SteuerKiWerkzeug } from "./ki-angebot.js"
