// Das HUD des Real Life Game als Widget (DEFINITION 14.8), die Bindung.
//
// Erscheint nur in einem Space, der das Widget unter Erweiterungen gewählt
// hat (`Group.data.widgets`). Alles Weitere, HUD und Spielstand, lädt erst
// dann nach (`spiel-hud-daten.tsx`).

import { lazy, Suspense } from "react"
import { useCurrentGroup } from "@real-life-stack/toolkit"
import { SPIEL_HUD, widgetAktiv } from "@trustdonation/core"

// Nachgeladen: Wer das Widget nicht gewählt hat, lädt es nie (Budget).
const SpielHudDaten = lazy(() => import("./spiel-hud-daten"))

export function SpielHudHost() {
  const space = useCurrentGroup()
  if (!widgetAktiv(space?.data as Record<string, unknown> | undefined, SPIEL_HUD)) return null
  return (
    <Suspense fallback={null}>
      <SpielHudDaten />
    </Suspense>
  )
}
