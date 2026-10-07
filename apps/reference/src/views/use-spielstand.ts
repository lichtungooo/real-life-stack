// Der Spielstand des angemeldeten Menschen (DEFINITION 14.8 bis 14.10).
//
// Eine Quelle für HUD und Quest: alle Quests, die eigenen Teilnahmen (Record
// `attends`), die Bestätigungen und die eigenen Tätigkeiten und Erfolge des
// Space. Gerechnet wird in td-core.

import { useMemo } from "react"
import { hasConfirmations, hasConfirmationWriter, hasRelationRecords, type ConfirmationView, type RelationRecord } from "@real-life-stack/data-interface"
import { useConnector, useCurrentGroup, useItems, useOptionalCurrentUser } from "@real-life-stack/toolkit"
import {
  TEILNAHME_PRAEDIKAT,
  beispielBestaetigungAus,
  erfolgeAusSpace,
  gefaehrten as gefaehrtenAus,
  itemsAusSpace,
  questAus,
  spielstand,
  taetigkeitenAusSpace,
  teilnahmeAusRecord,
  type Bestaetigung,
} from "@trustdonation/core"
import { useAktuell, vorhanden } from "./use-aktuell"

export function useMeinSpielstand() {
  const space = useCurrentGroup()
  const connector = useConnector()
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
  const eigeneItems = useMemo(() => itemsAusSpace(spaceDaten?.items).eigene, [spaceDaten?.items])

  const { stand, gefaehrten, eingabe } = useMemo(() => {
    const quests = (questItems ?? []).map((i) => questAus(i.id, i.data as Record<string, unknown>, i.createdBy ?? null)).filter(vorhanden)
    const alle: Bestaetigung[] = [...bestaetigungen, ...records.map(beispielBestaetigungAus).filter(vorhanden)]
    const eingabe = {
      person: ich?.id ?? "",
      quests,
      teilnahmen: records.map(teilnahmeAusRecord).filter(vorhanden),
      bestaetigungen: alle,
      eigene: eigeneTaetigkeiten,
      beispielwelt: ohneBestaetiger,
    }
    // Die Gefährten aus denselben Bestätigungen wie der Spielstand (14.14).
    return { stand: spielstand(eingabe), gefaehrten: gefaehrtenAus(eingabe), eingabe }
  }, [questItems, records, bestaetigungen, ich, ohneBestaetiger, eigeneTaetigkeiten])

  // `eingabe`: was den Spielstand ergibt; die Kaskade rechnet daraus „vorher“ (14.14, Schritt 4).
  return { stand, gefaehrten, eingabe, ich: ich ?? null, eigeneErfolge, eigeneItems }
}
