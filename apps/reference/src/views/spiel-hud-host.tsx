// Das HUD des Real Life Game als Widget (DEFINITION 14.8), die Bindung.
//
// Erscheint nur in einem Space, der das Widget unter Erweiterungen gewählt
// hat (`Group.data.widgets`). Holt Quests, die eigenen Teilnahmen (Record
// `attends`) und die Bestätigungen; Spielstand und Erfolge (14.9) kommen aus
// td-core, die eigenen Tätigkeiten und Erfolge des Space aus `Group.data`.

import { lazy, Suspense, useMemo } from "react"
import { hasConfirmations, hasConfirmationWriter, hasRelationRecords, type ConfirmationView, type RelationRecord } from "@real-life-stack/data-interface"
import { useConnector, useCurrentGroup, useItems, useOptionalCurrentUser, useOptionalItemFocus } from "@real-life-stack/toolkit"
import {
  SPIELPAKET_MACHER,
  SPIEL_HUD,
  TEILNAHME_PRAEDIKAT,
  beispielBestaetigungAus,
  erfolgeAusSpace,
  questAus,
  spielstand,
  taetigkeitenAusSpace,
  teilnahmeAusRecord,
  widgetAktiv,
  type Bestaetigung,
} from "@trustdonation/core"
import { useAktuell, vorhanden } from "./use-aktuell"

// Nachgeladen: Wer das Widget nicht gewählt hat, lädt es nie (Budget).
const SpielHud = lazy(() => import("@trustdonation/ui/spiel-hud"))

export function SpielHudHost() {
  const space = useCurrentGroup()
  if (!widgetAktiv(space?.data as Record<string, unknown> | undefined, SPIEL_HUD)) return null
  return <SpielHudDaten />
}

function SpielHudDaten() {
  const space = useCurrentGroup()
  const connector = useConnector()
  const fokus = useOptionalItemFocus()
  const { data: ich } = useOptionalCurrentUser()
  const { data: questItems } = useItems({ type: "quest" })
  const recordQuelle = useMemo(
    () => (ich && hasRelationRecords(connector) ? connector.observeRelationRecords({ predicate: TEILNAHME_PRAEDIKAT, from: `global:${ich.id}` }) : null),
    [connector, ich],
  )
  const bestaetigungsQuelle = useMemo(() => (hasConfirmations(connector) ? connector.observeConfirmations() : null), [connector])
  const records = useAktuell<RelationRecord>(recordQuelle)
  const bestaetigungen = useAktuell<ConfirmationView>(bestaetigungsQuelle)
  const ohneBestaetiger = !hasConfirmationWriter(connector)
  const spaceDaten = space?.data as Record<string, unknown> | undefined
  const eigeneTaetigkeiten = useMemo(() => taetigkeitenAusSpace(spaceDaten?.taetigkeiten).eigene, [spaceDaten?.taetigkeiten])
  const eigeneErfolge = useMemo(() => erfolgeAusSpace(spaceDaten?.erfolge).eigene, [spaceDaten?.erfolge])

  const stand = useMemo(() => {
    const quests = (questItems ?? []).map((i) => questAus(i.id, i.data as Record<string, unknown>, i.createdBy ?? null)).filter(vorhanden)
    const alle: Bestaetigung[] = [...bestaetigungen, ...records.map(beispielBestaetigungAus).filter(vorhanden)]
    return spielstand({
      person: ich?.id ?? "",
      quests,
      teilnahmen: records.map(teilnahmeAusRecord).filter(vorhanden),
      bestaetigungen: alle,
      eigene: eigeneTaetigkeiten,
      beispielwelt: ohneBestaetiger,
    })
  }, [questItems, records, bestaetigungen, ich, ohneBestaetiger, eigeneTaetigkeiten])

  return (
    <Suspense fallback={null}>
      <SpielHud
        stand={stand}
        paketName={SPIELPAKET_MACHER.name}
        bereiche={SPIELPAKET_MACHER.bereiche}
        angemeldet={Boolean(ich)}
        person={ich ? { name: ich.displayName ?? null, bild: ich.avatarUrl ?? null } : null}
        eigeneErfolge={eigeneErfolge}
        zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
      />
    </Suspense>
  )
}
