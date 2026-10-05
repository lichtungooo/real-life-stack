// Die KI als Widget (DEFINITION 13.11), die Bindung.
//
// Erscheint nur in einem Space, der das Widget unter Erweiterungen gewählt
// hat (`Group.data.widgets`). Knopf, Fenster und Chat laden erst dann nach.

import { lazy, Suspense } from "react"
import { useCurrentGroup } from "@real-life-stack/toolkit"
import { KI_WIDGET, widgetAktiv } from "@trustdonation/core"

const KiWidget = lazy(() => import("./ki-widget"))

export function KiWidgetHost() {
  const space = useCurrentGroup()
  if (!widgetAktiv(space?.data as Record<string, unknown> | undefined, KI_WIDGET)) return null
  return (
    <Suspense fallback={null}>
      <KiWidget />
    </Suspense>
  )
}
