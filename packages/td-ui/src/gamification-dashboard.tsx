// Das Gamification Dashboard des Real Life Game, ein Modul (DEFINITION 14.12
// und 14.13). Timo am 01.10.2026: *"Komponenten … die spielen ineinander,
// verbunden mit einem Dashboard, was wiederum ein Modul ist."* Es gibt
// verschiedene Dashboards; dieses ist das Gamification Dashboard.
//
// Die Bausteine als Karten, auf dem Handy untereinander, breit in zwei
// Spalten, in der Reihenfolge, die der Mensch unter „Anpassen“ gewählt hat.
// Dazu die Quests im Space als Rangliste über Quests, nie über Menschen, und
// was ich als Nächstes annehmen kann. Gerechnet wird in td-core.

import { useId, useState, type ReactNode } from "react"
import { ChevronDown, ChevronUp, Compass, Flag, GripVertical, Medal, ScrollText, SlidersHorizontal, Sparkles, TreeDeciduous, UserRound, Users } from "lucide-react"
import {
  GAMIFICATION_BAUSTEINE, einordnen, gamificationAnordnung, gamificationReihenfolge, gamificationWahlNeu, questLog, verschieben,
  type Bereich, type Erfolg, type GamificationBaustein, type GamificationWahl, type Item, type Quest, type Spielstand,
} from "@trustdonation/core"
import { Balken, CharakterBaustein, ErfolgsListe, QuestLogBaustein, SkilltreeBaustein, type SpielPerson } from "./spiel-bausteine"

export interface GamificationDashboardProps {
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
  /** Die Wahl des Menschen (14.13); null heißt: alle in der Reihenfolge der Liste. */
  wahl?: GamificationWahl | null
  /** Eine neue Wahl merken; null setzt zurück. Ohne diese Handlung gibt es kein „Anpassen“. */
  onWahl?: (wahl: GamificationWahl | null) => void
}

const NAME = Object.fromEntries(GAMIFICATION_BAUSTEINE.map((b) => [b.id, b.name])) as Record<GamificationBaustein, string>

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

