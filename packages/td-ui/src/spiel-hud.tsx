// Das HUD des Real Life Game, das erste Widget (DEFINITION 14.8, Timo am
// 04.10.2026): *"Du bist hier in deinem Spiel, wie levelst du dein Leben."*
//
// Unten mittig die Stufe des Lebens und der Balken bis zur nächsten. Ein Tipp
// öffnet das große Fenster mit Quest-Log, Skilltree und Charakter; man wischt
// zwischen den Reitern wie im Menü eines Rollenspiels. Gerechnet wird in
// td-core, hier wird nur gezeigt.

import { useRef, useState, type ReactNode } from "react"
import { Hourglass, ScrollText, Sparkles, TreeDeciduous, UserRound, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@real-life-stack/toolkit"
import { questLog, type Bereich, type QuestEintrag, type Spielstand, type StufenStand } from "@trustdonation/core"

const REITER = [
  { id: "log", titel: "Quest-Log", icon: ScrollText },
  { id: "baum", titel: "Skilltree", icon: TreeDeciduous },
  { id: "charakter", titel: "Charakter", icon: UserRound },
] as const
type ReiterId = (typeof REITER)[number]["id"]

const STAND_NAME: Record<QuestEintrag["stand"], string> = {
  beobachtet: "beobachtet",
  angenommen: "angenommen",
  gemeldet: "wartet auf Bestätigung",
  bestaetigt: "bestätigt",
}

export interface SpielHudProps {
  stand: Spielstand
  /** Der Name des Spielpakets, etwa „Macher“. */
  paketName: string
  /** Die Bereiche des Pakets, als Baum über `eltern`. */
  bereiche: readonly Bereich[]
  /** Ohne Anmeldung lädt das HUD zum Mitspielen ein. */
  angemeldet: boolean
  /** Eine Quest im Panel öffnen. */
  zurQuest?: (questId: string) => void
}

function Balken({ stand, beschriftung }: { stand: StufenStand; beschriftung: string }) {
  const prozent = Math.round(stand.anteil * 100)
  return (
    <div role="progressbar" aria-label={beschriftung} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prozent}
      className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-600" style={{ width: `${prozent}%` }} />
    </div>
  )
}

function Zeile({ name, stand, eingerueckt }: { name: string; stand: StufenStand; eingerueckt?: boolean }) {
  return (
    <li className={`flex flex-col gap-1.5 ${eingerueckt ? "ml-6" : ""}`}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className={eingerueckt ? "" : "font-semibold"}>{name}</span>
        <span className="text-muted-foreground">Stufe {stand.stufe} · {stand.xp.toLocaleString("de-DE")} XP</span>
      </div>
      <Balken stand={stand} beschriftung={`${name}: Stufe ${stand.stufe}`} />
    </li>
  )
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{titel}</h3>
      {children}
    </section>
  )
}

