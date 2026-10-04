// Das Dashboard des Real Life Game als Modul (DEFINITION 14.12), die Bindung.
//
// Nachgeladen aus `module-register.tsx`. Der Spielstand kommt aus
// `useMeinSpielstand`, die Teilnahmen aller aus den Records `attends`; daraus
// rechnet td-core die Rangliste über Quests und den nächsten Schritt.

import { useMemo } from "react"
import { hasRelationRecords, type RelationRecord } from "@real-life-stack/data-interface"
import { useConnector, useOptionalItemFocus } from "@real-life-stack/toolkit"
import { SPIELPAKET_MACHER, TEILNAHME_PRAEDIKAT, naechsteQuests, questRangliste, teilnahmeAusRecord } from "@trustdonation/core"
import SpielDashboard from "@trustdonation/ui/spiel-dashboard"
import { useAktuell, vorhanden } from "./use-aktuell"
import { useMeinSpielstand } from "./use-spielstand"

export default function SpielDashboardView() {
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
  return (
    <SpielDashboard
      stand={stand}
      paketName={SPIELPAKET_MACHER.name}
      bereiche={SPIELPAKET_MACHER.bereiche}
      angemeldet={Boolean(ich)}
      person={ich ? { name: ich.displayName ?? null, bild: ich.avatarUrl ?? null } : null}
      eigeneErfolge={eigeneErfolge}
      eigeneItems={eigeneItems}
      rangliste={rangliste}
      naechste={naechste}
      zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
    />
  )
}
