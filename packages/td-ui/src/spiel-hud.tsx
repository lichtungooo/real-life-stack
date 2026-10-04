// Das HUD des Real Life Game, das erste Widget (DEFINITION 14.8, Timo am
// 04.10.2026): *"Du bist hier in deinem Spiel, wie levelst du dein Leben."*
//
// Unten mittig die Stufe des Lebens und der Balken bis zur nächsten. Ein Tipp
// öffnet das große Fenster mit Quest-Log, Skilltree und Charakter; man wischt
// zwischen den Reitern wie im Menü eines Rollenspiels. Die Erfolge (14.9)
// stehen im Quest-Log und als Abzeichen im Charakter. Gerechnet wird in
// td-core, hier wird nur gezeigt.

import { useId, useRef, useState, type ReactNode } from "react"
import { Hourglass, ScrollText, Sparkles, TreeDeciduous, UserRound, X } from "lucide-react"
import { DEFAULT_ICON, Dialog, DialogContent, DialogTitle, iconToDataUrl, resolveIcon } from "@real-life-stack/toolkit"
import {
  ERFOLG_SYMBOL, itemPlatzName, items, itemStufe, itemVon, questLog,
  type Bereich, type Erfolg, type ErfolgsStand, type Item, type QuestEintrag, type Spielstand, type StufenStand,
} from "@trustdonation/core"
import { ItemZeichen } from "./spiel-symbol"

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
  /** Bild und Name aus dem Profil, für den Charakter; null ohne Anmeldung. */
  person?: { name: string | null; bild: string | null } | null
  /** Die eigenen Erfolge des Space (`Group.data.erfolge`), additiv zum Katalog. */
  eigeneErfolge?: readonly Erfolg[]
  /** Die eigenen Items des Space (`Group.data.items`), additiv zum Katalog (14.11). */
  eigeneItems?: readonly Item[]
}

/** Was ein Erfolg an Item bringt, auch solange er offen ist (14.11, Regel 4). */
function Bringt({ erfolg, eigeneItems }: { erfolg: Erfolg; eigeneItems?: readonly Item[] }) {
  const item = itemVon(erfolg, eigeneItems)
  if (!item) return null
  if (item === "unbekannt") return <span className="mt-1 block text-xs text-muted-foreground">Item unbekannt</span>
  return (
    <span className="mt-1 flex items-center gap-1.5 text-xs">
      <ItemZeichen item={item} /> <span>bringt: <span className="font-medium">{item.name}</span> · {itemStufe(item).name}</span>
    </span>
  )
}

/** Das Symbol eines Erfolgs aus Antons Symbol-Register; unbekannt zeigt die Medaille. */
function Abzeichen({ erfolg, erreicht, gross }: { erfolg: Erfolg; erreicht: boolean; gross?: boolean }) {
  const icon = resolveIcon(erfolg.symbol) ?? resolveIcon(ERFOLG_SYMBOL) ?? DEFAULT_ICON
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${gross ? "h-14 w-14" : "h-10 w-10"} ${erreicht ? "bg-gradient-to-br from-amber-200 to-orange-300 ring-2 ring-amber-500/60 dark:from-amber-300 dark:to-orange-400" : "bg-muted opacity-60"}`}>
      <img src={iconToDataUrl(icon, erreicht ? "#7c2d12" : "#78716c")} alt="" className={gross ? "h-7 w-7" : "h-5 w-5"} />
    </span>
  )
}

function ErfolgsListe({ erfolge, eigeneItems }: { erfolge: readonly ErfolgsStand[]; eigeneItems?: readonly Item[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {erfolge.map(({ erfolg, erreicht, ist, soll, unbekannt }) => (
        <li key={`${erfolg.id}@${erfolg.version}`} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${erreicht ? "bg-amber-50 dark:bg-amber-950/40" : "bg-muted/40"}`}>
          <Abzeichen erfolg={erfolg} erreicht={erreicht} />
          <span className="min-w-0 flex-1">
            <span className={`block truncate font-medium ${erreicht ? "" : "text-muted-foreground"}`}>{erfolg.name}</span>
            <span className="block text-xs text-muted-foreground">{unbekannt ? "Bedingung unbekannt" : erfolg.beschreibung}</span>
            <Bringt erfolg={erfolg} eigeneItems={eigeneItems} />
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{erreicht ? "erreicht" : unbekannt ? "" : `${ist} von ${soll}`}</span>
        </li>
      ))}
    </ul>
  )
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
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h3 id={id} className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{titel}</h3>
      {children}
    </section>
  )
}

