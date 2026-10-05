/**
 * Die Musik-Werkstatt im Space (DEFINITION Teil 15): links der Ordnerbaum, rechts Bestand, Vorschau,
 * Lauf und Prüfung. Die Arbeit macht der Werkstatt-Dienst auf dem eigenen Rechner; die Musik
 * verlässt ihn nie. Fehlt der Dienst, steht die Fläche und sagt, wie man ihn startet.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import {
  AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Folder, FolderOpen, HardDrive, Loader2,
  Music, Pencil, Play, RefreshCw, Square, Trash2,
} from "lucide-react"
import {
  elternPfad, istErgebnisOrdner, type Bestand, type Ordner, type Pruefung, type Vorschau, type VorschauTrack,
  type Werkstatt,
} from "@musik/core"
import {
  allesSauber, bestandKacheln, LAUF_ANFANG, laufWeiter, lueckenZeilen, prozent, SCHRITT_TEXT, type LaufStand,
} from "./werkstatt-logik.js"

type Reiter = "bestand" | "vorschau" | "lauf" | "pruefung"
const REITER: { id: Reiter; label: string }[] = [
  { id: "bestand", label: "Bestand" },
  { id: "vorschau", label: "Vorschau" },
  { id: "lauf", label: "Lauf" },
  { id: "pruefung", label: "Prüfung" },
]

export type MusikWerkstattProps = {
  dienst: Werkstatt
  /** Die Adresse des Dienstes ändern (Einstellungen, 15.2); die App merkt sie sich je Rechner. */
  onAdresse?: (adresse: string) => void
}

