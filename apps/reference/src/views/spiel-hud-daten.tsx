// Die Kapsel mit ihren Daten (DEFINITION 14.8 bis 14.10, 14.14). Nachgeladen aus
// `spiel-hud-host.tsx`: Wer das Widget nicht gewählt hat, lädt weder die
// Kapsel noch Spielstand, Reihen und Erfolge (Budget).

import { useMemo } from "react"
import { useCurrentGroup, useMembers, useOptionalItemFocus } from "@real-life-stack/toolkit"
import { SPIELPAKET_MACHER, naechsteQuests } from "@trustdonation/core"
import SpielHud from "@trustdonation/ui/spiel-hud"
import { useMeinSpielstand } from "./use-spielstand"

export default function SpielHudDaten() {
  const fokus = useOptionalItemFocus()
  const space = useCurrentGroup()
  const { data: mitglieder } = useMembers(space?.id ?? null)
  const { stand, gefaehrten, ich, eigeneErfolge, eigeneItems } = useMeinSpielstand()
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
      zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
    />
  )
}
