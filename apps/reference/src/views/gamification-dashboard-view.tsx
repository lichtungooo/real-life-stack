// Das Gamification Dashboard des Real Life Game als Modul (DEFINITION 14.12),
// die Bindung.
//
// Nachgeladen aus `module-register.tsx`. Der Spielstand kommt aus
// `useMeinSpielstand`, die Teilnahmen aller aus den Records `attends`; daraus
// rechnet td-core die Rangliste über Quests und den nächsten Schritt. Die Wahl
// der Bausteine (14.13) liegt im Speicher dieses Browsers, je Space und Mensch:
// Anton hat keinen privaten Ort für Einstellungen je Mensch.

import { useMemo, useState } from "react"
import { hasRelationRecords, type RelationRecord } from "@real-life-stack/data-interface"
import { useConnector, useCurrentGroup, useOptionalItemFocus } from "@real-life-stack/toolkit"
import {
  SPIELPAKET_MACHER, TEILNAHME_PRAEDIKAT, gamificationWahlAus, naechsteQuests, questRangliste, teilnahmeAusRecord, type GamificationWahl,
} from "@trustdonation/core"
import GamificationDashboard from "@trustdonation/ui/gamification-dashboard"
import { useAktuell, vorhanden } from "./use-aktuell"
import { useMeinSpielstand } from "./use-spielstand"

const schluessel = (space: string | undefined, mensch: string | undefined) => `td:gamification-dashboard:${space ?? "ohne-space"}:${mensch ?? "gast"}`

function lesen(k: string): GamificationWahl | null {
  try {
    const roh = window.localStorage.getItem(k)
    return roh ? gamificationWahlAus(JSON.parse(roh)) : null
  } catch {
    return null
  }
}

function schreiben(k: string, wahl: GamificationWahl | null) {
  try {
    if (wahl) window.localStorage.setItem(k, JSON.stringify(wahl))
    else window.localStorage.removeItem(k)
  } catch {
    // Ohne Speicher (privates Fenster) gilt die Liste ohne Wahl (14.13, Regel 5).
  }
}

export default function GamificationDashboardView() {
  const connector = useConnector()
  const fokus = useOptionalItemFocus()
  const { stand, ich, eigeneErfolge, eigeneItems } = useMeinSpielstand()
  const lesbar = hasRelationRecords(connector)
  const quelle = useMemo(() => (lesbar ? connector.observeRelationRecords({ predicate: TEILNAHME_PRAEDIKAT }) : null), [connector, lesbar])
  const records = useAktuell<RelationRecord>(quelle)
  const rangliste = useMemo(
    () => (lesbar ? questRangliste(Object.values(stand.reihen.quest), records.map(teilnahmeAusRecord).filter(vorhanden)) : null),
    [lesbar, stand, records],
  )
  const naechste = useMemo(() => naechsteQuests(stand, ich?.id), [stand, ich])
  const space = useCurrentGroup()
  const k = schluessel(space?.id, ich?.id)
  // Je Schlüssel gemerkt: Ein Wechsel von Space oder Mensch liest neu.
  const [gemerkt, setGemerkt] = useState<{ k: string; wahl: GamificationWahl | null }>(() => ({ k, wahl: lesen(k) }))
  const wahl = gemerkt.k === k ? gemerkt.wahl : lesen(k)
  const onWahl = (neu: GamificationWahl | null) => {
    schreiben(k, neu)
    setGemerkt({ k, wahl: neu })
  }
  return (
    <GamificationDashboard
      stand={stand}
      paketName={SPIELPAKET_MACHER.name}
      bereiche={SPIELPAKET_MACHER.bereiche}
      angemeldet={Boolean(ich)}
      person={ich ? { name: ich.displayName ?? null, bild: ich.avatarUrl ?? null } : null}
      eigeneErfolge={eigeneErfolge}
      eigeneItems={eigeneItems}
      rangliste={rangliste}
      naechste={naechste}
      wahl={wahl}
      onWahl={onWahl}
      zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
    />
  )
}
