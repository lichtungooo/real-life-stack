// App layer of the type register (spec 06).
//
// Seit 21.09.2026 leer: Das Toolkit liefert alle acht Typen samt Darstellung
// (`statement` eingeschlossen — die Resonanz kommt vollständig aus dem
// Toolkit). Eine App, die eigene Typen führt, komponiert hier ihr Manifest
// und bindet es über `setTypeManifest`, bevor sie Darstellung registriert.
//
// Import this module once, before first render (main.tsx).

import { lazy, Suspense, useMemo, type ComponentType } from "react"
import { useSearchParams } from "react-router-dom"
import { Flag } from "lucide-react"
import {
  composeTypeManifest,
  hasConfirmations,
  hasConfirmationWriter,
  hasRelationRecords,
  hasRelationRecordWriter,
  TOOLKIT_TYPE_LAYER,
  type ConfirmationView,
  type RelationRecord,
  type TypeManifestLayer,
} from "@real-life-stack/data-interface"
import { useAktuell, vorhanden } from "./views/use-aktuell"
import { useMeinSpielstand } from "./views/use-spielstand"
import {
  registerTypePresentation,
  resolveTypePresentation,
  setTypeManifest,
  useConnector,
  useCurrentGroup,
  useItemPermissions,
  useMembers,
  useOptionalCreate,
  useOptionalCurrentUser,
  useOptionalItemFocus,
  useUpdateItem,
  type ItemSlotProps,
} from "@real-life-stack/toolkit"
import {
  TAETIGKEIT_AUSWAHL,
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
import {
  traegtProfil,
  bauplanFuer,
  profilAufbauen,
  komponenteAktiv,
  traegtProjektProfil,
  traegtStiftungsProfil,
  PROJEKT_PROFIL,
  PERSON_PROFIL,
  STIFTUNGS_PROFIL,
  BLIND_DATE,
  traegtPersonProfil,
  traegtBlindDateProfil,
  istEigenesBlindDate,
  darfStiftungBearbeiten,
  uebernahmeAblehnen,
  uebernahmeAnfragen,
  uebernahmeBestaetigen,
  verwaltetSpace,
} from "@trustdonation/core"
// Nachgeladen: die Collage braucht erst, wer eine Stiftung öffnet (Budget,
// 02.10.2026, Platz für die Naht A-Cluster im Kartenadapter).
const ProfilFlaeche = lazy(() => import("@trustdonation/ui/profil-flaeche").then((m) => ({ default: m.ProfilFlaeche })))

/**
 * Das Real Life Game (DEFINITION 14.7): Die Quest ist unser erster eigener
 * Typ. Die Teilnahme ist Antons Record `attends` (Person → Quest), wie die
 * Zusage zu einer Veranstaltung: ein System-Eintrag, nie im Feed, und das
 * Prädikat steht im Katalog des signierten Speichers.
 */
const SPIEL_LAYER: TypeManifestLayer = {
  name: "trustdonation",
  definitions: [
    { id: "quest", vocabularies: [], relations: [{ predicate: "attends", itemRole: "to", otherKind: "person" }] },
  ],
}

/** The app's composed manifest: the toolkit's plus our quest. */
export const TYPE_MANIFEST = composeTypeManifest([TOOLKIT_TYPE_LAYER, SPIEL_LAYER])

setTypeManifest(TYPE_MANIFEST)

// Die Meta-Box, die das Toolkit einem Ort gibt. Einmal gelesen, bevor unsere
// Schicht dazukommt: Ein Ort ohne Profil behält genau sie.
const ORT_META: ComponentType<ItemSlotProps> = resolveTypePresentation("place").detail

/**
 * Traegt ein Ort ein Profil, steht es an der Stelle der Meta-Box.
 *
 * Die 234 recherchierten Stiftungen sind place-Items. Ohne diese Stelle
 * stehen ihre Förderbereiche, ihr Förderrahmen und ihr Antragsweg nirgends.
 * Timo am 20.09.2026: *"manche profile zeigt er garnicht an"*.
 *
 * Entschieden wird über die Felder, nicht über den Typ (Muster 4): Ein echter
 * Ort behält seine Meta-Box, eine Stiftung bekommt ihre Karte.
 *
 * Bis zum 29.09.2026 war das eine Naht in `detail-host.tsx`. Seit Antons
 * Modul-Host liegt die Detailansicht im Toolkit, und der Slot `detail` einer
 * Typ-Erweiterung ist der Haken dafür (Spec 06, Regel 17).
 */
/**
 * Profile bearbeiten (DEFINITION Teil 8): Wer darf, entscheidet Antons Regel
 * (`useItemPermissions`). Ohne Recht bekommt die Komponente nichts und zeigt
 * keinen Knopf. Gespeichert wird mit den ganzen Daten (alle Connectoren
 * ersetzen `data`); die Komponente baut sie über `abschnittSpeichern`.
 */
function useBearbeitung(item: ItemSlotProps["item"]) {
  const { canEdit } = useItemPermissions(item)
  const updateItem = useUpdateItem()
  const tags = item.tags
  return useMemo(() => (canEdit
    ? {
        daten: (item.data ?? {}) as Record<string, unknown>,
        eintrag: { tags: tags ?? [] },
        speichern: (aenderung: Record<string, unknown>) => updateItem(item.id, aenderung),
      }
    : undefined), [canEdit, item.data, item.id, tags, updateItem])
}

// Das Stiftungsprofil (DEFINITION Teil 8, zweite Komponente), nachgeladen.
const StiftungsProfilSeite = lazy(() => import("@trustdonation/ui/stiftungs-profil"))

/**
 * Profil übernehmen (DEFINITION Teil 8). Anfragen darf, wer angemeldet ist
 * und schreiben darf (Antons Regel: Mitglieder bearbeiten Inhalte); prüfen
 * und entscheiden, wer den Space verwaltet. Eine übernommene Stiftung zeigt
 * das Bearbeiten nur den Pflegenden und den Verwaltenden. Das ist Oberfläche,
 * keine Grenze: Antons Schreibrecht bleibt, wie es ist.
 */
function StiftungMitUebernahme({ item, spaceId }: ItemSlotProps & { spaceId: string | null }) {
  const bearbeitung = useBearbeitung(item)
  const updateItem = useUpdateItem()
  const { data: ich } = useOptionalCurrentUser()
  const { data: mitglieder } = useMembers(spaceId)
  const daten = (item.data ?? {}) as Record<string, unknown>
  const istAdmin = verwaltetSpace(mitglieder, ich?.id)
  const uebernahme = useMemo(() => {
    const schreiben = async (neu: Record<string, unknown> | null) => {
      if (!neu) throw new Error("Dieser Schritt passt nicht zum Stand des Eintrags.")
      await updateItem(item.id, { data: neu })
    }
    return {
      ich: bearbeitung && ich ? ich.id : null,
      istAdmin,
      anfragen: (a: { name: string; rolle: string; mail: string }) => schreiben(uebernahmeAnfragen(daten, { von: ich?.id ?? "", ...a })),
      bestaetigen: () => schreiben(uebernahmeBestaetigen(daten)),
      ablehnen: () => schreiben(uebernahmeAblehnen(daten)),
    }
  }, [bearbeitung, ich, istAdmin, daten, item.id, updateItem])
  const darf = darfStiftungBearbeiten(daten, ich?.id, istAdmin)
  return (
    <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />}>
      <StiftungsProfilSeite key={item.id} daten={daten} bearbeitung={darf ? bearbeitung : undefined} uebernahme={uebernahme} bildUrl={bildUrl} />
    </Suspense>
  )
}

