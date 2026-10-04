// Folgequests und Reihen des Real Life Game (DEFINITION 14.10).
//
// Eine Quest nennt die Quest davor (`nach`); aus diesen Verweisen ergibt sich
// die Reihe. Sie wird nie gespeichert, sondern bei jedem Blick aus den Quests
// gelesen, wie die XP aus den Bestätigungen.

import type { Quest, Spielstand } from "./spiel.js"

export interface Reihe {
  /** Die Id der ersten Quest. */
  id: string
  /** Die Reihe heißt wie ihre erste Quest. */
  name: string
  /** Alle Teile, nach ihrem Abstand zur ersten Quest geordnet. */
  quests: Quest[]
}

export interface ReihenPlatz {
  reihe: Reihe
  teil: number
  von: number
}

export type ReihenHinweis = "kreis" | "davor-fehlt"

export interface ReihenBild {
  reihen: Reihe[]
  /** Je Quest-Id ihr Platz in einer Reihe. */
  platz: Readonly<Record<string, ReihenPlatz>>
  /** Je Quest-Id, was an ihrem Verweis nicht trägt. */
  hinweise: Readonly<Record<string, ReihenHinweis>>
  /** Alle Quests nach Id. */
  quest: Readonly<Record<string, Quest>>
}

/** Die Reihen aus allen Quests: jede beginnt bei einer Quest ohne Vorgängerin, der mindestens eine folgt. */
export function reihen(quests: readonly Quest[]): ReihenBild {
  const quest: Record<string, Quest> = {}
  for (const q of quests) quest[q.id] ??= q
  const hinweise: Record<string, ReihenHinweis> = {}
  const wurzelJe = new Map<string, { wurzel: string; tiefe: number }>()
  for (const q of Object.values(quest)) {
    const weg: string[] = []
    let jetzt: Quest | undefined = q
    let kreis = false
    while (jetzt) {
      if (weg.includes(jetzt.id)) { kreis = true; break }
      weg.push(jetzt.id)
      if (!jetzt.nach) break
      const davor: Quest | undefined = quest[jetzt.nach]
      if (!davor) {
        if (jetzt === q) hinweise[q.id] = "davor-fehlt"
        break
      }
      jetzt = davor
    }
    if (kreis) { hinweise[q.id] = "kreis"; continue }
    wurzelJe.set(q.id, { wurzel: weg[weg.length - 1], tiefe: weg.length - 1 })
  }
  const gruppen = new Map<string, Quest[]>()
  for (const q of Object.values(quest)) {
    const w = wurzelJe.get(q.id)
    if (!w) continue
    const g = gruppen.get(w.wurzel) ?? []
    g.push(q)
    gruppen.set(w.wurzel, g)
  }
  const alle: Reihe[] = []
  const platz: Record<string, ReihenPlatz> = {}
  for (const [wurzel, teile] of gruppen) {
    if (teile.length < 2) continue
    const geordnet = [...teile].sort((a, b) => wurzelJe.get(a.id)!.tiefe - wurzelJe.get(b.id)!.tiefe)
    const reihe: Reihe = { id: wurzel, name: quest[wurzel].titel, quests: geordnet }
    alle.push(reihe)
    for (const t of geordnet) platz[t.id] = { reihe, teil: wurzelJe.get(t.id)!.tiefe + 1, von: geordnet.length }
  }
  return { reihen: alle, platz, hinweise, quest }
}

const bestaetigt = (stand: Spielstand, questId: string) =>
  stand.quests.some((e) => e.quest.id === questId && e.stand === "bestaetigt")

/**
 * Darf dieser Mensch die Quest annehmen? Nein mit Grund, wenn die Quest davor
 * für ihn noch offen ist oder seine Stufe im Leben nicht reicht. Wer die
 * Quest angelegt hat, darf immer; beobachten darf jeder (14.10, Regel 2).
 */
export function darfAnnehmen(q: Quest, stand: Spielstand, ich: string | null | undefined): { ja: true } | { ja: false; grund: string } {
  if (ich && ich === q.gastgeber) return { ja: true }
  const davor = q.nach ? stand.reihen.quest[q.nach] : undefined
  if (davor && stand.reihen.hinweise[q.id] !== "kreis" && !bestaetigt(stand, davor.id)) {
    return { ja: false, grund: `Erst „${davor.titel}“ abschließen.` }
  }
  if (q.abStufe && stand.leben.gesamt.stufe < q.abStufe) {
    return { ja: false, grund: `Ab Stufe ${q.abStufe} im Leben. Du stehst bei Stufe ${stand.leben.gesamt.stufe}.` }
  }
  return { ja: true }
}

export type TeilStand = "abgeschlossen" | "dabei" | "offen"

export interface ReiheAnzeige {
  name: string
  /** Der Lohn der Reihe als `id@version`, von ihrer ersten Quest (14.11). */
  item: string | null
  teil: number
  von: number
  teile: { id: string; titel: string; teil: number; stand: TeilStand; diese: boolean }[]
}

/** Was die Quest über ihre Reihe zeigt, mit dem Stand jedes Teils für diesen Menschen. */
export function reiheFuer(questId: string, stand: Spielstand): ReiheAnzeige | null {
  const p = stand.reihen.platz[questId]
  if (!p) return null
  return {
    name: p.reihe.name,
    item: p.reihe.quests[0].reiheItem,
    teil: p.teil,
    von: p.von,
    teile: p.reihe.quests.map((q) => {
      const e = stand.quests.find((x) => x.quest.id === q.id)
      const st: TeilStand = e?.stand === "bestaetigt" ? "abgeschlossen" : e && e.stand !== "beobachtet" ? "dabei" : "offen"
      return { id: q.id, titel: q.titel, teil: stand.reihen.platz[q.id].teil, stand: st, diese: q.id === questId }
    }),
  }
}
