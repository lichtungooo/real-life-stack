// Der Tätigkeits-Katalog des Real Life Game (DEFINITION 14.6).
//
// Eine Quest trägt nur, was getan wird; alle Werte der Wertung stehen hier an
// der Tätigkeit. Sie stehen im Code des Kerns, weil sie sich zwischen
// Instanzen nicht unterscheiden dürfen: derselbe Bogenkurs bringt in Hamburg
// dieselben XP wie in München. Ein Space ergänzt eigene Tätigkeiten additiv.

import { liste, objekt, text, texte, zahl } from "./schleuse.js"
import type { Spielpaket } from "./spiel.js"

export type Niveau = "einsteiger" | "fortgeschritten" | "meister"
export type Rolle = "allein" | "mit-anderen" | "traegt"

export interface Taetigkeit {
  id: string
  version: number
  name: string
  aliase: readonly string[]
  /** Code im Compendium of Physical Activities 2024. */
  compendium: string
  met: number
  /** Der Code beschreibt eine verwandte Tätigkeit; wartet auf Timos Blick. */
  stellvertreter?: boolean
  geistZusatz: 0 | 1
  innen: 0 | 1 | 2
  innenZiel?: "seele" | "bewusstsein"
  /** Je Spielpaket die Bereiche mit Anteilen; Summe 1. */
  bereiche: Readonly<Record<string, Readonly<Record<string, number>>>>
  stundenRichtwert?: number
}

export const TAETIGKEITEN: readonly Taetigkeit[] = /* @__PURE__ */ Object.freeze<Taetigkeit[]>([
  {
    id: "bogenschiessen", version: 1, name: "Bogenschießen", aliase: ["Bogenschießen für Einsteiger", "Bogenkurs"],
    compendium: "15010", met: 4.3, geistZusatz: 0, innen: 1, innenZiel: "bewusstsein", bereiche: {}, stundenRichtwert: 2,
  },
  {
    id: "hochbeet-bauen", version: 1, name: "Hochbeet bauen", aliase: ["Hochbeet", "Hochbeet aus Holz"],
    compendium: "06050", met: 6.0, stellvertreter: true, geistZusatz: 1, innen: 0,
    bereiche: { macher: { holz: 0.5, garten: 0.5 } }, stundenRichtwert: 12,
  },
  {
    id: "loeten", version: 1, name: "Löten", aliase: ["Löten lernen", "Löten zeigen"],
    compendium: "11038", met: 2.5, stellvertreter: true, geistZusatz: 0, innen: 0,
    bereiche: { macher: { elektro: 1 } }, stundenRichtwert: 1,
  },
  {
    id: "schmieden", version: 1, name: "Schmieden", aliase: ["Schmiedekurs", "Schmieden lernen"],
    compendium: "11042", met: 7.0, stellvertreter: true, geistZusatz: 1, innen: 0,
    bereiche: { macher: { metall: 1 } }, stundenRichtwert: 21,
  },
  {
    id: "qigong", version: 1, name: "Qigong", aliase: ["Qi Gong", "Qigong-Gruppe"],
    compendium: "15670", met: 3.3, geistZusatz: 0, innen: 2, innenZiel: "bewusstsein", bereiche: {}, stundenRichtwert: 1,
  },
])

export const taetigkeitSchluessel = (t: Pick<Taetigkeit, "id" | "version">): string => `${t.id}@${t.version}`

/** Die Auswahl im Formular der Quest, abgeleitet aus dem Katalog (14.7, Regel 1). */
export const TAETIGKEIT_AUSWAHL: readonly { id: string; label: string }[] = /* @__PURE__ */ Object.freeze(
  TAETIGKEITEN.map((t) => ({ id: taetigkeitSchluessel(t), label: t.name })),
)

/** Die Tätigkeit zu `id@version`, zuerst im Kern, dann in den eigenen des Space. */
export function taetigkeitAus(ref: string | null | undefined, eigene: readonly Taetigkeit[] = []): Taetigkeit | null {
  const m = /^([a-z0-9-]+)@(\d+)$/.exec(ref ?? "")
  if (!m) return null
  const passt = (t: Taetigkeit) => t.id === m[1] && t.version === Number(m[2])
  return TAETIGKEITEN.find(passt) ?? eigene.find(passt) ?? null
}