/** Einrichten (14.13): je Baustein ein Schalter, Ziehen am Griff wie in Antons Space-Dialog, dazu Knöpfe für Tastatur und Handy. */
function Anpassen({ wahl, onWahl, fertig }: { wahl: GamificationWahl | null; onWahl: (w: GamificationWahl | null) => void; fertig: () => void }) {
  const reihe = gamificationReihenfolge(wahl)
  const aus = new Set(wahl?.aus ?? [])
  const [gezogen, setGezogen] = useState<GamificationBaustein | null>(null)
  const [stelle, setStelle] = useState<number | null>(null)
  const merken = (r: readonly string[], a: Iterable<string>) => onWahl(gamificationWahlNeu(wahl, r, [...a]))
  const umschalten = (id: GamificationBaustein) => {
    const neu = new Set(aus)
    if (neu.has(id)) neu.delete(id)
    else neu.add(id)
    merken(reihe, neu)
  }
  return (
    <Karte titel="Gamification Dashboard anpassen" icon={SlidersHorizontal} breit>
      <p className="text-xs text-muted-foreground">Ziehen zum Sortieren. Die Wahl gilt in diesem Browser.</p>
      <ul className="flex flex-col gap-1"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (gezogen && stelle !== null) merken(einordnen(reihe, gezogen, stelle), aus)
          setGezogen(null)
          setStelle(null)
        }}>
        {reihe.map((id, i) => {
          const an = !aus.has(id)
          return (
            <li key={id} draggable
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); setGezogen(id) }}
              onDragEnd={() => { setGezogen(null); setStelle(null) }}
              onDragOver={(e) => {
                e.preventDefault()
                const r = e.currentTarget.getBoundingClientRect()
                setStelle(e.clientY < r.top + r.height / 2 ? i : i + 1)
              }}
              className={`relative flex cursor-grab items-center gap-2 rounded-2xl px-3 py-2 active:cursor-grabbing ${an ? "bg-muted/60" : "bg-muted/25"} ${gezogen === id ? "opacity-40" : ""} ${stelle === i ? "before:absolute before:inset-x-3 before:-top-0.5 before:h-0.5 before:rounded-full before:bg-amber-600" : ""} ${stelle === i + 1 && i === reihe.length - 1 ? "after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-amber-600" : ""}`}>
              <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/70" />
              <span className={`flex-1 text-sm ${an ? "font-medium" : "text-muted-foreground"}`}>{NAME[id]}</span>
              <button type="button" aria-label={`${NAME[id]} nach oben`} disabled={i === 0}
                onClick={() => merken(verschieben(reihe, id, -1), aus)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                <ChevronUp className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`${NAME[id]} nach unten`} disabled={i === reihe.length - 1}
                onClick={() => merken(verschieben(reihe, id, 1), aus)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30">
                <ChevronDown className="h-4 w-4" />
              </button>
              <button type="button" role="switch" aria-checked={an} aria-label={`${NAME[id]} zeigen`} onClick={() => umschalten(id)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${an ? "bg-amber-700" : "bg-black/20 dark:bg-white/20"}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${an ? "left-[1.375rem]" : "left-0.5"}`} />
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => onWahl(null)} className="rounded-2xl px-4 py-2 text-sm text-muted-foreground hover:bg-muted">Zurücksetzen</button>
        <button type="button" onClick={fertig} className="rounded-2xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800">Fertig</button>
      </div>
    </Karte>
  )
}

export function GamificationDashboard(p: GamificationDashboardProps) {
  const [anpassen, setAnpassen] = useState(false)
  const leben = p.stand.leben.gesamt
  const erfolge = questLog(p.stand, p.eigeneErfolge).erfolge
  const anordnung = gamificationAnordnung(p.wahl)

  const baustein = (id: GamificationBaustein): ReactNode => {
    switch (id) {
      case "stufe":
        return (
          <header key={id} className="flex flex-col gap-3 rounded-3xl bg-gradient-to-br from-amber-900 via-amber-700 to-orange-500 p-5 text-white shadow-xl md:col-span-2">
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
        )
      case "naechste":
        return (
          <Karte key={id} titel="Als Nächstes für dich" icon={Compass}>
            {p.naechste.length === 0
              ? <p className="text-sm text-muted-foreground">{p.angemeldet ? "Gerade wartet keine neue Quest auf dich. Auf der Karte und im Kalender findest du mehr." : "Nach der Anmeldung stehen hier Quests, die du annehmen kannst."}</p>
              : <ul className="flex flex-col gap-2">{p.naechste.map((q) => <QuestKnopf key={q.id} quest={q} stand={p.stand} zurQuest={p.zurQuest} />)}</ul>}
          </Karte>
        )
      case "rangliste":
        return (
          <Karte key={id} titel="Quests im Space" icon={Users}>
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
        )
      case "quest-log":
        return (
          <Karte key={id} titel="Quest-Log" icon={ScrollText}>
            <QuestLogBaustein stand={p.stand} eigeneErfolge={p.eigeneErfolge} eigeneItems={p.eigeneItems} zurQuest={p.zurQuest} mitErfolgen={false} />
          </Karte>
        )
      case "erfolge":
        return <Karte key={id} titel="Erfolge" icon={Medal}><ErfolgsListe erfolge={erfolge} eigeneItems={p.eigeneItems} /></Karte>
      case "charakter":
        return (
          <Karte key={id} titel="Charakter" icon={UserRound}>
            <CharakterBaustein stand={p.stand} paketName={p.paketName} person={p.person} eigeneErfolge={p.eigeneErfolge} eigeneItems={p.eigeneItems} />
          </Karte>
        )
      case "skilltree":
        return <Karte key={id} titel="Skilltree" icon={TreeDeciduous}><SkilltreeBaustein stand={p.stand} bereiche={p.bereiche} paketName={p.paketName} /></Karte>
    }
  }

  return (
    <div className="flex w-full flex-col gap-4 py-4">
      {p.onWahl && !anpassen && (
        <div className="flex justify-end">
          <button type="button" onClick={() => setAnpassen(true)}
            className="flex items-center gap-2 rounded-2xl bg-muted/60 px-4 py-2 text-sm font-medium hover:bg-muted">
            <SlidersHorizontal className="h-4 w-4" /> Anpassen
          </button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {anpassen && p.onWahl && <Anpassen wahl={p.wahl ?? null} onWahl={p.onWahl} fertig={() => setAnpassen(false)} />}
        {anordnung.length === 0 && !anpassen && (
          <div className="flex flex-col items-start gap-3 rounded-3xl bg-muted/40 p-5 md:col-span-2">
            <p className="text-sm">Alle Bausteine sind ausgeblendet.</p>
            {p.onWahl && <button type="button" onClick={() => setAnpassen(true)} className="rounded-2xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800">Anpassen</button>}
          </div>
        )}
        {anordnung.map(baustein)}
      </div>
    </div>
  )
}

export default GamificationDashboard
