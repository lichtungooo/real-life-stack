// Die KI als Widget (DEFINITION 13.11, 13.12): ein Knopf unten rechts über
// Antons Erstellen-Knopf, ein Fenster rechts mit dem Chat aus dem KI-Modul.
// Die KI arbeitet mit dem Angebot des offenen Profils, sonst mit dem des
// offenen Moduls (`useParams().seg`), ohne Angebot wie das KI-Modul mit dem
// MCP-Server des Space.
//
// Steht ein Profil offen, dockt das Fenster darin an (`kiPlatz`): Ein Profil
// ist ein Dialog über dem Bildschirm, und was außerhalb liegt, nimmt keine
// Eingabe an. Das Fenster lebt darum in einem eigenen Element, das zwischen
// Seite und Profil wandert; so bleiben Verlauf und laufende Antwort erhalten.

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { useParams } from "react-router-dom"
import { Bot, X } from "lucide-react"
import { useCurrentGroup } from "@real-life-stack/toolkit"
import {
  kiAngeboteAbonnieren, kiArbeiten, kiMcpAdresse, kiPlatz, kiRufAbonnieren, kiWidgetBereitSetzen,
  type KiArbeit, type KiNachricht,
} from "@trustdonation/core"
import { useDiktat } from "./diktat"
import { kiDienst, kiZugang } from "./ki-abschnitt"
import { useKiAngebotFuer } from "./ki-angebot"
import { widgetSenden } from "./ki-widget-senden"

const KiChat = lazy(() => import("@trustdonation/ui/ki"))

const PROFIL_BEISPIELE = ["Bau mit mir das Profil unseres Projekts.", "Ich möchte mein eigenes Profil anlegen."]

interface Frage { text: string; antwort: (ja: boolean) => void }

const prozent = (a: KiArbeit) => (a.gesamt ? Math.min(100, Math.round((a.nr / a.gesamt) * 100)) : 0)

/** Der Stand einer langen Arbeit als schmaler Balken; ohne Gesamtzahl läuft er ohne Zahl. */
function ArbeitBalken({ arbeit }: { arbeit: KiArbeit }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-baseline gap-2 text-xs font-semibold text-primary">
        <span className="min-w-0 flex-1 truncate">{arbeit.text}</span>
        {arbeit.gesamt > 0 && <span className="tabular-nums">{arbeit.nr} von {arbeit.gesamt}</span>}
      </p>
      <div role="progressbar" aria-label={arbeit.text} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={arbeit.gesamt ? prozent(arbeit) : undefined}
        className="h-1.5 overflow-hidden rounded-full bg-primary/15">
        <div className={`h-full rounded-full bg-primary transition-all ${arbeit.gesamt ? "" : "w-1/3 animate-pulse"}`}
          style={arbeit.gesamt ? { width: `${prozent(arbeit)}%` } : undefined} />
      </div>
    </div>
  )
}

