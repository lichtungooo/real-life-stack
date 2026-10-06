/**
 * TrackForge, die Quellen (DEFINITION 15.8): Liste, Mix, Shazam, Wunschliste. Jede ergibt Tracks
 * „Interpret - Titel“; ein Knopf lädt sie über Soulseek und räumt sie nach demselben Rezept auf.
 */
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react"
import { AlertTriangle, CheckCircle2, Circle, FileUp, FolderOpen, Loader2, Play, Square, X, XCircle } from "lucide-react"
import type { LadenErgebnis, StromMeldung, TrackListe, WunschTrack } from "@musik/core"
import type { Quelle, TrackForgeSteuerung } from "./use-trackforge.js"

type Zustand = "wartet" | "geladen" | "fehlt"

const SCHRITT: Record<string, string> = {
  laden: "Lädt über Soulseek",
  klartext: "Namen, 432 Hz, Tags, Cover",
  stil_jahr: "Stil und Jahr",
  bpm: "BPM",
  klang: "Shazam hört hinein",
}

const heute = () => new Date().toISOString().slice(0, 10)
const gleich = (a: string, b: string) => a.toLowerCase().replace(/[^0-9a-z]/g, "") === b.toLowerCase().replace(/[^0-9a-z]/g, "")

export function QuellenFlaeche({ t, quelle }: { t: TrackForgeSteuerung; quelle: Exclude<Quelle, "ordner"> }) {
  const [tracks, setTracks] = useState<string[]>([])
  const [name, setName] = useState("")
  const [grund, setGrund] = useState("")
  const [holt, setHolt] = useState(false)
  const [phase, setPhase] = useState<"bereit" | "laedt" | "fertig">("bereit")
  const [schritt, setSchritt] = useState({ schritt: "", nr: 0, gesamt: 0 })
  const [zustand, setZustand] = useState<Record<string, Zustand>>({})
  const [ergebnis, setErgebnis] = useState<LadenErgebnis | null>(null)
  const [abbruch, setAbbruch] = useState<AbortController | null>(null)
  const soulseek = Boolean(t.s.zustand?.soulseek)

  const uebernehmen = (l: TrackListe, vorgabe: string) => {
    setTracks(l.tracks)
    setName(l.name?.trim() || vorgabe)
    setGrund(l.grund ?? (l.tracks.length ? "" : "Keine Tracks gefunden."))
    setZustand({})
    setErgebnis(null)
    setPhase("bereit")
  }
  const holen = async (f: () => Promise<void>) => {
    setHolt(true)
    setGrund("")
    try { await f() } catch (e) { setGrund(String((e as Error).message ?? e)) } finally { setHolt(false) }
  }

  const strom = async <E,>(meldungen: AsyncIterable<StromMeldung<E>>, beiErgebnis: (e: E) => void) => {
    for await (const m of meldungen) {
      if (m.art === "fortschritt") {
        setSchritt({ schritt: m.schritt, nr: m.nr, gesamt: m.gesamt })
        if (m.schritt === "laden" && m.datei) setZustand((z) => {
          const treffer = tracks.find((x) => gleich(x, m.datei))
          return treffer ? { ...z, [treffer]: "geladen" } : z
        })
      } else if (m.art === "ergebnis") beiErgebnis(m.ergebnis)
      else setGrund(m.text)
    }
  }

  const ladenUndSchreiben = async () => {
    const a = new AbortController()
    setAbbruch(a)
    setPhase("laedt")
    setGrund("")
    setSchritt({ schritt: "laden", nr: 0, gesamt: tracks.length })
    try {
      await strom(t.dienst.laden(tracks, name, t.s.rezept, a.signal), (e) => {
        setErgebnis(e)
        if (e.grund) setGrund(e.grund)
        const fehlt = new Set(e.fehlt ?? [])
        setZustand(Object.fromEntries(tracks.map((x) => [x, fehlt.has(x) ? "fehlt" : "geladen"])))
      })
    } catch (e) {
      setGrund(a.signal.aborted ? "Angehalten. Was schon geladen ist, liegt im Ordner." : String((e as Error).message ?? e))
    } finally {
      setPhase("fertig")
      setAbbruch(null)
    }
  }

  const vorgabe = { liste: `Liste ${heute()}`, mix: `Mix ${heute()}`, shazam: `Shazam ${heute()}`, wunsch: `Wunschliste ${heute()}` }[quelle]
  const prozent = schritt.gesamt ? Math.round((schritt.nr / schritt.gesamt) * 100) : 0
  const musik = t.s.zustand?.musikordner ?? ""
  const ziel = `${name || vorgabe} ${t.s.rezept.hz432 === false ? "(Klartext)" : "(432 Hz)"}`

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b px-4 py-3">
        {quelle === "liste" && <ListeHolen holt={holt} onListe={(text, datei) => holen(async () => uebernehmen(await t.dienst.liste(text, datei), vorgabe))} />}
        {quelle === "mix" && (
          <MixHolen holt={holt} onMix={(url, klang) => holen(async () => {
            await strom(t.dienst.mix(url, klang), (l) => uebernehmen(l, vorgabe))
          })} schritt={holt ? schritt : null} />
        )}
        {quelle === "shazam" && <ShazamHolen holt={holt} onShazam={(cookies) => holen(async () => uebernehmen(await t.dienst.shazam(cookies), vorgabe))} />}
        {quelle === "wunsch" && <Wunschliste t={t} onListe={(l) => uebernehmen({ tracks: l.map((w) => w.track), grund: "" }, vorgabe)} />}
        {grund && <p role="alert" className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" aria-hidden /> {grund}</p>}
      </div>

      {tracks.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2 text-sm">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 text-muted-foreground">Name</span>
              <input aria-label="Name des Ordners" value={name} onChange={(e) => setName(e.target.value)} placeholder={vorgabe}
                disabled={phase === "laedt"} className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1" />
            </label>
            <span className="truncate text-xs text-muted-foreground" title={musik}>→ {ziel}</span>
          </div>
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto" aria-label="Tracks zum Laden">
            {tracks.map((x) => (
              <li key={x} className="flex items-center gap-3 px-4 py-2 text-sm">
                <Zeichen z={zustand[x] ?? "wartet"} laeuft={phase === "laedt"} />
                <span className="min-w-0 flex-1 truncate">{x}</span>
                {phase === "bereit" && (
                  <button type="button" aria-label={`${x} streichen`} onClick={() => setTracks((l) => l.filter((y) => y !== x))}
                    className="rounded p-1 text-muted-foreground hover:bg-muted"><X className="size-3.5" aria-hidden /></button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {tracks.length > 0 && (
        <footer className="space-y-2 border-t bg-background px-4 py-3">
          {!soulseek && <p className="text-sm text-amber-700 dark:text-amber-400">Zum Laden braucht TrackForge deinen Soulseek-Zugang: links unter „Werkstatt“ eintragen.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              {tracks.length} Tracks
              {ergebnis && ` · ${ergebnis.geladen} geladen${ergebnis.fehlt?.length ? ` · ${ergebnis.fehlt.length} in die Wunschliste` : ""}`}
            </p>
            {phase === "laedt" ? (
              <div className="flex w-full items-center gap-3 sm:w-auto sm:min-w-96">
                <span className="text-xs text-muted-foreground">{SCHRITT[schritt.schritt] ?? schritt.schritt}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt">
                  <div className="h-full bg-primary transition-all" style={{ width: `${prozent}%` }} />
                </div>
                <span className="text-xs tabular-nums text-muted-foreground">{schritt.nr}/{schritt.gesamt}</span>
                <button type="button" onClick={() => abbruch?.abort()} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm"><Square className="size-3.5" aria-hidden /> Anhalten</button>
              </div>
            ) : ergebnis?.lauf?.ziel ? (
              <button type="button" onClick={() => { t.setQuelle("ordner"); void t.oeffnen(ergebnis.lauf!.ziel) }}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                <FolderOpen className="size-4" aria-hidden /> Ergebnis öffnen
              </button>
            ) : (
              <button type="button" onClick={() => void ladenUndSchreiben()} disabled={!soulseek}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                <Play className="size-4" aria-hidden /> {tracks.length} Tracks laden und schreiben
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  )
}

function Zeichen({ z, laeuft }: { z: Zustand; laeuft: boolean }) {
  if (z === "geladen") return <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="geladen" />
  if (z === "fehlt") return <XCircle className="size-4 shrink-0 text-destructive" aria-label="nicht gefunden" />
  return laeuft ? <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="wartet" /> : <Circle className="size-4 shrink-0 text-muted-foreground/50" aria-label="wartet" />
}

function Knopf({ holt, children, ...p }: { holt: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} disabled={holt || p.disabled}
      className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">
      {holt && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  )
}

function ListeHolen({ holt, onListe }: { holt: boolean; onListe: (text: string, datei: string) => void }) {
  const [text, setText] = useState("")
  const datei = (f: File | undefined) => { if (f) void f.text().then((x) => onListe(x, f.name)) }
  return (
    <div className="space-y-2">
      <textarea aria-label="Trackliste" value={text} onChange={(e) => setText(e.target.value)} rows={4}
        placeholder={"Je Zeile ein Track, etwa:\nMoby - Porcelain\nAir - La Femme D'Argent"}
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm" />
      <div className="flex flex-wrap gap-2">
        <Knopf holt={holt} disabled={!text.trim()} onClick={() => onListe(text, "")}>Liste lesen</Knopf>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:bg-muted">
          <FileUp className="size-4" aria-hidden /> Datei wählen (TXT, CSV, M3U)
          <input type="file" accept=".txt,.csv,.m3u,.m3u8,text/plain,text/csv" className="sr-only" aria-label="Listendatei" onChange={(e) => datei(e.target.files?.[0])} />
        </label>
      </div>
    </div>
  )
}

function MixHolen({ holt, onMix, schritt }: { holt: boolean; onMix: (url: string, klang: boolean) => void; schritt: { schritt: string; nr: number } | null }) {
  const [url, setUrl] = useState("")
  const [klang, setKlang] = useState(false)
  return (
    <div className="space-y-2">
      <input aria-label="Link zum Mix" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=… oder SoundCloud, Mixcloud"
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm" />
      <div className="flex flex-wrap items-center gap-3">
        <Knopf holt={holt} disabled={!url.trim()} onClick={() => onMix(url.trim(), klang)}>Trackliste holen</Knopf>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={klang} onChange={(e) => setKlang(e.target.checked)} /> am Klang erkennen (Shazam, dauert Minuten)
        </label>
        {schritt?.schritt === "klang" && <span className="text-xs tabular-nums text-muted-foreground">Shazam hört hinein … {schritt.nr} %</span>}
      </div>
    </div>
  )
}

function ShazamHolen({ holt, onShazam }: { holt: boolean; onShazam: (cookies: string) => void }) {
  const [cookies, setCookies] = useState("")
  return (
    <div className="space-y-2 text-sm">
      <p className="text-muted-foreground">TrackForge liest deine Shazam-Bibliothek über die Anmeldung bei shazam.com in einem Browser dieses Rechners.</p>
      <div className="flex flex-wrap gap-2">
        <Knopf holt={holt} onClick={() => onShazam(cookies)}>Meine Shazam-Bibliothek holen</Knopf>
      </div>
      <details>
        <summary className="cursor-pointer text-xs text-muted-foreground">Klappt das nicht? Cookies von shazam.com einfügen</summary>
        <textarea aria-label="Shazam-Cookies" value={cookies} onChange={(e) => setCookies(e.target.value)} rows={2}
          className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-xs" />
      </details>
    </div>
  )
}

function Wunschliste({ t, onListe }: { t: TrackForgeSteuerung; onListe: (l: WunschTrack[]) => void }) {
  const [liste, setListe] = useState<WunschTrack[] | null>(null)
  useEffect(() => {
    let aktiv = true
    void t.dienst.wunschliste().then((w) => { if (aktiv) { setListe(w.tracks); onListe(w.tracks) } })
    return () => { aktiv = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.dienst])
  if (!liste) return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> Lese die Wunschliste …</p>
  if (!liste.length) return <p className="text-sm text-muted-foreground">Die Wunschliste ist leer. Was Soulseek beim Laden nicht findet, landet hier.</p>
  const streichen = async (track: string) => {
    await t.dienst.wunschlisteEntfernen(track)
    const rest = liste.filter((w) => w.track !== track)
    setListe(rest)
    onListe(rest)
  }
  return (
    <div className="space-y-1 text-sm">
      <p className="text-muted-foreground">{liste.length} Tracks fehlen noch. Ein neuer Versuch lädt sie alle; einen streichst du hier.</p>
      <ul className="max-h-40 space-y-0.5 overflow-y-auto">
        {liste.map((w) => (
          <li key={w.track} className="flex items-center gap-2 text-xs">
            <span className="min-w-0 flex-1 truncate">{w.track}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{w.versuche}× versucht</span>
            <button type="button" aria-label={`${w.track} aus der Wunschliste streichen`} onClick={() => void streichen(w.track)} className="rounded p-0.5 hover:bg-muted"><X className="size-3" aria-hidden /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