function OrtOderProfil({ item }: ItemSlotProps) {
  const space = useCurrentGroup()
  const daten = (item.data ?? {}) as Record<string, unknown>
  // Hat der Space das Stiftungsprofil gewählt, zeigt eine Stiftung es; sonst
  // bleibt die bisherige Collage (oder Antons Meta-Box für einen echten Ort).
  if (komponenteAktiv(space?.data as Record<string, unknown> | undefined, STIFTUNGS_PROFIL) && traegtStiftungsProfil(daten)) {
    return <StiftungMitUebernahme item={item} spaceId={space?.id ?? null} />
  }
  const bauplan = traegtProfil(daten) ? bauplanFuer(daten) : null
  const profil = bauplan ? profilAufbauen(daten, bauplan) : null
  if (!profil) return <ORT_META item={item} />
  return (
    <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />}>
      <ProfilFlaeche
        profil={profil}
        farbe={typeof daten.color === "string" ? daten.color : undefined}
        quelle={typeof daten.quelle === "string" ? daten.quelle : undefined}
        ordnungsId={item.id}
      />
    </Suspense>
  )
}

registerTypePresentation("trustdonation", {
  extensions: [
    { id: "place", detail: OrtOderProfil },
    // Projekte (Timo, 01.10.2026): auf der Karte rund, ohne Spitze, in
    // Waldgrün mit Spross. Antons `project` bringt keine Felder mit; ohne
    // den Ort liesse sich ein Projekt nicht auf die Karte setzen. Das Feld
    // `address` mit dem Location-Widget schreibt Adresse und Position, wie
    // beim Ort. `marker` ist die Naht A-Marker (NAEHTE.md): die Vorgabe der
    // Art, wo ein Projekt keine eigene Farbe oder kein eigenes Symbol traegt.
    {
      id: "project",
      fields: [
        { key: "title", widget: "title", pos: "head" },
        { key: "description", widget: "text", pos: "content", label: "Beschreibung" },
        { key: "address", widget: "location", pos: "meta" },
        { key: "tags", widget: "tags", pos: "tags" },
      ],
      // Orange aus dem trustdonation-Logo (Timo, 02.10.2026: "Stiftungen blau,
      // Projekte orange, passt genau zum Logo"). Nie gebündelt: Ein Projekt
      // bleibt über den blauen Sammelpunkten sichtbar (Naht A-Cluster).
      marker: { icon: "sprout", color: "#EA580C", shape: "round", cluster: false },
    },
    // Menschen in Tannengrün aus dem Logo, eckig (DEFINITION Teil 6, Timo
    // am 03.10.2026 freigegeben): Stiftungen blau, Projekte orange, Menschen grün.
    { id: "person", marker: { icon: "person", color: "#1B5E40", shape: "square" } },
  ],
})

