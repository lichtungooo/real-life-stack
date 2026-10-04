// Quests im Space und der nächste Schritt (DEFINITION 14.12).
//
// Eine Rangliste über Quests, nie über Menschen: Gezählt werden Menschen je
// Quest, gezeigt wird keiner von ihnen.

import { darfAnnehmen } from "./reihen.js"
import type { Quest, Spielstand, Teilnahme } from "./spiel.js"

/** Je Quest die Zahl der Menschen, die sie angenommen, gemeldet oder abgeschlossen haben; die meisten oben. */
export function questRangliste(quests: readonly Quest[], teilnahmen: readonly Teilnahme[], hoechstens = 5): { quest: Quest; menschen: number }[] {
  const je = new Map<string, Set<string>>()
  for (const t of teilnahmen) {
    if (t.stand === "beobachtet") continue
    const s = je.get(t.quest) ?? new Set<string>()
    s.add(t.person)
    je.set(t.quest, s)
  }
  return quests
    .map((quest) => ({ quest, menschen: je.get(quest.id)?.size ?? 0 }))
    .filter((x) => x.menschen > 0)
    .sort((a, b) => b.menschen - a.menschen || a.quest.titel.localeCompare(b.quest.titel, "de"))
    .slice(0, hoechstens)
}

/**
 * Die Quests, die ich jetzt annehmen kann und noch nicht berührt habe:
 * zuerst Folgequests, deren Quest davor ich abgeschlossen habe, dann die
 * übrigen in der Reihenfolge der Liste. Eigene Quests richte ich aus, sie
 * stehen hier nicht.
 */
export function naechsteQuests(stand: Spielstand, ich: string | null | undefined, hoechstens = 3): Quest[] {
  if (!ich) return []
  const beruehrt = new Set(stand.quests.map((e) => e.quest.id))
  const frei = Object.values(stand.reihen.quest).filter(
    (q) => q.gastgeber !== ich && !beruehrt.has(q.id) && darfAnnehmen(q, stand, ich).ja,
  )
  const folge = frei.filter((q) => q.nach && stand.reihen.quest[q.nach])
  const rest = frei.filter((q) => !folge.includes(q))
  return [...folge, ...rest].slice(0, hoechstens)
}
