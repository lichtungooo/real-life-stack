/**
 * TrackForge, der Inspektor als Side Peek (DEFINITION 15.2, dritte Fassung): rechts neben der
 * Tabelle, die bedienbar bleibt; ↑ ↓ blättert, Esc schließt. Angeheftet (Vorschlag C) bleibt er
 * offen, und ein gewähltes Cover springt zum nächsten Track ohne Cover. Am Handy ein Vollbild.
 */
import { useEffect, useState, type ReactNode } from "react"
import { ChevronDown, ChevronUp, ImagePlus, Loader2, Pin, PinOff, X } from "lucide-react"
import { istErgebnisOrdner, liegtImErgebnis, type CoverBild, type CoverKandidaten } from "@musik/core"
import { Knopf, Laedt } from "./teile.js"
import type { Zeile } from "./trackforge-logik.js"
import type { TrackForgeSteuerung } from "./use-trackforge.js"

export function Inspektor({ t, z, angeheftet, onAnheften, onBlaettern }: {
  t: TrackForgeSteuerung; z: Zeile; angeheftet: boolean; onAnheften: (an: boolean) => void
  onBlaettern: (richtung: 1 | -1, nurOhneCover?: boolean) => void
}) {
  const fertig = istErgebnisOrdner(t.s.ort)
  const felder: [string, ReactNode, ReactNode, boolean][] = [
    ["Name", z.alt, z.neu || "–", false],
    ["Interpret", "", z.interpret || "–", !z.interpret],
    ["Titel", "", z.titel || "–", !z.titel],
    ["Jahr", "", z.jahr || "fehlt", !z.jahr],
    ["Stil", "", z.stil || "fehlt", !z.stil],
    ["BPM", "", z.bpm || "–", false],
    ["Cover", "", z.coverPx ? `${z.coverPx} px` : "fehlt", !z.coverPx],
  ]
  return (
    <aside aria-label="Inspektor"
      className="fixed inset-0 z-40 flex flex-col bg-background md:static md:z-auto md:w-[420px] md:flex-none md:border-l md:shadow-[-8px_0_24px_rgba(0,0,0,0.05)]">
      <header className="flex flex-none items-start gap-2 border-b px-5 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{z.neu || z.alt}</p>
          <p className="truncate text-xs text-muted-foreground">↑ ↓ blättern · Esc schließt</p>
        </div>
        <button type="button" onClick={() => onBlaettern(-1)} aria-label="Vorheriger Track" className="rounded-lg p-1.5 hover:bg-muted"><ChevronUp className="size-4" /></button>
        <button type="button" onClick={() => onBlaettern(1)} aria-label="Nächster Track" className="rounded-lg p-1.5 hover:bg-muted"><ChevronDown className="size-4" /></button>
        <button type="button" onClick={() => onAnheften(!angeheftet)} aria-pressed={angeheftet} aria-label={angeheftet ? "Inspektor lösen" : "Inspektor anheften"}
          title={angeheftet ? "Lösen" : "Anheften: bleibt offen, Cover in Serie"} className={`hidden rounded-lg p-1.5 md:block ${angeheftet ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}>
          {angeheftet ? <PinOff className="size-4" /> : <Pin className="size-4" />}
        </button>
        <button type="button" onClick={() => { onAnheften(false); t.waehlen(null) }} aria-label="Inspektor schließen" className="rounded-lg p-1.5 hover:bg-muted"><X className="size-4" /></button>
      </header>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <dl className="grid grid-cols-[5rem_minmax(0,1fr)] overflow-hidden rounded-lg border text-[13px]">
          {felder.map(([feld, heute, neu, luecke]) => (
            <div key={feld} className="contents">
              <dt className="border-b px-3 py-1.5 text-muted-foreground last-of-type:border-b-0">{feld}</dt>
              <dd className={`min-w-0 border-b px-3 py-1.5 break-words ${luecke ? "text-destructive" : "font-medium"}`}>
                {neu}{heute && heute !== neu ? <span className="block text-xs font-normal text-muted-foreground">heute {heute}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        {z.pfad && liegtImErgebnis(z.pfad)
          ? <CoverWahl key={z.id} t={t} z={z} angeheftet={angeheftet} onWeiter={() => onBlaettern(1, true)} />
          : <p className="text-xs text-muted-foreground">Nach dem Schreiben wählst du hier das Cover: Kandidaten von Beatport, iTunes und Discogs oder ein eigenes Bild.</p>}
        {!fertig && <NameBerichtigen key={`n-${z.id}`} t={t} z={z} />}
      </div>
    </aside>
  )
}

function NameBerichtigen({ t, z }: { t: TrackForgeSteuerung; z: Zeile }) {
  const [offen, setOffen] = useState(false)
  const [interpret, setInterpret] = useState(z.interpret)
  const [titel, setTitel] = useState(z.titel)
  const [gemerkt, setGemerkt] = useState(false)
  if (!offen) return <Knopf onClick={() => setOffen(true)}>Name berichtigen</Knopf>
  return (
    <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); await t.korrigieren(z.alt, interpret.trim(), titel.trim()); setGemerkt(true) }}>
      <input aria-label="Interpret" placeholder="Interpret" value={interpret} onChange={(e) => { setInterpret(e.target.value); setGemerkt(false) }} className="h-9 w-full rounded-lg border bg-background px-2 text-sm" />
      <input aria-label="Titel" placeholder="Titel" value={titel} onChange={(e) => { setTitel(e.target.value); setGemerkt(false) }} className="h-9 w-full rounded-lg border bg-background px-2 text-sm" />
      <Knopf type="submit" disabled={!interpret.trim() || !titel.trim()}>Merken</Knopf>
      {gemerkt && <p className="text-xs text-emerald-700 dark:text-emerald-400">Gemerkt in der Korrekturliste. Die Vorschau ist neu geplant.</p>}
    </form>
  )
}

function CoverWahl({ t, z, angeheftet, onWeiter }: { t: TrackForgeSteuerung; z: Zeile; angeheftet: boolean; onWeiter: () => void }) {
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
      const r = await t.coverSetzen(z.id, quelle)
      if (r.gesetzt) {
        setMeldung(`Cover gesetzt, ${r.px} px.`)
        if (angeheftet) onWeiter()
        else setJetzt(await t.dienst.coverBild(z.pfad))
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
    <section aria-label="Cover" className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cover wählen</h3>
        <span className="text-xs text-muted-foreground">{jetzt ? (jetzt.px ? `heute ${jetzt.px} px` : "heute kein Cover") : ""}</span>
      </div>
      <div className="flex items-center gap-3">
        {jetzt?.bild
          ? <img src={jetzt.bild} alt="Heutiges Cover" className="size-16 rounded-lg object-cover" />
          : <span className="flex size-16 items-center justify-center rounded-lg border border-dashed border-destructive/60 text-[11px] text-destructive">kein Cover</span>}
        {angeheftet && <p className="text-xs text-muted-foreground">Ein Klick setzt das Cover und springt zum nächsten Track ohne Cover.</p>}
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
                className="relative block w-full overflow-hidden rounded-lg ring-1 ring-border hover:ring-2 hover:ring-primary disabled:opacity-60">
                <img src={k.vorschau} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1.5 py-0.5 text-[10px] text-white">{k.quelle}{k.jahr ? ` · ${k.jahr}` : ""}</span>
                {setzt === k.url && <span className="absolute inset-0 flex items-center justify-center bg-background/60"><Loader2 className="size-5 animate-spin" aria-hidden /></span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <label onDragOver={(e) => { e.preventDefault(); setZiehen(true) }} onDragLeave={() => setZiehen(false)}
        onDrop={(e) => { e.preventDefault(); setZiehen(false); eigenesBild(e.dataTransfer.files[0]) }}
        className={`flex cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm ${ziehen ? "border-primary bg-primary/5" : "text-muted-foreground hover:bg-muted"}`}>
        {setzt === "eigen" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
        Eigenes Bild wählen oder hierher ziehen
        <input type="file" accept="image/*" className="sr-only" aria-label="Eigenes Cover" onChange={(e) => eigenesBild(e.target.files?.[0])} />
      </label>
      {meldung && <p role="status" className="text-xs">{meldung}</p>}
    </section>
  )
}
