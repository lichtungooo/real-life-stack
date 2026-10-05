// Die Musik-Werkstatt als Modul (DEFINITION Teil 15), die Bindung.
//
// Nachgeladen aus `module-register.tsx`. Die Fläche spricht mit dem
// Werkstatt-Dienst auf dem eigenen Rechner; seine Adresse liegt im Speicher
// dieses Browsers (`musik-werkstatt-dienst`), denn sie gilt je Rechner (15.4).

import { useMemo, useState } from "react"
import { WERKSTATT_VORGABE, werkstatt } from "@musik/core"
import { MusikWerkstatt } from "@musik/ui"

const SCHLUESSEL = "musik-werkstatt-dienst"

function gemerkt(): string {
  try { return localStorage.getItem(SCHLUESSEL) || WERKSTATT_VORGABE } catch { return WERKSTATT_VORGABE }
}

export default function MusikWerkstattView() {
  const [adresse, setAdresse] = useState(gemerkt)
  const dienst = useMemo(() => werkstatt(adresse), [adresse])
  const merken = (neu: string) => {
    try {
      if (neu === WERKSTATT_VORGABE) localStorage.removeItem(SCHLUESSEL)
      else localStorage.setItem(SCHLUESSEL, neu)
    } catch { /* ohne Speicher gilt die Adresse bis zum Neuladen */ }
    setAdresse(neu)
  }
  return <MusikWerkstatt key={adresse} dienst={dienst} onAdresse={merken} />
}
