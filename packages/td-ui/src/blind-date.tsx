// Blind Date (DEFINITION 9.2, freigegeben von Timo am 04.10.2026): ein Profil
// für die spontane reale Begegnung, getragen vom Web of Trust.
//
// Timo: *"Ein Profil, um ein bisschen was von sich zu erzählen. Bilder, so
// dass man schon mal ein bisschen Gefühl dafür bekommt, wer das ist."*
//
// Zwei Ansichten wie bei den anderen Komponenten: die Karte für die Leiste
// (`BlindDateSeite`) und die ganze Ansicht (`BlindDateVoll`). Der Knopf
// „Einladen“ wird aktiv, wenn der Betrachter die Person über das Web of
// Trust erreicht; sonst zeigt er ehrlich, warum er still bleibt.

import { useMemo, useState, type ComponentType, type ReactNode } from "react"
import { Compass, Eye, Globe, HandHeart, Headphones, Lock, Maximize2, MapPin, Shield, Sparkles, UserRound, Users, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@real-life-stack/toolkit"
import {
  BLIND_DATE_FELDER,
  blindDateProfil,
  blindDateSichtbarkeit,
  darfEinladen,
  SICHTBARKEIT_NAME,
  type BlindDateAnsicht,
  type Sichtbarkeit,
} from "@trustdonation/core"

type Roh = Record<string, unknown>
type Symbol = ComponentType<{ className?: string }>

const STUFE_SYMBOL: Record<Sichtbarkeit, Symbol> = { oeffentlich: Globe, kontakte: Users, privat: Lock }
const KARTE = "rounded-3xl bg-card p-6 shadow-xl shadow-black/5 dark:shadow-black/30"

function Stufe({ stufe }: { stufe: Sichtbarkeit | undefined }) {
  if (!stufe) return null
  const S = STUFE_SYMBOL[stufe]
  return (
    <span title={`Sichtbar: ${SICHTBARKEIT_NAME[stufe]}`} className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      <S className="h-3 w-3" /> {SICHTBARKEIT_NAME[stufe]}
    </span>
  )
}

function Ueberschrift({ icon: Icon, children, stufe }: { icon: Symbol; children: ReactNode; stufe?: Sichtbarkeit }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      <Icon className="h-4 w-4" /> <span className="flex-1">{children}</span> <Stufe stufe={stufe} />
    </h3>
  )
}

