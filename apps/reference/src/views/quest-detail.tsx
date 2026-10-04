// Die Quest im Panel (DEFINITION 14.7 und 14.10), die Bindung.
//
// Holt die Teilnahmen an dieser Quest, die Bestätigungen und den ganzen
// Spielstand des angemeldeten Menschen; was daraus folgt, rechnet td-core.
// Nachgeladen aus type-register.tsx, damit das Spiel den Hauptteil nicht
// belastet (Budget).

import { lazy, Suspense, useMemo } from "react"
import {
  hasConfirmations,
  hasConfirmationWriter,
  hasRelationRecords,
  hasRelationRecordWriter,
  type ConfirmationView,
  type RelationRecord,
} from "@real-life-stack/data-interface"
import {
  useConnector,
  useCurrentGroup,
  useMembers,
  useOptionalCreate,
  useOptionalCurrentUser,
  useOptionalItemFocus,
  type ItemSlotProps,
} from "@real-life-stack/toolkit"
import {
  TEILNAHME_PRAEDIKAT,
  beispielBestaetigungAus,
  darfAnnehmen,
  questAus,
  reiheFuer,
  teilnahmeAusRecord,
  type Bestaetigung,
  type Rolle,
  type Teilnahme,
} from "@trustdonation/core"
import { useAktuell, vorhanden } from "./use-aktuell"
import { useMeinSpielstand } from "./use-spielstand"

const QuestSeite = lazy(() => import("@trustdonation/ui/quest"))

export default function QuestDetail({ item }: ItemSlotProps) {
  const connector = useConnector()
  const space = useCurrentGroup()
  const { data: ich } = useOptionalCurrentUser()
  const { data: mitglieder } = useMembers(space?.id ?? null)
  const recordQuelle = useMemo(
    () => (hasRelationRecords(connector) ? connector.observeRelationRecords({ predicate: TEILNAHME_PRAEDIKAT, to: `item:${item.id}` }) : null),
    [connector, item.id],
  )
  const bestaetigungsQuelle = useMemo(() => (hasConfirmations(connector) ? connector.observeConfirmations() : null), [connector])
  const records = useAktuell<RelationRecord>(recordQuelle)
  const bestaetigungen = useAktuell<ConfirmationView>(bestaetigungsQuelle)
  const ohneBestaetiger = !hasConfirmationWriter(connector)
  const teilnahmen = useMemo<Teilnahme[]>(() => records.map(teilnahmeAusRecord).filter(vorhanden), [records])
  const alleBestaetigungen = useMemo<Bestaetigung[]>(
    () => [...bestaetigungen, ...records.map(beispielBestaetigungAus).filter(vorhanden)],
    [bestaetigungen, records],
  )
  const titel = typeof item.data?.title === "string" ? item.data.title : "Quest"

  const handlungen = useMemo(() => {
    if (!ich || !hasRelationRecordWriter(connector)) return undefined
    const meinRecord = records.find((r) => r.from === `global:${ich.id}`)
    const setzen = (felder: Record<string, unknown>) =>
      meinRecord
        ? connector.updateRelationRecord(meinRecord.id, { fields: { ...(meinRecord.fields ?? {}), ...felder } })
        : connector.createRelationRecord({ predicate: TEILNAHME_PRAEDIKAT, from: `global:${ich.id}`, to: `item:${item.id}`, fields: felder })
    return {
      beobachten: () => setzen({ stand: "beobachtet" }),
      annehmen: () => setzen({ stand: "angenommen" }),
      melden: (rolle: Rolle) => setzen({ stand: "gemeldet", rolle, gemeldetAm: new Date().toISOString() }),
      bestaetigen: hasConfirmationWriter(connector)
        ? (id: string) => connector.issueConfirmation({ subjectId: id, claim: `Teilnahme an der Quest „${titel}“ bestätigt`, relations: [{ predicate: "attests", target: id }] })
        : undefined,
      beispielBestaetigen: ohneBestaetiger
        ? (id: string) => {
            const r = records.find((x) => x.id === id)
            return connector.updateRelationRecord(id, { fields: { ...(r?.fields ?? {}), demoBestaetigung: new Date().toISOString() } })
          }
        : undefined,
    }
  }, [connector, ich, item.id, ohneBestaetiger, records, titel])

  const name = (person: string) =>
    mitglieder?.find((m) => m.id === person)?.displayName ?? (person === ich?.id ? (ich.displayName ?? "du") : "ein Mensch")

  // Reihe und Sperre aus meinem ganzen Spielstand (14.10): die Quest davor zählt, wenn sie für mich bestätigt ist.
  const { stand, eigeneItems } = useMeinSpielstand()
  const fokus = useOptionalItemFocus()
  const anlegen = useOptionalCreate()
  const quest = useMemo(() => questAus(item.id, item.data as Record<string, unknown>, item.createdBy ?? null), [item.id, item.data, item.createdBy])
  const annehmen = quest && ich ? darfAnnehmen(quest, stand, ich.id) : null

  return (
    <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />}>
      <QuestSeite
        key={item.id}
        questId={item.id}
        daten={(item.data ?? {}) as Record<string, unknown>}
        gastgeber={item.createdBy ?? null}
        ich={ich?.id ?? null}
        teilnahmen={teilnahmen}
        bestaetigungen={alleBestaetigungen}
        ohneBestaetiger={ohneBestaetiger}
        name={name}
        handlungen={handlungen}
        reihe={reiheFuer(item.id, stand)}
        reihenHinweis={stand.reihen.hinweise[item.id] ?? null}
        sperre={annehmen && !annehmen.ja ? annehmen.grund : null}
        zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
        eigeneItems={eigeneItems}
        folgequestAnlegen={anlegen && ich && ich.id === item.createdBy ? () => anlegen.startCreate("quest", { nach: `item:${item.id}` }) : undefined}
      />
    </Suspense>
  )
}
