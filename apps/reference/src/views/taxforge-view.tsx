// TaxForge als Modul (DEFINITION Teil 16, Stufe 1), die Bindung.
//
// Nachgeladen aus `module-register.tsx`. Die Fläche spricht mit dem Werkstatt-Dienst auf dem
// eigenen Rechner (`werkstatt/taxforge`). Im Speicher dieses Browsers liegen seine Adresse
// (`taxforge-dienst`, je Rechner, 16.8), der zuletzt gewählte Mandant und das Jahr.

import { useCallback, useMemo, useRef, useState } from "react"
import { TAXFORGE_VORGABE, steuerKiAngebot, taxforge } from "@steuer/core"
import { TaxForge } from "@steuer/ui"
import { useKiAngebot } from "./ki-angebot"

const SCHLUESSEL = "taxforge-dienst"
const MANDANT = "taxforge-mandant"
const JAHR = "taxforge-jahr"

function lesen(k: string): string | null {
  try { return localStorage.getItem(k) } catch { return null }
}
function schreiben(k: string, wert: string | null) {
  try { if (wert === null) localStorage.removeItem(k); else localStorage.setItem(k, wert) } catch { /* ohne Speicher gilt es bis zum Neuladen */ }
}

export default function TaxForgeView() {
  const [adresse, setAdresse] = useState(() => lesen(SCHLUESSEL) || TAXFORGE_VORGABE)
  const dienst = useMemo(() => taxforge(adresse), [adresse])
  const [anfang] = useState(() => ({ mandant: lesen(MANDANT) ?? undefined, jahr: lesen(JAHR) ?? undefined }))
  // Mandant und Jahr, wie die Fläche sie gerade zeigt; die KI nimmt sie, wenn sie keine nennt.
  const wahl = useRef<{ mandant?: string; jahr?: string }>({ ...anfang })
  // Was TaxForge der KI im Widget anbietet, solange es offen ist (DEFINITION 13.11 und 16.7).
  useKiAngebot("taxforge", useMemo(() => steuerKiAngebot(dienst, () => wahl.current), [dienst]))
  const mandantMerken = useCallback((m: string) => { wahl.current.mandant = m; schreiben(MANDANT, m) }, [])
  const jahrMerken = useCallback((j: string) => { wahl.current.jahr = j; schreiben(JAHR, j) }, [])
  const merken = (neu: string) => {
    schreiben(SCHLUESSEL, neu === TAXFORGE_VORGABE ? null : neu)
    setAdresse(neu)
  }
  return (
    <TaxForge key={adresse} dienst={dienst} onAdresse={merken}
      anfangsMandant={anfang.mandant} anfangsJahr={anfang.jahr}
      onMandant={mandantMerken} onJahr={jahrMerken} />
  )
}
