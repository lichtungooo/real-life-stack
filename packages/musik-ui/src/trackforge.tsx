/**
 * TrackForge, eine Maske (DEFINITION 15.2, zweite Fassung, freigegeben am 05.10.2026):
 * oben die Quelle, links das Rezept, in der Mitte die Liste, rechts der Inspektor, unten der eine
 * Knopf. Vorbilder: Lexicon DJ, ImageOptim, A Better Finder Rename, MusicBrainz Picard.
 * Die Arbeit macht der Dienst auf dem eigenen Rechner; die Musik verlässt ihn nie.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Circle, Folder, FolderOpen, HardDrive, Loader2,
  ImagePlus, Music, Play, RefreshCw, Square, Trash2, X, XCircle,
} from "lucide-react"
import {
  istErgebnisOrdner, liegtImErgebnis, type CoverBild, type CoverKandidaten, type Rezept, type RezeptTeil, type Werkstatt, type Zustand,
} from "@musik/core"
import {
  aktiveVorlage, FILTER, filterZahlen, hatLuecke, mitVorlage, passt, pfadStuecke, VORLAGEN, zielName,
  type Zeile, type ZeilenZustand,
} from "./trackforge-logik.js"
import { QuellenFlaeche } from "./quellen.js"
import { useTrackForge, type Quelle, type TrackForgeSteuerung } from "./use-trackforge.js"

export type TrackForgeProps = {
  dienst: Werkstatt
  /** Die Adresse des Dienstes ändern; die App merkt sie sich je Rechner. */
  onAdresse?: (adresse: string) => void
  /** Wo die Maske beginnt und was sie sich merkt (die App hält es je Browser). */
  anfangsOrt?: string
  anfangsRezept?: Rezept
  onOrt?: (pfad: string) => void
  onRezept?: (r: Rezept) => void
}

export function TrackForge({ dienst, onAdresse, anfangsOrt, anfangsRezept, onOrt, onRezept }: TrackForgeProps) {
  const t = useTrackForge(dienst, { anfangsOrt, anfangsRezept, onOrt, onRezept })
  const [rezeptOffen, setRezeptOffen] = useState(false)
  if (t.s.verbindung === "pruefe") return <Mitte><Laedt text="Verbinde mit TrackForge …" /></Mitte>
  if (t.s.verbindung === "fehlt") return <DienstFehlt adresse={dienst.adresse} onNochmal={t.verbinden} onAdresse={onAdresse} />

  return (
    <div className="flex h-full min-h-[32rem] flex-col">
      <QuellZeile t={t} />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="border-b lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <button type="button" onClick={() => setRezeptOffen((x) => !x)} aria-expanded={rezeptOffen}
            className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-semibold lg:hidden">
            Rezept · {zahlHaekchen(t.s.zustand?.rezept ?? [], t.s.rezept)} Häkchen
            <ChevronDown className={`size-4 transition-transform ${rezeptOffen ? "rotate-180" : ""}`} aria-hidden />
          </button>
          <div className={`${rezeptOffen ? "block" : "hidden"} lg:block`}>
            <RezeptBereich t={t} />
            <WerkstattBereich zustand={t.s.zustand!} adresse={dienst.adresse} onAdresse={onAdresse} onEinstellen={t.einstellen} t={t} />
          </div>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {t.s.quelle === "ordner" ? <Liste t={t} /> : <QuellenFlaeche key={t.s.quelle} t={t} quelle={t.s.quelle} />}
        </main>
        {t.s.quelle === "ordner" && t.s.auswahl && <Inspektor key={t.s.auswahl} t={t} />}
      </div>
      {t.s.quelle === "ordner" && <Handeln t={t} />}
    </div>
  )
}

const zahlHaekchen = (teile: readonly RezeptTeil[], r: Rezept) => teile.filter((x) => x.immer || r[x.id]).length

function Mitte({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-[24rem] items-center justify-center p-6">{children}</div>
}

function Laedt({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {text}
    </div>
  )
}

function AdresseAendern({ adresse, onAdresse }: { adresse: string; onAdresse: (a: string) => void }) {
  const [neu, setNeu] = useState(adresse)
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (neu.trim()) onAdresse(neu.trim()) }}>
      <input aria-label="Adresse der Werkstatt" value={neu} onChange={(e) => setNeu(e.target.value)}
        className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-xs" />
      <button type="submit" className="rounded-md border px-2 py-1 text-xs hover:bg-muted">Übernehmen</button>
    </form>
  )
}

