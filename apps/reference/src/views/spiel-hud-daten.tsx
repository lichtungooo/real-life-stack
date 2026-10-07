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
  const schluessel = ich && space ? `td:spiel-gesehen:${space.id}:${ich.id}` : null
  const [gesehen, setGesehen] = useState<Set<string> | null>(null)
  useEffect(() => {
    if (!schluessel) { setGesehen(null); return }
    const gemerkt = gesehenLesen(schluessel)
    // Beim ersten Mal gilt alles schon Bestätigte als gesehen; sonst flösse das ganze Leben auf einmal.
    const anfang = gemerkt ?? bestaetigteIds(stand)
    if (!gemerkt) gesehenSchreiben(schluessel, anfang)
    setGesehen(anfang)
  }, [schluessel]) // eslint-disable-line react-hooks/exhaustive-deps
  const kaskade = useMemo(() => (gesehen && ich ? kaskadeSeit(eingabe, gesehen) : null), [eingabe, gesehen, ich])
  const onGesehen = useCallback(() => {
    if (!schluessel || !kaskade) return
    const neu = new Set([...(gesehen ?? []), ...kaskade.neu.map((q) => q.quest.id)])
    gesehenSchreiben(schluessel, neu)
    setGesehen(neu)
  }, [schluessel, kaskade, gesehen])
  const naechste = useMemo(() => naechsteQuests(stand, ich?.id), [stand, ich])
  // Namen aus den Mitgliedern des Space; die Beispielwelt bestätigt als „Beispielwelt“.
  const mitNamen = useMemo(() => gefaehrten.map((g) => ({
    ...g,
    name: g.id === "beispielwelt" ? "Beispielwelt" : mitglieder?.find((m) => m.id === g.id)?.displayName ?? "Ein Mensch aus deinem Netz",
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

function bestaetigteIds(stand: Spielstand): Set<string> {
  return new Set(stand.quests.filter((q) => q.stand === "bestaetigt").map((q) => q.quest.id))
}

function gesehenLesen(schluessel: string): Set<string> | null {
  try {
    const roh = localStorage.getItem(schluessel)
    if (roh === null) return null
    const liste = JSON.parse(roh)
    return Array.isArray(liste) ? new Set(liste.filter((x): x is string => typeof x === "string")) : null
  } catch {
    return null
  }
}

function gesehenSchreiben(schluessel: string, ids: Set<string>): void {
  try { localStorage.setItem(schluessel, JSON.stringify([...ids])) } catch { /* ohne Speicher zeigt die Welt die Kaskade bis zum Neuladen */ }
}
