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

// ── Das Widget selbst, sein Platz und der Stand langer Arbeit (DEFINITION 13.12) ──

/** Der Stand einer langen Arbeit, etwa eines Laufs: `gesamt` 0 heißt ohne Zahl. */
export interface KiArbeit {
  /** Wie das Widget ihn nennt: „Räumt ‚Downtempo‘ auf“. */
  text: string
  nr: number
  gesamt: number
}

const arbeiten = new Map<string, KiArbeit>()
let arbeitenListe: { modul: string; arbeit: KiArbeit }[] = []
let bereit = false
let platz: object | null = null
const rufer = new Set<() => void>()

function melden() {
  for (const h of hoerer) h()
}

/** Ein Modul meldet den Stand einer Arbeit, `null` meldet ihr Ende. */
export function kiArbeitSetzen(modul: string, arbeit: KiArbeit | null): void {
  const alt = arbeiten.get(modul)
  if (arbeit ? alt && alt.text === arbeit.text && alt.nr === arbeit.nr && alt.gesamt === arbeit.gesamt : !alt) return
  if (arbeit) arbeiten.set(modul, arbeit)
  else arbeiten.delete(modul)
  arbeitenListe = [...arbeiten].map(([m, a]) => ({ modul: m, arbeit: a }))
  melden()
}

/** Alle laufenden Arbeiten; dieselbe Liste, solange sich nichts ändert. */
export function kiArbeiten(): readonly { modul: string; arbeit: KiArbeit }[] {
  return arbeitenListe
}

/** Das Widget meldet, dass es im Space steht; erst dann zeigt ein Profil „Mit KI ausfüllen“. */
export function kiWidgetBereitSetzen(an: boolean): void {
  if (bereit === an) return
  bereit = an
  melden()
}

export function kiWidgetBereit(): boolean {
  return bereit
}

/**
 * Der Platz, an dem das Widget andockt, solange ein Profil offen steht: ein
 * Element der Seite, hier ohne DOM-Typ, damit der Kern ohne UI bleibt.
 */
export function kiPlatzSetzen(element: object | null): void {
  if (platz === element) return
  platz = element
  melden()
}

export function kiPlatz(): object | null {
  return platz
}

/** „Mit KI ausfüllen“: das Widget öffnen. */
export function kiRufen(): void {
  for (const r of rufer) r()
}

export function kiRufAbonnieren(r: () => void): () => void {
  rufer.add(r)
  return () => { rufer.delete(r) }
}
