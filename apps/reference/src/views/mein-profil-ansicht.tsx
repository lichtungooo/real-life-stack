// Die Ansicht des eigenen Profils (DEFINITION 9.1, 9.3), nachgeladen aus
// `mein-profil.tsx`: Reiter je Gesicht, Real Life Profil im Home, Blind Date
// bis zu Antons Spiegel als Eintrag im Netzwerk.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { hasGroups, hasGroupScope, type DataInterface, type Group, type Item, type User } from "@real-life-stack/data-interface"
import { BLIND_DATE, MUSTER_BLIND_DATE, MUSTER_PERSON, PERSON_PROFIL, gesichterFuer, istEigenesBlindDate, komponenteAktiv, neuesBlindDate, sichtbarkeitSetzen, type Sichtbarkeit } from "@trustdonation/core"
import { ersterStand, meinProfilSpeichern } from "./mein-profil"

const PersonProfilVoll = lazy(() => import("@trustdonation/ui/person-profil").then((m) => ({ default: m.PersonProfilVoll })))
const ProfilReiter = lazy(() => import("@trustdonation/ui/person-profil").then((m) => ({ default: m.ProfilReiter })))
const BlindDateVoll = lazy(() => import("@trustdonation/ui/blind-date").then((m) => ({ default: m.BlindDateVoll })))

type Roh = Record<string, unknown>

/**
 * Der Connector kommt von der App (wie bei Antons Profil-Panel), nicht aus
 * einem Haken: Das Panel steht auch dort, wo kein Connector-Rahmen ist.
 */
export default function MeinProfilAnsicht({ connector, persoenlich, ich, bio, offen, onOffen, profilLink }: {
  connector: DataInterface
  /** `null`: Beispielwelt, dort ein Musterprofil zum Ansehen. */
  persoenlich: string | null
  ich: User | null | undefined
  bio: string
  offen: boolean
  onOffen: (an: boolean) => void
  profilLink: string
}) {
  const did = ich?.id ?? ""
  const [eintrag, setEintrag] = useState<Item | null>(null)
  useEffect(() => {
    if (!did || !persoenlich) return
    const o = connector.observeItem(did)
    setEintrag(o.current)
    return o.subscribe((i) => setEintrag(i))
  }, [connector, did, persoenlich])
  const kann = Boolean(did && persoenlich)
  const vorhanden = Boolean(eintrag && eintrag.type === "person")
  const daten = useMemo<Roh>(() => (vorhanden ? (eintrag!.data as Roh) : ersterStand(ich ?? null, bio)), [vorhanden, eintrag, ich, bio])

  const speichern = useCallback(async (data: Roh) => {
    if (!persoenlich) throw new Error("Ohne persönlichen Space lässt sich das Profil nicht speichern.")
    await meinProfilSpeichern(connector, { did, persoenlich, vorhanden, data })
  }, [connector, did, persoenlich, vorhanden])

  const bearbeitung = useMemo(() => (kann ? { daten, speichern: (aenderung: Roh) => speichern((aenderung.data ?? {}) as Roh) } : undefined), [kann, daten, speichern])
  const onSichtbarkeit = useCallback((feld: string, stufe: Sichtbarkeit) => speichern(sichtbarkeitSetzen(daten, feld, stufe)), [daten, speichern])

  // Die Gesichter des einen Profils als Reiter (DEFINITION 9.3).
  const groups = useGruppen(connector)
  const gesichter = useMemo(() => gesichterFuer(groups.map((g) => ({ data: g.data as Roh | undefined }))), [groups])
  const [gesicht, setGesicht] = useState(PERSON_PROFIL)
  const aktiv = gesichter.some((g) => g.id === gesicht) ? gesicht : PERSON_PROFIL
  const reiter = <ProfilReiter gesichter={gesichter} aktiv={aktiv} onWahl={setGesicht} />
  const blindDate = useEigenesBlindDate(connector, kann ? did : "", groups, ich?.displayName)

  return (
    <Suspense fallback={null}>
      {aktiv === BLIND_DATE ? (
        blindDate
          ? <BlindDateVoll daten={blindDate.daten} offen={offen} onOffen={onOffen} bearbeitung={blindDate.bearbeitung} kennung={did} betrachterDid={did} reiter={reiter} />
          : <BlindDateVoll daten={MUSTER_BLIND_DATE as Roh} offen={offen} onOffen={onOffen} reiter={reiter} />
      ) : kann ? (
        <PersonProfilVoll daten={daten} offen={offen} onOffen={onOffen} bearbeitung={bearbeitung} onSichtbarkeit={onSichtbarkeit} did={did} profilLink={profilLink} reiter={reiter} />
      ) : (
        <PersonProfilVoll daten={MUSTER_PERSON as Roh} offen={offen} onOffen={onOffen} reiter={reiter}
          hinweis={<p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm shadow-sm dark:bg-amber-950">Beispielwelt: ein Musterprofil zum Ansehen. Dein eigenes Profil legst du an, wenn du eingeloggt bist.</p>} />
      )}
    </Suspense>
  )
}

/** Die Spaces des Menschen, ohne Haken: Das Panel steht auch ohne Connector-Rahmen. */
function useGruppen(connector: DataInterface): Group[] {
  const [groups, setGroups] = useState<Group[]>([])
  useEffect(() => {
    if (!hasGroups(connector)) return
    const o = connector.observeGroups()
    setGroups(o.current ?? [])
    return o.subscribe((g) => setGroups(g ?? []))
  }, [connector])
  return groups
}

/**
 * Das eigene Blind-Date-Gesicht (DEFINITION 9.3, Übergang): Bis Antons
 * Spiegel verdrahtet ist, liegt es als Eintrag im ersten Space mit der
 * Komponente Blind Date (9.2.1). Fehlt er, legt das erste Speichern ihn an.
 * Ohne eigene Identität (Beispielwelt) gibt es keins.
 */
function useEigenesBlindDate(connector: DataInterface, did: string, groups: Group[], name: string | undefined) {
  const space = groups.find((g) => komponenteAktiv(g.data as Roh | undefined, BLIND_DATE)) ?? null
  const spaceId = space?.id ?? null
  const [eintrag, setEintrag] = useState<Item | null>(null)
  const angelegt = useRef<string | null>(null)
  useEffect(() => {
    setEintrag(null)
    angelegt.current = null
    if (!did || !spaceId || !hasGroupScope(connector)) return
    const o = connector.observe({ type: "person", createdBy: did, group: spaceId })
    const waehlen = (liste: Item[] | null | undefined) => setEintrag((liste ?? []).find((i) => istEigenesBlindDate(i as never, did)) ?? null)
    waehlen(o.current)
    return o.subscribe(waehlen)
  }, [connector, did, spaceId])
  const daten = useMemo<Roh>(() => (eintrag ? (eintrag.data as Roh) : neuesBlindDate(name)), [eintrag, name])
  const id = eintrag?.id ?? null
  const bearbeitung = useMemo(() => {
    if (!did || !spaceId || !hasGroupScope(connector)) return undefined
    const c = connector
    return {
      daten,
      speichern: async (aenderung: Roh) => {
        const data = (aenderung.data ?? {}) as Roh
        const vorhanden = id ?? angelegt.current
        if (vorhanden) { await c.updateItem(vorhanden, { data }); return }
        const neu = await c.createItem({ type: "person", createdBy: did, data }, { group: spaceId })
        angelegt.current = neu.id
      },
    }
  }, [connector, did, spaceId, id, daten])
  return bearbeitung ? { daten, bearbeitung } : null
}
