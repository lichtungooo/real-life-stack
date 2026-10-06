/**
 * TrackForge, die Steuerung der Maske (DEFINITION 15.2, zweite Fassung): Quelle, Rezept, Zeilen,
 * Lauf. Jede Antwort des Dienstes trägt die Runde, in der sie bestellt wurde; wechselt der Ordner,
 * fallen alte Antworten weg.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import {
  elternPfad, gleicherOrt, istErgebnisOrdner, rezeptVorgabe,
  type HintergrundStand, type LaufErgebnis, type LaufMeldung, type Ordner, type Rezept, type Werkstatt, type Zustand,
} from "@musik/core"
import {
  mitCover, mitErgebnis, mitMeldung, mitVorschau, ohneRaedchen, SOFORT_BIS, zeilenAusPruefung, type Filter, type Zeile,
} from "./trackforge-logik.js"

/** Woher die Tracks kommen (15.8): ein Ordner auf der Platte oder eine Liste zum Laden über Soulseek. */
export type Quelle = "ordner" | "liste" | "mix" | "shazam" | "wunsch"

export type Phase = "bereit" | "laeuft" | "fertig"

export interface TrackForgeStand {
  verbindung: "pruefe" | "bereit" | "fehlt"
  quelle: Quelle
  zustand: Zustand | null
  ort: string
  ordner: Ordner | null
  rekursiv: boolean
  rezept: Rezept
  /** nichts: der Ordner trägt nur Unterordner und wartet auf „Alles darin laden“. */
  geladen: "nichts" | "laedt" | "ja"
  zeilen: Zeile[]
  vorschauLaeuft: boolean
  ziel: string
  phase: Phase
  lauf: { schritt: string; nr: number; gesamt: number }
  fehler: string
  auswahl: string | null
  filter: Filter
  /** Ein Lauf, den die KI gestartet hat (DEFINITION 13.12); läuft er im offenen Ordner, führt er die Maske. */
  ki: KiLauf | null
}

export interface KiLauf {
  art: HintergrundStand["art"]
  pfad: string
  schritt: string
  nr: number
  gesamt: number
}

/** Gilt der Lauf der KI dem offenen Ordner? Beim Zeichnen abgeleitet, nie gespeichert. */
export function kiHier(s: Pick<TrackForgeStand, "ki" | "ort">): boolean {
  return Boolean(s.ki && s.ki.art === "lauf" && gleicherOrt(s.ki.pfad, s.ort))
}

const ANFANG: TrackForgeStand = {
  verbindung: "pruefe", quelle: "ordner", zustand: null, ort: "", ordner: null, rekursiv: true, rezept: {},
  geladen: "nichts", zeilen: [], vorschauLaeuft: false, ziel: "", phase: "bereit",
  lauf: { schritt: "", nr: 0, gesamt: 0 }, fehler: "", auswahl: null, filter: "alle", ki: null,
}