const KERN_IDS = new Set(TAETIGKEITEN.map((t) => t.id))
const zuStufe = <T extends number>(v: unknown, erlaubt: readonly T[], sonst: T): T =>
  erlaubt.includes(v as T) ? (v as T) : sonst

/** Eigene Tätigkeiten aus `Group.data.taetigkeiten`; was nicht trägt oder den Kern berührt, wird abgewiesen und benannt. */
export function taetigkeitenAusSpace(roh: unknown): { eigene: Taetigkeit[]; abgewiesen: string[] } {
  const eigene: Taetigkeit[] = []
  const abgewiesen: string[] = []
  for (const x of liste(roh)) {
    const o = objekt(x)
    const id = text(o?.id)
    const version = zahl(o?.version)
    const name = text(o?.name)
    const met = zahl(o?.met)
    if (!o || !id || !name || !version || !Number.isInteger(version) || !met) {
      abgewiesen.push(`${id ?? "ohne Kennung"}: Kennung, Version, Name und MET fehlen oder tragen nicht`)
      continue
    }
    if (KERN_IDS.has(id)) {
      abgewiesen.push(`${id}: die Kennung gehört dem Kern`)
      continue
    }
    const bereiche: Record<string, Record<string, number>> = {}
    for (const [paket, anteile] of Object.entries(objekt(o.bereiche) ?? {})) {
      const je: Record<string, number> = {}
      for (const [b, a] of Object.entries(objekt(anteile) ?? {})) {
        const z = zahl(a)
        if (z !== null) je[b] = z
      }
      bereiche[paket] = je
    }
    const ziel = text(o.innenZiel)
    eigene.push({
      id, version, name, aliase: texte(o.aliase), compendium: text(o.compendium) ?? "", met,
      geistZusatz: zuStufe(o.geistZusatz, [0, 1] as const, 0),
      innen: zuStufe(o.innen, [0, 1, 2] as const, 0),
      innenZiel: ziel === "seele" || ziel === "bewusstsein" ? ziel : undefined,
      bereiche,
    })
  }
  return { eigene, abgewiesen }
}

/** Was am Katalog nicht stimmt, gemessen an den geladenen Spielpaketen; leer heißt in Ordnung. */
export function katalogPruefen(katalog: readonly Taetigkeit[], pakete: readonly Spielpaket[]): string[] {
  const probleme: string[] = []
  const gesehen = new Set<string>()
  const paketJe = new Map(pakete.map((p) => [p.id, new Set(p.bereiche.map((b) => b.id))]))
  for (const t of katalog) {
    const k = taetigkeitSchluessel(t)
    if (gesehen.has(k)) probleme.push(`${k} steht doppelt`)
    gesehen.add(k)
    if (!(t.met > 0)) probleme.push(`${t.id}: MET fehlt`)
    if (t.innen > 0 && !t.innenZiel) probleme.push(`${t.id}: innen ohne Ziel`)
    for (const [paket, anteile] of Object.entries(t.bereiche)) {
      const werte = Object.values(anteile)
      const summe = werte.reduce((s, a) => s + a, 0)
      if (werte.length > 3) probleme.push(`${t.id}: mehr als drei Bereiche in ${paket}`)
      if (Math.abs(summe - 1) > 1e-9) probleme.push(`${t.id}: Anteile in ${paket} ergeben ${summe}, nicht 1`)
      if (werte.some((a) => Math.abs(a * 10 - Math.round(a * 10)) > 1e-9)) probleme.push(`${t.id}: Anteile in ${paket} sind keine Zehntel`)
      if (werte.length && Math.max(...werte) < 0.5) probleme.push(`${t.id}: Hauptanteil in ${paket} unter 0,5`)
      const bekannt = paketJe.get(paket)
      for (const b of Object.keys(anteile)) if (bekannt && !bekannt.has(b)) probleme.push(`${t.id}: Bereich ${b} fehlt im Paket ${paket}`)
    }
  }
  return probleme
}
