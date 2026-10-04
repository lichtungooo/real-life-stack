// Die Quest (DEFINITION 14.7, freigegeben von Timo am 04.10.2026).
//
// Timo: *"Eine Quest braucht eine ordentliche Beschreibung. Gut gegliedert,
// gute Bilder, Material, was die Leute mitbringen sollen."*
//
// Die Seite rechnet nichts selbst: was die Quest bringt, wer melden und wer
// bestätigen darf, beantworten die Funktionen in td-core. Sie bekommt reine
// Daten und Handlungen hinein; die Hooks des Stacks bleiben in der App.
// Reihe und Sperre (14.10) rechnet td-core (`reiheFuer`, `darfAnnehmen`).

import { useMemo, useState, type ComponentType, type ReactNode } from "react"
import { Backpack, Calculator, CheckCircle2, Circle, Clock, Eye, Flag, Gift, Hourglass, ListChecks, Lock, MapPin, Plus, Route, Sparkles, UserRound } from "lucide-react"
import {
  LEBENS_ATTRIBUTE,
  bezeugt,
  darfBeispielBestaetigen,
  itemAus,
  itemStufe,
  darfBestaetigen,
  darfMelden,
  questAus,
  rechenweg,
  taetigkeitAus,
  wertungFuer,
  zaehlt,
  type Bestaetigung,
  type Item,
  type ReiheAnzeige,
  type ReihenHinweis,
  type Rolle,
  type Teilnahme,
} from "@trustdonation/core"
import { ItemZeichen } from "./spiel-symbol"

type Roh = Record<string, unknown>
type Symbol = ComponentType<{ className?: string }>

const KARTE = "rounded-3xl bg-card p-5 shadow-xl shadow-black/5 dark:shadow-black/30"
const NIVEAU_NAME = { einsteiger: "Einstieg", fortgeschritten: "Fortgeschritten", meister: "Meister" } as const
const GROESSE_NAME = { klein: "klein", mittel: "mittel", gross: "groß", episch: "episch" } as const
const ROLLE_NAME: Record<Rolle, string> = { allein: "allein", "mit-anderen": "mit anderen", traegt: "ich habe angeleitet oder ausgerichtet" }

export interface QuestHandlungen {
  beobachten?: () => Promise<unknown>
  annehmen?: () => Promise<unknown>
  melden?: (rolle: Rolle) => Promise<unknown>
  bestaetigen?: (teilnahmeId: string) => Promise<unknown>
  beispielBestaetigen?: (teilnahmeId: string) => Promise<unknown>
}

export interface QuestSeiteProps {
  questId: string
  /** Rohe Daten der Quest. */
  daten: Roh
  /** Wer die Quest angelegt hat. */
  gastgeber: string | null
  /** Wer gerade schaut; null ohne Anmeldung. */
  ich: string | null
  teilnahmen: readonly Teilnahme[]
  bestaetigungen: readonly Bestaetigung[]
  /** Der Connector kann nicht bestätigen (Beispielwelt): Beispiel-Bestätigung statt Web of Trust. */
  ohneBestaetiger: boolean
  name?: (person: string) => string
  handlungen?: QuestHandlungen
  /** Die Reihe dieser Quest mit dem Stand jedes Teils für mich (14.10). */
  reihe?: ReiheAnzeige | null
  /** Was am Verweis auf die Quest davor nicht trägt. */
  reihenHinweis?: ReihenHinweis | null
  /** Warum ich die Quest noch nicht annehmen kann; null heißt: ich kann. */
  sperre?: string | null
  /** Eine andere Quest öffnen. */
  zurQuest?: (questId: string) => void
  /** Für den Gastgeber: das Formular einer Folgequest öffnen. */
  folgequestAnlegen?: () => void
  /** Die eigenen Items des Space, für den Lohn der Reihe (14.11). */
  eigeneItems?: readonly Item[]
}

const TEIL_NAME = { abgeschlossen: "abgeschlossen", dabei: "angenommen", offen: "offen" } as const
const HINWEIS_NAME: Record<ReihenHinweis, string> = {
  "davor-fehlt": "Quest davor nicht gefunden.",
  kreis: "Kreis in der Reihe: Die Quests verweisen aufeinander. Diese Quest steht darum allein.",
}

