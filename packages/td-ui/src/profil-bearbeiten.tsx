// Profile bearbeiten (DEFINITION Teil 8): der Abschnitts-Editor für
// Project Profile und Stiftungsprofil.
//
// Timo am 02.10.2026: Knopf „Profil bearbeiten“ in der ganzen Ansicht, je
// Abschnitt ein Stift, das Formular öffnet an Ort und Stelle mit sofortiger
// Vorschau, gespeichert wird je Abschnitt.
//
// Das Formular baut sich aus der Feldliste in td-core (`EingabeFeld`); hier
// steht keine eigene Liste. Die Vorschau ist die Seite selbst: Sie zeigt
// während der Arbeit die Arbeitskopie statt der gespeicherten Daten.
// Gespeichert wird über `abschnittSpeichern`, immer mit den ganzen Daten.

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import { ArrowDown, ArrowUp, Check, Loader2, MapPin, Pencil, Plus, Search, Sparkles, Trash2, X } from "lucide-react"
import { nominatimGeocode, type GeocodeResult } from "@real-life-stack/toolkit"
import {
  abschnittSpeichern,
  arbeitskopie,
  feldHinweise,
  felderIm,
  ortAus,
  kiAngebotSetzen,
  kiAngeboteAbonnieren,
  kiPlatz,
  kiPlatzSetzen,
  kiProfilLesen,
  kiProfilVorschlag,
  kiRufen,
  kiWidgetBereit,
  vorschlagSpeichern,
  vorschlagAuflegen,
  vorschlagIds,
  PROFIL_ENTWURF_REGELN,
  type EingabeFeld,
  type EingabeTeil,
  type KiModulAngebot,
  type KiVorschlagTeile,
  type SichtbarkeitLesen,
} from "@trustdonation/core"

type Roh = Record<string, unknown>

/** Was die App einer Komponente zum Bearbeiten gibt. Ohne Recht gibt sie nichts. */
export interface ProfilBearbeitung {
  /** Die gespeicherten Daten des Eintrags, aktuell. */
  daten: Roh
  /** Die Felder am Eintrag selbst, etwa `{ tags }`. */
  eintrag?: Roh
  /** Schreibt `{ data, ...eintrag }` mit `updateItem`. */
  speichern: (aenderung: Roh) => Promise<unknown>
}

/** Was ein Profil der KI über seine Angaben sagt (DEFINITION 13.12, Regel 4). */
export interface ProfilKi {
  sichtbarkeit?: SichtbarkeitLesen
  /** Angaben, die nie öffentlich werden, etwa das Telefon. */
  nieOeffentlich?: readonly string[]
}

/**
 * Was die KI vorgeschlagen hat und noch nicht gespeichert ist: nur ihre
 * Werte und Stufen, gelegt über das zuletzt Gespeicherte (nie eine ganze
 * Momentaufnahme; sonst schrieb ein Abschnitt alte Werte zurück).
 */
type Vorschlag = KiVorschlagTeile

interface KiImProfil {
  angebot: KiModulAngebot
  vorschlag: { felder: string[]; namen: string[] } | null
  /** Ist ein Abschnitt vorgeschlagen? Dann trägt er die Marke. */
  vorgeschlagen: (abschnitt: string) => boolean
  speichern: () => void
  verwerfen: () => void
  /** Wurde einmal geschlossen, solange ein Vorschlag offen ist? */
  warnung: boolean
}

interface Bearbeiten {
  ki: KiImProfil
  /** Steht die Seite im Bearbeiten-Modus? */
  an: boolean
  /** Der Abschnitt, dessen Formular offen ist. */
  offen: string | null
  oeffnen: (abschnitt: string) => void
  felder: readonly EingabeFeld[]
  arbeit: Roh
  setzen: (id: string, wert: unknown) => void
  abbrechen: () => void
  sichern: () => void
  laeuft: boolean
  fehler: string | null
}

const Kontext = createContext<Bearbeiten | null>(null)

/**
 * Der Zustand des Bearbeitens für eine Seite. `vorschau` sind die Daten,
 * die die Seite zeigen soll: die Arbeitskopie, solange ein Abschnitt offen
 * ist, danach das Gespeicherte, bis die App es zurückmeldet.
 */
