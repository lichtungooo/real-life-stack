// Das eigene Profil eines Menschen (DEFINITION 9.1), die Bindung.
//
// Gespeichert als `person`-Eintrag nach Antons Spec 12: `id = DID`, im
// persönlichen Space, alle Angaben plus `data.sichtbar`. Was öffentlich ist
// (Name, Über mich, Bild), geht zusätzlich über Antons `updateMyProfile`
// an Kopfzeile, Kontakte und Profil-Server. Ohne persönlichen Space (die
// Beispielwelt) zeigt die Seite ein Musterprofil zum Ansehen.

import { lazy, Suspense, type ComponentProps } from "react"
import { hasProfile, type DataInterface, type Item } from "@real-life-stack/data-interface"
import { oeffentlichesProfil, type Sichtbarkeit } from "@trustdonation/core"

// Die Ansicht selbst wird nachgeladen (Budget, 04.10.2026): Reiter, Gesichter
// und Blind Date zahlt nur, wer sein Profil öffnet.
const MeinProfilAnsicht = lazy(() => import("./mein-profil-ansicht"))

type Roh = Record<string, unknown>
type Schreiber = {
  createItem?: (i: unknown, o?: { group?: string }) => Promise<unknown>
  updateItem?: (id: string, u: Partial<Item>) => Promise<unknown>
}

/**
 * Der erste Stand, solange es noch keinen Eintrag gibt: was Antons Profil
 * heute zeigt, mit den Stufen, die es heute schon hat. So löscht das erste
 * Speichern kein veröffentlichtes „Über mich“.
 */
export function ersterStand(ich: { id: string; displayName?: string; avatarUrl?: string } | null, bio: string): Roh {
  if (!ich) return {}
  const d: Roh = { did: ich.id, displayName: ich.displayName ?? "", sichtbar: { displayName: "oeffentlich" } as Record<string, Sichtbarkeit> }
  const sichtbar = d.sichtbar as Record<string, Sichtbarkeit>
  if (bio.trim()) { d.bio = bio; sichtbar.bio = "oeffentlich" }
  if (ich.avatarUrl) { d.avatarUrl = ich.avatarUrl; sichtbar.avatarUrl = "oeffentlich" }
  return d
}

/** Das eigene Profil speichern: Eintrag anlegen oder ändern, Öffentliches an Antons Profil. */
export async function meinProfilSpeichern(connector: DataInterface, a: { did: string; persoenlich: string; vorhanden: boolean; data: Roh }): Promise<void> {
  const c = connector as unknown as Schreiber
  const data = { ...a.data, did: a.did }
  if (a.vorhanden) {
    if (typeof c.updateItem !== "function") throw new Error("Dieser Zugang kann nichts ändern.")
    await c.updateItem(a.did, { data })
  } else {
    if (typeof c.createItem !== "function") throw new Error("Dieser Zugang kann nichts anlegen.")
    await c.createItem({ id: a.did, type: "person", createdBy: a.did, data }, { group: a.persoenlich })
  }
  if (hasProfile(connector)) await connector.updateMyProfile(oeffentlichesProfil(data))
}

/** Der persönliche Space, wenn der Connector einen hat (WoT). Ohne: kein eigenes Profil-Item. */
export function persoenlicherSpace(connector: DataInterface): string | null {
  const c = connector as unknown as Schreiber & { getPersonalGroupId?: () => string | null }
  return typeof c.createItem === "function" && typeof c.getPersonalGroupId === "function" ? c.getPersonalGroupId() : null
}

/** Das eigene Profil mit seinen Gesichtern (DEFINITION 9.1, 9.3), nachgeladen. */
export function MeinProfil(props: ComponentProps<typeof MeinProfilAnsicht>) {
  return <Suspense fallback={null}><MeinProfilAnsicht {...props} /></Suspense>
}
