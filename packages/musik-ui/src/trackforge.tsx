/**
 * TrackForge, die Werkbank (DEFINITION 15.2, dritte Fassung, Timo wählt am 06.10.2026 „A + C“):
 * oben die Quellenleiste und die Rezeptleiste, darunter füllt die Tabelle den Rest (die einzige
 * Scrollfläche), rechts der Inspektor als Side Peek, anheftbar; unten ein Knopf. Einstellungen
 * liegen in der Schublade hinter dem Zahnrad. Vorbilder: Lexicon DJ, Linear, Notion, Picard.
 * Die Arbeit macht die Werkstatt auf dem eigenen Rechner; die Musik verlässt ihn nie.
 */
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle, Bot, CheckCircle2, ChevronDown, ChevronRight, Circle, Download, Folder, FolderOpen, HardDrive, Loader2,
  Music, Play, RefreshCw, Settings, SlidersHorizontal, Square, Trash2, XCircle,
} from "lucide-react"
import { istErgebnisOrdner, type Rezept, type Werkstatt } from "@musik/core"
import { AdresseAendern, fehltEtwas, Schublade } from "./einstellungen.js"
import { Inspektor } from "./inspektor.js"
import { QuellenFlaeche } from "./quellen.js"
import { Chip, Hauptknopf, Knopf, Laedt, Mitte } from "./teile.js"
import {
  aktiveVorlage, FILTER, filterZahlen, mitVorlage, passt, pfadStuecke, schrittName, VORLAGEN, zielName, type Zeile, type ZeilenZustand,
} from "./trackforge-logik.js"
import { kiHier, useTrackForge, type Quelle, type TrackForgeSteuerung } from "./use-trackforge.js"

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

/** Wo es die Werkstatt zum Laden gibt (DEFINITION 15.2 und 15.3). */
export const DOWNLOADS = {
  windows: "https://trustdonation.org/downloads/trackforge-werkstatt-windows.exe",
  linux: "https://trustdonation.org/downloads/trackforge-werkstatt-linux-x64.tar.gz",
}

export function TrackForge({ dienst, onAdresse, anfangsOrt, anfangsRezept, onOrt, onRezept }: TrackForgeProps) {
  const t = useTrackForge(dienst, { anfangsOrt, anfangsRezept, onOrt, onRezept })
  const [einstellungen, setEinstellungen] = useState(false)
  const zu = useCallback(() => setEinstellungen(false), [])
  if (t.s.verbindung === "pruefe") return <Mitte><Laedt text="Verbinde mit TrackForge …" /></Mitte>
  if (t.s.verbindung === "fehlt") return <DienstFehlt adresse={dienst.adresse} onNochmal={t.verbinden} onAdresse={onAdresse} />
  return (
    <div className="flex h-full min-h-[32rem] flex-col overflow-hidden bg-background">
      <QuellLeiste t={t} />
      <RezeptLeiste t={t} onEinstellungen={() => setEinstellungen(true)} />
      {t.s.quelle === "ordner"
        ? <OrdnerFlaeche t={t} schubladeOffen={einstellungen} />
        : <QuellenFlaeche key={t.s.quelle} t={t} quelle={t.s.quelle} onEinstellungen={() => setEinstellungen(true)} />}
      <KiLaufAnderswo t={t} />
      <Schublade t={t} offen={einstellungen} onZu={zu} adresse={dienst.adresse} onAdresse={onAdresse} />
    </div>
  )
}

