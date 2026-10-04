// Das HUD mit seinen Daten (DEFINITION 14.8 bis 14.10). Nachgeladen aus
// `spiel-hud-host.tsx`: Wer das Widget nicht gewählt hat, lädt weder das
// HUD noch Spielstand, Reihen und Erfolge (Budget).

import { useOptionalItemFocus } from "@real-life-stack/toolkit"
import { SPIELPAKET_MACHER } from "@trustdonation/core"
import SpielHud from "@trustdonation/ui/spiel-hud"
import { useMeinSpielstand } from "./use-spielstand"

export default function SpielHudDaten() {
  const fokus = useOptionalItemFocus()
  const { stand, ich, eigeneErfolge, eigeneItems } = useMeinSpielstand()
  return (
    <SpielHud
      stand={stand}
      paketName={SPIELPAKET_MACHER.name}
      bereiche={SPIELPAKET_MACHER.bereiche}
      angemeldet={Boolean(ich)}
      person={ich ? { name: ich.displayName ?? null, bild: ich.avatarUrl ?? null } : null}
      eigeneErfolge={eigeneErfolge}
      eigeneItems={eigeneItems}
      zurQuest={fokus ? (id) => fokus.focusItem(id) : undefined}
    />
  )
}