function DienstFehlt({ adresse, onNochmal, onAdresse }: { adresse: string; onNochmal: () => void; onAdresse?: (a: string) => void }) {
  return (
    <Mitte>
      <div className="max-w-md space-y-4 rounded-2xl border bg-card p-6 text-sm">
        <div className="flex items-center gap-2 text-base font-semibold">
          <Music className="size-5 text-primary" aria-hidden /> TrackForge läuft auf deinem Rechner
        </div>
        <p className="text-muted-foreground">
          Deine Musik bleibt bei dir. Die Arbeit macht TrackForge auf deinem Rechner, und diese Seite spricht
          mit ihm unter <code className="rounded bg-muted px-1">{adresse}</code>.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>TrackForge einrichten (der Installer folgt; bis dahin aus dem Repo).</li>
          <li>Die Werkstatt starten: <code className="rounded bg-muted px-1">python forge.py --werkstatt</code></li>
        </ol>
        <button type="button" onClick={onNochmal} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-primary-foreground">
          <RefreshCw className="size-4" aria-hidden /> Erneut verbinden
        </button>
        {onAdresse && (
          <div className="space-y-1 border-t pt-3">
            <p className="text-xs text-muted-foreground">Läuft die Werkstatt unter einer anderen Adresse?</p>
            <AdresseAendern adresse={adresse} onAdresse={onAdresse} />
          </div>
        )}
      </div>
    </Mitte>
  )
}

const QUELLEN: { id: Quelle; label: string }[] = [
  { id: "ordner", label: "Ordner" },
  { id: "liste", label: "Liste" },
  { id: "mix", label: "Mix" },
  { id: "shazam", label: "Shazam" },
  { id: "wunsch", label: "Wunschliste" },
]