export function useProfilBearbeiten(felder: readonly EingabeFeld[], b: ProfilBearbeitung | undefined, ki: ProfilKi = {}) {
  const [an, setAn] = useState(false)
  const [offen, setOffen] = useState<string | null>(null)
  const [arbeit, setArbeit] = useState<Roh>({})
  // Das zuletzt Gespeicherte roh, Daten und Eintrag getrennt: In die Basis
  // des nächsten Speicherns gehört nur `data`, nie die für die Vorschau
  // eingemischten Felder am Eintrag (Kimi, 03.10.2026: sonst landete `tags`
  // nach schnellem Zweitspeichern in `data`).
  const [zuletzt, setZuletzt] = useState<{ data: Roh; eintrag: Roh | undefined } | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  // Speichern läuft nacheinander, und jedes Speichern geht vom zuletzt
  // Gespeicherten aus, auch wenn ein anderes noch unterwegs ist (Kimi,
  // 04.10.2026: sonst gewann bei langsamem Netz der letzte Aufruf und die
  // andere Änderung war weg; jeder Connector ersetzt `data` ganz). Darum
  // stehen der jüngste Stand und die App-Daten in Refs, nicht im Abschluss.
  const zuletztRef = useRef<{ data: Roh; eintrag: Roh | undefined } | null>(null)
  const bRef = useRef(b)
  bRef.current = b
  const kette = useRef<Promise<unknown>>(Promise.resolve())
  const einreihen = (schritt: () => Promise<void>) => {
    const lauf = kette.current.catch(() => undefined).then(schritt)
    kette.current = lauf
    return lauf
  }
  const gespeichertSetzen = (wert: { data: Roh; eintrag: Roh | undefined }) => {
    zuletztRef.current = wert
    setZuletzt(wert)
  }

  // Kommen neue Daten aus der App, gilt wieder das Gespeicherte von dort.
  useEffect(() => { zuletztRef.current = null; setZuletzt(null) }, [b?.daten])

  const gespeichert = useMemo(() => (zuletzt ? arbeitskopie(felder, zuletzt.data, zuletzt.eintrag) : null), [zuletzt, felder])
  const stand = gespeichert ?? (b ? arbeitskopie(felder, b.daten, b.eintrag) : null)

  // Der Vorschlag der KI (DEFINITION 13.12), gespeichert erst mit dem Klick
  // des Menschen. Was er selbst im Formular anfasst, überschreibt die KI nur
  // nach Rückfrage (Regel 3).
  const [vorschlag, setVorschlag] = useState<Vorschlag | null>(null)
  const [warnung, setWarnung] = useState(false)
  const angefasst = useRef(new Set<string>())
  const lage = useRef({ stand, vorschlag, offen, ki })
  lage.current = { stand, vorschlag, offen, ki }
  const vorschlagSetzen = (v: Vorschlag | null) => {
    const neu = v && vorschlagIds(v).length ? v : null
    lage.current = { ...lage.current, vorschlag: neu }
    setVorschlag(neu)
    setWarnung(false)
    if (!neu && !lage.current.offen) angefasst.current.clear()
  }
  /**
   * Was gespeichert ist, fällt aus dem Vorschlag; was die KI inzwischen neu
   * vorgeschlagen hat, bleibt (Kimi-Ersatz, 06.10.2026: sonst verschwand ein
   * Vorschlag, der während des Speicherns kam).
   */
  const ohneGespeichertes = (jetzt: Vorschlag | null, gespeichert: Vorschlag, nur?: ReadonlySet<string>): Vorschlag | null => {
    if (!jetzt) return null
    const werte = { ...jetzt.werte }
    const stufen = { ...jetzt.stufen }
    for (const id of Object.keys(gespeichert.werte)) if ((!nur || nur.has(id)) && werte[id] === gespeichert.werte[id]) delete werte[id]
    for (const id of Object.keys(gespeichert.stufen)) if ((!nur || nur.has(id)) && stufen[id] === gespeichert.stufen[id]) delete stufen[id]
    return { werte, stufen }
  }
  const vorschlagSicht = useMemo(() => (vorschlag && stand ? vorschlagAuflegen(stand, vorschlag) : null),
    [vorschlag, gespeichert, b?.daten, b?.eintrag, felder]) // eslint-disable-line react-hooks/exhaustive-deps

  const angebot = useMemo<KiModulAngebot>(() => {
    const name = () => {
      const id = felder[0]?.id ?? ""
      const l = lage.current
      const gespeichertJetzt = l.stand ?? {}
      const arbeitJetzt = vorschlagAuflegen(gespeichertJetzt, l.vorschlag)
      // Ein privater Name geht auch als Überschrift nicht an die KI (Regel 4).
      if (l.ki.sichtbarkeit && (l.ki.sichtbarkeit(arbeitJetzt, id) === "privat" || l.ki.sichtbarkeit(gespeichertJetzt, id) === "privat")) return ""
      const t = arbeitJetzt[id]
      return typeof t === "string" && t.trim() ? t.trim().slice(0, 40) : ""
    }
    return {
      get modul() { const n = name(); return n ? `Profil „${n}“` : "dieses Profil" },
      kontext: [
        "Du arbeitest im offenen Profil, das der Mensch gerade vor sich hat. Lies es zuerst mit profil_lesen.",
        "Trag Texte und Angaben mit profil_ausfuellen ein: Sie erscheinen sofort an ihrem Platz, markiert als Vorschlag. Gespeichert wird erst, wenn der Mensch auf „Speichern“ drückt; sag ihm das am Ende in einem Satz.",
        "Ändere nur, worum er bittet. Fehlt etwas Wichtiges, frag nach, statt es zu erfinden. Privat markierte Angaben siehst du nicht; bitte ihn, sie dir zu nennen, wenn du sie brauchst.",
        ...PROFIL_ENTWURF_REGELN,
      ].join("\n"),
      beispiele: ["Füll aus, was noch fehlt.", "Schreib den ersten Satz kürzer.", "Mach den Text wärmer und klarer."],
      werkzeuge: [
        {
          name: "profil_lesen", titel: "Liest das Profil", schreibt: false,
          beschreibung: "Jedes Feld dieses Profils mit Name, Frage, Hinweis zur Form, ob es zum Kern gehört, und dem heutigen Wert (leer, belegt, privat oder schon vorgeschlagen).",
          parameter: { type: "object", properties: {} },
          ausfuehren: async () => {
            const l = lage.current
            const gespeichertJetzt = l.stand ?? {}
            return { felder: kiProfilLesen(felder, vorschlagAuflegen(gespeichertJetzt, l.vorschlag), { sichtbarkeit: l.ki.sichtbarkeit, gespeichert: gespeichertJetzt, vorgeschlagen: new Set(vorschlagIds(l.vorschlag)) }) }
          },
        },
        {
          name: "profil_ausfuellen", titel: "Trägt Vorschläge ein", schreibt: false,
          beschreibung: "Setzt Felder als Vorschlag in das offene Profil, noch ungespeichert: { felder: { <id>: wert } }. null leert ein Feld. Listen als Arrays, Schlagworte als Arrays von Wörtern, Orte als { lat, lng }, Bilder nur als https-Adresse. Bei Profilen mit Sichtbarkeit optional sichtbar: { <id>: oeffentlich | kontakte | privat }. Ein Feld, das der Mensch gerade selbst geändert hat, nur mit ueberschreiben: [<id>] nach Rückfrage.",
          parameter: {
            type: "object",
            properties: {
              felder: { type: "object", description: "Feld-Id → neuer Wert" },
              sichtbar: { type: "object", description: "Feld-Id → Stufe, nur bei Profilen mit Sichtbarkeit" },
              ueberschreiben: { type: "array", items: { type: "string" }, description: "Feld-Ids, die der Mensch geändert hat und die du nach Rückfrage überschreiben darfst" },
            },
            required: ["felder"],
          },
          ausfuehren: async (angaben) => {
            const l = lage.current
            const r = kiProfilVorschlag(felder, l.stand ?? {}, l.vorschlag, angaben, { angefasst: angefasst.current, sichtbarkeit: l.ki.sichtbarkeit, nieOeffentlich: l.ki.nieOeffentlich })
            if (r.felder.length) {
              vorschlagSetzen(r.teile)
              // Steht gerade ein Formular offen, zeigt es die neuen Werte mit; nur Werte, nie bloße Stufen.
              if (l.offen && r.werte.length) setArbeit((a) => ({ ...a, ...Object.fromEntries(r.werte.map((id) => [id, r.arbeit[id]])) }))
            }
            return { ...r.bericht, gespeichert: false, hinweis: "Der Mensch sieht die Vorschläge markiert im Profil und speichert selbst." }
          },
        },
      ],
    }
  }, [felder]) // eslint-disable-line react-hooks/exhaustive-deps

  const vorschlagSichern = () => {
    const v = lage.current.vorschlag
    if (!v || laeuft || lage.current.offen) return
    setLaeuft(true)
    setFehler(null)
    void einreihen(async () => {
      const app = bRef.current
      if (!app) return
      const basis = zuletztRef.current?.data ?? app.daten
      const { data, eintrag } = vorschlagSpeichern(felder, basis, v)
      await app.speichern({ data, ...eintrag })
      gespeichertSetzen({ data, eintrag: Object.keys(eintrag).length ? eintrag : (zuletztRef.current?.eintrag ?? app.eintrag) })
      vorschlagSetzen(ohneGespeichertes(lage.current.vorschlag, v))
    })
      .catch((e: unknown) => setFehler(e instanceof Error ? e.message : String(e)))
      .finally(() => setLaeuft(false))
  }

  const ids = vorschlagIds(vorschlag)
  const kiTeil: KiImProfil = {
    angebot,
    vorschlag: ids.length ? { felder: ids, namen: ids.map((id) => felder.find((f) => f.id === id)?.name ?? id) } : null,
    vorgeschlagen: (abschnitt) => ids.some((id) => felder.find((f) => f.id === id)?.abschnitt === abschnitt),
    speichern: vorschlagSichern,
    // Bei offenem Formular nicht: Dort stehen die Werte der KI schon in der Eingabe.
    verwerfen: () => { if (!lage.current.offen) vorschlagSetzen(null) },
    warnung,
  }

  const kontext: Bearbeiten | null = b ? {
    ki: kiTeil,
    an,
    offen,
    felder,
    arbeit,
    laeuft,
    fehler,
    oeffnen: (abschnitt) => {
      setArbeit(vorschlagSicht ?? stand ?? {})
      setFehler(null)
      setOffen(abschnitt)
    },
    setzen: (id, wert) => {
      angefasst.current.add(id)
      setArbeit((a) => ({ ...a, [id]: wert }))
    },
    abbrechen: () => { setOffen(null); setFehler(null) },
    sichern: () => {
      if (!offen || laeuft) return
      const abschnitt = offen
      const eingabe = arbeit
      const vorher = lage.current.vorschlag
      setLaeuft(true)
      setFehler(null)
      void einreihen(async () => {
        const app = bRef.current
        if (!app) return
        // Das zuletzt Gespeicherte oder die aktuellen Daten der App, nicht die
        // vom Öffnen: Was inzwischen anderswo geschrieben wurde, bleibt.
        const basis = zuletztRef.current?.data ?? app.daten
        const { data, eintrag } = abschnittSpeichern(felder, abschnitt, basis, eingabe)
        await app.speichern({ data, ...eintrag })
        gespeichertSetzen({ data, eintrag: Object.keys(eintrag).length ? eintrag : (zuletztRef.current?.eintrag ?? app.eintrag) })
        // Was dieser Abschnitt gespeichert hat, ist kein Vorschlag mehr; was die
        // KI währenddessen neu vorschlug, bleibt stehen. Stufen speichert ein
        // Abschnitt nicht, sie bleiben im Vorschlag.
        setOffen(null)
        lage.current = { ...lage.current, offen: null }
        // Gespeichert: Was der Mensch hier angefasst hat, gilt nicht länger als „gerade geändert“.
        for (const f of felderIm(felder, abschnitt)) angefasst.current.delete(f.id)
        if (vorher) {
          const hier = new Set(felderIm(felder, abschnitt).map((f) => f.id))
          vorschlagSetzen(ohneGespeichertes(lage.current.vorschlag, { werte: vorher.werte, stufen: {} }, hier))
        }
      })
        .catch((e: unknown) => setFehler(e instanceof Error ? e.message : String(e)))
        .finally(() => setLaeuft(false))
    },
  } : null

  /**
   * Außerhalb eines Abschnitts speichern (etwa Bilder), in derselben Reihe
   * wie die Abschnitte: `aendern` bekommt das zuletzt Gespeicherte und gibt
   * die ganzen Daten zurück. Ist gerade ein Abschnitt offen, übernimmt seine
   * Arbeitskopie die geänderten Felder, damit sie nichts Altes zurückschreibt.
   */
  const datenSpeichern = (aendern: (basis: Roh) => Roh) => einreihen(async () => {
    const app = bRef.current
    if (!app) return
    const basis = zuletztRef.current?.data ?? app.daten
    const data = aendern(basis)
    await app.speichern({ data })
    gespeichertSetzen({ data, eintrag: zuletztRef.current?.eintrag ?? app.eintrag })
    const geaendert = Object.fromEntries(Object.entries(data).filter(([k, v]) => basis[k] !== v))
    setArbeit((a) => ({ ...a, ...geaendert }))
  })

  return {
    kontext,
    vorschau: offen ? arbeit : vorschlagSicht ?? gespeichert,
    /**
     * Darf das Profil schließen? Mit offenem Vorschlag beim ersten Mal nicht:
     * Die Leiste sagt, was verloren ginge; das zweite Schließen verwirft (Regel 5).
     */
    /**
     * Der Mensch hat eine Stufe selbst gesetzt (etwa in „Wer sieht was“): Seine
     * Wahl gilt, die Stufe der KI für dieses Feld fällt aus dem Vorschlag.
     */
    stufeSelbstGesetzt: (feld: string) => {
      const v = lage.current.vorschlag
      if (!v || !(feld in v.stufen)) return
      const stufen = { ...v.stufen }
      delete stufen[feld]
      vorschlagSetzen({ werte: v.werte, stufen })
    },
    darfSchliessen: () => {
      if (!lage.current.vorschlag) return true
      if (!warnung) { setWarnung(true); return false }
      vorschlagSetzen(null)
      return true
    },
    /** Was zuletzt gespeichert ist, roh, auch während ein Abschnitt offen steht. */
    gespeichertDaten: zuletzt?.data ?? b?.daten ?? null,
    datenSpeichern,
    an,
    setAn: (x: boolean) => { setAn(x); if (!x) { setOffen(null); setFehler(null) } },
    offen,
  }
}

