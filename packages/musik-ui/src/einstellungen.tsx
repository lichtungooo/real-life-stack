/**
 * TrackForge, die Einstellungen als Schublade hinter dem Zahnrad (DEFINITION 15.2, dritte Fassung):
 * Dienst, Werkzeuge, Discogs, Soulseek, Musikordner, Korrekturliste. Selten gebraucht, darum nicht
 * dauerhaft auf dem Schirm; was fehlt, zeigt ein roter Punkt am Zahnrad.
 */
import { useEffect, useState, type ReactNode } from "react"
import { X } from "lucide-react"
import type { Zustand } from "@musik/core"
import { Knopf, Punkt } from "./teile.js"
import type { TrackForgeSteuerung } from "./use-trackforge.js"

/** Fehlt etwas, das die Arbeit braucht? Dann trägt das Zahnrad einen roten Punkt. */
export function fehltEtwas(z: Zustand | null, mitSoulseek: boolean): boolean {
  if (!z) return false
  return !z.discogs || !z.ffmpeg || (mitSoulseek && !z.soulseek)
}

export function AdresseAendern({ adresse, onAdresse }: { adresse: string; onAdresse: (a: string) => void }) {
  const [neu, setNeu] = useState(adresse)
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (neu.trim()) onAdresse(neu.trim()) }}>
      <input aria-label="Adresse der Werkstatt" value={neu} onChange={(e) => setNeu(e.target.value)}
        className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm" />
      <Knopf type="submit">Übernehmen</Knopf>
    </form>
  )
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5 border-b px-5 py-4 last:border-b-0">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titel}</h3>
      {children}
    </section>
  )
}

export function Schublade({ t, offen, onZu, adresse, onAdresse }: {
  t: TrackForgeSteuerung; offen: boolean; onZu: () => void; adresse: string; onAdresse?: (a: string) => void
}) {
  const z = t.s.zustand
  const [aendern, setAendern] = useState<"" | "discogs" | "liste" | "musik">("")
  const [wert, setWert] = useState("")
  const [laedtWerkzeuge, setLaedtWerkzeuge] = useState(false)
  const [meldung, setMeldung] = useState("")
  useEffect(() => {
    if (!offen) return
    const zu = (e: KeyboardEvent) => { if (e.key === "Escape") onZu() }
    window.addEventListener("keydown", zu)
    return () => window.removeEventListener("keydown", zu)
  }, [offen, onZu])
  if (!offen || !z) return null

  const speichern = async () => {
    if (aendern === "discogs") await t.einstellen({ discogs_schluessel: wert })
    if (aendern === "liste") await t.einstellen({ korrekturliste: wert })
    if (aendern === "musik") await t.einstellen({ musikordner: wert })
    setAendern("")
  }
  const feld = (label: string, art = "text") => (
    <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); void speichern() }}>
      <input aria-label={label} value={wert} onChange={(e) => setWert(e.target.value)} autoFocus type={art}
        className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm" />
      <Knopf type="submit">Merken</Knopf>
    </form>
  )
  const link = (onClick: () => void, text: string) =>
    <button type="button" onClick={onClick} className="ml-1.5 text-xs text-primary underline underline-offset-2">{text}</button>
  const werkzeuge = z.werkzeuge ?? { ffmpeg: z.ffmpeg }
  const nachladen = async () => {
    setLaedtWerkzeuge(true)
    setMeldung("")
    try {
      for await (const m of t.dienst.werkzeugeLaden()) {
        if (m.art === "fortschritt") setMeldung(`Lade ${m.datei} …`)
        else if (m.art === "ergebnis") setMeldung(Object.keys(m.ergebnis.fehler ?? {}).length ? `Nicht geladen: ${Object.entries(m.ergebnis.fehler).map(([k, v]) => `${k} (${v})`).join(", ")}` : "Alle Werkzeuge bereit.")
        else setMeldung(m.text)
      }
      await t.einstellen({})
    } catch (e) {
      setMeldung(`Das Nachladen ging nicht: ${String((e as Error).message ?? e)}`)
    } finally {
      setLaedtWerkzeuge(false)
    }
  }

  return (
    <>
      <button type="button" aria-label="Einstellungen schließen" onClick={onZu} className="fixed inset-0 z-40 bg-black/20" />
      <aside aria-label="Werkstatt-Einstellungen" className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[400px] flex-col bg-background shadow-2xl">
        <header className="flex h-14 flex-none items-center justify-between border-b px-5">
          <h2 className="text-base font-semibold">Werkstatt</h2>
          <button type="button" onClick={onZu} aria-label="Schließen" className="rounded-lg p-2 hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto text-sm">
          <Abschnitt titel="Dienst">
            <p>TrackForge Werkstatt {z.version} unter <span className="break-all text-muted-foreground">{adresse}</span></p>
            {onAdresse && <AdresseAendern adresse={adresse} onAdresse={onAdresse} />}
          </Abschnitt>
          <Abschnitt titel="Werkzeuge">
            <ul className="space-y-1.5">
              <Punkt an={Boolean(werkzeuge.ffmpeg)}>ffmpeg {werkzeuge.ffmpeg ? "bereit" : "fehlt"} <span className="text-muted-foreground">· für 432 Hz</span></Punkt>
              {"sldl" in werkzeuge && <Punkt an={Boolean(werkzeuge.sldl)}>Soulseek-Programm {werkzeuge.sldl ? "bereit" : "fehlt"} <span className="text-muted-foreground">· für Listen</span></Punkt>}
              {"yt_dlp" in werkzeuge && <Punkt an={Boolean(werkzeuge.yt_dlp)}>yt-dlp {werkzeuge.yt_dlp ? "bereit" : "fehlt"} <span className="text-muted-foreground">· für Mixe</span></Punkt>}
              <Punkt an={z.bpm_messung}>BPM-Messung {z.bpm_messung ? "bereit" : "nicht dabei"}</Punkt>
            </ul>
            {Object.values(werkzeuge).some((x) => !x) && (
              <Knopf laedt={laedtWerkzeuge} onClick={() => void nachladen()}>Fehlende Werkzeuge nachladen</Knopf>
            )}
            {meldung && <p role="status" className="text-xs text-muted-foreground">{meldung}</p>}
          </Abschnitt>
          <Abschnitt titel="Zugänge">
            <ul className="space-y-2">
              <Punkt an={z.discogs}>
                Discogs-Schlüssel {z.discogs ? "hinterlegt" : "fehlt"}
                {link(() => { setAendern("discogs"); setWert("") }, z.discogs ? "neu setzen" : "eintragen")}
                {aendern === "discogs" && feld("Discogs-Schlüssel", "password")}
              </Punkt>
              <Punkt an={z.soulseek}>
                Soulseek {z.soulseek ? "eingerichtet" : "nicht eingerichtet"} <span className="text-muted-foreground">· nur für Listen</span>
                <SoulseekForm t={t} />
              </Punkt>
            </ul>
          </Abschnitt>
          <Abschnitt titel="Ordner">
            <ul className="space-y-2">
              <Punkt an>
                Musikordner <span className="break-all text-muted-foreground">{z.musikordner}</span>
                {link(() => { setAendern("musik"); setWert(z.musikordner) }, "ändern")}
                {aendern === "musik" && feld("Musikordner")}
              </Punkt>
              <Punkt an>
                Korrekturliste <span className="break-all text-muted-foreground">{z.korrekturliste}</span>
                {link(() => { setAendern("liste"); setWert(z.korrekturliste) }, "ändern")}
                {aendern === "liste" && feld("Korrekturliste")}
              </Punkt>
            </ul>
          </Abschnitt>
        </div>
      </aside>
    </>
  )
}

