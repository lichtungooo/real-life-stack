// Die Kapsel mit ihren Daten (DEFINITION 14.8 bis 14.10, 14.14). Nachgeladen aus
// `spiel-hud-host.tsx`: Wer das Widget nicht gewählt hat, lädt weder die
// Kapsel noch Spielstand, Reihen und Erfolge (Budget).

import { useCallback, useEffect, useMemo, useState } from "react"
import { useCurrentGroup, useMembers, useOptionalItemFocus } from "@real-life-stack/toolkit"
import { SPIELPAKET_MACHER, kaskadeSeit, naechsteQuests, type Spielstand } from "@trustdonation/core"
import SpielHud from "@trustdonation/ui/spiel-hud"
import { useMeinSpielstand } from "./use-spielstand"

export default function SpielHudDaten() {
  const fokus = useOptionalItemFocus()
  const space = useCurrentGroup()
  const { data: mitglieder } = useMembers(space?.id ?? null)
  const { stand, gefaehrten, eingabe, ich, eigeneErfolge, eigeneItems } = useMeinSpielstand()
  // Was der Mensch schon gesehen hat (14.14, Regel 2): der Browser merkt es sich je Space und Mensch.
  // Beim ersten Besuch nur der Zeitpunkt: Alles, was davor begann, gilt als gesehen, sonst flösse das
  // ganze Leben auf einmal. Weil die Teilnahme ihre Zeit trägt, ist egal, wann die Daten eintreffen
  // (Kimi, 07.10.2026: eine Menge aus noch leeren Daten wäre gespeichert worden).
  const schluessel = ich && space ? `td:spiel-gesehen:${space.id}:${ich.id}` : null
  const [gemerkt, setGemerkt] = useState<Gesehen | null>(null)
  useEffect(() => {
    if (!schluessel) { setGemerkt(null); return }
    const da = gesehenLesen(schluessel)
    const anfang = da ?? { ab: new Date().toISOString(), ids: new Set<string>() }
    if (!da) gesehenSchreiben(schluessel, anfang)
    setGemerkt(anfang)
  }, [schluessel])
  const gesehen = useMemo(() => (gemerkt ? gesehenIn(stand, gemerkt) : null), [stand, gemerkt])
  const kaskade = useMemo(() => (gesehen && ich ? kaskadeSeit(eingabe, gesehen) : null), [eingabe, gesehen, ich])
  const onGesehen = useCallback(() => {
    if (!schluessel || !kaskade || !gemerkt) return
    const neu = { ab: gemerkt.ab, ids: new Set([...gemerkt.ids, ...kaskade.neu.map((q) => q.quest.id)]) }
    gesehenSchreiben(schluessel, neu)
    setGemerkt(neu)
  }, [schluessel, kaskade, gemerkt])
  const naechste = useMemo(() => naechsteQuests(stand, ich?.id), [stand, ich])
  // Namen aus den Mitgliedern des Space; die Beispielwelt bestätigt als „Beispielwelt“.
  const mitNamen = useMemo(() => gefaehrten.map((g) => ({
    ...g,
    name: g.id === "beispielwelt" ? "Beispielwelt" : mitglieder?.find((m) => m.id === g.id)?.displayName?.trim() || "Jemand aus deinem Netz",
  })), [gefaehrten, mitglieder])
  return (
    <SpielHud
      stand={stand}
      paketName={SPIELPAKET_MACHER.name}
      bereiche={SPIELPAKET_MACHER.bereiche}
      angemeldet={Boolean(ich)}
      person={ich ? { name: ich.displayName ?? null, bild: ich.avatarUrl ?? null } : null}
      eigeneErfolge={eigeneErfolge}
      eigeneItems={eigeneItems}
      naechste={naechste}
      gefaehrten={mitNamen}
      kaskade={kaskade}
      onGesehen={onGesehen}
      zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
    />
  )
}

/** Was gesehen ist: der Zeitpunkt des ersten Besuchs und die Quests, deren Kaskade gezeigt wurde. */
export interface Gesehen {
  ab: string
  ids: Set<string>
}

/** Gesehen sind die gemerkten Quests und jede bestätigte, deren Teilnahme vor dem ersten Besuch begann. */
export function gesehenIn(stand: Spielstand, g: Gesehen): Set<string> {
  const aus = new Set(g.ids)
  for (const q of stand.quests) if (q.stand === "bestaetigt" && (q.teilnahme.zeit ?? "") < g.ab) aus.add(q.quest.id)
  return aus
}

function gesehenLesen(schluessel: string): Gesehen | null {
  try {
    const roh = localStorage.getItem(schluessel)
    if (roh === null) return null
    const d = JSON.parse(roh) as unknown
    const liste = (x: unknown) => new Set(Array.isArray(x) ? x.filter((y): y is string => typeof y === "string") : [])
    if (Array.isArray(d)) return { ab: "", ids: liste(d) }
    if (d && typeof d === "object") {
      const o = d as { ab?: unknown; ids?: unknown }
      return { ab: typeof o.ab === "string" ? o.ab : "", ids: liste(o.ids) }
    }
    return null
  } catch {
    return null
  }
}

function gesehenSchreiben(schluessel: string, g: Gesehen): void {
  try { localStorage.setItem(schluessel, JSON.stringify({ ab: g.ab, ids: [...g.ids] })) } catch { /* ohne Speicher zeigt die Welt die Kaskade bis zum Neuladen */ }
}
