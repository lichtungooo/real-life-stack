/**
 * TrackForge, die Quellen (DEFINITION 15.8, Fläche nach 15.2 dritte Fassung): Liste, Mix, Shazam,
 * Wunschliste. Oben eine schmale Eingabeleiste, darunter dieselbe Tabelle wie beim Ordner (die
 * einzige Scrollfläche), unten der eine Knopf: laden über Soulseek, dann nach demselben Rezept.
 */
import { useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Circle, ClipboardPaste, FileUp, FolderOpen, Loader2, Play, Square, X, XCircle } from "lucide-react"
import type { LadenErgebnis, StromMeldung, TrackListe } from "@musik/core"
import { Hauptknopf, Knopf, Laedt, Mitte } from "./teile.js"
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

export function QuellenFlaeche({ t, quelle, onEinstellungen }: { t: TrackForgeSteuerung; quelle: Exclude<Quelle, "ordner">; onEinstellungen: () => void }) {
  const [tracks, setTracks] = useState<string[]>([])
  const [versuche, setVersuche] = useState<Record<string, number>>({})
  const [name, setName] = useState("")
  const [grund, setGrund] = useState("")
  const [holt, setHolt] = useState(false)
  const [phase, setPhase] = useState<"bereit" | "laedt" | "fertig">("bereit")
  const [schritt, setSchritt] = useState({ schritt: "", nr: 0, gesamt: 0 })
  const [zustand, setZustand] = useState<Record<string, Zustand>>({})
  const [ergebnis, setErgebnis] = useState<LadenErgebnis | null>(null)
  const [abbruch, setAbbruch] = useState<AbortController | null>(null)
  const [liest, setLiest] = useState(quelle === "wunsch")
  const soulseek = Boolean(t.s.zustand?.soulseek)
  const vorgabe = { liste: `Liste ${heute()}`, mix: `Mix ${heute()}`, shazam: `Shazam ${heute()}`, wunsch: `Wunschliste ${heute()}` }[quelle]

  const uebernehmen = (l: TrackListe, mitGrund = true) => {
    setTracks(l.tracks)
    setName(l.name?.trim() || vorgabe)
    setGrund(l.grund ?? (l.tracks.length || !mitGrund ? "" : "Keine Tracks gefunden."))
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

  useEffect(() => {
    if (quelle !== "wunsch") return
    let aktiv = true
    // Bis die Antwort da ist, steht „Lese die Wunschliste“, nie ein falsches „leer“ (Kimi, 06.10.2026).
    setLiest(true)
    t.dienst.wunschliste().then((w) => {
      if (!aktiv) return
      setVersuche(Object.fromEntries(w.tracks.map((x) => [x.track, x.versuche])))
      uebernehmen({ tracks: w.tracks.map((x) => x.track) }, false)
    }).catch((e) => { if (aktiv) setGrund(`Die Wunschliste ließ sich nicht lesen: ${String((e as Error).message ?? e)}`) })
      .finally(() => { if (aktiv) setLiest(false) })
    return () => { aktiv = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quelle, t.dienst])

  const streichen = async (track: string) => {
    if (quelle === "wunsch") await t.dienst.wunschlisteEntfernen(track)
    setTracks((l) => l.filter((y) => y !== track))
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

  const prozent = schritt.gesamt ? Math.round((schritt.nr / schritt.gesamt) * 100) : 0
  const ziel = `${name || vorgabe} ${t.s.rezept.hz432 === false ? "(Klartext)" : "(432 Hz)"}`

  return (
    <>
      <div className="flex flex-none flex-wrap items-center gap-2 border-b bg-background px-4 py-2.5">
        {quelle === "liste" && <ListeHolen holt={holt} onListe={(text, datei) => holen(async () => uebernehmen(await t.dienst.liste(text, datei)))} />}
        {quelle === "mix" && <MixHolen holt={holt} schritt={holt ? schritt : null} onMix={(url, klang) => holen(() => strom(t.dienst.mix(url, klang), (l) => uebernehmen(l)))} />}
        {quelle === "shazam" && <ShazamHolen holt={holt} onShazam={(cookies) => holen(async () => uebernehmen(await t.dienst.shazam(cookies)))} />}
        {quelle === "wunsch" && liest && <Laedt text="Lese die Wunschliste …" />}
        {quelle === "wunsch" && !liest && <p className="text-sm text-muted-foreground">{tracks.length ? `${tracks.length} Tracks fehlen noch. Ein neuer Versuch lädt sie alle.` : "Die Wunschliste ist leer. Was Soulseek beim Laden nicht findet, landet hier."}</p>}
        {tracks.length > 0 && (
          <label className="ml-auto flex min-w-[16rem] flex-1 items-center gap-2 text-sm sm:max-w-md">
            <span className="shrink-0 text-muted-foreground">Name</span>
            <input aria-label="Name des Ordners" value={name} onChange={(e) => setName(e.target.value)} placeholder={vorgabe}
              disabled={phase === "laedt"} className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2" />
          </label>
        )}
      </div>
      {grund && <p role="alert" className="flex flex-none items-center gap-2 border-b bg-destructive/5 px-4 py-2 text-sm text-destructive"><AlertTriangle className="size-4 shrink-0" aria-hidden /> {grund}</p>}

      <div className="min-h-0 flex-1 overflow-y-auto bg-background">
        {tracks.length === 0 && liest ? null : tracks.length === 0 ? (
          <Mitte><p className="max-w-sm text-center text-sm text-muted-foreground">{LEER[quelle]}</p></Mitte>
        ) : (
          <ul aria-label="Tracks zum Laden" className="divide-y">
            {tracks.map((x) => (
              <li key={x} className="flex h-10 items-center gap-3 px-4 text-sm">
                <Zeichen z={zustand[x] ?? "wartet"} laeuft={phase === "laedt"} />
                <span className="min-w-0 flex-1 truncate font-medium">{x}</span>
                {versuche[x] ? <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{versuche[x]}× versucht</span> : null}
                {phase === "bereit" && (
                  <button type="button" aria-label={quelle === "wunsch" ? `${x} aus der Wunschliste streichen` : `${x} streichen`} onClick={() => void streichen(x)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted"><X className="size-3.5" aria-hidden /></button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {tracks.length > 0 && (
        <footer className="flex flex-none flex-wrap items-center gap-3 border-t bg-background px-4 py-3">
          <p className="min-w-0 flex-1 text-sm">
            <strong>{tracks.length} Tracks</strong>
            <span className="text-muted-foreground"> → {ziel}</span>
            {ergebnis && <span className="text-muted-foreground"> · {ergebnis.geladen} geladen{ergebnis.fehlt?.length ? ` · ${ergebnis.fehlt.length} in die Wunschliste` : ""}</span>}
          </p>
          {!soulseek && phase !== "laedt" && (
            <button type="button" onClick={onEinstellungen} className="inline-flex items-center gap-2 text-sm text-destructive underline underline-offset-2">
              <span className="size-2 rounded-full bg-red-500" aria-hidden /> Soulseek-Zugang eintragen
            </button>
          )}
          {phase === "laedt" ? (
            <div className="flex w-full items-center gap-3 sm:w-auto sm:min-w-[26rem]">
              <span className="shrink-0 text-xs text-muted-foreground">{SCHRITT[schritt.schritt] ?? schritt.schritt}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prozent} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt">
                <div className="h-full bg-primary transition-all" style={{ width: `${prozent}%` }} />
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">{schritt.nr}/{schritt.gesamt}</span>
              <Knopf onClick={() => abbruch?.abort()}><Square className="size-3.5" aria-hidden /> Anhalten</Knopf>
            </div>
          ) : ergebnis?.lauf?.ziel ? (
            <Hauptknopf onClick={() => { t.setQuelle("ordner"); void t.oeffnen(ergebnis.lauf!.ziel) }}><FolderOpen className="size-4" aria-hidden /> Ergebnis öffnen</Hauptknopf>
          ) : (
            <Hauptknopf onClick={() => void ladenUndSchreiben()} disabled={!soulseek}><Play className="size-4" aria-hidden /> {tracks.length} Tracks laden und schreiben</Hauptknopf>
          )}
        </footer>
      )}
    </>
  )
}

const LEER: Record<Exclude<Quelle, "ordner">, string> = {
  liste: "Kopiere eine Trackliste hinein oder wähle eine Datei (TXT, CSV, M3U). Je Zeile ein Track „Interpret - Titel“.",
  mix: "Setze oben den Link zu einem Mix ein. TrackForge holt die Trackliste aus Kapiteln, Beschreibung und Kommentaren.",
  shazam: "Hol deine Shazam-Bibliothek. TrackForge liest sie über deine Anmeldung bei shazam.com in einem Browser dieses Rechners.",
  wunsch: "Was Soulseek beim Laden nicht findet, landet hier und lässt sich später noch einmal versuchen.",
}

function Zeichen({ z, laeuft }: { z: Zustand; laeuft: boolean }) {
  if (z === "geladen") return <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-label="geladen" />
  if (z === "fehlt") return <XCircle className="size-4 shrink-0 text-destructive" aria-label="nicht gefunden" />
  return laeuft ? <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="wartet" /> : <Circle className="size-4 shrink-0 text-muted-foreground/50" aria-label="wartet" />
}

function ListeHolen({ holt, onListe }: { holt: boolean; onListe: (text: string, datei: string) => void }) {
  const [offen, setOffen] = useState(false)
  const [text, setText] = useState("")
  const datei = (f: File | undefined) => { if (f) void f.text().then((x) => onListe(x, f.name)) }
  return (
    <div className="relative flex flex-wrap items-center gap-2">
      <Knopf onClick={() => setOffen((o) => !o)} aria-expanded={offen}><ClipboardPaste className="size-4" aria-hidden /> Liste einfügen</Knopf>
      <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm hover:bg-muted">
        <FileUp className="size-4" aria-hidden /> Datei wählen
        <input type="file" accept=".txt,.csv,.m3u,.m3u8,text/plain,text/csv" className="sr-only" aria-label="Listendatei" onChange={(e) => datei(e.target.files?.[0])} />
      </label>
      {offen && (
        <div className="absolute left-0 top-full z-30 mt-2 w-[min(32rem,calc(100vw-2rem))] space-y-2 rounded-xl border bg-popover p-3 shadow-xl">
          <textarea aria-label="Trackliste" value={text} onChange={(e) => setText(e.target.value)} rows={8} autoFocus
            placeholder={"Je Zeile ein Track, etwa:\nMoby - Porcelain\nAir - La Femme D'Argent"} className="w-full rounded-lg border bg-background px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Knopf onClick={() => setOffen(false)}>Abbrechen</Knopf>
            <Knopf laedt={holt} disabled={!text.trim()} onClick={() => { onListe(text, ""); setOffen(false) }}>Liste lesen</Knopf>
          </div>
        </div>
      )}
    </div>
  )
}

function MixHolen({ holt, onMix, schritt }: { holt: boolean; onMix: (url: string, klang: boolean) => void; schritt: { schritt: string; nr: number } | null }) {
  const [url, setUrl] = useState("")
  const [klang, setKlang] = useState(false)
  return (
    <form className="flex min-w-0 flex-1 flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (url.trim()) onMix(url.trim(), klang) }}>
      <input aria-label="Link zum Mix" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… YouTube, SoundCloud, Mixcloud"
        className="h-9 min-w-[16rem] flex-1 rounded-lg border bg-background px-3 text-sm" />
      <label className="flex items-center gap-2 text-sm text-muted-foreground" title="Shazam hört in den Mix hinein. Dauert Minuten.">
        <input type="checkbox" checked={klang} onChange={(e) => setKlang(e.target.checked)} /> am Klang erkennen
      </label>
      <Knopf type="submit" laedt={holt} disabled={!url.trim()}>Trackliste holen</Knopf>
      {schritt?.schritt === "klang" && <span className="text-xs tabular-nums text-muted-foreground">Shazam hört hinein … {schritt.nr} %</span>}
    </form>
  )
}

function ShazamHolen({ holt, onShazam }: { holt: boolean; onShazam: (cookies: string) => void }) {
  const [cookies, setCookies] = useState("")
  const [offen, setOffen] = useState(false)
  return (
    <div className="relative flex flex-wrap items-center gap-2">
      <Knopf laedt={holt} onClick={() => onShazam(cookies)}>Meine Shazam-Bibliothek holen</Knopf>
      <button type="button" onClick={() => setOffen((o) => !o)} className="text-xs text-muted-foreground underline underline-offset-2">Klappt nicht? Cookies einfügen</button>
      {offen && (
        <div className="absolute left-0 top-full z-30 mt-2 w-[min(28rem,calc(100vw-2rem))] rounded-xl border bg-popover p-3 shadow-xl">
          <textarea aria-label="Shazam-Cookies" value={cookies} onChange={(e) => setCookies(e.target.value)} rows={3} className="w-full rounded-lg border bg-background px-3 py-2 text-xs" />
        </div>
      )}
    </div>
  )
}
