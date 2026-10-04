// Das HUD des Real Life Game als Widget (DEFINITION 14.8), die Bindung.
//
// Erscheint nur in einem Space, der das Widget unter Erweiterungen gewählt
// hat (`Group.data.widgets`). Der Spielstand kommt aus `useMeinSpielstand`,
// dieselbe Quelle, die auch die Quest liest (14.10).

import { lazy, Suspense } from "react"
import { useCurrentGroup, useOptionalItemFocus } from "@real-life-stack/toolkit"
import { SPIELPAKET_MACHER, SPIEL_HUD, widgetAktiv } from "@trustdonation/core"
import { useMeinSpielstand } from "./use-spielstand"

// Nachgeladen: Wer das Widget nicht gewählt hat, lädt es nie (Budget).
const SpielHud = lazy(() => import("@trustdonation/ui/spiel-hud"))

export function SpielHudHost() {
  const space = useCurrentGroup()
  if (!widgetAktiv(space?.data as Record<string, unknown> | undefined, SPIEL_HUD)) return null
  return <SpielHudDaten />
}

function SpielHudDaten() {
  const fokus = useOptionalItemFocus()
  const { stand, ich, eigeneErfolge } = useMeinSpielstand()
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