function QuestLogReiter({ stand, eigeneErfolge, eigeneItems, zurQuest, schliessen }: { stand: Spielstand; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[]; zurQuest?: (id: string) => void; schliessen: () => void }) {
  const log = questLog(stand, eigeneErfolge)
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
                  {stand.reihen.platz[e.quest.id] && ` · Teil ${stand.reihen.platz[e.quest.id].teil} von ${stand.reihen.platz[e.quest.id].von}`}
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
      <Abschnitt titel="Erfolge"><ErfolgsListe erfolge={log.erfolge} eigeneItems={eigeneItems} /></Abschnitt>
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

function Avatar({ person }: { person: NonNullable<SpielHudProps["person"]> }) {
  const [kaputt, setKaputt] = useState(false)
  const kuerzel = (person.name ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?"
  return person.bild && !kaputt
    ? <img src={person.bild} alt="" onError={() => setKaputt(true)} className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-amber-500/60" />
    : <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-600 to-orange-700 text-xl font-bold text-white">{kuerzel}</span>
}

function CharakterReiter({ stand, paketName, person, eigeneErfolge, eigeneItems }: { stand: Spielstand; paketName: string; person?: SpielHudProps["person"]; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[] }) {
  const alleErfolge = questLog(stand, eigeneErfolge).erfolge
  const erreicht = alleErfolge.filter((e) => e.erreicht)
  const meineItems = items(alleErfolge, eigeneItems)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        {person ? <Avatar person={person} /> : <span aria-hidden className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-muted"><UserRound className="h-7 w-7 text-muted-foreground" /></span>}
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{person?.name ?? (person ? "Ohne Namen" : "Gast")}</p>
          <p className="text-sm text-muted-foreground">Stufe {stand.leben.gesamt.stufe} im Leben</p>
        </div>
      </div>
      <Abschnitt titel="Abzeichen">
        {erreicht.length === 0
          ? <p className="text-sm text-muted-foreground">Dein erstes Abzeichen kommt mit der ersten bestätigten Quest.</p>
          : (
            <ul className="flex flex-wrap gap-3">
              {erreicht.map(({ erfolg }) => (
                <li key={`${erfolg.id}@${erfolg.version}`} className="flex w-20 flex-col items-center gap-1 text-center">
                  <Abzeichen erfolg={erfolg} erreicht gross />
                  <span className="text-xs leading-tight">{erfolg.name}</span>
                </li>
              ))}
            </ul>
          )}
      </Abschnitt>
      <Abschnitt titel="Items">
        {meineItems.length === 0
          ? <p className="text-sm text-muted-foreground">Items bringen Erfolge und abgeschlossene Reihen.</p>
          : (
            <ul className="flex flex-col gap-2">
              {meineItems.map(({ item, von }) => (
                <li key={`${item.id}@${item.version}`} className="flex items-center gap-3 rounded-2xl bg-muted/40 px-3 py-2">
                  <ItemZeichen item={item} gross />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="block text-xs text-muted-foreground">{itemPlatzName(item)} · {itemStufe(item).name} · aus „{von}“</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
      </Abschnitt>
      <Abschnitt titel="Dein Leben">
        <ul className="flex flex-col gap-3">{stand.leben.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
      <Abschnitt titel={`Im Spiel ${paketName}`}>
        <ul className="flex flex-col gap-3">{stand.attribute.map((a) => <Zeile key={a.id} name={a.name} stand={a.stand} />)}</ul>
      </Abschnitt>
    </div>
  )
}

/** Das große Fenster mit drei Reitern; Wischen nach links und rechts wechselt sie. */
export function SpielFenster({ stand, paketName, bereiche, zurQuest, person, eigeneErfolge, eigeneItems, offen, onOffen }: SpielHudProps & { offen: boolean; onOffen: (an: boolean) => void }) {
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
          {reiter === "log" && <QuestLogReiter stand={stand} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} zurQuest={zurQuest} schliessen={() => onOffen(false)} />}
          {reiter === "baum" && <BaumReiter stand={stand} bereiche={bereiche} paketName={paketName} />}
          {reiter === "charakter" && <CharakterReiter stand={stand} paketName={paketName} person={person} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} />}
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