/** Die Quelle: Ordner, Liste, Mix, Shazam, Wunschliste (15.8); beim Ordner die Adresszeile wie im Explorer. */
function QuellZeile({ t }: { t: TrackForgeSteuerung }) {
  const [offen, setOffen] = useState(false)
  const { ort, ordner, rekursiv } = t.s
  const unter = ordner?.unterordner ?? []
  const gehe = (p: string) => { setOffen(false); void t.oeffnen(p) }
  return (
    <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
      <div role="tablist" aria-label="Woher die Tracks kommen" className="flex shrink-0 gap-0.5 rounded-lg bg-muted p-0.5">
        {QUELLEN.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={t.s.quelle === x.id} onClick={() => { setOffen(false); t.setQuelle(x.id) }}
            className={`rounded-md px-2.5 py-1 text-xs ${t.s.quelle === x.id ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {t.s.quelle === "ordner" && (<>
      <nav aria-label="Quelle" className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5 text-sm">
        <button type="button" onClick={() => gehe("")} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-muted-foreground hover:bg-muted hover:text-foreground">
          <HardDrive className="size-4" aria-hidden /> <span className="sr-only sm:not-sr-only">Dieser Rechner</span>
        </button>
        {pfadStuecke(ort).map((st, i, alle) => (
          <span key={st.pfad} className="flex items-center gap-0.5">
            <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
            <button type="button" onClick={() => gehe(st.pfad)} aria-current={i === alle.length - 1 ? "location" : undefined}
              className={`max-w-48 truncate rounded-md px-1.5 py-1 hover:bg-muted ${i === alle.length - 1 ? "font-semibold" : ""}`}>
              {st.name}
            </button>
          </span>
        ))}
        {unter.length > 0 && (
          <button type="button" onClick={() => setOffen((x) => !x)} aria-expanded={offen} aria-label="Unterordner zeigen"
            className="ml-1 flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-muted">
            {unter.length} Ordner <ChevronDown className="size-3.5" aria-hidden />
          </button>
        )}
      </nav>
      {ort && (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={rekursiv} onChange={(e) => t.setRekursiv(e.target.checked)} /> mit Unterordnern
        </label>
      )}
      </>)}
      {t.s.quelle === "ordner" && offen && (
        <ul role="menu" aria-label="Unterordner" className="absolute left-4 right-4 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 shadow-xl sm:right-auto sm:w-96">
          {unter.map((u) => (
            <li key={u.pfad} role="none">
              <button type="button" role="menuitem" onClick={() => gehe(u.pfad)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted">
                {ort ? <Folder className={`size-4 shrink-0 ${istErgebnisOrdner(u.pfad) ? "text-primary" : "text-muted-foreground"}`} aria-hidden /> : <HardDrive className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                <span className="truncate">{u.name}</span>
                {u.tracks > 0 && <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">{u.tracks}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function RezeptBereich({ t }: { t: TrackForgeSteuerung }) {
  const teile = t.s.zustand?.rezept ?? []
  const r = t.s.rezept
  const aktiv = aktiveVorlage(teile, r)
  const gesperrt = t.s.phase === "laeuft" || istErgebnisOrdner(t.s.ort)
  return (
    <section aria-label="Rezept" className="space-y-3 px-4 pb-4 lg:pt-4">
      <h3 className="hidden text-xs font-semibold uppercase tracking-wide text-muted-foreground lg:block">Rezept</h3>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Vorlagen">
        {VORLAGEN.map((v) => (
          <button key={v.id} type="button" disabled={gesperrt} aria-pressed={aktiv === v.id} onClick={() => t.setRezept(mitVorlage(teile, v))}
            className={`rounded-full border px-2.5 py-1 text-xs disabled:opacity-50 ${aktiv === v.id ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted"}`}>
            {v.label}
          </button>
        ))}
      </div>
      <ul className="space-y-1">
        {teile.map((x) => {
          const ohneMessung = x.id === "bpm" && t.s.zustand && !t.s.zustand.bpm_messung
          const an = x.immer ? true : Boolean(r[x.id])
          return (
            <li key={x.id}>
              <label className={`flex gap-2.5 rounded-lg px-2 py-1.5 ${x.immer || ohneMessung || gesperrt ? "" : "cursor-pointer hover:bg-muted"}`}>
                <input type="checkbox" className="mt-0.5" checked={an && !ohneMessung} disabled={x.immer || Boolean(ohneMessung) || gesperrt}
                  onChange={(e) => t.setRezept({ ...r, [x.id]: e.target.checked })} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{x.titel}{x.immer && <span className="ml-1.5 text-xs font-normal text-muted-foreground">immer</span>}</span>
                  <span className="block text-xs text-muted-foreground">{ohneMessung ? "Die BPM-Messung fehlt auf diesem Rechner (librosa)." : x.satz}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      {t.s.quelle === "ordner" && t.s.ort && !istErgebnisOrdner(t.s.ort) && (
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs">
          <span className="text-muted-foreground">Ziel, neben dem Original: </span>
          <span className="font-medium">{zielName(t.s.ort, r)}</span>
        </p>
      )}
    </section>
  )
}

function Punkt({ an, children }: { an: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${an ? "bg-emerald-500" : "bg-muted-foreground/40"}`} aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  )
}

/** Alles, was die Werkstatt hält, sichtbar an einer Stelle: Zustand und Einstellungen. */
function WerkstattBereich({ zustand, adresse, onAdresse, onEinstellen, t }: {
  zustand: Zustand; adresse: string; onAdresse?: (a: string) => void; t: TrackForgeSteuerung
  onEinstellen: (e: { korrekturliste?: string; musikordner?: string; discogs_schluessel?: string }) => Promise<void>
}) {
  const [aendern, setAendern] = useState<"" | "discogs" | "liste" | "adresse" | "musik" | "soulseek">("")
  const [wert, setWert] = useState("")
  const start = (was: typeof aendern, vorher = "") => { setAendern(was); setWert(vorher) }
  const speichern = async () => {
    if (aendern === "discogs") await onEinstellen({ discogs_schluessel: wert })
    if (aendern === "liste") await onEinstellen({ korrekturliste: wert })
    if (aendern === "musik") await onEinstellen({ musikordner: wert })
    setAendern("")
  }
  // Als Aufruf, nicht als Komponente: sonst entstünde das Feld bei jedem Tastendruck neu.
  const feld = (label: string) => (
    <form className="mt-1 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); void speichern() }}>
      <input aria-label={label} value={wert} onChange={(e) => setWert(e.target.value)} autoFocus
        type={aendern === "discogs" ? "password" : "text"} className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-xs" />
      <button type="submit" className="rounded-md border px-2 py-1 text-xs hover:bg-muted">Merken</button>
    </form>
  )
  const link = (onClick: () => void, children: ReactNode) =>
    <button type="button" onClick={onClick} className="ml-1 text-xs underline underline-offset-2 hover:text-foreground">{children}</button>
  return (
    <section aria-label="Werkstatt" className="space-y-2 border-t px-4 py-4 text-xs text-muted-foreground">
      <h3 className="font-semibold uppercase tracking-wide">Werkstatt</h3>
      <ul className="space-y-1.5">
        <Punkt an>
          Dienst {zustand.version} · <span className="break-all">{adresse}</span>
          {onAdresse && link(() => start("adresse"), "ändern")}
          {aendern === "adresse" && onAdresse && <div className="mt-1"><AdresseAendern adresse={adresse} onAdresse={onAdresse} /></div>}
        </Punkt>
        <Punkt an={zustand.discogs}>
          Discogs-Schlüssel {zustand.discogs ? "hinterlegt" : "fehlt"}
          {link(() => start("discogs"), zustand.discogs ? "neu setzen" : "eintragen")}
          {aendern === "discogs" && feld("Discogs-Schlüssel")}
        </Punkt>
        <Punkt an={zustand.ffmpeg}>ffmpeg {zustand.ffmpeg ? "bereit" : "fehlt (für 432 Hz)"}</Punkt>
        <Punkt an={zustand.bpm_messung}>BPM-Messung {zustand.bpm_messung ? "bereit" : "fehlt"}</Punkt>
        <Punkt an={zustand.soulseek}>
          Soulseek {zustand.soulseek ? "eingerichtet" : "nicht eingerichtet"}
          {link(() => start(aendern === "soulseek" ? "" : "soulseek"), zustand.soulseek ? "ändern" : "einrichten")}
          {aendern === "soulseek" && <SoulseekForm t={t} onFertig={() => setAendern("")} />}
        </Punkt>
        <Punkt an>
          Musikordner <span className="break-all">{zustand.musikordner}</span>
          {link(() => start("musik", zustand.musikordner), "ändern")}
          {aendern === "musik" && feld("Musikordner")}
        </Punkt>
        <Punkt an>
          Korrekturliste <span className="break-all">{zustand.korrekturliste}</span>
          {link(() => start("liste", zustand.korrekturliste), "ändern")}
          {aendern === "liste" && feld("Korrekturliste")}
        </Punkt>
      </ul>
    </section>
  )
}

const ZUSTAND_ZEICHEN: Record<ZeilenZustand, { Zeichen: typeof Circle; farbe: string; text: string }> = {
  wartet: { Zeichen: Circle, farbe: "text-muted-foreground/50", text: "wartet" },
  laeuft: { Zeichen: Loader2, farbe: "animate-spin text-primary", text: "läuft" },
  fertig: { Zeichen: CheckCircle2, farbe: "text-emerald-600", text: "fertig" },
  blick: { Zeichen: AlertTriangle, farbe: "text-amber-600", text: "fertig, mit Lücke" },
  fehler: { Zeichen: XCircle, farbe: "text-destructive", text: "Fehler" },
}

function Liste({ t }: { t: TrackForgeSteuerung }) {
  const { zeilen, filter, geladen, ordner, ort, auswahl, vorschauLaeuft } = t.s
  const zahlen = useMemo(() => filterZahlen(zeilen), [zeilen])
  const sichtbar = useMemo(() => zeilen.filter((z) => passt(z, filter)), [zeilen, filter])

  if (!ort || (geladen === "nichts" && ordner)) {
    const unter = ordner?.unterordner ?? []
    return (
      <div className="overflow-y-auto p-4">
        <p className="mb-3 text-sm text-muted-foreground">{ort ? "Hier liegen Ordner. Wähle einen, oder lade alles darin." : "Wähle ein Laufwerk."}</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-2">
          {unter.map((u) => (
            <button key={u.pfad} type="button" onClick={() => void t.oeffnen(u.pfad)}
              className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-left text-sm hover:bg-muted">
              {ort ? <FolderOpen className={`size-4 shrink-0 ${istErgebnisOrdner(u.pfad) ? "text-primary" : "text-muted-foreground"}`} aria-hidden /> : <HardDrive className="size-4 shrink-0" aria-hidden />}
              <span className="min-w-0 flex-1 truncate">{u.name}</span>
              {u.tracks > 0 && <span className="text-xs tabular-nums text-muted-foreground">{u.tracks}</span>}
            </button>
          ))}
        </div>
        {ort && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => t.ladenMit(true)} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted">Alles darin laden</button>
            {(ordner?.tracks ?? 0) > 0 && (
              <button type="button" onClick={() => t.ladenMit(false)} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted">
                Nur die {ordner!.tracks} Tracks hier
              </button>
            )}
          </div>
        )}
      </div>
    )
  }
  if (geladen !== "ja") return <Mitte><Laedt text="Lese die Tracks …" /></Mitte>
  if (!zeilen.length) return <Mitte><p className="text-sm text-muted-foreground">In diesem Ordner liegen keine Tracks.</p></Mitte>

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2" role="group" aria-label="Filter">
        {FILTER.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => t.setFilter(f.id)}
            className={`rounded-full border px-2.5 py-1 text-xs ${filter === f.id ? "border-foreground bg-foreground text-background" : f.id !== "alle" && zahlen[f.id] ? "border-destructive/40 text-destructive" : "text-muted-foreground hover:bg-muted"}`}>
            {f.label} <span className="tabular-nums">{zahlen[f.id]}</span>
          </button>
        ))}
        {vorschauLaeuft && <span className="ml-auto"><Laedt text="Plane die neuen Namen …" /></span>}
      </div>
      <ul className="min-h-0 flex-1 divide-y overflow-y-auto" aria-label="Tracks">
        {sichtbar.map((z) => <ZeilenEintrag key={z.alt} z={z} gewaehlt={auswahl === z.alt} onWahl={() => t.waehlen(auswahl === z.alt ? null : z.alt)} />)}
      </ul>
    </>
  )
}

function ZeilenEintrag({ z, gewaehlt, onWahl }: { z: Zeile; gewaehlt: boolean; onWahl: () => void }) {
  const { Zeichen, farbe, text } = ZUSTAND_ZEICHEN[z.zustand]
  const name = z.neu || z.alt
  return (
    <li>
      <button type="button" onClick={onWahl} aria-pressed={gewaehlt}
        className={`grid w-full grid-cols-[1.25rem_minmax(0,1fr)_3rem_2.75rem] items-center gap-3 px-4 py-2 text-left text-sm sm:grid-cols-[1.25rem_minmax(0,1fr)_3rem_minmax(0,11rem)_2.75rem] ${gewaehlt ? "bg-primary/10" : "hover:bg-muted/60"}`}>
        <Zeichen className={`size-4 ${farbe}`} aria-label={text} />
        <span className="min-w-0">
          <span className={`block truncate ${z.doppelVon ? "text-muted-foreground line-through" : "font-medium"}`}>
            {z.ordner ? <span className="text-muted-foreground">{z.ordner} / </span> : null}{name}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {z.neu && z.neu !== z.alt && <span className="truncate">aus {z.alt}</span>}
            {z.album && <Marke>Album</Marke>}
            {z.doppelVon && <Marke>Doppel</Marke>}
            {z.logoCover && <Marke>Logo-Cover</Marke>}
            {z.meldung && z.zustand !== "wartet" && <span className="truncate">· {z.meldung}</span>}
          </span>
        </span>
        <span className={`tabular-nums ${z.jahr ? "" : "text-destructive"}`}>{z.jahr || "–"}</span>
        <span className={`hidden truncate sm:block ${z.stil ? "" : "text-destructive"}`}>{z.stil || "ohne Stil"}</span>
        <span className={`flex size-9 items-center justify-center rounded-md text-[10px] tabular-nums ${z.coverPx ? "bg-muted" : "border border-dashed border-destructive/60 text-destructive"}`}
          title={z.coverPx ? `Cover ${z.coverPx} px` : "ohne Cover"}>
          {z.coverPx ? z.coverPx : "–"}
        </span>
      </button>
    </li>
  )
}

function Marke({ children }: { children: ReactNode }) {
  return <span className="shrink-0 rounded-full bg-muted px-1.5 py-px text-[10px] text-muted-foreground">{children}</span>
}

/** Der Inspektor: die gewählte Zeile im Einzelnen, Name berichtigen. Auf dem Handy als Vollbild. */
function Inspektor({ t }: { t: TrackForgeSteuerung }) {
  const z = t.s.zeilen.find((x) => x.alt === t.s.auswahl)
  const [interpret, setInterpret] = useState(z?.interpret ?? "")
  const [titel, setTitel] = useState(z?.titel ?? "")
  const [gemerkt, setGemerkt] = useState(false)
  if (!z) return null
  const fertig = istErgebnisOrdner(t.s.ort)
  const zeilen: [string, ReactNode, boolean][] = [
    ["Name", z.neu || z.alt, false],
    ["Interpret", z.interpret || "–", !z.interpret],
    ["Titel", z.titel || "–", !z.titel],
    ["Jahr", z.jahr || "fehlt", !z.jahr],
    ["Stil", z.stil || "fehlt", !z.stil],
    ["BPM", z.bpm || "–", false],
    ["Cover", z.coverPx ? `${z.coverPx} px` : "fehlt", !z.coverPx],
  ]
  return (
    <aside aria-label="Inspektor" className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-background lg:static lg:z-auto lg:w-80 lg:shrink-0 lg:border-l">
      <header className="flex items-start gap-2 border-b px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{z.neu || z.alt}</p>
          {z.neu && z.neu !== z.alt && <p className="truncate text-xs text-muted-foreground">aus {z.alt}</p>}
        </div>
        <button type="button" onClick={() => t.waehlen(null)} aria-label="Inspektor schließen" className="rounded-lg p-1.5 hover:bg-muted"><X className="size-4" /></button>
      </header>
      <dl className="divide-y text-sm">
        {zeilen.map(([feld, wert, luecke]) => (
          <div key={feld} className="grid grid-cols-[5.5rem_1fr] gap-2 px-4 py-2">
            <dt className="text-muted-foreground">{feld}</dt>
            <dd className={`min-w-0 break-words ${luecke ? "text-destructive" : ""}`}>{wert}</dd>
          </div>
        ))}
      </dl>
      {z.pfad && liegtImErgebnis(z.pfad)
        ? <CoverWahl t={t} z={z} />
        : <p className="border-t px-4 py-3 text-xs text-muted-foreground">Nach dem Schreiben wählst du hier das Cover: Kandidaten von Beatport, iTunes und Discogs oder ein eigenes Bild.</p>}
      {!fertig && (
        <form className="space-y-2 border-t px-4 py-3" onSubmit={async (e) => { e.preventDefault(); await t.korrigieren(z.alt, interpret.trim(), titel.trim()); setGemerkt(true) }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Name berichtigen</p>
          <input aria-label="Interpret" placeholder="Interpret" value={interpret} onChange={(e) => { setInterpret(e.target.value); setGemerkt(false) }} className="w-full rounded-md border bg-background px-2 py-1.5 text-sm" />
          <input aria-label="Titel" placeholder="Titel" value={titel} onChange={(e) => { setTitel(e.target.value); setGemerkt(false) }} className="w-full rounded-md border bg-background px-2 py-1.5 text-sm" />
          <button type="submit" disabled={!interpret.trim() || !titel.trim()} className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-50">Merken</button>
          {gemerkt && <p className="text-xs text-emerald-700 dark:text-emerald-400">Gemerkt in der Korrekturliste. Die Vorschau ist neu geplant.</p>}
        </form>
      )}
    </aside>
  )
}

/**
 * Das Cover wählen (15.2, Phase 3): das heutige Cover, darunter Kandidaten von Beatport, iTunes
 * und Discogs in der Reihenfolge der Regel, dazu ein eigenes Bild. Nur in fertigen Ordnern.
 */
function CoverWahl({ t, z }: { t: TrackForgeSteuerung; z: Zeile }) {
  const [jetzt, setJetzt] = useState<CoverBild | null>(null)
  const [wahl, setWahl] = useState<CoverKandidaten | null>(null)
  const [setzt, setSetzt] = useState("")
  const [meldung, setMeldung] = useState("")
  const [ziehen, setZiehen] = useState(false)
  useEffect(() => {
    let aktiv = true
    t.dienst.coverBild(z.pfad).then((b) => aktiv && setJetzt(b)).catch(() => undefined)
    t.dienst.coverKandidaten(z.pfad).then((k) => aktiv && setWahl(k))
      .catch((e) => aktiv && setWahl({ datei: z.pfad, kandidaten: [], grund: String((e as Error).message ?? e) }))
    return () => { aktiv = false }
  }, [t.dienst, z.pfad])

  const setzen = async (quelle: { url: string } | { bild: string }, kennung: string) => {
    setSetzt(kennung)
    setMeldung("")
    try {
      const r = await t.coverSetzen(z.alt, quelle)
      if (r.gesetzt) {
        setMeldung(`Cover gesetzt, ${r.px} px.`)
        setJetzt(await t.dienst.coverBild(z.pfad))
      } else setMeldung(String(r.grund ?? "Das Cover ließ sich nicht setzen."))
    } catch (e) {
      setMeldung(String((e as Error).message ?? e))
    } finally {
      setSetzt("")
    }
  }
  const eigenesBild = (datei: File | undefined) => {
    if (!datei) return
    const leser = new FileReader()
    leser.onload = () => void setzen({ bild: String(leser.result) }, "eigen")
    leser.readAsDataURL(datei)
  }

  return (
    <section aria-label="Cover" className="space-y-3 border-t px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cover</p>
      <div className="flex items-center gap-3">
        {jetzt?.bild
          ? <img src={jetzt.bild} alt="Heutiges Cover" className="size-20 rounded-lg object-cover" />
          : <span className="flex size-20 items-center justify-center rounded-lg border border-dashed border-destructive/60 text-xs text-destructive">kein Cover</span>}
        <p className="text-sm">{jetzt ? (jetzt.px ? `${jetzt.px} px` : "Diese Datei trägt kein Cover.") : "…"}</p>
      </div>
      {!wahl && <Laedt text="Suche bei Beatport, iTunes und Discogs …" />}
      {wahl?.grund && <p className="text-xs text-muted-foreground">{wahl.grund}</p>}
      {wahl && !wahl.grund && !wahl.kandidaten.length && <p className="text-xs text-muted-foreground">Keine Quelle kennt diesen Track. Ein eigenes Bild geht immer.</p>}
      {wahl && wahl.kandidaten.length > 0 && (
        <ul className="grid grid-cols-3 gap-2" aria-label="Kandidaten">
          {wahl.kandidaten.map((k) => (
            <li key={k.url}>
              <button type="button" disabled={Boolean(setzt)} onClick={() => void setzen({ url: k.url }, k.url)}
                aria-label={`Cover von ${k.quelle} setzen: ${k.release}${k.jahr ? `, ${k.jahr}` : ""}`} title={k.release}
                className="group relative block w-full overflow-hidden rounded-lg ring-1 ring-border hover:ring-2 hover:ring-primary disabled:opacity-60">
                <img src={k.vorschau} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 py-0.5 text-[10px] text-white">{k.quelle}{k.jahr ? ` · ${k.jahr}` : ""}</span>
                {setzt === k.url && <span className="absolute inset-0 flex items-center justify-center bg-background/60"><Loader2 className="size-5 animate-spin" aria-hidden /></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <label onDragOver={(e) => { e.preventDefault(); setZiehen(true) }} onDragLeave={() => setZiehen(false)}
        onDrop={(e) => { e.preventDefault(); setZiehen(false); eigenesBild(e.dataTransfer.files[0]) }}
        className={`flex cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-sm ${ziehen ? "border-primary bg-primary/5" : "text-muted-foreground hover:bg-muted"}`}>
        {setzt === "eigen" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
        Eigenes Bild wählen oder hierher ziehen
        <input type="file" accept="image/*" className="sr-only" aria-label="Eigenes Cover" onChange={(e) => eigenesBild(e.target.files?.[0])} />
      </label>
      {meldung && <p role="status" className="text-xs">{meldung}</p>}
    </section>
  )
}

/** Soulseek-Zugang und Suche, sichtbar bearbeitbar; das Passwort geht hinein und kommt nie zurück. */
function SoulseekForm({ t, onFertig }: { t: TrackForgeSteuerung; onFertig: () => void }) {
  const [werte, setWerte] = useState<Record<string, string>>({ benutzer: "", passwort: "", min_bitrate: "", pref_format: "", concurrent_downloads: "" })
  useEffect(() => {
    void t.dienst.soulseek().then((s) => setWerte((w) => ({
      ...w, benutzer: s.benutzer, min_bitrate: String(s.suche.min_bitrate ?? ""), pref_format: String(s.suche.pref_format ?? ""),
      concurrent_downloads: String(s.suche.concurrent_downloads ?? ""),
    })))
  }, [t.dienst])
  const feld = (k: string, label: string, art = "text") => (
    <label className="grid grid-cols-[6.5rem_1fr] items-center gap-2">
      <span>{label}</span>
      <input aria-label={`Soulseek ${label}`} type={art} value={werte[k]} onChange={(e) => setWerte((w) => ({ ...w, [k]: e.target.value }))}
        className="min-w-0 rounded-md border bg-background px-2 py-1 text-xs text-foreground" />
    </label>
  )
  const speichern = async () => {
    const aus: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(werte)) if (v.trim()) aus[k] = v.trim()
    await t.soulseekSetzen(aus)
    onFertig()
  }
  return (
    <form className="mt-1.5 space-y-1.5" onSubmit={(e) => { e.preventDefault(); void speichern() }}>
      {feld("benutzer", "Benutzer")}
      {feld("passwort", "Passwort", "password")}
      {feld("min_bitrate", "Mind. kbit/s")}
      {feld("pref_format", "Formate")}
      {feld("concurrent_downloads", "Gleichzeitig")}
      <button type="submit" className="rounded-md border px-2 py-1 text-xs hover:bg-muted">Merken</button>
    </form>
  )
}

/** Unten der eine Knopf, der mit dem Zustand wechselt; daneben das Original löschen, mit Nachfrage. */
function Handeln({ t }: { t: TrackForgeSteuerung }) {
  const { zeilen, phase, lauf, ort, ziel, vorschauLaeuft, geladen, fehler } = t.s
  const [antwort, setAntwort] = useState<Record<string, unknown> | null>(null)
  const fertigerOrdner = istErgebnisOrdner(ort)
  const zahlen = filterZahlen(zeilen)
  const prozent = lauf.gesamt ? Math.round((lauf.nr / lauf.gesamt) * 100) : 0
  const loeschen = async (bestaetigt: boolean) => setAntwort(await t.originalLoeschen(bestaetigt))
  if (!ort || geladen !== "ja" || !zeilen.length) return null
  return (
    <footer className="space-y-2 border-t bg-background px-4 py-3">
      {fehler && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="size-4" aria-hidden /> {fehler}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {zeilen.length} Tracks{zahlen.luecken ? ` · ${zahlen.luecken} mit Lücke` : ""}{zahlen.doppel ? ` · ${zahlen.doppel} Doppel` : ""}
          {fertigerOrdner && " · fertiger Ordner"}
        </p>
        {phase === "laeuft" ? (
          <div className="flex w-full items-center gap-3 sm:w-auto sm:min-w-80">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt">
              <div className="h-full bg-primary transition-all" style={{ width: `${prozent}%` }} />
            </div>
            <span className="text-xs tabular-nums text-muted-foreground">{lauf.nr}/{lauf.gesamt}</span>
            <button type="button" onClick={t.anhalten} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm"><Square className="size-3.5" aria-hidden /> Anhalten</button>
          </div>
        ) : phase === "fertig" && !fertigerOrdner ? (
          <>
            <button type="button" onClick={() => void loeschen(false)} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
              <Trash2 className="size-4" aria-hidden /> Original in den Papierkorb …
            </button>
            <button type="button" onClick={() => void t.oeffnen(ziel)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              <FolderOpen className="size-4" aria-hidden /> Ergebnis öffnen
            </button>
          </>
        ) : fertigerOrdner ? (
          <>
            <button type="button" onClick={() => void t.nachziehen("stil_jahr")} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted">Stil und Jahr neu</button>
            <button type="button" onClick={() => void t.nachziehen("cover")} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted">Cover neu prüfen</button>
          </>
        ) : !fertigerOrdner ? (
          <button type="button" onClick={() => void t.schreiben()} disabled={vorschauLaeuft || !zeilen.length}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
            {vorschauLaeuft ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {zeilen.length} Tracks schreiben
          </button>
        ) : null}
      </div>
      {antwort?.grund ? <p className="text-sm text-muted-foreground">{String(antwort.grund)}</p> : null}
      {antwort?.frage ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{String(antwort.frage)}</span>
          <button type="button" onClick={() => void loeschen(true)} className="rounded-lg bg-destructive px-3 py-1.5 text-white">Ja, in den Papierkorb</button>
          <button type="button" onClick={() => setAntwort(null)} className="rounded-lg border px-3 py-1.5">Nein</button>
        </div>
      ) : null}
    </footer>
  )
}