/** Der Einlade-Knopf: aktiv, wenn der Vertrauenspfad trägt; sonst ehrlich. */
function EinladenKnopf({ darf, grund, onEinladen }: { darf: boolean; grund?: string; onEinladen?: () => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" disabled={!darf} onClick={() => darf && onEinladen?.()}
        className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold shadow-sm transition-colors ${darf ? "bg-rose-700 text-white hover:bg-rose-800" : "cursor-not-allowed bg-muted text-muted-foreground"}`}>
        {darf ? <HandHeart className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
        {darf ? "Zu einem Blind Date einladen" : "Einladen braucht Vertrauen"}
      </button>
      {!darf && grund && <p className="text-center text-xs text-muted-foreground">{grund}</p>}
    </div>
  )
}

export interface BlindDateProps {
  /** Rohe Daten des Person-Eintrags. */
  daten: Roh
  /** Für wen die Seite rechnet. */
  fuer?: BlindDateAnsicht
  /** Der eigene Schlüssel (DID) des Betrachters, falls bekannt. */
  betrachterDid?: string | null
  /** Zu jeder Person die direkten Vertrauten im WoT; leer bei Betrieb ohne WoT. */
  vertraute?: ReadonlyMap<string, ReadonlySet<string>>
  /** Höchste erlaubte Pfadtiefe (Instanz-Konfiguration, DEFINITION 9.2, Regel 3). */
  tiefe?: number
  /** Was passiert, wenn der Knopf „Einladen“ geklickt wird. */
  onEinladen?: () => void
}

/** Die ganze Ansicht als Dialog über den Bildschirm. */
export function BlindDateVoll({ daten, offen, onOffen, fuer = "kontakte", betrachterDid, vertraute, tiefe, onEinladen }: BlindDateProps & { offen: boolean; onOffen: (an: boolean) => void }) {
  const p = useMemo(() => blindDateProfil(daten, fuer), [daten, fuer])
  const darf = darfEinladen(betrachterDid, p.kennung, vertraute ?? new Map(), tiefe ?? 3)
  const grund = !betrachterDid
    ? "Melde dich an, um einladen zu können."
    : !p.kennung
      ? "Diese Person trägt noch keine Kennung im Web of Trust."
      : "Ihr seid noch nicht über eine Kette von Bestätigungen verbunden."
  const stufe = (feld: string): Sichtbarkeit => blindDateSichtbarkeit(daten, feld)
  return (
    <Dialog open={offen} onOpenChange={onOffen}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        className="block h-[100dvh] w-screen max-w-none overflow-y-auto rounded-none border-0 bg-[color-mix(in_oklab,var(--muted)_45%,var(--background))] p-0 sm:max-w-none">
        <header className="relative overflow-hidden bg-gradient-to-br from-rose-900 via-rose-700 to-amber-500 pb-16 pt-14 text-white">
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/10" />
          <button type="button" onClick={() => onOffen(false)} aria-label="Schließen"
            className="absolute right-4 top-4 z-10 rounded-full bg-black/25 p-2 text-white backdrop-blur hover:bg-black/45"><X className="h-5 w-5" /></button>
          <div className="relative mx-auto flex max-w-5xl flex-col gap-5 px-5 pt-6 sm:flex-row sm:items-end sm:px-8">
            <div className="relative">
              {p.bilder[0]
                ? <img src={p.bilder[0]} alt="" className="h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white/30" />
                : <span className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white/15 text-3xl font-bold shadow-xl ring-4 ring-white/30">{p.rufname[0]?.toUpperCase() ?? <UserRound className="h-12 w-12" />}</span>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/75">Blind Date{daten.muster === true ? " · Muster" : ""}</p>
              <DialogTitle className="text-3xl font-bold tracking-tight sm:text-4xl">{p.rufname}</DialogTitle>
              {p.einSatz && <p className="mt-2 max-w-2xl text-lg text-white/90">{p.einSatz}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white/80">
                {p.jahrzehnt && <span className="rounded-full bg-black/25 px-3 py-1">{p.jahrzehnt}</span>}
                {p.woIchGeradeBin && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {p.woIchGeradeBin}</span>}
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-5xl gap-5 px-5 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="relative z-10 -mt-8 flex flex-col gap-5">
            {p.bilder.length > 1 && (
              <section className={KARTE} aria-label="Bilder">
                <Ueberschrift icon={Eye} stufe={stufe("bilder")}>Bilder</Ueberschrift>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {p.bilder.slice(1).map((b, i) => <img key={i} src={b} alt="" className="aspect-square w-full rounded-2xl object-cover shadow-md" />)}
                </div>
              </section>
            )}
            {p.wasMichBewegt && (
              <section className={KARTE}>
                <Ueberschrift icon={Sparkles} stufe={stufe("wasMichBewegt")}>Was mich bewegt</Ueberschrift>
                <p className="leading-relaxed">{p.wasMichBewegt}</p>
              </section>
            )}
            {p.wasIchGerneTeile.length > 0 && (
              <section className={KARTE}>
                <Ueberschrift icon={HandHeart} stufe={stufe("wasIchGerneTeile")}>Was ich gerne teile</Ueberschrift>
                <ul className="flex flex-wrap gap-2">
                  {p.wasIchGerneTeile.map((w, i) => <li key={i} className="rounded-full bg-rose-50 px-3 py-1 text-sm font-medium text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{w}</li>)}
                </ul>
              </section>
            )}
            {p.klingt && (
              <section className={KARTE}>
                <Ueberschrift icon={Headphones} stufe={stufe("klingt")}>Klingt nach mir</Ueberschrift>
                <p className="italic leading-relaxed">{p.klingt}</p>
              </section>
            )}
            {p.wasIchSuche && (
              <section className={KARTE}>
                <Ueberschrift icon={Compass} stufe={stufe("wasIchSuche")}>Wonach mir ist</Ueberschrift>
                <p className="leading-relaxed">{p.wasIchSuche}</p>
              </section>
            )}
          </div>
          <aside className="relative z-10 flex flex-col gap-5 lg:sticky lg:top-6 lg:-mt-8 lg:self-start">
            <section className={KARTE}>
              <Ueberschrift icon={HandHeart}>Begegnen</Ueberschrift>
              <EinladenKnopf darf={darf} grund={grund} onEinladen={onEinladen} />
              <p className="mt-3 text-xs text-muted-foreground">
                Blind Date lebt vom Vertrauen. Der Knopf wird aktiv, sobald ihr euch über eine Kette von Bestätigungen im Web of Trust erreicht.
              </p>
            </section>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Die Karte in der Detail-Leiste eines Space. */
export function BlindDateSeite({ daten, fuer = "kontakte", betrachterDid, vertraute, tiefe, onEinladen }: BlindDateProps) {
  const [voll, setVoll] = useState(false)
  const p = useMemo(() => blindDateProfil(daten, fuer), [daten, fuer])
  const darf = darfEinladen(betrachterDid, p.kennung, vertraute ?? new Map(), tiefe ?? 3)
  return (
    <article className="flex flex-col gap-4" aria-label={`Blind Date ${p.rufname}`}>
      <header className="flex items-center gap-3 rounded-2xl bg-rose-50/70 p-4 dark:bg-rose-950/40">
        {p.bilder[0]
          ? <img src={p.bilder[0]} alt="" className="h-16 w-16 rounded-2xl object-cover shadow-md" />
          : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-800 to-amber-500 text-xl font-bold text-white shadow-md">{p.rufname[0]?.toUpperCase() ?? <UserRound className="h-7 w-7" />}</span>}
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-200">Blind Date{daten.muster === true ? " · Muster" : ""}</p>
          <p className="truncate text-lg font-semibold leading-tight">{p.rufname}</p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {p.jahrzehnt && <span>{p.jahrzehnt}</span>}
            {p.woIchGeradeBin && <><MapPin className="h-3.5 w-3.5" />{p.woIchGeradeBin}</>}
          </p>
        </div>
      </header>
      {p.einSatz && <p className="text-sm leading-relaxed italic">„{p.einSatz}"</p>}
      {p.wasIchGerneTeile.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {p.wasIchGerneTeile.slice(0, 6).map((w, i) => <li key={i} className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{w}</li>)}
        </ul>
      )}
      <EinladenKnopf darf={darf} grund={darf ? undefined : "Ihr seid noch nicht verbunden."} onEinladen={onEinladen} />
      <button type="button" onClick={() => setVoll(true)}
        className="flex items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background shadow-sm hover:opacity-90">
        <Maximize2 className="h-4 w-4" /> Ganzes Profil öffnen
      </button>
      <BlindDateVoll daten={daten} offen={voll} onOffen={setVoll} fuer={fuer} betrachterDid={betrachterDid} vertraute={vertraute} tiefe={tiefe} onEinladen={onEinladen} />
    </article>
  )
}

/** Der Einstieg für das Typ-Register: rohe Daten hinein. */
export default function BlindDateAusDaten({ daten }: { daten: Roh }) {
  return <BlindDateSeite daten={daten} />
}

export { BLIND_DATE_FELDER }