function QuestLogReiter({ stand, zurQuest, schliessen }: { stand: Spielstand; zurQuest?: (id: string) => void; schliessen: () => void }) {
  const log = questLog(stand)
  const liste = (eintraege: QuestEintrag[], leer: string) =>
    eintraege.length === 0 ? <p className="text-sm text-muted-foreground">{leer}</p> : (
      <ul className="flex flex-col gap-2">
        {eintraege.map((e) => (
          <li key={e.teilnahme.id}>
            <button type="button" onClick={() => { schliessen(); zurQuest?.(e.quest.id) }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-left hover:bg-muted">
              <span className="min-w-0">
                <span className="block truncate font-medium">{e.quest.titel}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {e.stand === "gemeldet" && <Hourglass className="h-3 w-3" />} {STAND_NAME[e.stand]}
                </span>
              </span>
              {e.wertung && <span className="shrink-0 text-sm font-semibold">{e.wertung.xp.toLocaleString("de-DE")} XP</span>}
            </button>
          </li>
        ))}
      </ul>
    )
  return (
    <div className="flex flex-col gap-6">
      <Abschnitt titel="Offen">{liste(log.offen, "Noch keine Quest angenommen. Auf der Karte findest du welche.")}</Abschnitt>
      <Abschnitt titel="Abgeschlossen">{liste(log.abgeschlossen, "Bestätigte Quests stehen hier.")}</Abschnitt>
      <Abschnitt titel="Erfolge"><p className="text-sm text-muted-foreground">Abzeichen und Items kommen bald.</p></Abschnitt>
    </div>
  )
}

function BaumReiter({ stand, bereiche, paketName }: { stand: Spielstand; bereiche: readonly Bereich[]; paketName: string }) {
  const wurzeln = bereiche.filter((b) => !b.eltern)
  return (
    <div className="flex flex-col gap-6">
      <Abschnitt titel={`Im Spiel ${paketName}`}>
        <ul className="flex flex-col gap-4">
          {wurzeln.map((w) => (
            <li key={w.id}>
              <ul className="flex flex-col gap-3">
                <Zeile name={w.name} stand={stand.bereiche[w.id]} />
                {bereiche.filter((b) => b.eltern === w.id).map((k) => <Zeile key={k.id} name={k.name} stand={stand.bereiche[k.id]} eingerueckt />)}
              </ul>
            </li>
          ))}
        </ul>
      </Abschnitt>
    </div>
  )
}

function CharakterReiter({ stand, paketName }: { stand: Spielstand; paketName: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Abschnitt titel="Dein Leben">
        <ul className="flex flex-col gap-3">{stand.leben.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
      <Abschnitt titel={`Im Spiel ${paketName}`}>
        <ul className="flex flex-col gap-3">{stand.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
      <p className="text-xs text-muted-foreground">Avatar, Items und Abzeichen kommen bald.</p>
    </div>
  )
}

/** Das große Fenster mit drei Reitern; Wischen nach links und rechts wechselt sie. */
export function SpielFenster({ stand, paketName, bereiche, zurQuest, offen, onOffen }: SpielHudProps & { offen: boolean; onOffen: (an: boolean) => void }) {
  const [reiter, setReiter] = useState<ReiterId>("log")
  const start = useRef<{ x: number; y: number } | null>(null)
  const index = REITER.findIndex((r) => r.id === reiter)
  const wechseln = (schritt: number) => setReiter(REITER[(index + schritt + REITER.length) % REITER.length].id)
  return (
    <Dialog open={offen} onOpenChange={onOffen}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        className="flex h-[85dvh] w-[96vw] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={(e) => {
          const s = start.current
          start.current = null
          if (!s) return
          const dx = e.clientX - s.x
          if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - s.y)) wechseln(dx < 0 ? 1 : -1)
        }}>
        <header className="flex items-center gap-3 bg-gradient-to-br from-amber-900 via-amber-700 to-orange-500 px-5 py-4 text-white">
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-lg font-bold">Stufe {stand.leben.gesamt.stufe} im Leben</DialogTitle>
            <p className="text-xs text-white/80">{stand.leben.gesamt.xp.toLocaleString("de-DE")} XP · {stand.leben.gesamt.stufeBreite - stand.leben.gesamt.inStufe} bis zur nächsten Stufe</p>
          </div>
          <button type="button" onClick={() => onOffen(false)} aria-label="Schließen" className="rounded-full bg-black/25 p-2 hover:bg-black/40"><X className="h-5 w-5" /></button>
        </header>
        <div role="tablist" aria-label="Spiel" className="flex gap-1 border-b px-3 py-2">
          {REITER.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={reiter === r.id} onClick={() => setReiter(r.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm ${reiter === r.id ? "bg-foreground font-semibold text-background" : "text-muted-foreground hover:bg-muted"}`}>
              <r.icon className="h-4 w-4" /> {r.titel}
            </button>
          ))}
        </div>
        {/* tabIndex: Ein scrollbarer Bereich ohne Knöpfe (Charakter, Skilltree) muss mit der Tastatur erreichbar sein (axe). */}
        <div role="tabpanel" tabIndex={0} aria-label={REITER[index].titel} className="flex-1 overflow-y-auto p-5 outline-none focus-visible:ring-2 focus-visible:ring-amber-600">
          {reiter === "log" && <QuestLogReiter stand={stand} zurQuest={zurQuest} schliessen={() => onOffen(false)} />}
          {reiter === "baum" && <BaumReiter stand={stand} bereiche={bereiche} paketName={paketName} />}
          {reiter === "charakter" && <CharakterReiter stand={stand} paketName={paketName} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Das HUD: schwebend unten mittig, über allem, was im Space steht. */
export function SpielHud(p: SpielHudProps) {
  const [offen, setOffen] = useState(false)
  const leben = p.stand.leben.gesamt
  return (
    <>
      {/* Abstände wie Antons Plus-Knopf (CreateFab): auf dem Handy über der unteren Leiste, ab md am Rand;
          die Mitte rechnet ein offenes Panel heraus, damit das HUD neben ihm steht. */}
      <button type="button" onClick={() => setOffen(true)} aria-label={`Spielstand öffnen: Stufe ${leben.stufe}`}
        style={{ left: "calc((100% - var(--adaptive-panel-edge-right, 0px)) / 2)" }}
        className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex w-56 -translate-x-1/2 flex-col gap-1.5 rounded-2xl bg-card/95 px-4 py-2.5 text-left shadow-xl shadow-black/15 ring-1 ring-black/5 backdrop-blur transition-[left] duration-300 ease-out hover:bg-card md:bottom-[calc(1rem+env(safe-area-inset-bottom))] dark:ring-white/10">
        <span className="flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-amber-600" /> Stufe {leben.stufe}</span>
          <span className="text-xs text-muted-foreground">
            {!p.angemeldet ? "Mitspielen" : p.stand.wartend > 0 ? `${p.stand.wartend} wartet` : `${leben.xp.toLocaleString("de-DE")} XP`}
          </span>
        </span>
        <Balken stand={leben} beschriftung={`Stufe ${leben.stufe}, Fortschritt zur nächsten`} />
      </button>
      <SpielFenster {...p} offen={offen} onOffen={setOffen} />
    </>
  )
}

export default SpielHud