function DienstFehlt({ adresse, onNochmal, onAdresse }: { adresse: string; onNochmal: () => void; onAdresse?: (a: string) => void }) {
  const linux = typeof navigator !== "undefined" && /Linux/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent)
  const reihe = linux ? (["linux", "windows"] as const) : (["windows", "linux"] as const)
  const name = { windows: "Windows", linux: "Linux" }
  return (
    <Mitte>
      <div className="w-full max-w-lg space-y-5 rounded-2xl border bg-card p-6 text-sm shadow-sm">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <Music className="size-5 text-primary" aria-hidden /> TrackForge läuft auf deinem Rechner
        </div>
        <p className="text-muted-foreground">
          Deine Musik bleibt bei dir. Die Arbeit macht die TrackForge Werkstatt auf deinem Rechner; diese Seite spricht mit ihr
          unter <code className="rounded bg-muted px-1">{adresse}</code>.
        </p>
        <ol className="space-y-3">
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">1</span>
            <div className="min-w-0 flex-1 space-y-2">
              <p>Die Werkstatt laden und einrichten</p>
              <div className="flex flex-wrap gap-2">
                {reihe.map((s, i) => (
                  <a key={s} href={DOWNLOADS[s]} className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium no-underline ${i === 0 ? "bg-primary text-primary-foreground" : "border bg-background text-foreground hover:bg-muted"}`}>
                    <Download className="size-4" aria-hidden /> TrackForge für {name[s]}
                  </a>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Windows: das Setup starten. Linux: entpacken, dann <code className="rounded bg-muted px-1">./install.sh</code>. Die Werkstatt startet danach mit jeder Anmeldung.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">2</span>
            <div className="flex-1 space-y-2">
              <p>Läuft sie, hier verbinden</p>
              <Knopf onClick={onNochmal}><RefreshCw className="size-4" aria-hidden /> Erneut verbinden</Knopf>
            </div>
          </li>
        </ol>
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">Aus dem Repo oder unter einer anderen Adresse</summary>
          <div className="mt-2 space-y-2">
            <p>Aus dem Repo: <code className="rounded bg-muted px-1">python forge.py --werkstatt</code></p>
            {onAdresse && <AdresseAendern adresse={adresse} onAdresse={onAdresse} />}
          </div>
        </details>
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

/** Die Quellenleiste: großer Umschalter, beim Ordner die Adresszeile wie im Explorer. */
function QuellLeiste({ t }: { t: TrackForgeSteuerung }) {
  const [offen, setOffen] = useState(false)
  const { ort, ordner, rekursiv } = t.s
  const unter = ordner?.unterordner ?? []
  const gehe = (p: string) => { setOffen(false); void t.oeffnen(p) }
  return (
    <div className="relative flex flex-none flex-wrap items-center gap-x-3 gap-y-2 border-b bg-background px-4 py-2.5">
      <div role="tablist" aria-label="Woher die Tracks kommen" className="flex shrink-0 gap-0.5 overflow-x-auto rounded-xl bg-muted p-1">
        {QUELLEN.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={t.s.quelle === x.id} onClick={() => { setOffen(false); t.setQuelle(x.id) }}
            className={`h-8 shrink-0 rounded-lg px-3.5 text-sm ${t.s.quelle === x.id ? "bg-background font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {x.label}
          </button>
        ))}
      </div>
      {t.s.quelle === "ordner" && (
        <>
          <nav aria-label="Quelle" className="flex h-10 min-w-0 flex-1 items-center gap-0.5 overflow-x-auto rounded-xl border bg-muted/30 px-2 text-sm">
            <button type="button" onClick={() => gehe("")} className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-muted-foreground hover:bg-muted hover:text-foreground">
              <HardDrive className="size-4" aria-hidden /> <span className="sr-only sm:not-sr-only">Dieser Rechner</span>
            </button>
            {pfadStuecke(ort).map((st, i, alle) => (
              <span key={st.pfad} className="flex shrink-0 items-center gap-0.5">
                <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                <button type="button" onClick={() => gehe(st.pfad)} aria-current={i === alle.length - 1 ? "location" : undefined}
                  className={`max-w-56 truncate rounded-md px-1.5 py-1 hover:bg-muted ${i === alle.length - 1 ? "font-semibold" : "text-muted-foreground"}`}>
                  {st.name}
                </button>
              </span>
            ))}
            {unter.length > 0 && (
              <button type="button" onClick={() => setOffen((x) => !x)} aria-expanded={offen} aria-label="Unterordner zeigen"
                className="ml-auto flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted">
                {unter.length} Ordner <ChevronDown className="size-3.5" aria-hidden />
              </button>
            )}
          </nav>
          {ort && (
            <label className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={rekursiv} onChange={(e) => t.setRekursiv(e.target.checked)} /> mit Unterordnern
            </label>
          )}
          {offen && (
            <ul role="menu" aria-label="Unterordner" className="absolute left-4 right-4 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-xl border bg-popover p-1 shadow-xl sm:left-auto sm:w-[26rem]">
              {unter.map((u) => (
                <li key={u.pfad} role="none">
                  <button type="button" role="menuitem" onClick={() => gehe(u.pfad)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted">
                    {ort ? <Folder className={`size-4 shrink-0 ${istErgebnisOrdner(u.pfad) ? "text-primary" : "text-muted-foreground"}`} aria-hidden /> : <HardDrive className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                    <span className="truncate">{u.name}</span>
                    {u.tracks > 0 && <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">{u.tracks}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

/** Die Rezeptleiste: je Teil ein Schalter mit einem Wort, Erklärung im Tooltip; am Handy ein Blatt von unten. */
function RezeptLeiste({ t, onEinstellungen }: { t: TrackForgeSteuerung; onEinstellungen: () => void }) {
  const [blatt, setBlatt] = useState(false)
  const teile = t.s.zustand?.rezept ?? []
  const r = t.s.rezept
  const gesperrt = t.s.phase === "laeuft" || (t.s.quelle === "ordner" && istErgebnisOrdner(t.s.ort))
  const aktiv = aktiveVorlage(teile, r)
  const fest = teile.filter((x) => x.immer)
  const wahl = teile.filter((x) => !x.immer)
  const zahl = wahl.filter((x) => r[x.id] && !(x.id === "bpm" && !t.s.zustand?.bpm_messung)).length
  const ziel = t.s.quelle === "ordner" && t.s.ort && !istErgebnisOrdner(t.s.ort) ? zielName(t.s.ort, r) : ""
  const punkt = fehltEtwas(t.s.zustand, t.s.quelle !== "ordner")

  const chips = (
    <>
      {fest.length > 0 && <Chip an fest titel={fest.map((x) => x.titel.replace(" säubern", "")).join(" · ")} satz={fest.map((x) => `${x.titel}: ${x.satz}`).join(" ")} />}
      {wahl.map((x) => {
        const ohne = x.id === "bpm" && !t.s.zustand?.bpm_messung
        return (
          <Chip key={x.id} an={Boolean(r[x.id]) && !ohne} disabled={gesperrt || ohne} titel={x.titel}
            satz={ohne ? "Die BPM-Messung ist in dieser Werkstatt nicht dabei." : x.satz}
            onClick={() => t.setRezept({ ...r, [x.id]: !r[x.id] })} />
        )
      })}
    </>
  )
  const vorlage = (
    <select aria-label="Vorlage" value={aktiv ?? ""} disabled={gesperrt} onChange={(e) => { const v = VORLAGEN.find((x) => x.id === e.target.value); if (v) t.setRezept(mitVorlage(teile, v)) }}
      className="h-8 rounded-lg border bg-background px-2 text-[13px]">
      {!aktiv && <option value="">Eigene Auswahl</option>}
      {VORLAGEN.map((v) => <option key={v.id} value={v.id}>Vorlage: {v.label}</option>)}
    </select>
  )

  return (
    <section aria-label="Rezept" className="flex flex-none items-center gap-2 border-b bg-background px-4 py-2">
      <span className="hidden shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:inline">Rezept</span>
      <div className="hidden min-w-0 flex-1 items-center gap-1.5 overflow-x-auto md:flex">
        {chips}
        <span className="mx-1 h-6 w-px shrink-0 bg-border" />
        {vorlage}
      </div>
      <button type="button" onClick={() => setBlatt(true)} className="h-9 rounded-lg border border-primary bg-primary/10 px-3 text-sm font-medium md:hidden">
        Rezept · {zahl} an
      </button>
      {ziel && <span className="ml-auto hidden shrink-0 text-[13px] text-muted-foreground lg:inline">Ziel <strong className="font-semibold text-foreground">{ziel}</strong></span>}
      <button type="button" onClick={onEinstellungen} aria-label="Werkstatt-Einstellungen" title="Werkstatt-Einstellungen"
        className={`relative ml-auto flex size-9 shrink-0 items-center justify-center rounded-lg border hover:bg-muted ${ziel ? "lg:ml-0" : ""}`}>
        <Settings className="size-[18px]" aria-hidden />
        {punkt && <span className="absolute right-1 top-1 size-2 rounded-full bg-red-500 ring-2 ring-background" aria-label="Es fehlt etwas" />}
      </button>
      {blatt && (
        <>
          <button type="button" aria-label="Rezept schließen" onClick={() => setBlatt(false)} className="fixed inset-0 z-40 bg-black/30 md:hidden" />
          <div role="dialog" aria-label="Rezept" className="fixed inset-x-0 bottom-0 z-50 space-y-4 rounded-t-2xl bg-background p-5 shadow-2xl md:hidden">
            <div className="mx-auto h-1 w-10 rounded-full bg-muted" />
            <div className="flex flex-wrap gap-2">{chips}</div>
            {vorlage}
            {ziel && <p className="text-sm text-muted-foreground">Ziel <strong className="text-foreground">{ziel}</strong></p>}
            <Hauptknopf className="w-full justify-center" onClick={() => setBlatt(false)}>Fertig</Hauptknopf>
          </div>
        </>
      )}
    </section>
  )
}

const ZUSTAND_ZEICHEN: Record<ZeilenZustand, { Zeichen: typeof Circle; farbe: string; text: string }> = {
  wartet: { Zeichen: Circle, farbe: "text-muted-foreground/40", text: "wartet" },
  laeuft: { Zeichen: Loader2, farbe: "animate-spin text-primary", text: "läuft" },
  fertig: { Zeichen: CheckCircle2, farbe: "text-emerald-600", text: "fertig" },
  blick: { Zeichen: AlertTriangle, farbe: "text-amber-600", text: "fertig, mit Lücke" },
  fehler: { Zeichen: XCircle, farbe: "text-destructive", text: "Fehler" },
}

/** Ordner: Filter, die Tabelle als einzige Scrollfläche, der Inspektor daneben, unten der Knopf. */
function OrdnerFlaeche({ t, schubladeOffen }: { t: TrackForgeSteuerung; schubladeOffen: boolean }) {
  const { zeilen, filter, geladen, ordner, ort, auswahl, vorschauLaeuft } = t.s
  const [angeheftet, setAngeheftet] = useState(false)
  const zahlen = useMemo(() => filterZahlen(zeilen), [zeilen])
  const sichtbar = useMemo(() => zeilen.filter((z) => passt(z, filter)), [zeilen, filter])
  const gewaehlt = zeilen.find((z) => z.id === auswahl) ?? null

  const blaettern = useCallback((richtung: 1 | -1, nurOhneCover = false) => {
    if (!sichtbar.length) return
    const i = sichtbar.findIndex((z) => z.id === auswahl)
    for (let n = i + richtung; n >= 0 && n < sichtbar.length; n += richtung) {
      if (!nurOhneCover || !sichtbar[n].coverPx) { t.waehlen(sichtbar[n].id); return }
    }
    if (i < 0) t.waehlen(sichtbar[0].id)
  }, [sichtbar, auswahl, t])

  // Angeheftet bleibt der Inspektor offen; ohne Wahl nimmt er die erste Zeile.
  useEffect(() => {
    if (angeheftet && !auswahl && sichtbar.length) t.waehlen(sichtbar[0].id)
  }, [angeheftet, auswahl, sichtbar, t])

  // ↑ ↓ blättert, Esc schließt (wie Linear Peek); in Eingabefeldern bleibt die Taste beim Feld.
  useEffect(() => {
    // Bei offener Schublade gehören die Tasten ihr (Kimi, 06.10.2026).
    if (!auswahl || schubladeOffen) return
    const taste = (e: KeyboardEvent) => {
      const ziel = e.target as HTMLElement | null
      if (ziel && /^(INPUT|TEXTAREA|SELECT)$/.test(ziel.tagName)) return
      if (e.key === "ArrowDown") { e.preventDefault(); blaettern(1) }
      else if (e.key === "ArrowUp") { e.preventDefault(); blaettern(-1) }
      else if (e.key === "Escape") { setAngeheftet(false); t.waehlen(null) }
    }
    window.addEventListener("keydown", taste)
    return () => window.removeEventListener("keydown", taste)
  }, [auswahl, blaettern, t, schubladeOffen])

  const kacheln = !ort || (geladen === "nichts" && ordner)
  return (
    <>
      {!kacheln && geladen === "ja" && zeilen.length > 0 && (
        <div role="group" aria-label="Filter" className="flex flex-none flex-wrap items-center gap-1.5 border-b bg-background px-4 py-2">
          {FILTER.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => t.setFilter(f.id)}
              className={`h-7 rounded-full border px-3 text-[13px] ${filter === f.id ? "border-foreground bg-foreground text-background"
                : f.id !== "alle" && zahlen[f.id] ? "border-destructive/30 bg-destructive/5 text-destructive" : "text-muted-foreground hover:bg-muted"}`}>
              {f.label} <span className="tabular-nums">{zahlen[f.id]}</span>
            </button>
          ))}
          {vorschauLaeuft && <span className="ml-2"><Laedt text="Plane die neuen Namen …" /></span>}
          <label className="ml-auto hidden items-center gap-2 text-[13px] text-muted-foreground md:flex" title="Der Inspektor bleibt offen; ein gewähltes Cover springt zum nächsten Track ohne Cover.">
            <input type="checkbox" checked={angeheftet} onChange={(e) => setAngeheftet(e.target.checked)} /> Inspektor anheften
          </label>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <main className="min-w-0 flex-1 overflow-y-auto bg-background">
          {kacheln ? <Kacheln t={t} />
            : geladen !== "ja" ? <Mitte><Laedt text="Lese die Tracks …" /></Mitte>
              : !zeilen.length ? <Mitte><p className="text-sm text-muted-foreground">In diesem Ordner liegen keine Tracks.</p></Mitte>
                : <Tabelle zeilen={sichtbar} auswahl={auswahl} schmal={Boolean(gewaehlt)} onWahl={(id) => t.waehlen(auswahl === id && !angeheftet ? null : id)} />}
        </main>
        {gewaehlt && <Inspektor key={gewaehlt.id} t={t} z={gewaehlt} angeheftet={angeheftet} onAnheften={setAngeheftet} onBlaettern={blaettern} />}
      </div>
      <Handeln t={t} />
    </>
  )
}

function Kacheln({ t }: { t: TrackForgeSteuerung }) {
  const { ort, ordner } = t.s
  const unter = ordner?.unterordner ?? []
  return (
    <div className="space-y-4 p-4 md:p-6">
      <p className="text-sm text-muted-foreground">{ort ? "Hier liegen Ordner. Wähle einen, oder lade alles darin." : "Wähle, wo deine Musik liegt."}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-2">
        {unter.map((u) => (
          <button key={u.pfad} type="button" onClick={() => void t.oeffnen(u.pfad)}
            className="flex h-14 items-center gap-3 rounded-xl border bg-card px-4 text-left text-sm hover:border-primary/50 hover:bg-muted">
            {ort ? <FolderOpen className={`size-5 shrink-0 ${istErgebnisOrdner(u.pfad) ? "text-primary" : "text-muted-foreground"}`} aria-hidden /> : <HardDrive className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
            <span className="min-w-0 flex-1 truncate font-medium">{u.name}</span>
            {u.tracks > 0 && <span className="text-xs tabular-nums text-muted-foreground">{u.tracks}</span>}
          </button>
        ))}
      </div>
      {ort && (
        <div className="flex flex-wrap gap-2">
          <Knopf onClick={() => t.ladenMit(true)}>Alles darin laden</Knopf>
          {(ordner?.tracks ?? 0) > 0 && <Knopf onClick={() => t.ladenMit(false)}>Nur die {ordner!.tracks} Tracks hier</Knopf>}
        </div>
      )}
    </div>
  )
}

function Tabelle({ zeilen, auswahl, schmal, onWahl }: { zeilen: Zeile[]; auswahl: string | null; schmal: boolean; onWahl: (id: string) => void }) {
  const spalten = schmal
    ? "md:grid-cols-[1.25rem_minmax(0,1fr)_3rem_minmax(0,9rem)_3.75rem]"
    : "md:grid-cols-[1.25rem_minmax(0,1.5fr)_minmax(0,1fr)_3rem_minmax(0,11rem)_3.75rem]"
  return (
    <div>
      <div className={`sticky top-0 z-10 hidden h-9 items-center gap-3 border-b bg-muted/60 px-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur md:grid ${spalten}`}>
        <span /><span>Neuer Name</span>{!schmal && <span>Heute</span>}<span>Jahr</span><span>Stil</span><span className="text-right">Cover</span>
      </div>
      <ul aria-label="Tracks">
        {zeilen.map((z) => <ZeilenEintrag key={z.id} z={z} gewaehlt={auswahl === z.id} schmal={schmal} spalten={spalten} onWahl={() => onWahl(z.id)} />)}
      </ul>
    </div>
  )
}

function ZeilenEintrag({ z, gewaehlt, schmal, spalten, onWahl }: { z: Zeile; gewaehlt: boolean; schmal: boolean; spalten: string; onWahl: () => void }) {
  const { Zeichen, farbe, text } = ZUSTAND_ZEICHEN[z.zustand]
  const name = z.neu || z.alt
  const marken = [z.album && "Album", z.doppelVon && "Doppel", z.logoCover && "Logo-Cover"].filter(Boolean) as string[]
  return (
    <li>
      <button type="button" onClick={onWahl} aria-pressed={gewaehlt}
        className={`grid w-full grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-3 border-b border-border/60 px-4 py-2 text-left text-sm md:h-10 md:py-0 ${spalten} ${gewaehlt ? "bg-primary/10" : "hover:bg-muted/50"}`}>
        <Zeichen className={`size-4 ${farbe}`} aria-label={text} />
        <span className="min-w-0">
          <span className={`flex min-w-0 items-center gap-1.5 ${z.doppelVon ? "text-muted-foreground line-through" : "font-medium"}`}>
            <span className="truncate">{z.ordner ? <span className="text-muted-foreground">{z.ordner} / </span> : null}{name}</span>
            {marken.map((m) => <span key={m} className="shrink-0 rounded-full bg-muted px-1.5 text-[10px] font-normal text-muted-foreground no-underline">{m}</span>)}
          </span>
          <span className="block truncate text-xs text-muted-foreground md:hidden">
            <span className={z.jahr ? "" : "text-destructive"}>{z.jahr || "Jahr fehlt"}</span> · <span className={z.stil ? "" : "text-destructive"}>{z.stil || "Stil fehlt"}</span>
            {!z.coverPx && <span className="text-destructive"> · Cover fehlt</span>}
          </span>
        </span>
        {!schmal && <span className="hidden truncate text-[13px] text-muted-foreground md:block" title={z.alt}>{z.neu && z.neu !== z.alt ? z.alt : ""}{z.meldung && z.zustand !== "wartet" ? ` ${z.meldung}` : ""}</span>}
        <span className={`hidden tabular-nums md:block ${z.jahr ? "" : "text-destructive"}`}>{z.jahr || "–"}</span>
        <span className={`hidden truncate text-[13px] md:block ${z.stil ? "" : "text-destructive"}`}>{z.stil || "fehlt"}</span>
        <span className={`hidden text-right text-xs tabular-nums md:block ${z.coverPx ? "text-muted-foreground" : "text-destructive"}`}>{z.coverPx ? `${z.coverPx} px` : "fehlt"}</span>
      </button>
    </li>
  )
}

/** Unten der eine Knopf, der mit dem Zustand wechselt; daneben, wo es passt, das Original löschen. */
/** Der Name eines Ordners aus seinem Pfad. */
const ordnerName = (pfad: string) => pfad.split(/[\\/]/).filter(Boolean).pop() ?? pfad

/** Was die KI gerade tut, in einem Satz für die Leisten (DEFINITION 13.12). */
export function kiLaufText(ki: { art: "lauf" | "laden"; pfad: string }): string {
  return ki.art === "laden" ? `Die KI lädt „${ki.pfad}“ über Soulseek` : `Die KI räumt „${ordnerName(ki.pfad)}“ auf`
}

/** Ein Lauf der KI, der einem anderen Ordner gilt: eine Zeile mit Balken unten in der Maske. */
function KiLaufAnderswo({ t }: { t: TrackForgeSteuerung }) {
  const ki = t.s.ki
  const hier = kiHier(t.s)
  if (!ki || (hier && t.s.quelle === "ordner")) return null
  const prozent = ki.gesamt ? Math.round((ki.nr / ki.gesamt) * 100) : 0
  return (
    <div role="region" aria-label="Lauf der KI" className="flex flex-none flex-wrap items-center gap-3 border-t bg-primary/5 px-4 py-2.5 text-sm">
      <Bot className="size-4 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 truncate"><strong>{kiLaufText(ki)}</strong>{ki.gesamt ? ` · ${ki.nr} von ${ki.gesamt}` : " …"}</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted sm:w-48" role="progressbar" aria-valuenow={ki.gesamt ? prozent : undefined} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt der KI">
        <div className={`h-full bg-primary transition-all ${ki.gesamt ? "" : "w-1/3 animate-pulse"}`} style={ki.gesamt ? { width: `${prozent}%` } : undefined} />
      </div>
      {hier || ki.art === "laden" ? null : <Knopf onClick={() => void t.oeffnen(ki.pfad)}><FolderOpen className="size-4" aria-hidden /> Ansehen</Knopf>}
      <Knopf onClick={t.anhalten}><Square className="size-3.5" aria-hidden /> Anhalten</Knopf>
    </div>
  )
}

function Handeln({ t }: { t: TrackForgeSteuerung }) {
  const { zeilen, phase, lauf, ort, ziel, vorschauLaeuft, geladen, fehler, ki } = t.s
  const hier = kiHier(t.s)
  const [antwort, setAntwort] = useState<Record<string, unknown> | null>(null)
  const fertigerOrdner = istErgebnisOrdner(ort)
  const zahlen = filterZahlen(zeilen)
  const prozent = lauf.gesamt ? Math.round((lauf.nr / lauf.gesamt) * 100) : 0
  const loeschen = async (bestaetigt: boolean) => setAntwort(await t.originalLoeschen(bestaetigt))
  if (!ort || geladen !== "ja" || !zeilen.length) return null
  return (
    <footer className="flex-none space-y-2 border-t bg-background px-4 py-3">
      {fehler && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="size-4" aria-hidden /> {fehler}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-sm">
          <strong>{zeilen.length} Tracks</strong>
          <span className="text-muted-foreground">{zahlen.luecken ? ` · ${zahlen.luecken} mit Lücke` : ""}{zahlen.doppel ? ` · ${zahlen.doppel} Doppel` : ""}{fertigerOrdner ? " · fertiger Ordner" : ""}</span>
        </p>
        {phase === "laeuft" ? (
          <div className="flex w-full items-center gap-3 sm:w-auto sm:min-w-[24rem]">
            {hier && <span className="flex items-center gap-1.5 text-sm font-medium text-primary"><Bot className="size-4" aria-hidden /> Die KI räumt auf</span>}
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt">
              <div className="h-full bg-primary transition-all" style={{ width: `${prozent}%` }} />
            </div>
            <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">{schrittName(lauf.schritt)} · {lauf.nr} von {lauf.gesamt}</span>
            <Knopf onClick={t.anhalten}><Square className="size-3.5" aria-hidden /> Anhalten</Knopf>
          </div>
        ) : phase === "fertig" && !fertigerOrdner ? (
          <>
            <Knopf onClick={() => void loeschen(false)} disabled={Boolean(ki)}><Trash2 className="size-4" aria-hidden /> Original in den Papierkorb …</Knopf>
            <Hauptknopf onClick={() => void t.oeffnen(ziel)}><FolderOpen className="size-4" aria-hidden /> Ergebnis öffnen</Hauptknopf>
          </>
        ) : fertigerOrdner ? (
          <>
            <Knopf onClick={() => void t.nachziehen("stil_jahr")} disabled={Boolean(ki)}><SlidersHorizontal className="size-4" aria-hidden /> Stil und Jahr neu</Knopf>
            <Knopf onClick={() => void t.nachziehen("cover")} disabled={Boolean(ki)}>Cover neu prüfen</Knopf>
          </>
        ) : (
          <Hauptknopf onClick={() => void t.schreiben()} disabled={vorschauLaeuft || Boolean(ki)} title={ki ? "Erst muss der Lauf der KI fertig sein" : undefined}>
            {vorschauLaeuft ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Play className="size-4" aria-hidden />}
            {zeilen.length} Tracks schreiben
          </Hauptknopf>
        )}
      </div>
      {antwort?.grund ? <p className="text-sm text-muted-foreground">{String(antwort.grund)}</p> : null}
      {antwort?.frage ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{String(antwort.frage)}</span>
          <button type="button" onClick={() => void loeschen(true)} className="h-9 rounded-lg bg-destructive px-3 text-white">Ja, in den Papierkorb</button>
          <Knopf onClick={() => setAntwort(null)}>Nein</Knopf>
        </div>
      ) : null}
    </footer>
  )
}
