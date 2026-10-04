// Ein Mensch, ein Profil, viele Gesichter (DEFINITION 9.3, freigegeben von
// Timo am 04.10.2026).
//
// Nach Antons Spec 12 hat eine Person genau ein Profil. Jede Profil-Komponente
// für Menschen ist ein Gesicht davon: Sie liest ihre eigene Feldliste. Dieses
// Register beantwortet eine Frage: Welche Felder gehören zu welchem Gesicht?
// Name und Typ stehen im Verzeichnis der Erweiterungen, nicht hier.

import { ERWEITERUNGEN, BLIND_DATE, PERSON_PROFIL, komponenteAktiv } from "./erweiterungen.js"
import { PERSON_PROFIL_FELDER } from "./person-profil.js"
import { BLIND_DATE_FELDER } from "./blind-date-profil.js"
import type { EingabeFeld } from "./profil-felder.js"
import type { Roh } from "./schleuse.js"

export interface ProfilGesicht {
  /** Die Id der Komponente im Verzeichnis. */
  id: string
  /** Der Name aus dem Verzeichnis. */
  name: string
  felder: readonly EingabeFeld[]
  /** Steht immer als Reiter da, auch ohne Space mit dieser Komponente. */
  immer: boolean
}

/** Die Feldlisten je Gesicht. Reihenfolge = Reihenfolge der Reiter. */
const FELDER: ReadonlyArray<{ id: string; felder: readonly EingabeFeld[]; immer: boolean }> = [
  { id: PERSON_PROFIL, felder: PERSON_PROFIL_FELDER, immer: true },
  { id: BLIND_DATE, felder: BLIND_DATE_FELDER, immer: false },
]

/** Alle Gesichter, mit dem Namen aus dem Verzeichnis. */
export function profilGesichter(): ProfilGesicht[] {
  return FELDER.map((g) => ({ ...g, name: ERWEITERUNGEN.find((e) => e.id === g.id)?.name ?? g.id }))
}

/**
 * Die Reiter eines Menschen: jedes Gesicht, das immer dasteht, und jedes,
 * dessen Komponente in einem seiner Spaces gewählt ist.
 */
export function gesichterFuer(spaces: ReadonlyArray<{ data?: Roh | null }> | null | undefined): ProfilGesicht[] {
  return profilGesichter().filter((g) => g.immer || (spaces ?? []).some((s) => komponenteAktiv(s.data ?? undefined, g.id)))
}

/** Feld-Ids, die in mehr als einem Gesicht stehen. Muss leer sein (DEFINITION 9.3, Regel 1). */
export function feldUeberschneidungen(gesichter: ReadonlyArray<{ felder: readonly EingabeFeld[] }> = FELDER): string[] {
  const gesehen = new Map<string, number>()
  for (const g of gesichter) for (const f of g.felder) gesehen.set(f.id, (gesehen.get(f.id) ?? 0) + 1)
  return [...gesehen].filter(([, n]) => n > 1).map(([id]) => id)
}
