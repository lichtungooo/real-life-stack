/**
 * Was TaxForge der KI anbietet (DEFINITION 13.11 und 16.7): ihre Werkzeuge, ausgeführt im Browser
 * gegen den Dienst auf dem eigenen Rechner. Die Form passt zu `KiModulAngebot` aus `@trustdonation/core`,
 * ohne davon abzuhängen. Lesen geht ohne Frage; Sammeln und Antworten nur mit Erlaubnis des Menschen.
 * Die KI erklärt und schlägt vor, der Mensch entscheidet.
 */
import type { TaxForge } from "./index.js"

export interface SteuerKiWerkzeug {
  name: string
  titel: string
  beschreibung: string
  parameter: Record<string, unknown>
  schreibt: boolean
  frage?: (angaben: Record<string, unknown>) => string
  ausfuehren: (angaben: Record<string, unknown>) => Promise<unknown>
}

export interface SteuerKiAngebot {
  modul: string
  kontext: string
  beispiele: string[]
  werkzeuge: SteuerKiWerkzeug[]
}

const KONTEXT = `TaxForge ist die Steuer-Werkstatt. Sie läuft auf dem Rechner des Menschen; Belege und Kontoauszüge verlassen ihn nie.
Der Lauf: bestand (was fehlt) → sammeln (Belege holen) → zuordnen (jede Buchung mit Kategorie und Grund) → fragen (was nur der Mensch weiß) → rechnen (Einnahmen-Überschuss-Rechnung) → ausfuellzettel.
Erkläre in klarer Sprache und nenne zu jedem Vorschlag den Grund. Entscheiden tut der Mensch. Du bist keine Steuerberatung.
Zugehörigkeit entscheidet die Konto- oder Steuernummer, nie ein Dateiname. Rechnen geht erst, wenn jede Kette von Kontoständen auf den Cent aufgeht.`

const JAHR = { jahr: { type: "string", description: "Steuerjahr, etwa 2025" } }

/** Das Angebot für einen Dienst; Mandant und Jahr kommen aus der Fläche, die KI darf sie nennen. */
export function steuerKiAngebot(dienst: TaxForge, stand: () => { mandant?: string; jahr?: string }): SteuerKiAngebot {
  const mj = (a: Record<string, unknown>) => {
    const s = stand()
    const mandant = String(a.mandant ?? s.mandant ?? "")
    const jahr = String(a.jahr ?? s.jahr ?? "")
    if (!mandant || !jahr) throw new Error("Mandant und Jahr fehlen. Wähle sie oben in TaxForge.")
    return { mandant, jahr }
  }
  const MJ = { type: "object", properties: { mandant: { type: "string", description: "Id des Mandanten (leer: der gewählte)" }, ...JAHR } }

  return {
    modul: "TaxForge",
    kontext: KONTEXT,
    beispiele: ["Was fehlt mir noch für dieses Jahr?", "Hol die Rechnungen aus den Postfächern.", "Warum ist diese Ausgabe so hoch?"],
    werkzeuge: [
      {
        name: "mandanten", titel: "Schaut, für wen", schreibt: false,
        beschreibung: "Die angelegten Mandanten (Verein, Mensch, Firma) mit Steuernummer und Konten.",
        parameter: { type: "object", properties: {} },
        ausfuehren: () => dienst.mandanten(),
      },
      {
        name: "bestand", titel: "Prüft, was da ist", schreibt: false,
        beschreibung: "Was für ein Jahr da ist und was fehlt: Auszüge je Monat, ob die Kontostände aufgehen, fremde Auszüge, offene Buchungen.",
        parameter: MJ,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.bestand(mandant, jahr) },
      },
      {
        name: "zuordnen", titel: "Ordnet die Buchungen", schreibt: false,
        beschreibung: "Jede Buchung eines Jahres mit Kategorie und Grund (Antwort, Regel oder offen).",
        parameter: MJ,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.zuordnen(mandant, jahr) },
      },
      {
        name: "fragen", titel: "Sammelt die Fragen", schreibt: false,
        beschreibung: "Die offenen Fragen eines Jahres, die nur der Mensch beantworten kann, je mit Grund und Auswahl.",
        parameter: MJ,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.fragen(mandant, jahr) },
      },
      {
        name: "rechnen", titel: "Rechnet das Jahr", schreibt: false,
        beschreibung: "Die Einnahmen-Überschuss-Rechnung: Einnahmen, Ausgaben, Ergebnis, neutral (Darlehen, Durchlauf), Bestand am Jahresende.",
        parameter: MJ,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.rechnen(mandant, jahr) },
      },
      {
        name: "ausfuellzettel", titel: "Bereitet die Erklärung vor", schreibt: false,
        beschreibung: "Die Summen je Bereich und Kategorie zum Übertragen in die Erklärung.",
        parameter: MJ,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.ausfuellzettel(mandant, jahr) },
      },
      {
        name: "sammeln", titel: "Holt Belege", schreibt: true,
        beschreibung: "Holt die Belege eines Jahres in die Ablage: Anhänge aus den Postfächern, Buchungen offener Quellen. Legt Kopien ab, überschreibt nie.",
        parameter: MJ,
        frage: (a) => `Die KI möchte die Belege für ${String(a.jahr ?? stand().jahr ?? "dieses Jahr")} aus deinen Postfächern und Quellen in die Ablage holen.`,
        ausfuehren: (a) => { const { mandant, jahr } = mj(a); return dienst.sammeln(mandant, jahr) },
      },
      {
        name: "antworten", titel: "Hält eine Antwort fest", schreibt: true,
        beschreibung: "Ordnet eine Buchung einer Kategorie zu, so wie der Mensch es gesagt hat. Mit als_regel für alle gleichen Buchungen.",
        parameter: {
          type: "object",
          properties: {
            buchung: { type: "string" }, kategorie: { type: "string" }, text: { type: "string" }, notiz: { type: "string" },
            als_regel: { type: "string", description: "Suchwort für gleiche Buchungen (leer: nur diese)" },
            mandant: { type: "string" },
          },
          required: ["buchung", "kategorie"],
        },
        frage: (a) => `Die KI möchte eine Buchung der Kategorie „${String(a.kategorie)}“ zuordnen${a.als_regel ? ` und sich das für „${String(a.als_regel)}“ merken` : ""}.`,
        ausfuehren: (a) => {
          const mandant = String(a.mandant ?? stand().mandant ?? "")
          if (!mandant) throw new Error("Kein Mandant gewählt.")
          return dienst.antworten(mandant, String(a.buchung), String(a.kategorie), {
            text: a.text ? String(a.text) : undefined, notiz: a.notiz ? String(a.notiz) : undefined,
            als_regel: a.als_regel ? String(a.als_regel) : undefined,
          })
        },
      },
    ],
  }
}