/** Die Reihe: alle Teile mit ihrem Stand für mich, dazu für den Gastgeber die Folgequest. */
function ReiheKarte({ reihe, hinweis, zurQuest, folgequestAnlegen, eigeneItems }: {
  reihe: ReiheAnzeige | null; hinweis: ReihenHinweis | null; zurQuest?: (id: string) => void; folgequestAnlegen?: () => void; eigeneItems?: readonly Item[]
}) {
  const lohn = reihe?.item ? itemAus(reihe.item, eigeneItems) : null
  return (
    <section className={KARTE} aria-label="Reihe">
      <Ueberschrift icon={Route}>{reihe ? `Reihe · Teil ${reihe.teil} von ${reihe.von}` : "Reihe"}</Ueberschrift>
      {reihe && (
        <>
          <p className="mb-3 font-semibold">{reihe.name}</p>
          <ol className="flex flex-col gap-1.5">
            {reihe.teile.map((t) => {
              const inhalt = (
                <>
                  {t.stand === "abgeschlossen"
                    ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    : <Circle className={`h-5 w-5 shrink-0 ${t.stand === "dabei" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`} />}
                  <span className="min-w-0 flex-1 truncate">{t.teil}. {t.titel}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{t.diese ? "diese" : TEIL_NAME[t.stand]}</span>
                </>
              )
              return (
                <li key={t.id}>
                  {t.diese || !zurQuest
                    ? <div className={`flex items-center gap-3 rounded-2xl px-3 py-2 text-sm ${t.diese ? "bg-amber-50 font-semibold dark:bg-amber-950/40" : ""}`} aria-current={t.diese ? "step" : undefined}>{inhalt}</div>
                    : <button type="button" onClick={() => zurQuest(t.id)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm hover:bg-muted">{inhalt}</button>}
                </li>
              )
            })}
          </ol>
          {reihe.item && (
            <p className="mt-3 flex items-center gap-2 text-sm">
              {lohn
                ? <><ItemZeichen item={lohn} /> Lohn der Reihe: <span className="font-semibold">{lohn.name}</span> <span className="text-xs text-muted-foreground">{itemStufe(lohn).name}</span></>
                : <span className="text-muted-foreground">Lohn der Reihe: Item unbekannt</span>}
            </p>
          )}
        </>
      )}
      {!reihe && !hinweis && <p className="text-sm text-muted-foreground">Diese Quest steht allein. Eine Folgequest macht sie zur Reihe.</p>}
      {hinweis && <p className="mt-2 text-sm text-muted-foreground">{HINWEIS_NAME[hinweis]}</p>}
      {folgequestAnlegen && (
        <button type="button" onClick={folgequestAnlegen}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-muted px-4 py-2.5 text-sm font-semibold hover:bg-muted/70">
          <Plus className="h-4 w-4" /> Folgequest anlegen
        </button>
      )}
    </section>
  )
}

function Ueberschrift({ icon: Icon, children }: { icon: Symbol; children: ReactNode }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      <Icon className="h-4 w-4" /> {children}
    </h3>
  )
}

function Chips({ werte, ton }: { werte: readonly string[]; ton: string }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {werte.map((w, i) => <li key={i} className={`rounded-full px-3 py-1 text-sm font-medium ${ton}`}>{w}</li>)}
    </ul>
  )
}

function zeitText(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("de-DE", { dateStyle: "full", timeStyle: "short" })
}