// Das Project Profile (DEFINITION Teil 8, erste Komponente). Eine eigene
// Schicht, damit die Meta-Box aus Antons Feld-Register vorher feststeht:
// Ein Projekt in einem Space ohne diese Wahl behaelt genau sie. Keine Naht.
const PROJEKT_META: ComponentType<ItemSlotProps> = resolveTypePresentation("project").detail

// Nachgeladen: Wer nie ein Projekt oeffnet, laedt die Seite nie (Regel 4).
const ProjektProfilSeite = lazy(() => import("@trustdonation/ui/projekt-profil"))

/** Pfade der Instanz (`muster/garten.svg`) unter dem Basis-Pfad der App laden. */
export function bildUrl(pfad: string): string {
  // BASE_URL heisst live "/app", lokal "/": den Schraegstrich selbst setzen.
  return /^(https?:|data:)/i.test(pfad) ? pfad : `${import.meta.env.BASE_URL.replace(/\/+$/, "")}/${pfad.replace(/^\/+/, "")}`
}

function ProjektOderMeta({ item }: ItemSlotProps) {
  const space = useCurrentGroup()
  const bearbeitung = useBearbeitung(item)
  const daten = (item.data ?? {}) as Record<string, unknown>
  if (!komponenteAktiv(space?.data as Record<string, unknown> | undefined, PROJEKT_PROFIL) || !traegtProjektProfil(daten)) {
    return <PROJEKT_META item={item} />
  }
  return (
    <Suspense fallback={<div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-muted" />}>
      {/* key: Ein anderes Projekt beginnt frisch (gewaehlter Betrag, offene Ansicht). */}
      <ProjektProfilSeite key={item.id} daten={daten} tags={item.tags} bildUrl={bildUrl} bearbeitung={bearbeitung} />
    </Suspense>
  )
}

registerTypePresentation("trustdonation-projekt-profil", {
  extensions: [{ id: "project", detail: ProjektOderMeta }],
})

// Profil-Komponenten für Typ `person`: Real Life Profil (DEFINITION 9.1)
// und Blind Date (DEFINITION 9.2). Beide erscheinen in einer gemeinsamen
// Erweiterungsschicht (Spec 06 lässt zwei Fragmente denselben Skalar nicht
// setzen). Reihenfolge: Blind Date vor Real Life Profil vor Antons
// Darstellung — die zuerst passende Komponente gewinnt.
const PERSON_META: ComponentType<ItemSlotProps> = resolveTypePresentation("person").detail
const PersonProfilSeite = lazy(() => import("@trustdonation/ui/person-profil"))
const BlindDateSeite = lazy(() => import("@trustdonation/ui/blind-date"))

/**
 * Blind Date im Space (DEFINITION 9.2.1): Bearbeiten nur für den, der das
 * Profil angelegt hat. Das ist Oberfläche, keine Grenze (Antons Regel lässt
 * Mitglieder Inhalte ändern; Wunsch an Anton in NAEHTE.md). `?bd=bearbeiten`
 * öffnet das eigene Profil gleich zum Bearbeiten, etwa nach dem Anlegen.
 */
function BlindDateBindung({ item }: ItemSlotProps) {
  const bearbeitung = useBearbeitung(item)
  const ich = useOptionalCurrentUser().data?.id ?? null
  const [suche] = useSearchParams()
  const eigen = istEigenesBlindDate(item as { id: string; type: string; createdBy?: string; data?: Record<string, unknown> }, ich)
  return (
    <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />}>
      <BlindDateSeite key={item.id} daten={(item.data ?? {}) as Record<string, unknown>}
        kennung={item.createdBy} betrachterDid={ich}
        bearbeitung={eigen ? bearbeitung : undefined}
        bearbeitenBeimOeffnen={eigen && suche.get("bd") === "bearbeiten"} />
    </Suspense>
  )
}