const text = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function useTrackForge(dienst: Werkstatt, o: { anfangsOrt?: string; anfangsRezept?: Rezept; onOrt?: (p: string) => void; onRezept?: (r: Rezept) => void } = {}) {
  const [s, setS] = useState<TrackForgeStand>(ANFANG)
  const runde = useRef(0)
  const jetzt = useRef(s)
  jetzt.current = s
  const abbruch = useRef<AbortController | null>(null)
  // Läuft gerade etwas von Hand (Schreiben, Stil und Jahr, Cover)? Dann hält „Anhalten“ das an.
  const vonHand = useRef(false)
  const rezeptUhr = useRef<ReturnType<typeof setTimeout> | null>(null)
  const optionen = useRef(o)
  optionen.current = o

  const setze = useCallback((teil: Partial<TrackForgeStand> | ((x: TrackForgeStand) => Partial<TrackForgeStand>)) =>
    setS((x) => ({ ...x, ...(typeof teil === "function" ? teil(x) : teil) })), [])

  /** Die Vorschau zum aktuellen Rezept über die Zeilen legen. */
  const planen = useCallback(async (ort: string, rekursiv: boolean, rezept: Rezept, r: number) => {
    // Eine Runde, die schon vorbei ist, setzt kein Flag mehr (Kimi, Runde 2, 06.10.2026).
    if (r !== runde.current) return
    setze({ vorschauLaeuft: true })
    try {
      const v = await dienst.vorschau(ort, rekursiv, rezept)
      if (r !== runde.current) return
      setze((x) => ({ zeilen: mitVorschau(x.zeilen, v), ziel: v.ziel, vorschauLaeuft: false }))
    } catch (e) {
      if (r === runde.current) setze({ vorschauLaeuft: false, fehler: text(e) })
    }
  }, [dienst, setze])

  const laden = useCallback(async (ort = jetzt.current.ort) => {
    const r = ++runde.current
    const { rekursiv, rezept } = jetzt.current
    const fertig = istErgebnisOrdner(ort)
    const h = dienst.hintergrund.stand()
    const kiHierJetzt = Boolean(h && !h.fertig && h.art === "lauf" && gleicherOrt(h.pfad, ort))
    setze({
      geladen: "laedt", zeilen: [], ziel: fertig ? ort : "", fehler: "", auswahl: null, filter: "alle", vorschauLaeuft: false,
      ...(kiHierJetzt && h ? { phase: "laeuft" as const, lauf: { schritt: h.schritt, nr: h.nr, gesamt: h.gesamt } } : { phase: fertig ? "fertig" as const : "bereit" as const }),
    })
    try {
      const p = await dienst.pruefung(ort, rekursiv)
      if (r !== runde.current) return
      setze({ zeilen: zeilenAusPruefung(p, fertig), geladen: "ja" })
      if (!fertig && !kiHierJetzt) await planen(ort, rekursiv, rezept, r)
    } catch (e) {
      if (r === runde.current) setze({ geladen: "ja", fehler: text(e) })
    }
  }, [dienst, planen, setze])

  const oeffnen = useCallback(async (ort: string) => {
    const r = ++runde.current
    abbruch.current?.abort()
    if (rezeptUhr.current) clearTimeout(rezeptUhr.current)
    setze({ ort, ordner: null, geladen: "nichts", zeilen: [], ziel: "", phase: "bereit", fehler: "", auswahl: null, filter: "alle", vorschauLaeuft: false })
    optionen.current.onOrt?.(ort)
    try {
      const ordner = await dienst.ordner(ort)
      if (r !== runde.current) return
      setze({ ordner, fehler: ordner.fehler ? String(ordner.fehler) : "" })
      // Sofort lädt nur ein Ordner ohne Unterordner; einer mit Unterordnern wartet auf den Wunsch,
      // denn darunter können Tausende Tracks liegen (D:\Music am 05.10.2026).
      if (ort && !ordner.unterordner.length && ordner.tracks <= SOFORT_BIS) await laden(ort)
    } catch (e) {
      if (r === runde.current) setze({ fehler: text(e) })
    }
  }, [dienst, laden, setze])

  const verbinden = useCallback(async () => {
    setze({ verbindung: "pruefe" })
    try {
      await dienst.gesundheit()
      const zustand = await dienst.zustand()
      const rezept = { ...rezeptVorgabe(zustand.rezept), ...(optionen.current.anfangsRezept ?? {}) }
      setze({ verbindung: "bereit", zustand, rezept })
      jetzt.current = { ...jetzt.current, rezept }
      await oeffnen(optionen.current.anfangsOrt ?? zustand.musikordner ?? "")
    } catch {
      setze({ verbindung: "fehlt" })
    }
  }, [dienst, oeffnen, setze])

  useEffect(() => {
    void verbinden()
    return () => { runde.current++; abbruch.current?.abort() }
  }, [verbinden])

  // Ein Lauf der KI zeigt sich in der Maske wie ein Lauf von Hand (DEFINITION 13.12, Regel 7):
  // derselbe Balken, dieselben Zeilen, am Ende das Ergebnis. Läuft er anderswo, steht er als Zeile da.
  useEffect(() => {
    const h = dienst.hintergrund
    const kiAus = (st: HintergrundStand): KiLauf => ({ art: st.art, pfad: st.pfad, schritt: st.schritt, nr: st.nr, gesamt: st.gesamt })
    const st = h.stand()
    if (st && !st.fertig) setze({ ki: kiAus(st) })
    return h.abonnieren((m, st) => {
      const ki = kiAus(st)
      const hier = kiHier({ ki, ort: jetzt.current.ort })
      if (m === null) {
        setze((x) => ({
          ki,
          ...(hier ? { phase: "laeuft" as const, fehler: "", lauf: { schritt: "", nr: 0, gesamt: x.zeilen.length }, zeilen: x.zeilen.map((z) => ({ ...z, zustand: "wartet" as const, meldung: "" })) } : {}),
        }))
      } else if (m.art === "fortschritt") {
        setze((x) => ({
          ki,
          ...(hier ? { phase: "laeuft" as const, zeilen: mitMeldung(x.zeilen, m as LaufMeldung), lauf: { schritt: m.schritt, nr: m.nr, gesamt: m.gesamt } } : {}),
        }))
      } else if (m.art === "ergebnis") {
        const e = m.ergebnis as LaufErgebnis
        setze((x) => ({ ki: null, ...(hier ? (e.pruefung ? { zeilen: mitErgebnis(x.zeilen, e.pruefung), ziel: e.ziel, phase: "fertig" as const } : { phase: "bereit" as const }) : {}) }))
      } else {
        setze((x) => ({ ki: null, ...(hier ? { phase: "bereit" as const, fehler: m.text, zeilen: ohneRaedchen(x.zeilen) } : {}) }))
      }
    })
  }, [dienst, setze])

  // Ändert sich das Rezept, plant die Vorschau neu, kurz verzögert, damit mehrere Häkchen eine Runde sind.
  const setRezept = useCallback((rezept: Rezept) => {
    setze({ rezept })
    optionen.current.onRezept?.(rezept)
    const x = jetzt.current
    if (x.geladen !== "ja" || x.phase !== "bereit" || istErgebnisOrdner(x.ort)) return
    if (rezeptUhr.current) clearTimeout(rezeptUhr.current)
    const r = runde.current
    rezeptUhr.current = setTimeout(() => { void planen(x.ort, x.rekursiv, rezept, r) }, 350)
  }, [planen, setze])

  const setRekursiv = useCallback((rekursiv: boolean) => {
    setze({ rekursiv })
    jetzt.current = { ...jetzt.current, rekursiv }
    if (jetzt.current.geladen === "ja") void laden()
  }, [laden, setze])

  /** Aus den Kacheln heraus: alles darunter oder nur die Tracks dieses Ordners laden. */
  const ladenMit = useCallback((rekursiv: boolean) => {
    setze({ rekursiv })
    jetzt.current = { ...jetzt.current, rekursiv }
    void laden()
  }, [laden, setze])

  const schreiben = useCallback(async () => {
    const { ort, rekursiv, rezept } = jetzt.current
    const r = runde.current
    if (dienst.hintergrund.laeuft()) return
    abbruch.current = new AbortController()
    const frei = dienst.hintergrund.vonHand(ort)
    vonHand.current = true
    setze((x) => ({ phase: "laeuft", fehler: "", lauf: { schritt: "", nr: 0, gesamt: x.zeilen.length }, zeilen: x.zeilen.map((z) => ({ ...z, zustand: "wartet", meldung: "" })) }))
    // Das Ende merkt sich der Ablauf selbst: `jetzt` folgt erst mit dem nächsten Zeichnen.
    let ende = false
    try {
      for await (const m of dienst.lauf(ort, rekursiv, abbruch.current.signal, rezept)) {
        if (r !== runde.current) return
        if (m.art === "fortschritt") setze((x) => ({ zeilen: mitMeldung(x.zeilen, m), lauf: { schritt: m.schritt, nr: m.nr, gesamt: m.gesamt } }))
        else if (m.art === "ergebnis") {
          ende = true
          const hinweise = Array.isArray(m.ergebnis.hinweise) ? (m.ergebnis.hinweise as unknown[]).map(String) : []
          setze((x) => ({ zeilen: mitErgebnis(x.zeilen, m.ergebnis.pruefung), ziel: m.ergebnis.ziel, phase: "fertig", fehler: hinweise.join(" · ") }))
        }
        else { ende = true; setze((x) => ({ fehler: m.text, phase: "bereit", zeilen: ohneRaedchen(x.zeilen) })) }
      }
      if (!ende && r === runde.current) setze((x) => ({ phase: "bereit", fehler: "Der Lauf endete ohne Ergebnis.", zeilen: ohneRaedchen(x.zeilen) }))
    } catch (e) {
      if (r === runde.current) setze((x) => ({ phase: "bereit", zeilen: ohneRaedchen(x.zeilen), fehler: abbruch.current?.signal.aborted ? "Angehalten. Was schon geschrieben ist, liegt im Ziel." : text(e) }))
    } finally {
      frei()
      vonHand.current = false
    }
  }, [dienst, setze])

  /** Hält an, was läuft: zuerst die eigene Arbeit von Hand, sonst den Lauf der KI. */
  const anhalten = useCallback(() => {
    if (vonHand.current) abbruch.current?.abort()
    else if (jetzt.current.ki) dienst.hintergrund.anhalten()
  }, [dienst])

  const korrigieren = useCallback(async (alt: string, interpret: string, titel: string) => {
    await dienst.korrektur(alt, interpret, titel)
    const x = jetzt.current
    if (!istErgebnisOrdner(x.ort)) await planen(x.ort, x.rekursiv, x.rezept, runde.current)
  }, [dienst, planen])

  /** Ein Cover setzen, aus einem Kandidaten oder einem eigenen Bild; nur in fertigen Ordnern (15.3). */
  const coverSetzen = useCallback(async (id: string, quelle: { url: string } | { bild: string }) => {
    const z = jetzt.current.zeilen.find((x) => x.id === id)
    if (!z?.pfad) return { gesetzt: false, grund: "Diese Datei ist noch nicht geschrieben." }
    const r = await dienst.coverSetzen(z.pfad, quelle)
    if (r.gesetzt && r.px) setze((x) => ({ zeilen: mitCover(x.zeilen, id, r.px!) }))
    return r
  }, [dienst, setze])

  const originalLoeschen = useCallback(async (bestaetigt: boolean) => {
    const ort = jetzt.current.ort
    const a = await dienst.aufraeumen(ort, bestaetigt)
    if (a.geloescht) await oeffnen(elternPfad(ort))
    return a
  }, [dienst, oeffnen])

  const einstellen = useCallback(async (e: { korrekturliste?: string; musikordner?: string; discogs_schluessel?: string }) => {
    await dienst.einstellungen(e)
    setze({ zustand: await dienst.zustand() })
  }, [dienst, setze])

  /** Der Soulseek-Zugang und die Suche; danach weiß der Zustand, ob Soulseek eingerichtet ist. */
  const soulseekSetzen = useCallback(async (werte: Record<string, unknown>) => {
    const r = await dienst.soulseek(werte)
    setze({ zustand: await dienst.zustand() })
    return r
  }, [dienst, setze])

  /** In einem fertigen Ordner nur Stil und Jahr neu, oder nur die Cover neu prüfen (15.8); danach neu lesen. */
  const nachziehen = useCallback(async (was: "stil_jahr" | "cover") => {
    const { ort } = jetzt.current
    // Nicht neben einem Lauf der KI: Beide schrieben sonst in dieselben Dateien.
    if (dienst.hintergrund.laeuft()) return
    const frei = dienst.hintergrund.vonHand(ort)
    // Wechselt der Mensch währenddessen den Ordner, gehört nichts mehr hiervon in die Maske (Kimi, 06.10.2026).
    const r = runde.current
    setze({ phase: "laeuft", fehler: "", lauf: { schritt: was, nr: 0, gesamt: jetzt.current.zeilen.length } })
    try {
      if (was === "cover") {
        const c = await dienst.coverNachzug(ort)
        if (r !== runde.current) return
        if (c.grund) setze({ fehler: String(c.grund) })
      } else {
        for await (const m of dienst.stilJahr(ort)) {
          if (r !== runde.current) return
          if (m.art === "fortschritt") setze((x) => ({ zeilen: mitMeldung(x.zeilen, m), lauf: { schritt: m.schritt, nr: m.nr, gesamt: m.gesamt } }))
          else if (m.art === "fehler") setze({ fehler: m.text })
          else if (m.ergebnis.grund) setze({ fehler: String(m.ergebnis.grund) })
        }
      }
    } catch (e) {
      if (r === runde.current) setze({ fehler: text(e) })
    } finally {
      frei()
    }
    if (r === runde.current) await laden(ort)
  }, [dienst, laden, setze])

  return {
    s, dienst,
    setQuelle: (quelle: Quelle) => setze({ quelle }),
    soulseekSetzen, nachziehen,
    verbinden, oeffnen, laden, ladenMit, setRezept, setRekursiv, schreiben, anhalten, korrigieren, coverSetzen, originalLoeschen, einstellen,
    waehlen: (auswahl: string | null) => setze({ auswahl }),
    setFilter: (filter: Filter) => setze({ filter }),
  }
}

export type TrackForgeSteuerung = ReturnType<typeof useTrackForge>
