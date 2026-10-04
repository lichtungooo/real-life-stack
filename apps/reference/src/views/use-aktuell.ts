// Der jeweils aktuelle Wert eines Observable aus Antons Data-Interface, für
// Quest-Ansicht und HUD (DEFINITION 14.7, 14.8).

import { useEffect, useState } from "react"
import type { Observable } from "@real-life-stack/data-interface"

const KEINE: never[] = []

/** Leer, solange es kein Observable gibt (etwa ohne Records im Connector). */
export function useAktuell<T>(quelle: Observable<T[]> | null): T[] {
  const [wert, setWert] = useState<T[]>(() => quelle?.current ?? KEINE)
  useEffect(() => {
    if (!quelle) {
      setWert(KEINE)
      return
    }
    setWert(quelle.current)
    return quelle.subscribe(setWert)
  }, [quelle])
  return wert
}

export const vorhanden = <T,>(x: T | null): x is T => x !== null