/** Ein Knopf, der wartet, solange seine Handlung läuft, und einen Fehler offen nennt. */
function Knopf({ onKlick, children, haupt }: { onKlick: () => Promise<unknown>; children: ReactNode; haupt?: boolean }) {
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-1">
      <button type="button" disabled={laeuft}
        onClick={async () => {
          setLaeuft(true)
          setFehler(null)
          try { await onKlick() } catch (e) { setFehler(e instanceof Error ? e.message : String(e)) } finally { setLaeuft(false) }
        }}
        className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 ${haupt ? "bg-amber-700 text-white hover:bg-amber-800" : "bg-muted text-foreground hover:bg-muted/70"}`}>
        {children}
      </button>
      {fehler && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{fehler}</p>}
    </div>
  )
}

/** Mitmachen: was ich mit dieser Quest gerade tun kann. */
function Mitmachen({ meine, istBestaetigt, ich, ohneBestaetiger, handlungen, sperre }: {
  meine: Teilnahme | undefined; istBestaetigt: boolean; ich: string | null; ohneBestaetiger: boolean; handlungen?: QuestHandlungen; sperre?: string | null
}) {
  const [rolle, setRolle] = useState<Rolle>("mit-anderen")
  if (!ich) return <p className="text-sm text-muted-foreground">Melde dich an, um mitzumachen.</p>
  if (istBestaetigt) {
    return <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300"><CheckCircle2 className="h-5 w-5" /> Bestätigt. Die Erfahrung zählt.</p>
  }
  if (!meine || meine.stand === "beobachtet") {
    return (
      <div className="flex flex-col gap-2">
        {sperre
          ? <p className="flex items-start gap-2 rounded-2xl bg-muted/60 px-4 py-2.5 text-sm"><Lock className="mt-0.5 h-4 w-4 shrink-0" /> {sperre}</p>
          : handlungen?.annehmen && <Knopf haupt onKlick={handlungen.annehmen}><Flag className="h-4 w-4" /> Quest annehmen</Knopf>}
        {!meine && handlungen?.beobachten && <Knopf onKlick={handlungen.beobachten}><Eye className="h-4 w-4" /> Beobachten</Knopf>}
        {meine && <p className="text-xs text-muted-foreground">Du beobachtest diese Quest.</p>}
      </div>
    )
  }
  if (darfMelden(meine, ich)) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm">Du hast die Quest angenommen. Wenn du sie getan hast, melde sie.</p>
        <fieldset className="flex flex-col gap-1.5 text-sm">
          <legend className="mb-1 text-xs font-semibold text-muted-foreground">Wie warst du dabei?</legend>
          {(Object.keys(ROLLE_NAME) as Rolle[]).map((r) => (
            <label key={r} className="flex items-center gap-2">
              <input type="radio" name="rolle" value={r} checked={rolle === r} onChange={() => setRolle(r)} /> {ROLLE_NAME[r]}
            </label>
          ))}
        </fieldset>
        {handlungen?.melden && <Knopf haupt onKlick={() => handlungen.melden!(rolle)}><CheckCircle2 className="h-4 w-4" /> Als getan melden</Knopf>}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2 text-sm"><Hourglass className="h-4 w-4" /> Gemeldet. Der Gastgeber bestätigt.</p>
      {darfBeispielBestaetigen(meine, ohneBestaetiger, istBestaetigt) && handlungen?.beispielBestaetigen && (
        <Knopf onKlick={() => handlungen.beispielBestaetigen!(meine.id)}>Beispiel-Bestätigung (nur Beispielwelt)</Knopf>
      )}
    </div>
  )
}

export function QuestSeite({
  questId, daten, gastgeber, ich, teilnahmen, bestaetigungen, ohneBestaetiger, name, handlungen, reihe = null, reihenHinweis = null, sperre = null, zurQuest, folgequestAnlegen, eigeneItems,
}: QuestSeiteProps) {
  const q = useMemo(() => questAus(questId, daten, gastgeber), [questId, daten, gastgeber])
  const nameVon = name ?? ((p: string) => p)
  const istBestaetigt = (t: Teilnahme) => bestaetigungen.some((b) => zaehlt(b, ohneBestaetiger) && bezeugt(b, t))
  if (!q) return <p className="text-sm text-muted-foreground">Diese Quest hat noch keinen Titel.</p>

  const taetigkeit = taetigkeitAus(q.taetigkeit)
  const vorschau = taetigkeit && q.stunden ? wertungFuer(taetigkeit, { stunden: q.stunden, tage: q.tage, niveau: q.niveau }, "mit-anderen") : null
  const bild = q.bilder[0]
  const meine = ich ? teilnahmen.find((t) => t.person === ich) : undefined
  const dabei = teilnahmen.filter((t) => t.stand !== "beobachtet")
  const beobachter = teilnahmen.length - dabei.length
  const zuBestaetigen = teilnahmen.filter((t) => darfBestaetigen(q, t, ich, istBestaetigt(t)))

  return (
    <article className="flex flex-col gap-4" aria-label={`Quest ${q.titel}`}>
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-amber-900 via-amber-700 to-orange-500 text-white shadow-xl">
        {bild && <img src={bild} alt="" className="aspect-[16/9] w-full object-cover" />}
        <div className="p-5">
          {/* Der Titel steht schon im Kopf des Panels; hier nur, was die Quest ist. */}
          <p className="text-lg font-semibold leading-tight">{taetigkeit ? taetigkeit.name : "Quest"}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-black/25 px-3 py-1">{NIVEAU_NAME[q.niveau]}</span>
            {vorschau && <span className="rounded-full bg-black/25 px-3 py-1">{GROESSE_NAME[vorschau.groesse]}</span>}
            {q.stunden && <span className="flex items-center gap-1 rounded-full bg-black/25 px-3 py-1"><Clock className="h-3.5 w-3.5" /> {q.stunden.toLocaleString("de-DE")} h aktiv</span>}
          </div>
        </div>
      </header>

      <section className={KARTE} aria-label="Mitmachen">
        <Ueberschrift icon={Flag}>Mitmachen</Ueberschrift>
        <Mitmachen meine={meine} istBestaetigt={meine ? istBestaetigt(meine) : false} ich={ich} ohneBestaetiger={ohneBestaetiger} handlungen={handlungen} sperre={sperre} />
        <p className="mt-3 text-xs text-muted-foreground">
          {dabei.length} {dabei.length === 1 ? "Mensch ist" : "Menschen sind"} dabei{beobachter > 0 ? `, ${beobachter} ${beobachter === 1 ? "beobachtet" : "beobachten"}` : ""}.
        </p>
      </section>

      {(reihe || reihenHinweis || folgequestAnlegen) && (
        <ReiheKarte reihe={reihe} hinweis={reihenHinweis} zurQuest={zurQuest} folgequestAnlegen={folgequestAnlegen} eigeneItems={eigeneItems} />
      )}

      {zuBestaetigen.length > 0 && (
        <section className={KARTE} aria-label="Bestätigen">
          <Ueberschrift icon={CheckCircle2}>Gemeldet, wartet auf dich</Ueberschrift>
          <ul className="flex flex-col gap-2">
            {zuBestaetigen.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3">
                <span className="text-sm">{nameVon(t.person)}{t.rolle ? ` · ${ROLLE_NAME[t.rolle]}` : ""}</span>
                {handlungen?.bestaetigen && <Knopf haupt onKlick={() => handlungen.bestaetigen!(t.id)}>Bestätigen</Knopf>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={KARTE} aria-label="Was sie bringt">
        <Ueberschrift icon={Sparkles}>Was sie bringt</Ueberschrift>
        {vorschau ? (
          <>
            <p className="text-3xl font-bold">{vorschau.xp.toLocaleString("de-DE")} XP</p>
            <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground"><Calculator className="mt-0.5 h-4 w-4 shrink-0" /> {rechenweg(vorschau)}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {LEBENS_ATTRIBUTE.filter((l) => vorschau.leben[l.id] > 0).map((l) => (
                <li key={l.id} className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{l.name} {vorschau.leben[l.id]}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Gerechnet für die Teilnahme mit anderen. Wer anleitet, bekommt mehr. Gleich an jedem Ort.</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{taetigkeit ? "Die Stunden fehlen noch." : "Tätigkeit fehlt: Ohne sie lässt sich nichts rechnen."}</p>
        )}
      </section>

      {q.beschreibung && (
        <section className={KARTE} aria-label="Ablauf">
          <Ueberschrift icon={ListChecks}>Ablauf</Ueberschrift>
          <p className="whitespace-pre-line leading-relaxed">{q.beschreibung}</p>
        </section>
      )}
      {q.material.length > 0 && (
        <section className={KARTE} aria-label="Material">
          <Ueberschrift icon={Backpack}>Material</Ueberschrift>
          <Chips werte={q.material} ton="bg-muted text-foreground" />
        </section>
      )}
      {q.lohn.length > 0 && (
        <section className={KARTE} aria-label="Lohn in der Realität">
          <Ueberschrift icon={Gift}>Lohn in der Realität</Ueberschrift>
          <Chips werte={q.lohn} ton="bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200" />
        </section>
      )}
      {(q.zeit || q.ort || q.gastgeber) && (
        <section className={KARTE} aria-label="Wann und wo">
          <ul className="flex flex-col gap-2 text-sm">
            {q.zeit && <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" /> {zeitText(q.zeit)}</li>}
            {q.ort && <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {q.ort}</li>}
            {q.gastgeber && <li className="flex items-center gap-2"><UserRound className="h-4 w-4 text-muted-foreground" /> Gastgeber: {nameVon(q.gastgeber)}</li>}
          </ul>
        </section>
      )}
    </article>
  )
}

export default QuestSeite
