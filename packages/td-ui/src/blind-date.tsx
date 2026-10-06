// Blind Date (DEFINITION 9.2 und 9.2.1, freigegeben von Timo am 04.10.2026):
// ein Profil für die spontane reale Begegnung, getragen vom Web of Trust.
//
// Timo: *"Ein Profil, um ein bisschen was von sich zu erzählen. Bilder, so
// dass man schon mal ein bisschen Gefühl dafür bekommt, wer das ist."*
//
// Zwei Ansichten wie bei den anderen Komponenten: die Karte für die Leiste
// (`BlindDateSeite`) und die ganze Ansicht (`BlindDateVoll`). Das eigene
// Profil lässt sich je Abschnitt bearbeiten wie das Real Life Profil; Bilder
// werden hochgeladen und verkleinert. Im Netzwerk sehen alle Mitglieder das
// Profil, und genau das sagt die Seite. Der Knopf „Einladen“ wird aktiv,
// wenn der Betrachter die Person über das Web of Trust erreicht.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ComponentType, type ReactNode } from "react"
import { ArrowLeft, Compass, Eye, HandHeart, Headphones, ImagePlus, Loader2, Maximize2, MapPin, Pencil, Shield, Sparkles, Trash2, UserRound, Users, X } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@real-life-stack/toolkit"
import {
  BLIND_DATE_BILDER_HOECHSTENS,
  BLIND_DATE_FELDER,
  bilderSetzen,
  blindDateProfil,
  blindDateSichtbarkeit,
  darfEinladen,
  type BlindDateAnsicht,
} from "@trustdonation/core"
import { bildVerkleinern } from "./bild-verkleinern"
import { Bearbeitbar, BearbeitenKnopf, BearbeitenRahmen, imKiPlatz, MitKi, VorschlagMarke, OffenesFormular, StiftKnopf, useProfilBearbeiten, type ProfilBearbeitung } from "./profil-bearbeiten"

/** Was die KI vom Blind Date liest: nichts, was nur der Mensch sieht (DEFINITION 13.12). */
const BLIND_DATE_KI = { sichtbarkeit: blindDateSichtbarkeit }

type Roh = Record<string, unknown>
type Symbol = ComponentType<{ className?: string }>

const KARTE = "rounded-3xl bg-card p-6 shadow-xl shadow-black/5 dark:shadow-black/30"
const NETZWERK = "Blind Date"

