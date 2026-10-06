// TrackForge als Modul (DEFINITION Teil 15, Maske nach 15.2 in der zweiten Fassung), die Bindung.
//
// Nachgeladen aus `module-register.tsx`. Die Maske spricht mit dem
// Werkstatt-Dienst auf dem eigenen Rechner. Im Speicher dieses Browsers liegen
// seine Adresse (`musik-werkstatt-dienst`, je Rechner, 15.4), der zuletzt
// offene Ordner und das gewählte Rezept, damit die Maske dort weitermacht.

import { useMemo, useState } from "react"
import { WERKSTATT_VORGABE, musikKiAngebot, werkstatt, type Rezept, type Werkstatt } from "@musik/core"
import { TrackForge, kiLaufText } from "@musik/ui"
import { kiArbeitSetzen } from "@trustdonation/core"
import { useKiAngebot } from "./ki-angebot"

const SCHLUESSEL = "musik-werkstatt-dienst"
const ORT = "trackforge-ort"
const REZEPT = "trackforge-rezept"

function lesen(k: string): string | null {
  try { return localStorage.getItem(k) } catch { return null }
}
function schreiben(k: string, wert: string | null) {
  try { if (wert === null) localStorage.removeItem(k); else localStorage.setItem(k, wert) } catch { /* ohne Speicher gilt es bis zum Neuladen */ }
}
function gemerktesRezept(): Rezept | undefined {
  try { const r = JSON.parse(lesen(REZEPT) ?? "null"); return r && typeof r === "object" ? r as Rezept : undefined } catch { return undefined }
}

// Ein Lauf der KI meldet seinen Stand ans Widget (DEFINITION 13.12), auch wenn die Maske zu ist:
// Der Dienst-Client lebt mit dem Lauf weiter. Einmal je Client verdrahtet.
const verdrahtet = new WeakSet<Werkstatt>()
function standMelden(dienst: Werkstatt): Werkstatt {
  if (verdrahtet.has(dienst)) return dienst
  verdrahtet.add(dienst)
  dienst.hintergrund.abonnieren((_, st) =>
    kiArbeitSetzen("trackforge", st.fertig ? null : { text: kiLaufText(st), nr: st.nr, gesamt: st.gesamt }))
  return dienst
}

export default function TrackForgeView() {
  const [adresse, setAdresse] = useState(() => lesen(SCHLUESSEL) || WERKSTATT_VORGABE)
  const dienst = useMemo(() => standMelden(werkstatt(adresse)), [adresse])
  const [anfang] = useState(() => ({ ort: lesen(ORT) ?? undefined, rezept: gemerktesRezept() }))
  // Was TrackForge der KI im Widget anbietet, solange es offen ist (DEFINITION 13.11).
  // Ein Lauf der KI nimmt das Rezept, das der Mensch in der Maske gewählt hat.
  useKiAngebot("trackforge", useMemo(() => musikKiAngebot(dienst, { rezept: gemerktesRezept }), [dienst]))
  const merken = (neu: string) => {
    schreiben(SCHLUESSEL, neu === WERKSTATT_VORGABE ? null : neu)
    setAdresse(neu)
  }
  return (
    <TrackForge key={adresse} dienst={dienst} onAdresse={merken}
      anfangsOrt={anfang.ort} anfangsRezept={anfang.rezept}
      onOrt={(p) => schreiben(ORT, p)} onRezept={(r) => schreiben(REZEPT, JSON.stringify(r))} />
  )
}
