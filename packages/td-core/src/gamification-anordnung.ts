// Das Gamification Dashboard nach eigener Wahl (DEFINITION 14.13).
//
// Eine Liste der Bausteine, eine Wahl je Mensch: Reihenfolge und was
// ausgeblendet ist. Neue Bausteine erscheinen am Ende; eine unbekannte
// Kennung in der Wahl bleibt erhalten und wird nicht gezeigt.

import { liste, objekt, text } from "./schleuse.js"

/** Die Bausteine des Gamification Dashboards, die eine Quelle (14.13, Regel 1). */
export const GAMIFICATION_BAUSTEINE = /* @__PURE__ */ Object.freeze([
  { id: "stufe", name: "Stufe" },
  { id: "naechste", name: "Als Nächstes für dich" },
  { id: "rangliste", name: "Quests im Space" },
  { id: "quest-log", name: "Quest-Log" },
  { id: "erfolge", name: "Erfolge" },
  { id: "charakter", name: "Charakter" },
  { id: "skilltree", name: "Skilltree" },
] as const)

export type GamificationBaustein = (typeof GAMIFICATION_BAUSTEINE)[number]["id"]

export interface GamificationWahl {
  reihenfolge: string[]
  aus: string[]
}

const BEKANNT = new Set<string>(GAMIFICATION_BAUSTEINE.map((b) => b.id))
const istBekannt = (id: string): id is GamificationBaustein => BEKANNT.has(id)

/** Eine Wahl aus gespeicherten Daten; was nicht trägt, fällt auf „keine Wahl“ zurück. */
export function gamificationWahlAus(roh: unknown): GamificationWahl | null {
  const o = objekt(roh)
  if (!o) return null
  const texte = (v: unknown) => liste(v).map((x) => text(x)).filter((x): x is string => x !== null)
  return { reihenfolge: texte(o.reihenfolge), aus: texte(o.aus) }
}

/** Alle bekannten Bausteine in der gewählten Reihenfolge, neue am Ende, auch die ausgeblendeten. */
export function gamificationReihenfolge(wahl: GamificationWahl | null | undefined): GamificationBaustein[] {
  const gewaehlt = [...new Set((wahl?.reihenfolge ?? []).filter(istBekannt))]
  return [...gewaehlt, ...GAMIFICATION_BAUSTEINE.map((b) => b.id).filter((id) => !gewaehlt.includes(id))]
}

/** Was das Gamification Dashboard zeigt, in dieser Reihenfolge (14.13, Regeln 2 und 3). */
export function gamificationAnordnung(wahl: GamificationWahl | null | undefined): GamificationBaustein[] {
  const aus = new Set(wahl?.aus ?? [])
  return gamificationReihenfolge(wahl).filter((id) => !aus.has(id))
}

/** Eine neue Wahl; unbekannte Kennungen der alten bleiben erhalten (14.13, Regel 3). */
export function gamificationWahlNeu(alt: GamificationWahl | null | undefined, reihenfolge: readonly string[], aus: readonly string[]): GamificationWahl {
  const fremdeReihe = (alt?.reihenfolge ?? []).filter((id) => !istBekannt(id))
  const fremdAus = (alt?.aus ?? []).filter((id) => !istBekannt(id))
  return {
    reihenfolge: [...new Set([...reihenfolge.filter(istBekannt), ...fremdeReihe])],
    aus: [...new Set([...aus.filter(istBekannt), ...fremdAus])],
  }
}

/** Einen Eintrag um eine Stelle verschieben. */
export function verschieben<T>(reihe: readonly T[], eintrag: T, richtung: -1 | 1): T[] {
  const i = reihe.indexOf(eintrag)
  const ziel = i + richtung
  if (i < 0 || ziel < 0 || ziel >= reihe.length) return [...reihe]
  const neu = [...reihe]
  ;[neu[i], neu[ziel]] = [neu[ziel], neu[i]]
  return neu
}

/** Einen Eintrag an eine Stelle setzen; `stelle` zählt in der Reihe, wie sie vor dem Ziehen stand. */
export function einordnen<T>(reihe: readonly T[], eintrag: T, stelle: number): T[] {
  const i = reihe.indexOf(eintrag)
  if (i < 0) return [...reihe]
  const ohne = reihe.filter((x) => x !== eintrag)
  const ziel = Math.max(0, Math.min(ohne.length, stelle > i ? stelle - 1 : stelle))
  return [...ohne.slice(0, ziel), eintrag, ...ohne.slice(ziel)]
}