/** Kommt die Taste aus der angedockten KI? Dann schließt Escape das Profil nicht, die Eingabe gehört dem Chat. */
export function imKiPlatz(e: Event): boolean {
  const t = e.target
  return typeof Element !== "undefined" && t instanceof Element && t.closest("[data-ki-platz]") !== null
}

export function BearbeitenRahmen({ wert, children }: { wert: Bearbeiten | null; children: ReactNode }) {
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>
}

/** Der Knopf „Profil bearbeiten“, nur wenn die App das Recht gegeben hat. */
export function BearbeitenKnopf({ an, onAn, hell = false }: { an: boolean; onAn: (x: boolean) => void; hell?: boolean }) {
  const k = useContext(Kontext)
  const bereit = useSyncExternalStore(kiAngeboteAbonnieren, kiWidgetBereit, () => false)
  if (!k) return null
  return (
    <>
    {bereit && (
      <button type="button" onClick={kiRufen}
        className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-foreground shadow-md transition-colors hover:bg-white/90">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden /> Mit KI ausfüllen
      </button>
    )}
    <button type="button" onClick={() => onAn(!an)} aria-pressed={an}
      className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium backdrop-blur transition-colors ${an
        ? "bg-white text-foreground shadow-md"
        : hell ? "bg-black/35 text-white hover:bg-black/55" : "bg-black/25 text-white hover:bg-black/45"}`}>
      {an ? <><Check className="h-4 w-4" /> Fertig</> : <><Pencil className="h-4 w-4" /> Profil bearbeiten</>}
    </button>
    </>
  )
}

/**
 * Die Seite eines Profils mit Platz für die KI (DEFINITION 13.12): links die
 * Seite, die allein scrollt, darunter die Leiste des Vorschlags, rechts der
 * Platz, an dem das Widget andockt. Ohne Recht zum Bearbeiten nur die Seite.
 */
export function MitKi({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        <VorschlagLeiste />
      </div>
      <KiPlatz />
    </>
  )
}

/** Hier dockt das Widget an, solange das Profil offen steht; hier liegt auch das Angebot an die KI. */
function KiPlatz() {
  const k = useContext(Kontext)
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const angebot = k?.ki.angebot
  useEffect(() => {
    if (!angebot) return
    kiAngebotSetzen("profil", angebot)
    return () => kiAngebotSetzen("profil", null)
  }, [angebot])
  useEffect(() => {
    if (!el || !angebot) return
    kiPlatzSetzen(el)
    return () => { if (kiPlatz() === el) kiPlatzSetzen(null) }
  }, [el, angebot])
  if (!k) return null
  return <div ref={setEl} data-ki-platz="" className="contents" />
}

/** Die Leiste des Vorschlags: was die KI eingetragen hat, Verwerfen, Speichern. */
function VorschlagLeiste() {
  const k = useContext(Kontext)
  const v = k?.ki.vorschlag
  if (!k || !v) return null
  const n = v.felder.length
  const angaben = n === 1 ? "1 Angabe" : `${n} Angaben`
  return (
    <div role="region" aria-label="Vorschlag der KI"
      className={`flex flex-none flex-wrap items-center gap-3 border-t px-5 py-3 ${k.ki.warnung ? "bg-amber-50 dark:bg-amber-950/50" : "bg-background"}`}>
      <Sparkles className="hidden h-4 w-4 flex-none text-primary sm:block" aria-hidden />
      <p role="status" className="min-w-0 flex-1 text-sm">
        {k.ki.warnung
          ? <><strong>Noch nicht gespeichert.</strong> Schließt du noch einmal, verwirfst du {angaben}.</>
          : <><strong>{angaben} von der KI</strong><span className="hidden sm:inline"> · noch nicht gespeichert: {v.namen.join(", ")}</span></>}
      </p>
      {k.fehler && !k.offen && <p role="alert" className="w-full text-sm text-red-700 dark:text-red-300">Speichern ging nicht: {k.fehler}</p>}
      <button type="button" onClick={k.ki.verwerfen} disabled={k.laeuft || k.offen !== null}
        title={k.offen !== null ? "Erst den offenen Abschnitt speichern oder abbrechen" : undefined} className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50">Verwerfen</button>
      <button type="button" onClick={k.ki.speichern} disabled={k.laeuft || k.offen !== null}
        title={k.offen !== null ? "Erst den offenen Abschnitt speichern oder abbrechen" : undefined}
        className="flex items-center gap-2 rounded-xl bg-foreground px-5 py-2 text-sm font-semibold text-background hover:opacity-90 disabled:opacity-50">
        {k.laeuft ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />} Speichern
      </button>
    </div>
  )
}

/**
 * Ein Abschnitt der Seite, der sich bearbeiten lässt. Ohne Bearbeiten zeigt
 * er nur, was da ist. Im Bearbeiten-Modus trägt er einen Stift; ein leerer
 * Abschnitt erscheint als Fläche zum Ergänzen; offen steht das Formular über
 * der Vorschau.
 */
export function Bearbeitbar({ abschnitt, name, da, spalten = "", offenSpalten = "sm:col-span-6", children }: {
  abschnitt: string
  name: string
  /** Hat der Abschnitt Inhalt? */
  da: boolean
  /** Die Rasterklassen (`sm:col-span-3`), die sonst der Abschnitt selbst trägt. */
  spalten?: string
  /** Die Rasterklassen, solange das Formular offen ist; meist die ganze Breite. */
  offenSpalten?: string
  children: ReactNode
}) {
  const k = useContext(Kontext)
  const marke = Boolean(da && k?.ki.vorgeschlagen(abschnitt) && k.offen !== abschnitt)
  if (marke && !k?.an) return <Vorgeschlagen spalten={spalten}>{children}</Vorgeschlagen>
  if (!k?.an) return da ? <div className={spalten}>{children}</div> : null
  if (k.offen === abschnitt) {
    return (
      <div className={`flex flex-col gap-3 ${offenSpalten}`}>
        <AbschnittFormular abschnitt={abschnitt} name={name} />
        {da && <div aria-label="Vorschau" className="opacity-90">{children}</div>}
      </div>
    )
  }
  if (!da) {
    return (
      <button type="button" onClick={() => k.oeffnen(abschnitt)} disabled={k.offen !== null}
        className={`flex min-h-[96px] items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-muted-foreground/25 p-6 text-sm font-medium text-muted-foreground transition-colors hover:border-muted-foreground/50 hover:text-foreground disabled:opacity-40 ${spalten}`}>
        <Plus className="h-4 w-4" /> {name} ergänzen
      </button>
    )
  }
  return (
    <div className={`group relative ${spalten}`}>
      {marke ? <Vorgeschlagen spalten="">{children}</Vorgeschlagen> : children}
      <StiftKnopf abschnitt={abschnitt} name={name} />
    </div>
  )
}

/** Die Marke für Stellen außerhalb des Rasters, etwa den Kopf: erscheint, solange die KI dort etwas vorschlägt. */
export function VorschlagMarke({ abschnitt }: { abschnitt: string }) {
  const k = useContext(Kontext)
  if (!k?.ki.vorgeschlagen(abschnitt) || k.offen === abschnitt) return null
  return (
    <span className="mb-2 inline-flex w-fit items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow">
      <Sparkles className="h-3 w-3" aria-hidden /> Vorschlag der KI
    </span>
  )
}

/** Ein Abschnitt, den die KI vorgeschlagen hat: blau umrandet, mit Marke. */
function Vorgeschlagen({ spalten, children }: { spalten: string; children: ReactNode }) {
  return (
    <div className={`relative rounded-3xl ring-2 ring-primary/60 ring-offset-2 ring-offset-background ${spalten}`}>
      <span className="absolute -top-3 left-4 z-10 flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow">
        <Sparkles className="h-3 w-3" aria-hidden /> Vorschlag der KI
      </span>
      {children}
    </div>
  )
}

/** Der Stift für einen Abschnitt, auch für Stellen außerhalb des Rasters (Kopf). */
export function StiftKnopf({ abschnitt, name, className = "absolute -right-2 -top-2" }: { abschnitt: string; name: string; className?: string }) {
  const k = useContext(Kontext)
  if (!k?.an || k.offen === abschnitt) return null
  return (
    <button type="button" onClick={() => k.oeffnen(abschnitt)} disabled={k.offen !== null} aria-label={`${name} bearbeiten`} title={`${name} bearbeiten`}
      className={`${className} z-10 flex h-9 w-9 items-center justify-center rounded-full bg-background text-foreground shadow-lg ring-1 ring-black/5 transition-transform hover:scale-105 disabled:opacity-40`}>
      <Pencil className="h-4 w-4" />
    </button>
  )
}

/** Das Formular des offenen Abschnitts, wo immer es stehen soll (Kopf). */
export function OffenesFormular({ abschnitt, name }: { abschnitt: string; name: string }) {
  const k = useContext(Kontext)
  if (!k?.an || k.offen !== abschnitt) return null
  return <AbschnittFormular abschnitt={abschnitt} name={name} />
}

// ── Das Formular ────────────────────────────────────────────────────────────

const EINGABE = "w-full rounded-xl bg-muted/50 px-3 py-2 text-sm outline-none ring-1 ring-transparent transition focus:bg-background focus:ring-2 focus:ring-ring"
const KLEIN = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"

function AbschnittFormular({ abschnitt, name }: { abschnitt: string; name: string }) {
  const k = useContext(Kontext)!
  const felder = felderIm(k.felder, abschnitt)
  return (
    <section aria-label={`${name} bearbeiten`} className="@container rounded-3xl bg-card p-5 shadow-xl shadow-black/10 ring-2 ring-ring/30 sm:p-6 dark:shadow-black/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><Pencil className="h-4 w-4" /> {name}</h3>
        <button type="button" onClick={k.abbrechen} aria-label="Abbrechen" className={KLEIN}><X className="h-4 w-4" /></button>
      </div>
      <div className="flex flex-col gap-5">
        {felder.map((f) => <FeldEingabe key={f.id} feld={f} />)}
      </div>
      {k.fehler && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">Speichern ging nicht: {k.fehler}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={k.abbrechen} className="rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-muted">Abbrechen</button>
        <button type="button" onClick={k.sichern} disabled={k.laeuft}
          className="flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background hover:opacity-90 disabled:opacity-60">
          {k.laeuft ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Speichern
        </button>
      </div>
    </section>
  )
}

function FeldEingabe({ feld }: { feld: EingabeFeld }) {
  const k = useContext(Kontext)!
  const wert = k.arbeit[feld.id]
  const hinweise = useMemo(() => feldHinweise(feld, wert), [feld, wert])
  const id = `feld-${feld.id}`
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{feld.name ?? feld.frage}</label>
      <p className="-mt-1 text-xs text-muted-foreground">{feld.frage}{(feld.hilfe ?? feld.hinweis) ? ` · ${feld.hilfe ?? feld.hinweis}` : ""}</p>
      {feld.form === "ort"
        ? <OrtEingabe id={id} feld={feld} />
        : <Eingabe id={id} teil={feld} wert={wert} setzen={(v) => k.setzen(feld.id, v)} />}
      {hinweise.map((h) => <p key={h} className="text-xs text-amber-800 dark:text-amber-300">{h}</p>)}
    </div>
  )
}

type Form = Pick<EingabeTeil, "form" | "teile"> & { name?: string }

/** Eine Eingabe nach ihrer Form, auch für Teile in Listen und Objekten. */
function Eingabe({ id, teil, wert, setzen }: { id?: string; teil: Form; wert: unknown; setzen: (v: unknown) => void }) {
  switch (teil.form) {
    case "longtext":
      return <textarea id={id} rows={4} value={typeof wert === "string" ? wert : ""} onChange={(e) => setzen(e.target.value)} className={`${EINGABE} resize-y leading-relaxed`} />
    case "geld":
    case "zahl":
      return (
        <div className="relative">
          <input id={id} type="number" min={0} step={1} inputMode="numeric" value={typeof wert === "number" ? wert : ""}
            onChange={(e) => setzen(e.target.value === "" ? undefined : Number(e.target.value))} className={`${EINGABE} ${teil.form === "geld" ? "pr-8" : ""} tabular-nums`} />
          {teil.form === "geld" && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">€</span>}
        </div>
      )
    case "janein":
      return <JaNeinEingabe id={id} wert={wert} setzen={setzen} />
    case "tags":
      return <TagsEingabe id={id} wert={wert} setzen={setzen} />
    case "zeitraum":
      return <ZeitraumEingabe id={id} wert={wert} setzen={setzen} />
    case "list":
      return <ListenEingabe id={id} teil={teil} wert={wert} setzen={setzen} />
    case "objekt": {
      const o = wert && typeof wert === "object" && !Array.isArray(wert) ? (wert as Roh) : {}
      return (
        <div id={id} className="grid gap-3 rounded-2xl bg-muted/30 p-3 @lg:grid-cols-2">
          {(teil.teile ?? []).map((t) => (
            <label key={t.id} className={`flex flex-col gap-1 text-xs font-medium text-muted-foreground ${t.form === "list" || t.form === "longtext" ? "@lg:col-span-2" : ""}`}>
              {t.name}
              <Eingabe teil={t} wert={o[t.id]} setzen={(v) => setzen({ ...o, [t.id]: v })} />
            </label>
          ))}
        </div>
      )
    }
    default:
      return <input id={id} type="text" value={typeof wert === "string" ? wert : wert === undefined || wert === null ? "" : String(wert)} onChange={(e) => setzen(e.target.value)} className={EINGABE} />
  }
}

function JaNeinEingabe({ id, wert, setzen }: { id?: string; wert: unknown; setzen: (v: unknown) => void }) {
  const wahl: [string, boolean | undefined][] = [["ja", true], ["nein", false], ["keine Angabe", undefined]]
  return (
    <div id={id} role="radiogroup" className="flex w-fit gap-1 rounded-xl bg-muted/50 p-1">
      {wahl.map(([text, v]) => {
        const an = v === undefined ? typeof wert !== "boolean" : wert === v
        return (
          <button key={text} type="button" role="radio" aria-checked={an} onClick={() => setzen(v)}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors ${an ? "bg-background font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {text}
          </button>
        )
      })}
    </div>
  )
}

function TagsEingabe({ id, wert, setzen }: { id?: string; wert: unknown; setzen: (v: unknown) => void }) {
  const tags = Array.isArray(wert) ? wert.filter((t): t is string => typeof t === "string") : []
  const [neu, setNeu] = useState("")
  const dazu = () => {
    const t = neu.trim().replace(/^#/, "").replace(/,$/, "")
    if (t && !tags.includes(t)) setzen([...tags, t])
    setNeu("")
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 p-1.5">
      {tags.map((t) => (
        <span key={t} className="flex items-center gap-1 rounded-full bg-background py-1 pl-3 pr-1 text-sm shadow-sm">
          {t}
          <button type="button" onClick={() => setzen(tags.filter((x) => x !== t))} aria-label={`${t} entfernen`} className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
        </span>
      ))}
      <input id={id} value={neu} onChange={(e) => setNeu(e.target.value)} onBlur={dazu}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); dazu() }
          if (e.key === "Backspace" && !neu && tags.length) setzen(tags.slice(0, -1))
        }}
        placeholder={tags.length ? "" : "Wort, dann Enter"} className="min-w-[8rem] flex-1 bg-transparent px-2 py-1 text-sm outline-none" />
    </div>
  )
}

function ZeitraumEingabe({ id, wert, setzen }: { id?: string; wert: unknown; setzen: (v: unknown) => void }) {
  // Ein Zeitraum als Satz bleibt ein Satz; sonst von und bis.
  if (typeof wert === "string" && wert.trim()) {
    return <input id={id} type="text" value={wert} onChange={(e) => setzen(e.target.value)} className={EINGABE} />
  }
  const o = wert && typeof wert === "object" ? (wert as Roh) : {}
  return (
    <div className="grid grid-cols-2 gap-2">
      <input id={id} aria-label="von" placeholder="von, etwa März 2027" value={typeof o.von === "string" ? o.von : ""} onChange={(e) => setzen({ ...o, von: e.target.value })} className={EINGABE} />
      <input aria-label="bis" placeholder="bis" value={typeof o.bis === "string" ? o.bis : ""} onChange={(e) => setzen({ ...o, bis: e.target.value })} className={EINGABE} />
    </div>
  )
}

function ListenEingabe({ id, teil, wert, setzen }: { id?: string; teil: Form; wert: unknown; setzen: (v: unknown) => void }) {
  const eintraege = Array.isArray(wert) ? wert : []
  const mitTeilen = Boolean(teil.teile?.length)
  const tauschen = (i: number, j: number) => {
    const l = [...eintraege]
    ;[l[i], l[j]] = [l[j], l[i]]
    setzen(l)
  }
  return (
    <div id={id} className="flex flex-col gap-2">
      <ol className="flex flex-col gap-2">
        {eintraege.map((e, i) => (
          <li key={i} className={`flex items-start gap-1 ${mitTeilen ? "rounded-2xl bg-muted/30 p-2" : ""}`}>
            <div className="min-w-0 flex-1">
              {mitTeilen ? (
                <Eingabe teil={{ form: "objekt", teile: teil.teile, name: teil.name }} wert={e} setzen={(v) => setzen(eintraege.map((x, j) => (j === i ? v : x)))} />
              ) : (
                <input aria-label={`${teil.name ?? "Eintrag"} ${i + 1}`} value={typeof e === "string" ? e : ""} onChange={(ev) => setzen(eintraege.map((x, j) => (j === i ? ev.target.value : x)))} className={EINGABE} />
              )}
            </div>
            <div className={`flex ${mitTeilen ? "flex-col" : ""}`}>
              <button type="button" onClick={() => tauschen(i, i - 1)} disabled={i === 0} aria-label="Nach oben" className={KLEIN}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" onClick={() => tauschen(i, i + 1)} disabled={i === eintraege.length - 1} aria-label="Nach unten" className={KLEIN}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setzen(eintraege.filter((_, j) => j !== i))} aria-label="Entfernen" className={KLEIN}><Trash2 className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setzen([...eintraege, mitTeilen ? {} : ""])}
        className="flex w-fit items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
        <Plus className="h-4 w-4" /> Eintrag hinzufügen
      </button>
    </div>
  )
}

/** Der Punkt auf der Karte: aus der Anschrift gesucht, über OpenStreetMap. */
function OrtEingabe({ id, feld }: { id: string; feld: EingabeFeld }) {
  const k = useContext(Kontext)!
  const punkt = ortAus(k.arbeit[feld.id])
  const anschrift = feld.anschrift ? k.arbeit[feld.anschrift] : null
  const [treffer, setTreffer] = useState<GeocodeResult[] | null>(null)
  const [sucht, setSucht] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const suchen = () => {
    if (typeof anschrift !== "string" || !anschrift.trim()) { setFehler("Erst die Anschrift eintragen."); return }
    setSucht(true)
    setFehler(null)
    nominatimGeocode(anschrift)
      .then((t) => { setTreffer(t); if (!t.length) setFehler("Nichts gefunden. Steht die Anschrift vollständig da?") })
      .catch(() => setFehler("Die Suche bei OpenStreetMap ging gerade nicht."))
      .finally(() => setSucht(false))
  }
  return (
    <div id={id} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-xl bg-muted/50 px-3 py-2 text-sm tabular-nums">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          {punkt ? `${punkt.coordinates[1].toFixed(5)}, ${punkt.coordinates[0].toFixed(5)}` : "noch kein Punkt"}
        </span>
        <button type="button" onClick={suchen} disabled={sucht} className="flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-sm font-medium hover:bg-muted/70 disabled:opacity-60">
          {sucht ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Auf der Karte suchen
        </button>
        {punkt && <button type="button" onClick={() => k.setzen(feld.id, undefined)} className="rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Punkt entfernen</button>}
      </div>
      {fehler && <p className="text-xs text-amber-800 dark:text-amber-300">{fehler}</p>}
      {treffer && treffer.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-2xl bg-muted/30 p-1.5" aria-label="Gefundene Orte">
          {treffer.map((t) => (
            <li key={`${t.lat},${t.lng}`}>
              <button type="button" className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-background"
                onClick={() => {
                  k.setzen(feld.id, { type: "Point", coordinates: [t.lng, t.lat] })
                  if (feld.anschrift) k.setzen(feld.anschrift, t.label)
                  setTreffer(null)
                }}>
                <span className="font-medium">{t.label}</span>
                {t.detail && t.detail !== t.label && <span className="block truncate text-xs text-muted-foreground">{t.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-muted-foreground">Suche über OpenStreetMap (Nominatim).</p>
    </div>
  )
}
