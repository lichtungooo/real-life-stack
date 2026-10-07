/**
 * TaxForge, der Zustand der Fläche: Verbindung, Mandant, Jahr und was der Dienst dazu sagt.
 * Alles kommt vom Dienst; die Fläche hält nur, was sie gerade zeigt.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  schrittStand, type Bestand, type Frage, type Kategorie, type MandantKurz, type Rechnung, type TaxForge, type Zeile, type Zettel,
} from "@steuer/core"

export type Ansicht = "weg" | "buchungen"

export type TaxForgeZustand = {
  verbindung: "pruefe" | "fehlt" | "da"
  kategorien: Kategorie[]
  mandanten: MandantKurz[]
  mandant: string
  jahr: string
  ansicht: Ansicht
  bestand: Bestand | null
  fragen: Frage[] | null
  zeilen: Zeile[] | null
  rechnung: Rechnung | null
  zettel: Zettel | null
  laedt: boolean
  fehler: string
}

export function jahreZurWahl(heute = new Date()): string[] {
  const j = heute.getFullYear()
  return Array.from({ length: 6 }, (_, i) => String(j - i))
}

export function useTaxForge(dienst: TaxForge, o: {
  anfangsMandant?: string; anfangsJahr?: string; onMandant?: (m: string) => void; onJahr?: (j: string) => void
} = {}) {
  const [s, setS] = useState<TaxForgeZustand>(() => ({
    verbindung: "pruefe", kategorien: [], mandanten: [], mandant: o.anfangsMandant ?? "",
    jahr: o.anfangsJahr ?? String(new Date().getFullYear() - 1), ansicht: "weg",
    bestand: null, fragen: null, zeilen: null, rechnung: null, zettel: null, laedt: false, fehler: "",
  }))
  const lauf = useRef(0)
  const setze = useCallback((teil: Partial<TaxForgeZustand>) => setS((v) => ({ ...v, ...teil })), [])

  const verbinden = useCallback(async () => {
    setze({ verbindung: "pruefe" })
    try {
      await dienst.gesundheit()
      const [zustand, mandanten] = await Promise.all([dienst.zustand(), dienst.mandanten()])
      setS((v) => ({
        ...v, verbindung: "da", kategorien: zustand.kategorien ?? [], mandanten,
        mandant: mandanten.some((m) => m.id === v.mandant) ? v.mandant : mandanten[0]?.id ?? "",
      }))
    } catch {
      setze({ verbindung: "fehlt" })
    }
  }, [dienst, setze])

  useEffect(() => { void verbinden() }, [verbinden])

  /** Lädt alles für Mandant und Jahr; ein späterer Aufruf gewinnt, ein früherer verfällt. */
  const laden = useCallback(async (mandant = s.mandant, jahr = s.jahr) => {
    if (!mandant) return
    const nr = ++lauf.current
    setze({ laedt: true, fehler: "" })
    try {
      const [bestand, fragen, zeilen, rechnung] = await Promise.all([
        dienst.bestand(mandant, jahr), dienst.fragen(mandant, jahr), dienst.zuordnen(mandant, jahr), dienst.rechnen(mandant, jahr),
      ])
      if (nr !== lauf.current) return
      const zettel = rechnung.gerechnet && !rechnung.entwurf ? await dienst.ausfuellzettel(mandant, jahr) : null
      if (nr !== lauf.current) return
      setze({ bestand, fragen, zeilen, rechnung, zettel, laedt: false })
    } catch (e) {
      if (nr === lauf.current) setze({ laedt: false, fehler: e instanceof Error ? e.message : String(e) })
    }
  }, [dienst, s.mandant, s.jahr, setze])

  useEffect(() => {
    if (s.verbindung === "da" && s.mandant) void laden(s.mandant, s.jahr)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.verbindung, s.mandant, s.jahr])

  // Wer die Fläche bindet, erfährt Mandant und Jahr, auch wenn die Fläche sie selbst wählt
  // (erster Mandant, Vorjahr); die KI im Widget nimmt sie daraus (16.7).
  const { onMandant, onJahr } = o
  useEffect(() => { if (s.mandant) onMandant?.(s.mandant) }, [s.mandant, onMandant])
  useEffect(() => { if (s.jahr) onJahr?.(s.jahr) }, [s.jahr, onJahr])

  const stand = useMemo(() => schrittStand(s.bestand, s.fragen, s.rechnung), [s.bestand, s.fragen, s.rechnung])
  const arten = useMemo(() => Object.fromEntries(s.kategorien.map((k) => [k.id, k.art])), [s.kategorien])
  const kategorieName = useCallback((id: string) => s.kategorien.find((k) => k.id === id)?.name ?? id, [s.kategorien])

  return {
    s, stand, arten, kategorieName, verbinden,
    neuLaden: () => laden(),
    mandantWaehlen: (m: string) => { setze({ mandant: m, bestand: null, fragen: null, zeilen: null, rechnung: null, zettel: null }) },
    jahrWaehlen: (j: string) => { setze({ jahr: j, bestand: null, fragen: null, zeilen: null, rechnung: null, zettel: null }) },
    ansichtWaehlen: (a: Ansicht) => setze({ ansicht: a }),
    async antworten(buchung: string, kategorie: string, extra: { text?: string; notiz?: string; als_regel?: string } = {}) {
      await dienst.antworten(s.mandant, buchung, kategorie, extra)
      await laden()
    },
    async sammeln() {
      const bericht = await dienst.sammeln(s.mandant, s.jahr)
      await laden()
      return bericht
    },
    async rechnenUndAblegen() {
      const r = await dienst.rechnen(s.mandant, s.jahr, true)
      await laden()
      return r
    },
    async mandantAnlegen(id: string, angaben: Record<string, unknown>) {
      await dienst.mandantEinstellen(id, angaben)
      const mandanten = await dienst.mandanten()
      setze({ mandanten, mandant: id })
    },
  }
}

export type TaxForgeSteuerung = ReturnType<typeof useTaxForge>