function PersonKomponenteOderMeta({ item }: ItemSlotProps) {
  const space = useCurrentGroup()
  const spaceDaten = space?.data as Record<string, unknown> | undefined
  const daten = (item.data ?? {}) as Record<string, unknown>
  if (komponenteAktiv(spaceDaten, BLIND_DATE) && traegtBlindDateProfil(daten)) {
    return <BlindDateBindung item={item} />
  }
  if (komponenteAktiv(spaceDaten, PERSON_PROFIL) && traegtPersonProfil(daten)) {
    return (
      <Suspense fallback={<div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />}>
        <PersonProfilSeite key={item.id} daten={daten} />
      </Suspense>
    )
  }
  return PERSON_META ? <PERSON_META item={item} /> : null
}

registerTypePresentation("trustdonation-person-komponenten", {
  extensions: [{ id: "person", detail: PersonKomponenteOderMeta }],
})

// ── Die Quest (DEFINITION 14.7) ────────────────────────────────────────────

const QuestSeite = lazy(() => import("@trustdonation/ui/quest"))

function QuestDetail({ item }: ItemSlotProps) {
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
  const { stand } = useMeinSpielstand()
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
        folgequestAnlegen={anlegen && ich && ich.id === item.createdBy ? () => anlegen.startCreate("quest", { nach: `item:${item.id}` }) : undefined}
      />
    </Suspense>
  )
}

const NIVEAU_AUSWAHL = [
  { id: "einsteiger", label: "Einstieg" },
  { id: "fortgeschritten", label: "Fortgeschritten" },
  { id: "meister", label: "Meister" },
] as const

registerTypePresentation("trustdonation-spiel", {
  definitions: [
    {
      id: "quest",
      label: "Quest",
      composer: { submitLabel: "Quest anlegen" },
      badge: { icon: Flag, className: "bg-amber-50 text-amber-800 border-amber-200" },
      // Kein Feld `status`: Es zöge die Quest ins Kanban (Regel 6). Die Felder
      // liest `questAus` in td-core, die eine Quelle der Quest (Regel 1).
      fields: [
        { key: "title", widget: "title", pos: "head" },
        { key: "description", widget: "text", pos: "content", label: "Ablauf" },
        { key: "media", widget: "media", pos: "content" },
        { key: "start", widget: "date", pos: "meta", label: "Wann" },
        { key: "address", widget: "location", pos: "meta", label: "Wo" },
        { key: "taetigkeit", widget: "select", pos: "meta", label: "Tätigkeit", options: TAETIGKEIT_AUSWAHL },
        { key: "niveau", widget: "select", pos: "meta", label: "Niveau", options: NIVEAU_AUSWAHL },
        { key: "stunden", widget: "number", pos: "meta", label: "Aktive Stunden", unit: "h", min: 0.5, max: 400 },
        { key: "tage", widget: "number", pos: "meta", label: "Tage", min: 1, max: 60 },
        // Folgequest und Voraussetzung (14.10): Antons Feld mit Item-Verweis und ein Zahlenfeld.
        { key: "nach", widget: "item-ref", pos: "meta", label: "Kommt nach", ref: { type: "quest", missing: "Quest davor nicht gefunden" } },
        { key: "abStufe", widget: "number", pos: "meta", label: "Ab Stufe", min: 2, max: 100 },
        { key: "material", widget: "chips", pos: "meta", label: "Material" },
        { key: "lohn", widget: "chips", pos: "meta", label: "Lohn in der Realität" },
        { key: "tags", widget: "tags", pos: "tags" },
      ],
      // Keine Kante in der Darstellung: Sonst böte das Formular ein Feld
      // „Personen“, und wer anlegt, trüge andere als Teilnehmer ein. Jeder
      // nimmt selbst an (14.7, Regel 4); die Kante steht nur im Manifest.
      detail: QuestDetail,
    },
  ],
})
