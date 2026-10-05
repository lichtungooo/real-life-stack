// Was ein Modul der KI anbietet (DEFINITION 13.11), die Ablage im Browser.
//
// Ein Modul legt sein Angebot hier ab, solange seine Fläche steht; das
// KI-Widget liest das Angebot des offenen Moduls. Ohne React und ohne
// Provider, nach dem Muster von Antons `useRegisterDetail`: eine Ablage je
// Modul-Id, die Hooks dazu liegen in der App.

import type { KiAngebotBeschreibung, KiWerkzeugBeschreibung } from "./ki.js"

/** Ein Werkzeug mit seiner Ausführung; die bleibt im Browser. */
export interface KiWerkzeug extends Omit<KiWerkzeugBeschreibung, "parameter" | "titel"> {
  titel?: string
  parameter?: Record<string, unknown>
  ausfuehren: (angaben: Record<string, unknown>) => Promise<unknown>
  /** Die Frage an den Menschen vor einem schreibenden Werkzeug (Regel 3). */
  frage?: (angaben: Record<string, unknown>) => string
}

export interface KiModulAngebot {
  /** Der Name, wie das Fenster ihn zeigt: „Arbeitet mit: …“. */
  modul: string
  kontext: string
  /** Beispiele für den leeren Chat. */
  beispiele: string[]
  werkzeuge: KiWerkzeug[]
}

const angebote = new Map<string, KiModulAngebot>()
const hoerer = new Set<() => void>()

/** Das Angebot eines Moduls ablegen oder (mit `null`) abräumen. */
export function kiAngebotSetzen(modulId: string, angebot: KiModulAngebot | null): void {
  if (angebot) angebote.set(modulId, angebot)
  else angebote.delete(modulId)
  for (const h of hoerer) h()
}

export function kiAngebotFuer(modulId: string | undefined): KiModulAngebot | null {
  return (modulId && angebote.get(modulId)) || null
}

export function kiAngeboteAbonnieren(h: () => void): () => void {
  hoerer.add(h)
  return () => { hoerer.delete(h) }
}

/** Was davon zum Dienst geht: alles außer der Ausführung. */
export function kiAngebotBeschreiben(a: KiModulAngebot): KiAngebotBeschreibung {
  return {
    modul: a.modul,
    kontext: a.kontext,
    werkzeuge: a.werkzeuge.map((w) => ({
      name: w.name,
      titel: w.titel ?? `Nutzt ${w.name.replace(/_/g, " ")}`,
      beschreibung: w.beschreibung,
      parameter: w.parameter ?? { type: "object", properties: {} },
      schreibt: w.schreibt,
    })),
  }
}
