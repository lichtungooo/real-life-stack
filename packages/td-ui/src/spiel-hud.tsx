// Das HUD des Real Life Game, das erste Widget (DEFINITION 14.8, Timo am
// 04.10.2026): *"Du bist hier in deinem Spiel, wie levelst du dein Leben."*
//
// Unten mittig die Stufe des Lebens und der Balken bis zur nächsten. Ein Tipp
// öffnet das große Fenster mit Quest-Log, Skilltree und Charakter; man wischt
// zwischen den Reitern wie im Menü eines Rollenspiels. Die Reiter sind die
// Bausteine aus `spiel-bausteine.tsx`, dieselben wie auf dem Gamification Dashboard.

import { useRef, useState } from "react"
import { Award, ScrollText, Sparkles, Sprout, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@real-life-stack/toolkit"
import type { Bereich, Erfolg, Item, Spielstand } from "@trustdonation/core"
import { Balken, CharakterBaustein, QuestLogBaustein, type SpielPerson } from "./spiel-bausteine"
import { SpielWelt } from "./spiel-welt"

export { SpielWelt }

// Der Raum „Ich“ (DEFINITION 14.14) zeigt Leben und Bereiche als Welt; Skilltree
// und Attribute gehen darin auf. Abzeichen und Items bleiben unter „Erfolge“.
const REITER = [
  { id: "ich", titel: "Ich", icon: Sprout },
  { id: "log", titel: "Quest-Log", icon: ScrollText },
  { id: "charakter", titel: "Erfolge", icon: Award },
] as const
type ReiterId = (typeof REITER)[number]["id"]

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
  /** Bild und Name aus dem Profil, für den Charakter; null ohne Anmeldung. */
  person?: SpielPerson | null
  /** Die eigenen Erfolge des Space (`Group.data.erfolge`), additiv zum Katalog. */
  eigeneErfolge?: readonly Erfolg[]
  /** Die eigenen Items des Space (`Group.data.items`), additiv zum Katalog (14.11). */
  eigeneItems?: readonly Item[]
}

/** Das große Fenster mit drei Reitern; Wischen nach links und rechts wechselt sie. */
export function SpielFenster({ stand, paketName, bereiche, zurQuest, person, eigeneErfolge, eigeneItems, offen, onOffen }: SpielHudProps & { offen: boolean; onOffen: (an: boolean) => void }) {
  const [reiter, setReiter] = useState<ReiterId>("ich")
  const start = useRef<{ x: number; y: number } | null>(null)
  const index = REITER.findIndex((r) => r.id === reiter)
  const wechseln = (schritt: number) => setReiter(REITER[(index + schritt + REITER.length) % REITER.length].id)
  return (
    <Dialog open={offen} onOpenChange={onOffen}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        className="flex h-[92dvh] w-[96vw] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={(e) => {
          const s = start.current
          start.current = null
          if (!s) return
          const dx = e.clientX - s.x
          // In der Welt gehört Wischen dem Bild; dort wechselt man über die Reiter.
          if (reiter !== "ich" && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - s.y)) wechseln(dx < 0 ? 1 : -1)
        }}>
        {/* Papier am Tag, Nacht im Dunkeln: der Kopf gehört zur Welt (14.14). */}
        <header className="flex items-center gap-3 border-b border-[#E4D9C2] bg-[#F7F2E6] px-5 py-4 text-[#2B3326] dark:border-white/10 dark:bg-[#101A2E] dark:text-[#F3EBDD]">
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-lg font-bold">Stufe {stand.leben.gesamt.stufe} im Leben</DialogTitle>
            <p className="text-xs opacity-75">{stand.leben.gesamt.xp.toLocaleString("de-DE")} XP · {stand.leben.gesamt.stufeBreite - stand.leben.gesamt.inStufe} bis zur nächsten Stufe</p>
          </div>
          <button type="button" onClick={() => onOffen(false)} aria-label="Schließen" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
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
          {reiter === "log" && <QuestLogBaustein stand={stand} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} zurQuest={(id) => { onOffen(false); zurQuest?.(id) }} />}
          {reiter === "ich" && <SpielWelt stand={stand} bereiche={bereiche} paketName={paketName} person={person} />}
          {reiter === "charakter" && <CharakterBaustein stand={stand} paketName={paketName} person={person} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} />}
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