export function MusikWerkstatt({ dienst, onAdresse }: MusikWerkstattProps) {
  const [verbindung, setVerbindung] = useState<"pruefe" | "bereit" | "fehlt">("pruefe")
  const [version, setVersion] = useState("")

  const pruefen = useCallback(async () => {
    setVerbindung("pruefe")
    try {
      const g = await dienst.gesundheit()
      setVersion(g.version)
      setVerbindung("bereit")
    } catch {
      setVerbindung("fehlt")
    }
  }, [dienst])

  useEffect(() => {
    void pruefen()
  }, [pruefen])

  if (verbindung === "pruefe") return <Mitte><Laedt text="Verbinde mit der Werkstatt …" /></Mitte>
  if (verbindung === "fehlt") return <WerkstattFehlt adresse={dienst.adresse} onNochmal={pruefen} onAdresse={onAdresse} />
  return <Arbeitsplatz dienst={dienst} version={version} onAdresse={onAdresse} />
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

function WerkstattFehlt({ adresse, onNochmal, onAdresse }: {
  adresse: string; onNochmal: () => void; onAdresse?: (a: string) => void
}) {
  return (
    <Mitte>
      <div className="max-w-md space-y-4 rounded-2xl border bg-card p-6 text-sm">
        <div className="flex items-center gap-2 text-base font-semibold">
          <Music className="size-5 text-primary" aria-hidden /> Die Musik-Werkstatt läuft auf deinem Rechner
        </div>
        <p className="text-muted-foreground">
          Deine Musik bleibt bei dir. Die Arbeit macht Track-Forge auf deinem Rechner, und diese Seite spricht
          mit ihm unter <code className="rounded bg-muted px-1">{adresse}</code>.
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Track-Forge einrichten (der Installer folgt; bis dahin aus dem Repo).</li>
          <li>Die Werkstatt starten: <code className="rounded bg-muted px-1">python forge.py --werkstatt</code></li>
        </ol>
        <button type="button" onClick={onNochmal}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-primary-foreground">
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

function Arbeitsplatz({ dienst, version, onAdresse }: { dienst: Werkstatt; version: string; onAdresse?: (a: string) => void }) {
  const [ort, setOrt] = useState("")
  const [einstellen, setEinstellen] = useState(false)
  const [auswahl, setAuswahl] = useState("")
  const [reiter, setReiter] = useState<Reiter>("bestand")
  const [mitUnterordnern, setMitUnterordnern] = useState(true)

  const waehlen = (pfad: string, neuerReiter: Reiter = "bestand") => {
    setAuswahl(pfad)
    setReiter(neuerReiter)
  }

  return (
    <div className="flex h-full min-h-[32rem] flex-col md:flex-row">
      <aside className="border-b md:w-80 md:shrink-0 md:border-b-0 md:border-r">
        <Ordnerbaum dienst={dienst} ort={ort} auswahl={auswahl}
          onOrt={setOrt} onWahl={(p) => waehlen(p)} />
        <div className="space-y-2 px-4 pb-3 text-xs text-muted-foreground">
          <p>
            Werkstatt {version} · deine Musik bleibt auf diesem Rechner
            {onAdresse && (
              <button type="button" onClick={() => setEinstellen((e) => !e)} className="ml-1 underline">Einstellungen</button>
            )}
          </p>
          {einstellen && onAdresse && <AdresseAendern adresse={dienst.adresse} onAdresse={onAdresse} />}
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        {!auswahl ? (
          <Mitte>
            <p className="text-sm text-muted-foreground">Wähle links einen Ordner mit deiner Musik.</p>
          </Mitte>
        ) : (
          <div className="flex h-full flex-col">
            <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">{auswahl.split(/[\\/]/).filter(Boolean).pop()}</h2>
                <p className="truncate text-xs text-muted-foreground">{auswahl}</p>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" checked={mitUnterordnern} onChange={(e) => setMitUnterordnern(e.target.checked)} />
                mit Unterordnern
              </label>
              <nav className="flex gap-1 rounded-lg bg-muted p-1" aria-label="Werkstatt">
                {REITER.map((r) => (
                  <button key={r.id} type="button" onClick={() => setReiter(r.id)} aria-current={reiter === r.id}
                    className={`rounded-md px-3 py-1 text-sm ${reiter === r.id ? "bg-background shadow-sm" : "text-muted-foreground"}`}>
                    {r.label}
                  </button>
                ))}
              </nav>
            </header>
            <div className="min-h-0 flex-1 overflow-auto p-4" key={`${auswahl}|${reiter}|${mitUnterordnern}`}>
              {reiter === "bestand" && <BestandAnsicht dienst={dienst} pfad={auswahl} rekursiv={mitUnterordnern}
                onReiter={setReiter} />}
              {reiter === "vorschau" && <VorschauAnsicht dienst={dienst} pfad={auswahl} rekursiv={mitUnterordnern} />}
              {reiter === "lauf" && <LaufAnsicht dienst={dienst} pfad={auswahl} rekursiv={mitUnterordnern}
                onFertig={(ziel) => { setOrt(elternPfad(ziel) || ort); waehlen(ziel, "pruefung") }} />}
              {reiter === "pruefung" && <PruefungAnsicht dienst={dienst} pfad={auswahl} />}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Ordnerbaum({ dienst, ort, auswahl, onOrt, onWahl }: {
  dienst: Werkstatt; ort: string; auswahl: string; onOrt: (p: string) => void; onWahl: (p: string) => void
}) {
  const [ordner, setOrdner] = useState<Ordner | null>(null)
  const [fehler, setFehler] = useState("")

  useEffect(() => {
    let aktiv = true
    setOrdner(null)
    setFehler("")
    dienst.ordner(ort).then((o) => aktiv && setOrdner(o)).catch((e) => aktiv && setFehler(String(e.message ?? e)))
    return () => { aktiv = false }
  }, [dienst, ort])

  const titel = ort ? ort.split(/[\\/]/).filter(Boolean).pop() : "Dieser Rechner"
  return (
    <div className="p-2">
      <div className="flex items-center gap-1 px-2 py-2">
        {ort && (
          <button type="button" onClick={() => onOrt(elternPfad(ort))} aria-label="Eine Ebene höher"
            className="rounded-md p-1 hover:bg-muted">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
        )}
        <span className="truncate text-sm font-semibold">{titel}</span>
      </div>
      {fehler && <p className="px-2 text-sm text-destructive">{fehler}</p>}
      {!ordner && !fehler && <div className="px-2"><Laedt text="Lese Ordner …" /></div>}
      <ul className="space-y-0.5">
        {ordner?.unterordner.map((u) => {
          const gewaehlt = u.pfad === auswahl
          const Symbol = !ort ? HardDrive : gewaehlt ? FolderOpen : Folder
          return (
            <li key={u.pfad} className={`flex items-center rounded-lg ${gewaehlt ? "bg-primary/10" : "hover:bg-muted"}`}>
              <button type="button" onClick={() => (ort ? onWahl(u.pfad) : onOrt(u.pfad))}
                className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm">
                <Symbol className={`size-4 shrink-0 ${istErgebnisOrdner(u.pfad) ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
                <span className="truncate">{u.name}</span>
                {u.tracks > 0 && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{u.tracks}</span>}
              </button>
              {u.hat_unterordner && (
                <button type="button" onClick={() => onOrt(u.pfad)} aria-label={`${u.name} öffnen`}
                  className="rounded-md p-1.5 hover:bg-muted">
                  <ChevronRight className="size-4" aria-hidden />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function BestandAnsicht({ dienst, pfad, rekursiv, onReiter }: {
  dienst: Werkstatt; pfad: string; rekursiv: boolean; onReiter: (r: Reiter) => void
}) {
  const [bestand, setBestand] = useState<Bestand | null>(null)
  const [fehler, setFehler] = useState("")
  useEffect(() => {
    dienst.bestand(pfad, rekursiv).then(setBestand).catch((e) => setFehler(String(e.message ?? e)))
  }, [dienst, pfad, rekursiv])

  if (fehler) return <p className="text-sm text-destructive">{fehler}</p>
  if (!bestand) return <Laedt text="Zähle die Tracks …" />
  const fertig = istErgebnisOrdner(pfad)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {bestandKacheln(bestand).map((k) => (
          <div key={k.schluessel} className={`rounded-xl border p-3 ${k.luecke ? "border-destructive/50 bg-destructive/5" : "bg-card"}`}>
            <div className="text-2xl font-semibold tabular-nums">{k.wert}</div>
            <div className="text-xs text-muted-foreground">{k.label}</div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {Object.entries(bestand.formate).map(([f, n]) => `${n} × ${f.toUpperCase()}`).join(" · ") || "keine Tracks"}
      </p>
      {fertig ? (
        <p className="text-sm">Das ist ein fertiger Ordner. Unter „Prüfung“ siehst du jede Datei.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onReiter("vorschau")} className="rounded-lg border px-3 py-2 text-sm hover:bg-muted">
            Vorschau ansehen
          </button>
          <button type="button" onClick={() => onReiter("lauf")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
            <Play className="size-4" aria-hidden /> Aufräumen in „{pfad.split(/[\\/]/).pop()} (432 Hz)“
          </button>
        </div>
      )}
      {!fertig && <OriginalLoeschen dienst={dienst} pfad={pfad} />}
    </div>
  )
}

function OriginalLoeschen({ dienst, pfad }: { dienst: Werkstatt; pfad: string }) {
  const [antwort, setAntwort] = useState<Record<string, unknown> | null>(null)
  const fragen = async (bestaetigt: boolean) => setAntwort(await dienst.aufraeumen(pfad, bestaetigt))
  return (
    <section className="space-y-2 border-t pt-4 text-sm">
      {!antwort && (
        <button type="button" onClick={() => fragen(false)} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <Trash2 className="size-4" aria-hidden /> Original löschen …
        </button>
      )}
      {antwort?.grund ? <p className="text-muted-foreground">{String(antwort.grund)}</p> : null}
      {antwort?.frage ? (
        <div className="flex flex-wrap items-center gap-2">
          <span>{String(antwort.frage)}</span>
          <button type="button" onClick={() => fragen(true)} className="rounded-lg bg-destructive px-3 py-1.5 text-white">
            Ja, in den Papierkorb
          </button>
          <button type="button" onClick={() => setAntwort(null)} className="rounded-lg border px-3 py-1.5">Nein</button>
        </div>
      ) : null}
      {antwort?.geloescht ? <p className="text-primary">Das Original liegt im Papierkorb.</p> : null}
    </section>
  )
}

function VorschauAnsicht({ dienst, pfad, rekursiv }: { dienst: Werkstatt; pfad: string; rekursiv: boolean }) {
  const [vorschau, setVorschau] = useState<Vorschau | null>(null)
  const [fehler, setFehler] = useState("")
  const [runde, setRunde] = useState(0)
  useEffect(() => {
    setVorschau(null)
    dienst.vorschau(pfad, rekursiv).then(setVorschau).catch((e) => setFehler(String(e.message ?? e)))
  }, [dienst, pfad, rekursiv, runde])

  if (fehler) return <p className="text-sm text-destructive">{fehler}</p>
  if (!vorschau) return <Laedt text="Lese die Namen und frage Beatport nach vertauschten …" />
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {vorschau.tracks.length} Tracks · Ziel <span className="text-foreground">{vorschau.ziel}</span> · es wird noch nichts geschrieben
      </p>
      <ul className="divide-y rounded-xl border">
        {vorschau.tracks.map((t) => <VorschauZeile key={t.alt + t.ordner} dienst={dienst} track={t}
          onKorrigiert={() => setRunde((r) => r + 1)} />)}
      </ul>
    </div>
  )
}

function VorschauZeile({ dienst, track, onKorrigiert }: { dienst: Werkstatt; track: VorschauTrack; onKorrigiert: () => void }) {
  const [bearbeiten, setBearbeiten] = useState(false)
  const [interpret, setInterpret] = useState(track.interpret)
  const [titel, setTitel] = useState(track.titel)
  const speichern = async () => {
    await dienst.korrektur(track.alt, interpret, titel)
    setBearbeiten(false)
    onKorrigiert()
  }
  return (
    <li className="space-y-1 px-3 py-2">
      <div className="truncate text-xs text-muted-foreground">{track.alt}</div>
      {bearbeiten ? (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Interpret" value={interpret} onChange={(e) => setInterpret(e.target.value)} className="min-w-40 flex-1 rounded-md border px-2 py-1 text-sm" />
          <span>-</span>
          <input aria-label="Titel" value={titel} onChange={(e) => setTitel(e.target.value)} className="min-w-40 flex-1 rounded-md border px-2 py-1 text-sm" />
          <button type="button" onClick={speichern} className="rounded-md bg-primary px-2 py-1 text-sm text-primary-foreground">Merken</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${track.doppel_von ? "text-muted-foreground line-through" : "font-medium"}`}>
            {track.ordner && track.ordner !== "." ? `${track.ordner} / ` : ""}{track.neu}
          </span>
          {track.album && <Marke>Album</Marke>}
          {track.doppel_von && <Marke title={`bessere Fassung: ${track.doppel_von}`}>Doppel</Marke>}
          {track.cover_schrott && <Marke>Logo-Cover</Marke>}
          <button type="button" onClick={() => setBearbeiten(true)} aria-label={`${track.alt} berichtigen`} className="rounded p-1 hover:bg-muted">
            <Pencil className="size-3.5" aria-hidden />
          </button>
        </div>
      )}
    </li>
  )
}

function Marke({ children, title }: { children: ReactNode; title?: string }) {
  return <span title={title} className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{children}</span>
}

function LaufAnsicht({ dienst, pfad, rekursiv, onFertig }: {
  dienst: Werkstatt; pfad: string; rekursiv: boolean; onFertig: (ziel: string) => void
}) {
  const [stand, setStand] = useState<LaufStand>(LAUF_ANFANG)
  const [laeuft, setLaeuft] = useState(false)
  const [ziel, setZiel] = useState("")
  const abbruch = useRef<AbortController | null>(null)

  const starten = async () => {
    abbruch.current = new AbortController()
    setLaeuft(true)
    setStand(LAUF_ANFANG)
    try {
      for await (const m of dienst.lauf(pfad, rekursiv, abbruch.current.signal)) {
        setStand((s) => laufWeiter(s, m))
        if (m.art === "ergebnis") setZiel(m.ergebnis.ziel)
      }
    } catch (e) {
      setStand((s) => ({ ...s, fehler: String((e as Error).message ?? e), fertig: true }))
    } finally {
      setLaeuft(false)
    }
  }

  if (istErgebnisOrdner(pfad)) return <p className="text-sm">Das ist schon ein fertiger Ordner. Unter „Prüfung“ siehst du jede Datei.</p>
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Klarnamen, 432 Hz, saubere Tags, Cover, Stil und Jahr, nach den Regeln von Track-Forge.
        Alles landet in „{pfad.split(/[\\/]/).pop()} (432 Hz)“ daneben. Das Original bleibt unberührt.
      </p>
      {!laeuft && !stand.fertig && (
        <button type="button" onClick={starten} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-primary-foreground">
          <Play className="size-4" aria-hidden /> Aufräumen starten
        </button>
      )}
      {(laeuft || stand.fertig) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>{SCHRITT_TEXT[stand.schritt] ?? (stand.schritt || "Beginne …")}</span>
            <span className="tabular-nums text-muted-foreground">{stand.nr}/{stand.gesamt} · {prozent(stand)} %</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={prozent(stand)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-primary transition-all" style={{ width: `${prozent(stand)}%` }} />
          </div>
          <pre className="max-h-72 overflow-auto rounded-xl bg-muted/50 p-3 text-xs leading-relaxed">{stand.zeilen.slice(-60).join("\n")}</pre>
          {laeuft && (
            <button type="button" onClick={() => abbruch.current?.abort()} className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Square className="size-3.5" aria-hidden /> Anhalten
            </button>
          )}
        </div>
      )}
      {stand.fehler && (
        <p className="flex items-center gap-2 text-sm text-destructive"><AlertTriangle className="size-4" aria-hidden /> {stand.fehler}</p>
      )}
      {stand.fertig && !stand.fehler && ziel && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="flex items-center gap-2 text-primary"><CheckCircle2 className="size-4" aria-hidden /> Fertig.</span>
          <button type="button" onClick={() => onFertig(ziel)} className="rounded-lg border px-3 py-1.5 hover:bg-muted">Prüfung ansehen</button>
        </div>
      )}
    </div>
  )
}

function PruefungAnsicht({ dienst, pfad }: { dienst: Werkstatt; pfad: string }) {
  const [pruefung, setPruefung] = useState<Pruefung | null>(null)
  const [fehler, setFehler] = useState("")
  useEffect(() => {
    dienst.pruefung(pfad).then(setPruefung).catch((e) => setFehler(String(e.message ?? e)))
  }, [dienst, pfad])

  if (fehler) return <p className="text-sm text-destructive">{fehler}</p>
  if (!pruefung) return <Laedt text="Lese jede Datei aus …" />
  const luecken = lueckenZeilen(pruefung).filter((l) => l.dateien.length)
  return (
    <div className="space-y-4">
      {allesSauber(pruefung) ? (
        <p className="flex items-center gap-2 text-sm text-primary">
          <CheckCircle2 className="size-4" aria-hidden /> Alle {pruefung.tracks.length} Tracks haben Jahr, Stil und Cover.
        </p>
      ) : (
        <ul className="space-y-1 text-sm">
          {luecken.map((l) => (
            <li key={l.schluessel} className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-4" aria-hidden /> {l.dateien.length} {l.text}
            </li>
          ))}
        </ul>
      )}
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="px-3 py-2">Track</th><th className="px-3 py-2">Jahr</th><th className="px-3 py-2">Stil</th><th className="px-3 py-2">Cover</th></tr>
          </thead>
          <tbody className="divide-y">
            {pruefung.tracks.map((t) => (
              <tr key={t.datei}>
                <td className="max-w-80 truncate px-3 py-1.5">{t.datei}</td>
                <td className={`px-3 py-1.5 tabular-nums ${t.jahr ? "" : "text-destructive"}`}>{t.jahr || "fehlt"}</td>
                <td className={`px-3 py-1.5 ${t.stil ? "" : "text-destructive"}`}>{t.stil || "fehlt"}</td>
                <td className={`px-3 py-1.5 tabular-nums ${t.cover_px ? "" : "text-destructive"}`}>{t.cover_px ? `${t.cover_px} px` : "fehlt"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
