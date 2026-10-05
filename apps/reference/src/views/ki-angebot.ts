// Die Hooks zur Ablage der KI-Angebote (DEFINITION 13.11).
//
// `useKiAngebot` in der Bindung eines Moduls: Das Angebot steht, solange die
// Fläche steht. `useKiAngebotFuer` im Widget: das Angebot des offenen Moduls.

import { useEffect, useSyncExternalStore } from "react"
import { kiAngebotFuer, kiAngebotSetzen, kiAngeboteAbonnieren, type KiModulAngebot } from "@trustdonation/core"

export function useKiAngebot(modulId: string, angebot: KiModulAngebot | null): void {
  useEffect(() => {
    kiAngebotSetzen(modulId, angebot)
    return () => kiAngebotSetzen(modulId, null)
  }, [modulId, angebot])
}

export function useKiAngebotFuer(modulId: string | undefined): KiModulAngebot | null {
  return useSyncExternalStore(kiAngeboteAbonnieren, () => kiAngebotFuer(modulId), () => null)
}
