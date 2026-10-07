// Die Kapsel und die fünf Räume des Real Life Game (DEFINITION 14.14, Schritt 3;
// davor das HUD aus 14.8). Timo am 06.10.2026: *"Wir brauchen was, wo die
// Menschen so ein Aha-Effekt haben."*
//
// Unten mittig eine Kapsel: der Stufenring des Lebens und die eine Quest, die
// man gerade verfolgt. Antippen öffnet das Blatt „Heute für dich“, Hochziehen
// öffnet gleich die Welt. Das große Fenster trägt fünf Räume an festen Plätzen:
// Weg, Tagebuch, Ich in der Mitte, Netz, Gefährten. Gerechnet wird in td-core;
// hier wird nur gezeigt.

import { useMemo, useRef, useState, type ReactNode } from "react"
import { BookOpen, ChevronUp, Compass, Network, Sprout, Users, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@real-life-stack/toolkit"
import { WELT_ATTRIBUTE, questLog, rechenweg, type Bereich, type Erfolg, type Item, type Kaskade, type Quest, type QuestEintrag, type Spielstand } from "@trustdonation/core"
import { Abschnitt, AbzeichenUndItems, QuestLogBaustein, type SpielPerson } from "./spiel-bausteine"
import { FormZeichen, SpielWelt, type WeltGefaehrte } from "./spiel-welt"

export { SpielWelt }

/** Die fünf Räume, an festen Plätzen; „Ich“ steht in der Mitte (14.14). */
export const RAEUME = [
  { id: "weg", titel: "Weg", icon: Compass },
  { id: "tagebuch", titel: "Tagebuch", icon: BookOpen },
  { id: "ich", titel: "Ich", icon: Sprout },
  { id: "netz", titel: "Netz", icon: Network },
  { id: "gefaehrten", titel: "Gefährten", icon: Users },
] as const
export type RaumId = (typeof RAEUME)[number]["id"]

/** Wer meine Taten bestätigt hat, mit Namen aus der App und seinem Bereich. */
export type GefaehrteAnzeige = WeltGefaehrte

export interface SpielHudProps {
  stand: Spielstand
  /** Der Name des Spielpakets, etwa „Macher“. */
  paketName: string
  /** Die Bereiche des Pakets, als Baum über `eltern`. */
  bereiche: readonly Bereich[]
  /** Ohne Anmeldung lädt die Kapsel zum Mitspielen ein. */
  angemeldet: boolean
  /** Eine Quest im Panel öffnen. */
  zurQuest?: (questId: string) => void
  /** Bild und Name aus dem Profil; null ohne Anmeldung. */
  person?: SpielPerson | null
  /** Die eigenen Erfolge des Space (`Group.data.erfolge`), additiv zum Katalog. */
  eigeneErfolge?: readonly Erfolg[]
  /** Die eigenen Items des Space (`Group.data.items`), additiv zum Katalog (14.11). */
  eigeneItems?: readonly Item[]
  /** Quests, die ich jetzt annehmen kann (`naechsteQuests`). */
  naechste?: readonly Quest[]
  /** Wer meine Taten bestätigt hat (`gefaehrten`), mit Namen. */
  gefaehrten?: readonly GefaehrteAnzeige[]
  /** Was seit dem letzten Blick neu bestätigt ist (`kaskadeSeit`, 14.14 Schritt 4). */
  kaskade?: { kaskade: Kaskade; neu: readonly QuestEintrag[] } | null
  /** Der Mensch hat die Kaskade gesehen; die App merkt es sich. */
  onGesehen?: () => void
}

/** Die Quest, die man verfolgt: die jüngste angenommene oder gemeldete; sonst die erste aus „Als Nächstes“. */
export function verfolgteQuest(stand: Spielstand, naechste: readonly Quest[] = []): { quest: Quest; art: "offen" | "naechste" } | null {
  const offen = [...stand.quests].reverse().find((e) => e.stand === "angenommen" || e.stand === "gemeldet")
  if (offen) return { quest: offen.quest, art: "offen" }
  return naechste[0] ? { quest: naechste[0], art: "naechste" } : null
}

/** Der Stufenring: die Stufe in der Mitte, der Weg zur nächsten als Bogen. */
function StufenRing({ stufe, anteil, gross = false }: { stufe: number; anteil: number; gross?: boolean }) {
  const r = 17
  const umfang = 2 * Math.PI * r
  return (
    <span className={`relative flex shrink-0 items-center justify-center ${gross ? "h-14 w-14" : "h-11 w-11"}`}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={4} />
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeDasharray={`${umfang * Math.min(1, Math.max(0, anteil))} ${umfang}`} />
      </svg>
      <span className={`font-bold tabular-nums ${gross ? "text-lg" : "text-sm"}`}>{stufe}</span>
    </span>
  )
}

const RAUM_FARBE = "border-[#E4D9C2] bg-[#F7F2E6] text-[#2B3326] dark:border-white/10 dark:bg-[#101A2E] dark:text-[#F3EBDD]"

/** Das große Fenster mit den fünf Räumen. */
export function SpielFenster(p: SpielHudProps & { offen: boolean; onOffen: (an: boolean) => void; raum: RaumId; onRaum: (r: RaumId) => void }) {
  const { stand, paketName, bereiche, person, offen, onOffen, raum, onRaum } = p
  const leben = stand.leben.gesamt
  const zurQuest = (id: string) => { onOffen(false); p.zurQuest?.(id) }
  const erreicht = useMemo(() => questLog(stand, p.eigeneErfolge).erfolge.filter((e) => e.erreicht).map((e) => e.erfolg.name), [stand, p.eigeneErfolge])
  return (
    <Dialog open={offen} onOpenChange={onOffen}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        className="flex h-[94dvh] w-[96vw] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        {/* Papier am Tag, Nacht im Dunkeln: der Kopf gehört zur Welt (14.14). */}
        <header className={`flex items-center gap-3 border-b px-4 py-3 ${RAUM_FARBE}`}>
          <StufenRing stufe={leben.stufe} anteil={leben.anteil} />
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-base font-bold">Stufe {leben.stufe} im Leben</DialogTitle>
            <p className="text-xs opacity-75">{leben.xp.toLocaleString("de-DE")} XP · {(leben.stufeBreite - leben.inStufe).toLocaleString("de-DE")} bis zur nächsten Stufe</p>
          </div>
          <button type="button" onClick={() => onOffen(false)} aria-label="Schließen" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
        </header>
        <div role="tabpanel" tabIndex={0} aria-label={RAEUME.find((r) => r.id === raum)?.titel} className="flex-1 overflow-y-auto p-4 outline-none focus-visible:ring-2 focus-visible:ring-[#3D7A45] sm:p-5">
          {raum === "weg" && <WegRaum {...p} zurQuest={zurQuest} />}
          {raum === "tagebuch" && <TagebuchRaum stand={stand} eigeneErfolge={p.eigeneErfolge} eigeneItems={p.eigeneItems} zurQuest={zurQuest} />}
          {raum === "ich" && <SpielWelt stand={stand} bereiche={bereiche} paketName={paketName} person={person} kaskade={p.kaskade} onGesehen={p.onGesehen} gefaehrten={p.gefaehrten} erfolge={erreicht} />}
          {raum === "netz" && <SpielWelt stand={stand} bereiche={bereiche} paketName={paketName} person={person} netz gefaehrten={p.gefaehrten} />}
          {raum === "gefaehrten" && <GefaehrtenRaum gefaehrten={p.gefaehrten ?? []} />}
        </div>
        {/* Die Räume unten, unter dem Daumen; „Ich“ in der Mitte. */}
        <nav aria-label="Räume" className={`border-t px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5 ${RAUM_FARBE}`}>
          <div role="tablist" aria-label="Räume" className="mx-auto grid max-w-xl grid-cols-5 gap-1">
            {RAEUME.map((r) => (
              <button key={r.id} type="button" role="tab" aria-selected={raum === r.id} onClick={() => onRaum(r.id)}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium transition-colors ${raum === r.id ? "bg-[#2B3326] text-[#F7F2E6] dark:bg-[#F3EBDD] dark:text-[#101A2E]" : "opacity-75 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"}`}>
                <r.icon className={r.id === "ich" ? "h-5 w-5" : "h-4 w-4"} aria-hidden /> {r.titel}
              </button>
            ))}
          </div>
        </nav>
      </DialogContent>
    </Dialog>
  )
}

/** Weg: was als Nächstes kommt, was offen ist, was abgeschlossen ist, und die Erfolge. */
function WegRaum({ stand, naechste = [], eigeneErfolge, eigeneItems, zurQuest }: SpielHudProps & { zurQuest: (id: string) => void }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Abschnitt titel="Als Nächstes für dich">
        {naechste.length === 0
          ? <p className="text-sm text-muted-foreground">Gerade wartet keine neue Quest auf dich. Auf der Karte und im Kalender findest du mehr.</p>
          : <ul className="flex flex-col gap-2">{naechste.map((q) => <QuestZeile key={q.id} titel={q.titel} unten={q.ort ?? q.zeit ?? ""} onClick={() => zurQuest(q.id)} />)}</ul>}
      </Abschnitt>
      <QuestLogBaustein stand={stand} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} zurQuest={zurQuest} />
    </div>
  )
}

/** Tagebuch: jede bestätigte Tat als Erinnerung, mit dem, was sie gebracht hat; dazu Abzeichen und Andenken. */
function TagebuchRaum({ stand, eigeneErfolge, eigeneItems, zurQuest }: { stand: Spielstand; eigeneErfolge?: readonly Erfolg[]; eigeneItems?: readonly Item[]; zurQuest: (id: string) => void }) {
  const taten = [...stand.quests].reverse().filter((e) => e.stand === "bestaetigt" && e.wertung)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Abschnitt titel="Deine Taten">
        {taten.length === 0
          ? <p className="text-sm text-muted-foreground">Jede bestätigte Quest schreibt hier eine Seite: was du getan hast und wo es dich hat wachsen lassen.</p>
          : <ul className="flex flex-col gap-3">{taten.map((e) => <Tat key={e.teilnahme.id} eintrag={e} zurQuest={zurQuest} />)}</ul>}
      </Abschnitt>
      <AbzeichenUndItems stand={stand} eigeneErfolge={eigeneErfolge} eigeneItems={eigeneItems} />
    </div>
  )
}

/** Eine Seite im Tagebuch: Titel, XP, wohin sie floss, und auf Wunsch der Rechenweg. */
function Tat({ eintrag, zurQuest }: { eintrag: QuestEintrag; zurQuest: (id: string) => void }) {
  const [weg, setWeg] = useState(false)
  const w = eintrag.wertung!
  const anteile = WELT_ATTRIBUTE.filter((a) => (w.leben as Record<string, number>)[a.id] > 0)
  return (
    <li className="flex flex-col gap-2 rounded-2xl bg-[#F7F2E6] p-4 text-[#2B3326] ring-1 ring-[#E4D9C2] dark:bg-[#18263F] dark:text-[#F3EBDD] dark:ring-white/10">
      <div className="flex items-baseline justify-between gap-3">
        <button type="button" onClick={() => zurQuest(eintrag.quest.id)} className="min-w-0 truncate text-left font-semibold underline-offset-2 hover:underline">{eintrag.quest.titel}</button>
        <button type="button" onClick={() => setWeg((x) => !x)} aria-expanded={weg} className="shrink-0 rounded-full px-2 py-1 text-sm font-semibold tabular-nums hover:bg-black/5 dark:hover:bg-white/10">{w.xp.toLocaleString("de-DE")} XP</button>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {anteile.map((a) => (
          <li key={a.id} className="flex items-center gap-1">
            <svg viewBox="-12 -12 24 24" className="h-3.5 w-3.5" aria-hidden><FormZeichen form={a.form} s={9} farbe="currentColor" /></svg>
            {a.name} +{(w.leben as Record<string, number>)[a.id].toLocaleString("de-DE")}
          </li>
        ))}
      </ul>
      {weg && <p className="text-xs opacity-80">{rechenweg(w)}</p>}
    </li>
  )
}

/** Gefährten: wer meine Taten bestätigt hat, die meisten gemeinsamen zuerst. */
function GefaehrtenRaum({ gefaehrten }: { gefaehrten: readonly GefaehrteAnzeige[] }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Abschnitt titel="Wer dich gesehen hat">
        {gefaehrten.length === 0
          ? <p className="text-sm text-muted-foreground">Wer eine deiner Taten bestätigt, wird hier dein Gefährte, mit allem, was ihr zusammen getan habt.</p>
          : (
            <ul className="flex flex-col gap-2">
              {gefaehrten.map((g) => (
                <li key={g.id} className="flex items-center gap-3 rounded-2xl bg-muted/50 px-4 py-3">
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#3D7A45] font-semibold text-white dark:bg-[#97CF8F] dark:text-[#101A2E]">{anfang(g.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{g.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{g.taten === 1 ? "eine gemeinsame Tat" : `${g.taten} gemeinsame Taten`} · zuletzt: {g.zuletzt}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
      </Abschnitt>
    </div>
  )
}

function QuestZeile({ titel, unten, onClick, rechts }: { titel: string; unten?: string; onClick: () => void; rechts?: ReactNode }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-left hover:bg-muted">
        <span className="min-w-0">
          <span className="block truncate font-medium">{titel}</span>
          {unten && <span className="block truncate text-xs text-muted-foreground">{unten}</span>}
        </span>
        {rechts}
      </button>
    </li>
  )
}

function anfang(name: string): string {
  return name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?"
}

/** Die Kapsel unten mittig, das Blatt „Heute für dich“ und das große Fenster. */
export function SpielHud(p: SpielHudProps) {
  const [blatt, setBlatt] = useState(false)
  const [fenster, setFenster] = useState(false)
  const [raum, setRaum] = useState<RaumId>("ich")
  const start = useRef<number | null>(null)
  // Nach einer Geste feuert der Browser noch einen Klick; den schluckt die Kapsel (Kimi, 07.10.2026).
  const geschluckt = useRef(false)
  const leben = p.stand.leben.gesamt
  const verfolgt = verfolgteQuest(p.stand, p.naechste)
  const neu = p.kaskade && p.kaskade.neu.length ? p.kaskade : null
  const oeffnen = (r: RaumId) => { setRaum(r); setBlatt(false); setFenster(true) }
  return (
    <>
      {/* Abstände wie Antons Plus-Knopf (CreateFab): auf dem Handy über der unteren Leiste, ab md am Rand;
          die Mitte rechnet ein offenes Panel heraus, damit die Kapsel neben ihm steht. */}
      <div style={{ left: "calc((100% - var(--adaptive-panel-edge-right, 0px)) / 2)" }}
        className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 -translate-x-1/2 transition-[left] duration-300 ease-out md:bottom-[calc(1rem+env(safe-area-inset-bottom))]">
        <button type="button" aria-label={`Spielstand öffnen: Stufe ${leben.stufe}`} aria-haspopup="dialog"
          // Ist etwas neu bestätigt, führt die Kapsel gleich in die Welt, wo es fließt.
          onClick={() => { if (geschluckt.current) { geschluckt.current = false; return } if (neu) oeffnen("ich"); else setBlatt(true) }}
          // Hochziehen öffnet gleich die Welt (14.14); nur mit der Haupttaste oder dem Finger.
          onPointerDown={(e) => { start.current = e.button === 0 ? e.clientY : null; geschluckt.current = false }}
          onPointerUp={(e) => { const s = start.current; start.current = null; if (s !== null && s - e.clientY > 40) { geschluckt.current = true; oeffnen("ich") } }}
          className={`flex w-72 max-w-[calc(100vw-2rem)] touch-none items-center gap-3 rounded-full border py-1.5 pl-1.5 pr-4 text-left shadow-xl shadow-black/15 ${RAUM_FARBE}`}>
          <span className="relative">
            <StufenRing stufe={leben.stufe} anteil={leben.anteil} />
            {neu && <span aria-hidden className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-pulse rounded-full bg-[#B7791F] ring-2 ring-[#F7F2E6] motion-reduce:animate-none dark:bg-[#F3D27A] dark:ring-[#101A2E]" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">
              {neu ? `Neu: ${neu.neu[0].quest.titel}` : !p.angemeldet ? "Mitspielen" : verfolgt ? verfolgt.quest.titel : "Heute für dich"}
            </span>
            <span className="block truncate text-xs opacity-70">
              {neu ? `+${neu.kaskade.gesamt.plus.toLocaleString("de-DE")} XP · ansehen` : !p.angemeldet ? "Jede bestätigte Quest zählt" : p.stand.wartend > 0 ? `${p.stand.wartend} wartet auf Bestätigung` : verfolgt?.art === "offen" ? "du verfolgst" : verfolgt ? "als Nächstes" : `${leben.xp.toLocaleString("de-DE")} XP`}
            </span>
          </span>
          <ChevronUp className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
        </button>
      </div>

      <Dialog open={blatt} onOpenChange={setBlatt}>
        <DialogContent showCloseButton={false} aria-describedby={undefined}
          className={`bottom-0 top-auto flex max-h-[80dvh] w-full max-w-lg translate-y-0 flex-col gap-4 overflow-y-auto rounded-b-none rounded-t-[1.75rem] border p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:max-w-lg ${RAUM_FARBE}`}>
          <div className="flex items-center gap-3">
            <StufenRing stufe={leben.stufe} anteil={leben.anteil} gross />
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg font-bold">Heute für dich</DialogTitle>
              <p className="text-xs opacity-75">Stufe {leben.stufe} im Leben · noch {(leben.stufeBreite - leben.inStufe).toLocaleString("de-DE")} XP bis zur nächsten</p>
            </div>
            <button type="button" onClick={() => setBlatt(false)} aria-label="Schließen" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><X className="h-5 w-5" /></button>
          </div>
          <ul className="flex flex-col gap-2">
            {verfolgt?.art === "offen" && <QuestZeile titel={verfolgt.quest.titel} unten="du verfolgst" onClick={() => { setBlatt(false); p.zurQuest?.(verfolgt.quest.id) }} />}
            {(p.naechste ?? []).slice(0, 3).map((q) => <QuestZeile key={q.id} titel={q.titel} unten={q.ort ?? q.zeit ?? "als Nächstes"} onClick={() => { setBlatt(false); p.zurQuest?.(q.id) }} />)}
            {!verfolgt && <li className="text-sm opacity-75">Gerade wartet nichts auf dich. Auf der Karte und im Kalender findest du Quests.</li>}
          </ul>
          <nav aria-label="Räume" className="grid grid-cols-5 gap-1">
            {RAEUME.map((r) => (
              <button key={r.id} type="button" onClick={() => oeffnen(r.id)}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10">
                <r.icon className={r.id === "ich" ? "h-6 w-6" : "h-5 w-5"} aria-hidden /> {r.titel}
              </button>
            ))}
          </nav>
        </DialogContent>
      </Dialog>

      <SpielFenster {...p} offen={fenster} onOffen={setFenster} raum={raum} onRaum={setRaum} />
    </>
  )
}

export default SpielHud
