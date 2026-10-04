// Das Dashboard des Real Life Game, ein Modul (DEFINITION 14.12, Timo am
// 01.10.2026): *"Komponenten … die spielen ineinander, verbunden mit einem
// Dashboard, was wiederum ein Modul ist."*
//
// Die Bausteine als Karten, auf dem Handy untereinander, breit in zwei
// Spalten. Dazu die Quests im Space als Rangliste über Quests, nie über
// Menschen, und was ich als Nächstes annehmen kann. Gerechnet wird in td-core.

import { useId, type ReactNode } from "react"
import { Compass, Flag, Medal, ScrollText, Sparkles, TreeDeciduous, UserRound, Users } from "lucide-react"
import { questLog, type Bereich, type Erfolg, type Item, type Quest, type Spielstand } from "@trustdonation/core"
import { Balken, CharakterBaustein, ErfolgsListe, QuestLogBaustein, SkilltreeBaustein, type SpielPerson } from "./spiel-bausteine"

export interface SpielDashboardProps {
  stand: Spielstand
  paketName: string
  bereiche: readonly Bereich[]
  angemeldet: boolean
  person?: SpielPerson | null
  eigeneErfolge?: readonly Erfolg[]
  eigeneItems?: readonly Item[]
  /** Quests im Space mit der Zahl der Menschen; null, wo sich keine Teilnahmen lesen lassen. */
  rangliste: readonly { quest: Quest; menschen: number }[] | null
  /** Was ich jetzt annehmen kann. */
  naechste: readonly Quest[]
  zurQuest?: (questId: string) => void
}

function Karte({ titel, icon: Icon, children, breit }: { titel: string; icon: typeof Flag; children: ReactNode; breit?: boolean }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-xl shadow-black/5 ring-1 ring-black/5 dark:shadow-black/30 dark:ring-white/10 ${breit ? "md:col-span-2" : ""}`}>
      <h2 id={id} className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-amber-700 dark:text-amber-400" /> {titel}</h2>
      {children}
    </section>
  )
}

function QuestKnopf({ quest, rechts, zurQuest, stand }: { quest: Quest; rechts?: string; zurQuest?: (id: string) => void; stand: Spielstand }) {
  const platz = stand.reihen.platz[quest.id]
  return (
    <li>
      <button type="button" onClick={() => zurQuest?.(quest.id)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-left hover:bg-muted">
        <span className="min-w-0">
          <span className="block truncate font-medium">{quest.titel}</span>
          {platz && <span className="block text-xs text-muted-foreground">Teil {platz.teil} von {platz.von} · {platz.reihe.name}</span>}
        </span>
        {rechts && <span className="shrink-0 text-xs text-muted-foreground">{rechts}</span>}
      </button>
    </li>
  )
}

export function SpielDashboard(p: SpielDashboardProps) {
  const leben = p.stand.leben.gesamt
  const erfolge = questLog(p.stand, p.eigeneErfolge).erfolge
  return (
    <div className="flex w-full flex-col gap-4 py-4">
      <header className="flex flex-col gap-3 rounded-3xl bg-gradient-to-br from-amber-900 via-amber-700 to-orange-500 p-5 text-white shadow-xl">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="flex items-center gap-2 text-xl font-bold"><Sparkles className="h-5 w-5" /> Stufe {leben.stufe} im Leben</h1>
          <span className="text-sm text-white/85">{leben.xp.toLocaleString("de-DE")} XP</span>
        </div>
        <Balken stand={leben} beschriftung={`Stufe ${leben.stufe}, Fortschritt zur nächsten`} />
        <p className="text-xs text-white/85">
          {!p.angemeldet
            ? "Melde dich an und spiel mit: Jede bestätigte Quest zählt."
            : `${(leben.stufeBreite - leben.inStufe).toLocaleString("de-DE")} XP bis zur nächsten Stufe${p.stand.wartend > 0 ? ` · ${p.stand.wartend} wartet auf Bestätigung` : ""}`}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Karte titel="Als Nächstes für dich" icon={Compass}>
          {p.naechste.length === 0
            ? <p className="text-sm text-muted-foreground">{p.angemeldet ? "Gerade wartet keine neue Quest auf dich. Auf der Karte und im Kalender findest du mehr." : "Nach der Anmeldung stehen hier Quests, die du annehmen kannst."}</p>
            : <ul className="flex flex-col gap-2">{p.naechste.map((q) => <QuestKnopf key={q.id} quest={q} stand={p.stand} zurQuest={p.zurQuest} />)}</ul>}
        </Karte>

        <Karte titel="Quests im Space" icon={Users}>
          {p.rangliste === null
            ? <p className="text-sm text-muted-foreground">Hier lassen sich keine Teilnahmen lesen.</p>
            : p.rangliste.length === 0
              ? <p className="text-sm text-muted-foreground">Sobald Menschen Quests annehmen, stehen hier die, bei denen die meisten dabei sind.</p>
              : (
                <ol className="flex flex-col gap-2">
                  {p.rangliste.map(({ quest, menschen }) => (
                    <QuestKnopf key={quest.id} quest={quest} stand={p.stand} zurQuest={p.zurQuest} rechts={`${menschen} ${menschen === 1 ? "Mensch" : "Menschen"}`} />
                  ))}
                </ol>
              )}
        </Karte>

        <Karte titel="Quest-Log" icon={ScrollText}>
          <QuestLogBaustein stand={p.stand} eigeneErfolge={p.eigeneErfolge} eigeneItems={p.eigeneItems} zurQuest={p.zurQuest} mitErfolgen={false} />
        </Karte>

        <Karte titel="Erfolge" icon={Medal}>
          <ErfolgsListe erfolge={erfolge} eigeneItems={p.eigeneItems} />
        </Karte>

        <Karte titel="Charakter" icon={UserRound}>
          <CharakterBaustein stand={p.stand} paketName={p.paketName} person={p.person} eigeneErfolge={p.eigeneErfolge} eigeneItems={p.eigeneItems} />
        </Karte>

        <Karte titel="Skilltree" icon={TreeDeciduous}>
          <SkilltreeBaustein stand={p.stand} bereiche={p.bereiche} paketName={p.paketName} />
        </Karte>
      </div>
    </div>
  )
}

export default SpielDashboard
