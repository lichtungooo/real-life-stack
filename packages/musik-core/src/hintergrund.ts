/**
 * Ein Lauf im Hintergrund (DEFINITION 13.12, Regel 7): ein Stand für die Maske, das KI-Widget und das
 * Werkzeug `lauf_stand`. Startet die KI einen Lauf, liest die Maske dieselben Meldungen wie bei einem
 * Lauf von Hand: Balken, Zeilen, am Ende das Ergebnis. Er gehört zum Dienst-Client und lebt so lange
 * wie dieser, auch wenn die Maske zwischendurch nicht offen ist.
 */
import type { LadenErgebnis, LaufErgebnis, StromMeldung } from "./index.js"

export type HintergrundErgebnis = LaufErgebnis | LadenErgebnis
export type HintergrundMeldung = StromMeldung<HintergrundErgebnis>

export interface HintergrundStand {
  /** `lauf`: ein Ordner wird aufgeräumt; `laden`: Tracks kommen über Soulseek, `pfad` ist dann der Name. */
  art: "lauf" | "laden"
  pfad: string
  schritt: string
  nr: number
  gesamt: number
  datei: string
  ergebnis: HintergrundErgebnis | null
  fehler: string
  fertig: boolean
}

/** `null` meldet den Start, sonst jede Zeile des Datenstroms, zuletzt Ergebnis oder Fehler. */
export type HintergrundHoerer = (meldung: HintergrundMeldung | null, stand: HintergrundStand) => void

const text = (e: unknown) => (e instanceof Error ? e.message : String(e))

/** Der Lauf im Hintergrund eines Dienst-Clients. */
export interface HintergrundLauf {
  /** Der Stand des zuletzt gestarteten Laufs, auch nach seinem Ende. */
  stand(): HintergrundStand | null
  /** Läuft etwas, von Hand oder von der KI? */
  laeuft(): boolean
  /** Startet, wenn nichts läuft; sonst `false`. Ein Dienst trägt einen Lauf zur Zeit. */
  starten(art: HintergrundStand["art"], pfad: string, start: (signal: AbortSignal) => AsyncIterable<HintergrundMeldung>): boolean
  /** Die Maske meldet einen Lauf von Hand; der Rückgabewert gibt den Dienst wieder frei. */
  vonHand(pfad: string): () => void
  /** Was gerade läuft, von Hand oder von der KI; für `laeuft_schon`. */
  belegtVon(): string | null
  anhalten(): void
  abonnieren(h: HintergrundHoerer): () => void
}

export function hintergrundLauf(): HintergrundLauf {
  let stand: HintergrundStand | null = null
  let abbruch: AbortController | null = null
  // Ein Lauf von Hand in der Maske: Solange er geht, startet die KI keinen zweiten.
  let vonHand: string | null = null
  const hoerer = new Set<HintergrundHoerer>()
  const melden = (m: HintergrundMeldung | null, s: HintergrundStand) => {
    for (const h of hoerer) h(m, s)
  }

  return {
    /** Der Stand des zuletzt gestarteten Laufs, auch nach seinem Ende. */
    stand: (): HintergrundStand | null => stand,
    laeuft: (): boolean => Boolean(vonHand !== null || (stand && !stand.fertig)),
    /** Startet, wenn nichts läuft; sonst `false`. Ein Dienst trägt einen Lauf zur Zeit. */
    starten(art: HintergrundStand["art"], pfad: string, start: (signal: AbortSignal) => AsyncIterable<HintergrundMeldung>): boolean {
      if (vonHand !== null || (stand && !stand.fertig)) return false
      const s: HintergrundStand = { art, pfad, schritt: "", nr: 0, gesamt: 0, datei: "", ergebnis: null, fehler: "", fertig: false }
      stand = s
      const a = new AbortController()
      abbruch = a
      melden(null, s)
      void (async () => {
        const ende = (fehler: string) => {
          s.fertig = true
          s.fehler = fehler
          melden({ art: "fehler", text: fehler }, s)
        }
        try {
          for await (const m of start(a.signal)) {
            if (m.art === "fortschritt") Object.assign(s, { schritt: m.schritt, nr: m.nr, gesamt: m.gesamt, datei: m.datei })
            else if (m.art === "ergebnis") Object.assign(s, { ergebnis: m.ergebnis, fertig: true })
            else Object.assign(s, { fehler: m.text, fertig: true })
            melden(m, s)
            if (s.fertig) return
          }
          ende("Der Lauf endete ohne Ergebnis.")
        } catch (e) {
          ende(a.signal.aborted ? "Angehalten. Was schon geschrieben ist, liegt im Ziel." : text(e))
        }
      })()
      return true
    },
    /** Die Maske meldet einen Lauf von Hand; der Rückgabewert gibt den Dienst wieder frei. */
    vonHand(pfad: string): () => void {
      vonHand = pfad
      return () => { if (vonHand === pfad) vonHand = null }
    },
    /** Was gerade läuft, von Hand oder von der KI; für `laeuft_schon`. */
    belegtVon: (): string | null => vonHand ?? (stand && !stand.fertig ? stand.pfad : null),
    anhalten(): void {
      if (stand && !stand.fertig) abbruch?.abort()
    },
    abonnieren(h: HintergrundHoerer): () => void {
      hoerer.add(h)
      return () => { hoerer.delete(h) }
    },
  }
}

/** Ist der Lauf für diesen Ordner? Windows-Pfade ohne Rücksicht auf Groß und Klein, ohne Schrägstrich am Ende. */
export function gleicherOrt(a: string, b: string): boolean {
  const n = (p: string) => p.replace(/[\\/]+$/, "").toLowerCase()
  return Boolean(a) && n(a) === n(b)
}