/** Soulseek-Zugang und Suche; das Passwort geht hinein und kommt nie zurück. */
function SoulseekForm({ t }: { t: TrackForgeSteuerung }) {
  const [offen, setOffen] = useState(false)
  const [werte, setWerte] = useState<Record<string, string>>({ benutzer: "", passwort: "", min_bitrate: "", pref_format: "", concurrent_downloads: "" })
  useEffect(() => {
    if (!offen) return
    void t.dienst.soulseek().then((s) => setWerte((w) => ({
      ...w, benutzer: s.benutzer, min_bitrate: String(s.suche.min_bitrate ?? ""), pref_format: String(s.suche.pref_format ?? ""),
      concurrent_downloads: String(s.suche.concurrent_downloads ?? ""),
    })))
  }, [offen, t.dienst])
  if (!offen) return <button type="button" onClick={() => setOffen(true)} className="ml-1.5 text-xs text-primary underline underline-offset-2">{t.s.zustand?.soulseek ? "ändern" : "einrichten"}</button>
  const feld = (k: string, label: string, art = "text") => (
    <label className="grid grid-cols-[7rem_1fr] items-center gap-2 text-xs">
      <span>{label}</span>
      <input aria-label={`Soulseek ${label}`} type={art} value={werte[k]} onChange={(e) => setWerte((w) => ({ ...w, [k]: e.target.value }))}
        className="h-8 min-w-0 rounded-md border bg-background px-2 text-sm" />
    </label>
  )
  const speichern = async () => {
    const aus: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(werte)) if (v.trim()) aus[k] = v.trim()
    await t.soulseekSetzen(aus)
    setOffen(false)
  }
  return (
    <form className="mt-2 space-y-1.5" onSubmit={(e) => { e.preventDefault(); void speichern() }}>
      {feld("benutzer", "Benutzer")}
      {feld("passwort", "Passwort", "password")}
      {feld("min_bitrate", "Mind. kbit/s")}
      {feld("pref_format", "Formate")}
      {feld("concurrent_downloads", "Gleichzeitig")}
      <Knopf type="submit">Merken</Knopf>
    </form>
  )
}