export default function KiWidget() {
  const { seg } = useParams()
  const profil = useKiAngebotFuer("profil")
  const modul = useKiAngebotFuer(seg)
  const angebot = profil ?? modul
  const platz = useSyncExternalStore(kiAngeboteAbonnieren, kiPlatz, () => null) as HTMLElement | null
  const arbeiten = useSyncExternalStore(kiAngeboteAbonnieren, kiArbeiten, kiArbeiten)
  const space = useCurrentGroup()
  const diktat = useDiktat()
  const zugang = kiZugang()
  const mcp = kiMcpAdresse((space?.data as { ki?: { mcp?: unknown } } | undefined)?.ki?.mcp)
  const [offen, setOffen] = useState(false)
  const [frage, setFrage] = useState<Frage | null>(null)
  // Das Gespräch nimmt das Angebot, das beim Senden galt.
  const angebotJetzt = useRef(angebot)
  angebotJetzt.current = angebot

  // Das Widget steht im Space: Profile zeigen „Mit KI ausfüllen“, und der Knopf dort öffnet es.
  useEffect(() => {
    kiWidgetBereitSetzen(true)
    const ab = kiRufAbonnieren(() => setOffen(true))
    return () => { ab(); kiWidgetBereitSetzen(false) }
  }, [])

  // Ein eigenes Element, das zwischen Seite und Profil wandert (siehe oben).
  const wurzel = useMemo(() => {
    const el = document.createElement("div")
    el.style.display = "contents"
    return el
  }, [])
  useLayoutEffect(() => {
    const ziel = platz ?? document.body
    ziel.appendChild(wurzel)
    // Öffnet sich ein Profil, verbirgt der Dialog alles daneben vor Screenreadern, auch dieses
    // Element; im Profil gehört es dazu.
    if (platz) wurzel.removeAttribute("aria-hidden")
  }, [platz, wurzel])
  useEffect(() => () => wurzel.remove(), [wurzel])

  const fragen = useCallback((text: string, signal: AbortSignal) => new Promise<boolean>((r) => {
    setOffen(true)
    setFrage({ text, antwort: (ja) => { setFrage(null); r(ja) } })
    // Anhalten, Zeitende oder Abbau: Die Frage verschwindet und gilt als nein.
    signal.addEventListener("abort", () => { setFrage(null); r(false) }, { once: true })
  }), [])
  const senden = useCallback((verlauf: KiNachricht[], signal: AbortSignal) =>
    widgetSenden(verlauf, signal, { dienst: kiDienst(), zugang: zugang ?? "", mcp, angebot: angebotJetzt.current, fragen }), [zugang, mcp, fragen])
  const oeffnen = useCallback((fragment: string) => { window.location.hash = fragment }, [])

  const hinweis = (
    <>
      {!zugang && (
        <p className="mb-2 rounded-2xl bg-amber-50/70 px-4 py-3 text-sm dark:bg-amber-950/40">
          Die KI läuft über ein persönliches Abo und braucht ein Zugangswort. Trag es im Space-Dialog unter „Mehr“ → „KI“ ein.
        </p>
      )}
      {frage && (
        <div role="alertdialog" aria-label="Die KI fragt" className="mb-2 rounded-2xl border border-primary/40 bg-primary/5 px-4 py-3 text-sm">
          <p className="mb-2">{frage.text}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => frage.antwort(true)} className="rounded-full bg-foreground px-3.5 py-1.5 text-background">Erlauben</button>
            <button type="button" onClick={() => frage.antwort(false)} className="rounded-full border px-3.5 py-1.5">Nein</button>
          </div>
        </div>
      )}
    </>
  )

  const laeuft = arbeiten[0]?.arbeit
  const angedockt = Boolean(platz)
  const datenSatz = profil
    ? "Die Angaben dieses Profils gehen an die KI. Was nur du siehst, bleibt bei dir."
    : angebot ? `Namen, Tags und Zahlen aus „${angebot.modul}“ gehen an die KI. Deine Dateien bleiben bei dir.` : null

  return createPortal(
    <>
      {!angedockt && (
        <button type="button" onClick={() => setOffen((o) => !o)} aria-label={offen ? "KI schließen" : "KI öffnen"} aria-expanded={offen} title="KI"
          style={{ right: "calc(1rem + var(--adaptive-panel-edge-right, 0px))" }}
          className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] z-30 flex h-13 w-13 items-center justify-center rounded-pill border border-border bg-card text-foreground shadow-lg md:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:h-12 md:w-12">
          <Bot className="h-[22px] w-[22px]" />
          {/* Läuft eine Arbeit, trägt der Knopf ihren Stand als Ring. */}
          {laeuft && !offen && (
            <svg aria-hidden viewBox="0 0 36 36" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary/20" />
              <circle cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                className={`text-primary ${laeuft.gesamt ? "" : "animate-pulse"}`}
                strokeDasharray={`${(laeuft.gesamt ? prozent(laeuft) : 30) * 1.037} 103.7`} />
            </svg>
          )}
          {frage && !offen && <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-rose-600 ring-2 ring-card" aria-label="Die KI wartet auf dich" />}
        </button>
      )}
      {/* Bleibt geschlossen im Baum: Der Verlauf und eine laufende Antwort bleiben bis zum Neuladen. */}
      <section aria-label="KI" hidden={!offen}
        className={angedockt
          // Im Profil: am Handy ein Blatt unter der Seite und ihrer Leiste, am Rechner eine Spalte rechts.
          ? "flex h-[55dvh] flex-none flex-col rounded-t-3xl border-t bg-background shadow-[0_-12px_40px_rgba(16,24,40,0.16)] md:h-full md:w-[440px] md:rounded-none md:border-l md:border-t-0 md:shadow-none"
          : "fixed inset-x-0 bottom-0 top-[var(--navbar-h,3.5rem)] z-40 flex flex-col bg-background shadow-2xl ring-1 ring-black/10 md:inset-x-auto md:bottom-4 md:right-4 md:top-[calc(var(--navbar-h,3.5rem)+1rem)] md:w-[440px] md:rounded-2xl dark:ring-white/10"}>
        <header className="flex items-center gap-2 border-b px-4 py-3">
          <Bot className="h-5 w-5 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">KI</p>
            <p className="truncate text-xs text-muted-foreground">Arbeitet mit: {angebot?.modul ?? "Profile bauen"}</p>
          </div>
          <button type="button" onClick={() => setOffen(false)} aria-label="Fenster schließen" className="rounded-lg p-1.5 hover:bg-muted"><X className="h-4 w-4" /></button>
        </header>
        {arbeiten.length > 0 && (
          <div className="space-y-2 border-b bg-primary/5 px-4 py-2.5">
            {arbeiten.map((a) => <ArbeitBalken key={a.modul} arbeit={a.arbeit} />)}
          </div>
        )}
        {datenSatz && <p className="border-b px-4 py-2 text-xs text-muted-foreground">{datenSatz}</p>}
        <div className="min-h-0 flex-1">
          <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-muted-foreground">Einen Moment …</div>}>
            <KiChat senden={senden} diktat={diktat} onEntwurf={oeffnen} gesperrt={!zugang} hinweis={hinweis}
              ueberschrift={profil ? "Was soll ich in diesem Profil schreiben?" : angebot ? `Was soll ich in „${angebot.modul}“ tun?` : "Was bauen wir?"}
              beispiele={angebot?.beispiele.length ? angebot.beispiele : PROFIL_BEISPIELE} />
          </Suspense>
        </div>
      </section>
    </>,
    wurzel,
  )
}