function Ueberschrift({ icon: Icon, children }: { icon: Symbol; children: ReactNode }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      <Icon className="h-4 w-4" /> <span className="flex-1">{children}</span>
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

/** Wer das Profil sieht, ehrlich (DEFINITION 9.2.1): alle im Netzwerk. */
function WerSieht() {
  return (
    <p className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:bg-rose-950/50 dark:text-rose-100">
      <Users className="h-4 w-4 shrink-0" /> Sehen alle im Netzwerk {NETZWERK}. Trag nur ein, was alle dort sehen dürfen.
    </p>
  )
}

/**
 * Bilder bearbeiten: hochladen (verkleinert auf 800 px WebP), nach vorn
 * holen, entfernen. Höchstens vier. Gespeichert wird sofort mit den ganzen
 * Daten, über dieselbe Schreibstelle wie die Abschnitte.
 */
function BilderBearbeiten({ bilder, datenSpeichern }: { bilder: string[]; datenSpeichern: (aendern: (basis: Roh) => Roh) => Promise<void> }) {
  const eingabe = useRef<HTMLInputElement>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const voll = bilder.length >= BLIND_DATE_BILDER_HOECHSTENS
  // Jede Änderung rechnet auf dem zuletzt Gespeicherten, nie auf der gezeigten
  // Liste: Ein gelöschtes Bild darf nicht zurückkommen (Kimi, 04.10.2026).
  const sichern = async (aendern: (liste: string[]) => string[]) => {
    setLaeuft(true)
    setFehler(null)
    try { await datenSpeichern((basis) => bilderSetzen(basis, aendern(blindDateProfil(basis, "ich").bilder))) }
    catch (e) { setFehler(e instanceof Error ? e.message : "Das ließ sich nicht speichern.") }
    finally { setLaeuft(false) }
  }
  const hochladen = async (e: ChangeEvent<HTMLInputElement>) => {
    const dateien = [...(e.target.files ?? [])].slice(0, BLIND_DATE_BILDER_HOECHSTENS - bilder.length)
    e.target.value = ""
    if (dateien.length === 0) return
    setLaeuft(true)
    try {
      const neu = await Promise.all(dateien.map((d) => bildVerkleinern(d, 800, 0.8)))
      await sichern((liste) => [...liste, ...neu])
    } catch (err) {
      setFehler(err instanceof Error ? err.message : "Das Bild ließ sich nicht lesen.")
      setLaeuft(false)
    }
  }
  return (
    <section className={KARTE} aria-label="Bilder bearbeiten">
      <Ueberschrift icon={Eye}>Bilder · {bilder.length} von {BLIND_DATE_BILDER_HOECHSTENS}</Ueberschrift>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {bilder.map((bild, i) => (
          <figure key={i} className="relative">
            <img src={bild} alt={`Bild ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover shadow-md" />
            {i === 0 && <figcaption className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">Titelbild</figcaption>}
            <div className="absolute bottom-2 right-2 flex gap-1">
              {i > 0 && (
                <button type="button" disabled={laeuft} onClick={() => void sichern((liste) => [bild, ...liste.filter((x) => x !== bild)])}
                  aria-label={`Bild ${i + 1} als Titelbild`} title="Als Titelbild"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-foreground shadow hover:bg-white disabled:opacity-40"><ArrowLeft className="h-4 w-4" /></button>
              )}
              <button type="button" disabled={laeuft} onClick={() => void sichern((liste) => liste.filter((x) => x !== bild))}
                aria-label={`Bild ${i + 1} entfernen`} title="Entfernen"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-700 shadow hover:bg-white disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
            </div>
          </figure>
        ))}
        {!voll && (
          <button type="button" disabled={laeuft} onClick={() => eingabe.current?.click()}
            className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-muted-foreground/30 text-sm font-medium text-muted-foreground hover:border-muted-foreground/60 hover:text-foreground disabled:opacity-50">
            {laeuft ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
            {laeuft ? "speichert …" : "Bild hinzufügen"}
          </button>
        )}
      </div>
      <input ref={eingabe} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void hochladen(e)} />
      <p className="mt-3 text-xs text-muted-foreground">Ein Gesicht und ein, zwei Bilder aus deinem Alltag. Nur Bilder, auf denen andere Menschen zugestimmt haben.</p>
      {fehler && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{fehler}</p>}
    </section>
  )
}

export interface BlindDateProps {
  /** Rohe Daten des Person-Eintrags. */
  daten: Roh
  /** Für wen die Seite rechnet. */
  fuer?: BlindDateAnsicht
  /** Die Kennung der Person im Web of Trust (wer den Eintrag angelegt hat). */
  kennung?: string | null
  /** Der eigene Schlüssel (DID) des Betrachters, falls bekannt. */
  betrachterDid?: string | null
  /** Zu jeder Person die direkten Vertrauten im WoT; leer bei Betrieb ohne WoT. */
  vertraute?: ReadonlyMap<string, ReadonlySet<string>>
  /** Höchste erlaubte Pfadtiefe (Instanz-Konfiguration, DEFINITION 9.2, Regel 3). */
  tiefe?: number
  /** Was passiert, wenn der Knopf „Einladen“ geklickt wird. */
  onEinladen?: () => void
  /** Nur für das eigene Profil (DEFINITION 9.2.1): Bearbeiten je Abschnitt. */
  bearbeitung?: ProfilBearbeitung
  /** Beim Öffnen gleich bearbeiten, etwa nach dem Anlegen. */
  bearbeitenBeimOeffnen?: boolean
  /** Die Reiter der Gesichter, oben links (DEFINITION 9.3). */
  reiter?: ReactNode
}

/** Die ganze Ansicht als Dialog über den Bildschirm. */
export function BlindDateVoll({ daten, offen, onOffen, fuer = "kontakte", kennung, betrachterDid, vertraute, tiefe, onEinladen, bearbeitung, bearbeitenBeimOeffnen, reiter }: BlindDateProps & { offen: boolean; onOffen: (an: boolean) => void }) {
  const b = useProfilBearbeiten(BLIND_DATE_FELDER, bearbeitung, BLIND_DATE_KI)
  const roh = (b.vorschau ?? daten) as Roh
  const eigen = Boolean(bearbeitung)
  const p = useMemo(() => blindDateProfil(roh, eigen ? "ich" : fuer), [roh, eigen, fuer])
  const person = kennung ?? p.kennung
  const darf = darfEinladen(betrachterDid, person, vertraute ?? new Map(), tiefe ?? 3)
  const grund = !betrachterDid
    ? "Melde dich an, um einladen zu können."
    : !person
      ? "Diese Person trägt noch keine Kennung im Web of Trust."
      : "Ihr seid noch nicht über eine Kette von Bestätigungen verbunden."
  // Nur beim Öffnen: danach entscheidet der Mensch mit „Fertig“.
  const beimOeffnen = useRef({ an: b.setAn, wunsch: false })
  beimOeffnen.current = { an: b.setAn, wunsch: Boolean(bearbeitenBeimOeffnen && eigen) }
  useEffect(() => { if (offen && beimOeffnen.current.wunsch) beimOeffnen.current.an(true) }, [offen])
  return (
    <Dialog open={offen} onOpenChange={(x) => { if (!x && !b.darfSchliessen()) return; if (!x) b.setAn(false); onOffen(x) }}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        onEscapeKeyDown={(e) => { if (b.offen || imKiPlatz(e)) e.preventDefault() }}
        className="flex h-[100dvh] w-screen flex-col md:flex-row max-w-none overflow-hidden rounded-none border-0 bg-[color-mix(in_oklab,var(--muted)_45%,var(--background))] p-0 sm:max-w-none">
        <BearbeitenRahmen wert={b.kontext}><MitKi>
          <header className="relative overflow-hidden bg-gradient-to-br from-rose-900 via-rose-700 to-amber-500 pb-16 pt-14 text-white">
            <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/10" />
            {reiter && <div className="absolute left-4 top-4 z-10">{reiter}</div>}
            <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
              <BearbeitenKnopf an={b.an} onAn={b.setAn} />
              <button type="button" onClick={() => onOffen(false)} aria-label="Schließen"
                className="rounded-full bg-black/25 p-2 text-white backdrop-blur hover:bg-black/45"><X className="h-5 w-5" /></button>
            </div>
            <div className="relative mx-auto flex max-w-5xl flex-col gap-5 px-5 pt-6 sm:flex-row sm:items-end sm:px-8">
              <div className="relative">
                {p.bilder[0]
                  ? <img src={p.bilder[0]} alt="" className="h-28 w-28 rounded-3xl object-cover shadow-xl ring-4 ring-white/30" />
                  : <span className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white/15 text-3xl font-bold shadow-xl ring-4 ring-white/30">{p.rufname[0]?.toUpperCase() ?? <UserRound className="h-12 w-12" />}</span>}
                <StiftKnopf abschnitt="kopf" name="Kopf" className="absolute -right-2 -top-2" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/75">Blind Date{daten.muster === true ? " · Muster" : eigen ? " · Dein Profil" : ""}</p>
                <VorschlagMarke abschnitt="kopf" />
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
              {b.an && <WerSieht />}
              <OffenesFormular abschnitt="kopf" name="Kopf" />
              {b.an && bearbeitung
                ? <BilderBearbeiten bilder={blindDateProfil(b.gespeichertDaten ?? daten, "ich").bilder} datenSpeichern={b.datenSpeichern} />
                : p.bilder.length > 1 && (
                  <section className={KARTE} aria-label="Bilder">
                    <Ueberschrift icon={Eye}>Bilder</Ueberschrift>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {p.bilder.slice(1).map((bild, i) => <img key={i} src={bild} alt="" className="aspect-square w-full rounded-2xl object-cover shadow-md" />)}
                    </div>
                  </section>
                )}
              <Bearbeitbar abschnitt="bewegt" name="Was mich bewegt" da={Boolean(p.wasMichBewegt)}>
                <section className={KARTE}><Ueberschrift icon={Sparkles}>Was mich bewegt</Ueberschrift><p className="leading-relaxed">{p.wasMichBewegt}</p></section>
              </Bearbeitbar>
              <Bearbeitbar abschnitt="teile" name="Was ich gerne teile" da={p.wasIchGerneTeile.length > 0}>
                <section className={KARTE}><Ueberschrift icon={HandHeart}>Was ich gerne teile</Ueberschrift>
                  <ul className="flex flex-wrap gap-2">
                    {p.wasIchGerneTeile.map((w, i) => <li key={i} className="rounded-full bg-rose-50 px-3 py-1 text-sm font-medium text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{w}</li>)}
                  </ul></section>
              </Bearbeitbar>
              <Bearbeitbar abschnitt="klingt" name="Klingt nach mir" da={Boolean(p.klingt)}>
                <section className={KARTE}><Ueberschrift icon={Headphones}>Klingt nach mir</Ueberschrift><p className="italic leading-relaxed">{p.klingt}</p></section>
              </Bearbeitbar>
              <Bearbeitbar abschnitt="sucht" name="Wonach mir ist" da={Boolean(p.wasIchSuche)}>
                <section className={KARTE}><Ueberschrift icon={Compass}>Wonach mir ist</Ueberschrift><p className="leading-relaxed">{p.wasIchSuche}</p></section>
              </Bearbeitbar>
              <Bearbeitbar abschnitt="ort" name="Wo ich gerade bin" da={Boolean(p.woIchGeradeBin)}>
                <section className={KARTE}><Ueberschrift icon={MapPin}>Wo ich gerade bin</Ueberschrift><p>{p.woIchGeradeBin}</p></section>
              </Bearbeitbar>
            </div>
            <aside className="relative z-10 flex flex-col gap-5 lg:sticky lg:top-6 lg:-mt-8 lg:self-start">
              <section className={KARTE}>
                <Ueberschrift icon={HandHeart}>Begegnen</Ueberschrift>
                {eigen
                  ? <p className="text-sm text-muted-foreground">Das ist dein Profil. Andere im Netzwerk laden dich von hier aus ein, sobald ihr euch über das Web of Trust erreicht.</p>
                  : <>
                      <EinladenKnopf darf={darf} grund={grund} onEinladen={onEinladen} />
                      <p className="mt-3 text-xs text-muted-foreground">Blind Date lebt vom Vertrauen. Der Knopf wird aktiv, sobald ihr euch über eine Kette von Bestätigungen im Web of Trust erreicht.</p>
                    </>}
              </section>
            </aside>
          </div>
        </MitKi></BearbeitenRahmen>
      </DialogContent>
    </Dialog>
  )
}

/** Die Karte in der Detail-Leiste eines Space. */
export function BlindDateSeite({ daten, fuer = "kontakte", kennung, betrachterDid, vertraute, tiefe, onEinladen, bearbeitung, bearbeitenBeimOeffnen }: BlindDateProps) {
  const [voll, setVoll] = useState(Boolean(bearbeitenBeimOeffnen && bearbeitung))
  const [bearbeiten, setBearbeiten] = useState(Boolean(bearbeitenBeimOeffnen))
  const eigen = Boolean(bearbeitung)
  const p = useMemo(() => blindDateProfil(daten, eigen ? "ich" : fuer), [daten, eigen, fuer])
  const darf = darfEinladen(betrachterDid, kennung ?? p.kennung, vertraute ?? new Map(), tiefe ?? 3)
  const oeffnen = (mitBearbeiten: boolean) => { setBearbeiten(mitBearbeiten); setVoll(true) }
  return (
    <article className="flex flex-col gap-4" aria-label={`Blind Date ${p.rufname}`}>
      <header className="flex items-center gap-3 rounded-2xl bg-rose-50/70 p-4 dark:bg-rose-950/40">
        {p.bilder[0]
          ? <img src={p.bilder[0]} alt="" className="h-16 w-16 rounded-2xl object-cover shadow-md" />
          : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-800 to-amber-500 text-xl font-bold text-white shadow-md">{p.rufname[0]?.toUpperCase() ?? <UserRound className="h-7 w-7" />}</span>}
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-200">Blind Date{daten.muster === true ? " · Muster" : eigen ? " · Dein Profil" : ""}</p>
          <p className="truncate text-lg font-semibold leading-tight">{p.rufname}</p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {p.jahrzehnt && <span>{p.jahrzehnt}</span>}
            {p.woIchGeradeBin && <><MapPin className="h-3.5 w-3.5" />{p.woIchGeradeBin}</>}
          </p>
        </div>
      </header>
      {p.einSatz && <p className="text-sm italic leading-relaxed">„{p.einSatz}“</p>}
      {p.wasIchGerneTeile.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {p.wasIchGerneTeile.slice(0, 6).map((w, i) => <li key={i} className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{w}</li>)}
        </ul>
      )}
      {eigen
        ? <button type="button" onClick={() => oeffnen(true)}
            className="flex items-center justify-center gap-2 rounded-2xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-800">
            <Pencil className="h-4 w-4" /> Mein Profil bearbeiten
          </button>
        : <EinladenKnopf darf={darf} grund={darf ? undefined : "Ihr seid noch nicht verbunden."} onEinladen={onEinladen} />}
      <button type="button" onClick={() => oeffnen(false)}
        className="flex items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background shadow-sm hover:opacity-90">
        <Maximize2 className="h-4 w-4" /> Ganzes Profil öffnen
      </button>
      <BlindDateVoll daten={daten} offen={voll} onOffen={setVoll} fuer={fuer} kennung={kennung} betrachterDid={betrachterDid} vertraute={vertraute} tiefe={tiefe} onEinladen={onEinladen}
        bearbeitung={bearbeitung} bearbeitenBeimOeffnen={bearbeiten} />
    </article>
  )
}

/** Der Einstieg für das Typ-Register: rohe Daten hinein. */
export default function BlindDateAusDaten(props: BlindDateProps) {
  return <BlindDateSeite {...props} />
}

export { BLIND_DATE_FELDER }
