// Die Erfolge des Real Life Game (DEFINITION 14.9).
//
// Ein Erfolg ist ein Abzeichen mit einer Bedingung als Daten. Wie die XP wird
// er nie gespeichert, sondern aus dem Spielstand gerechnet: Er hält, solange
// die Bestätigungen halten. Ein Space ergänzt eigene Erfolge additiv.

import { liste, objekt, text, zahl } from "./schleuse.js"
import type { Spielstand } from "./spiel.js"

/** Die Arten von Bedingungen; eine unbekannte Art bleibt stehen und wird nie erreicht. */
export const ERFOLGS_ARTEN = ["quests", "taetigkeit", "rolle", "lebens-stufe", "lebens-attribut", "bereich", "reihe"] as const
export type ErfolgsArt = (typeof ERFOLGS_ARTEN)[number]

export interface Bedingung {
  /** Eine Art aus `ERFOLGS_ARTEN`; andere Werte bleiben erhalten. */
  art: string
  anzahl?: number
  stufe?: number
  /** Kennung der Tätigkeit ohne Version: jede Version zählt. */
  taetigkeit?: string
  rolle?: string
  attribut?: string
  bereich?: string
  /** Id der ersten Quest einer Reihe (14.10). */
  reihe?: string
}

export interface Erfolg {
  id: string
  version: number
  name: string
  beschreibung: string
  /** Name aus Antons Symbol-Register oder ein Emoji; unbekannt zeigt die Medaille. */
  symbol: string
  bedingung: Bedingung
  /** Das Item, das der Erfolg trägt, als `id@version` (14.11). */
  item?: string
}

/** Das Symbol, wenn keines trägt. */
export const ERFOLG_SYMBOL = "🏅"
/** Das Symbol einer abgeschlossenen Reihe. */
export const REIHE_SYMBOL = "🏆"

export const ERFOLGE: readonly Erfolg[] = /* @__PURE__ */ Object.freeze<Erfolg[]>([
  { id: "erste-quest", version: 1, name: "Erster Schritt", beschreibung: "Eine bestätigte Quest.", symbol: "sprout", bedingung: { art: "quests", anzahl: 1 } },
  { id: "zehn-quests", version: 1, name: "Zehn Taten", beschreibung: "Zehn bestätigte Quests.", symbol: "star", bedingung: { art: "quests", anzahl: 10 } },
  { id: "gemeinsam", version: 1, name: "Gemeinsam", beschreibung: "Fünf Quests mit anderen.", symbol: "group", bedingung: { art: "rolle", rolle: "mit-anderen", anzahl: 5 } },
  { id: "gastgeber", version: 1, name: "Gastgeber", beschreibung: "Eine Quest getragen.", symbol: "hands", bedingung: { art: "rolle", rolle: "traegt", anzahl: 1 } },
  { id: "stufe-5", version: 1, name: "Stufe 5", beschreibung: "Stufe 5 im Leben.", symbol: "mountain", bedingung: { art: "lebens-stufe", stufe: 5 } },
  { id: "stufe-10", version: 1, name: "Stufe 10", beschreibung: "Stufe 10 im Leben.", symbol: "flag", bedingung: { art: "lebens-stufe", stufe: 10 } },
  { id: "bogenschuetze", version: 1, name: "Bogenschütze", beschreibung: "Zehn Quests Bogenschießen.", symbol: "🏹", bedingung: { art: "taetigkeit", taetigkeit: "bogenschiessen", anzahl: 10 }, item: "goldener-bogen@1" },
])

export const erfolgSchluessel = (e: Pick<Erfolg, "id" | "version">): string => `${e.id}@${e.version}`

const KERN_IDS = new Set(ERFOLGE.map((e) => e.id))
const ROLLEN = new Set(["allein", "mit-anderen", "traegt"])
const ganz = (v: unknown): number | null => {
  const z = zahl(v)
  return z !== null && Number.isInteger(z) && z > 0 ? z : null
}

/** Eigene Erfolge aus `Group.data.erfolge`; was nicht trägt oder den Kern berührt, wird abgewiesen und benannt. */
export function erfolgeAusSpace(roh: unknown): { eigene: Erfolg[]; abgewiesen: string[] } {
  const eigene: Erfolg[] = []
  const abgewiesen: string[] = []
  const gesehen = new Set<string>()
  for (const x of liste(roh)) {
    const o = objekt(x)
    const id = text(o?.id)
    const version = ganz(o?.version)
    const name = text(o?.name)
    const b = objekt(o?.bedingung)
    const art = text(b?.art)
    if (!o || !id || !name || !version || !b || !art) {
      abgewiesen.push(`${id ?? "ohne Kennung"}: Kennung, Version, Name und Bedingung fehlen oder tragen nicht`)
      continue
    }
    if (KERN_IDS.has(id)) {
      abgewiesen.push(`${id}: die Kennung gehört dem Kern`)
      continue
    }
    const k = `${id}@${version}`
    if (gesehen.has(k)) {
      abgewiesen.push(`${k}: steht doppelt`)
      continue
    }
    gesehen.add(k)
    const bedingung: Bedingung = { art }
    const anzahl = zahl(b.anzahl)
    const stufe = zahl(b.stufe)
    if (anzahl !== null) bedingung.anzahl = anzahl
    if (stufe !== null) bedingung.stufe = stufe
    for (const f of ["taetigkeit", "rolle", "attribut", "bereich", "reihe"] as const) {
      const t = text(b[f])
      if (t) bedingung[f] = t
    }
    const item = text(o.item)
    eigene.push({ id, version, name, beschreibung: text(o.beschreibung) ?? "", symbol: text(o.symbol) ?? ERFOLG_SYMBOL, bedingung, ...(item ? { item } : {}) })
  }
  return { eigene, abgewiesen }
}

export interface ErfolgsStand {
  erfolg: Erfolg
  erreicht: boolean
  /** Der Weg: wie weit („3 von 10“, „Stufe 2 von 5“); bei unbekannter Bedingung beide 0. */
  ist: number
  soll: number
  /** Die Bedingung ist hier unbekannt; der Erfolg bleibt sichtbar und wird nie erreicht. */
  unbekannt: boolean
}

/** Die bestätigten Quests, die zählen: je Quest einmal, nur mit Wertung (wie im Spielstand). */
function zaehlende(s: Spielstand) {
  const je = new Map<string, Spielstand["quests"][number]>()
  for (const e of s.quests) if (e.stand === "bestaetigt" && e.wertung && !je.has(e.quest.id)) je.set(e.quest.id, e)
  return [...je.values()]
}

const taetigkeitId = (ref: string | null | undefined) => (ref ?? "").split("@")[0]

/** Ist und Soll einer Bedingung im Spielstand; null heißt unbekannt. */
function weg(b: Bedingung, s: Spielstand, bestaetigt: ReturnType<typeof zaehlende>): { ist: number; soll: number } | null {
  const anzahl = ganz(b.anzahl)
  const stufe = ganz(b.stufe)
  switch (b.art) {
    case "quests":
      return anzahl ? { ist: bestaetigt.length, soll: anzahl } : null
    case "taetigkeit":
      return anzahl && b.taetigkeit ? { ist: bestaetigt.filter((e) => taetigkeitId(e.quest.taetigkeit) === b.taetigkeit).length, soll: anzahl } : null
    case "rolle":
      return anzahl && b.rolle && ROLLEN.has(b.rolle) ? { ist: bestaetigt.filter((e) => e.teilnahme.rolle === b.rolle).length, soll: anzahl } : null
    case "lebens-stufe":
      return stufe ? { ist: s.leben.gesamt.stufe, soll: stufe } : null
    case "lebens-attribut": {
      const a = s.leben.attribute.find((x) => x.id === b.attribut)
      return stufe && a ? { ist: a.stand.stufe, soll: stufe } : null
    }
    case "bereich": {
      const st = b.bereich ? s.bereiche[b.bereich] : undefined
      return stufe && st ? { ist: st.stufe, soll: stufe } : null
    }
    case "reihe": {
      // Ein Teil ist abgeschlossen, wenn er bestätigt ist, auch ohne Tätigkeit.
      const r = s.reihen.reihen.find((x) => x.id === b.reihe)
      if (!r) return null
      const fertig = r.quests.filter((q) => s.quests.some((e) => e.quest.id === q.id && e.stand === "bestaetigt")).length
      return { ist: fertig, soll: r.quests.length }
    }
    default:
      return null
  }
}

/** Je Reihe, in der dieser Mensch einen Teil angenommen oder beobachtet hat, ihr Erfolg (14.10, Regel 4). */
export function reihenErfolge(s: Spielstand): Erfolg[] {
  return s.reihen.reihen
    .filter((r) => r.quests.some((q) => s.quests.some((e) => e.quest.id === q.id)))
    .map((r) => ({
      id: `reihe-${r.id}`, version: 1, name: `Reihe: ${r.name}`, beschreibung: `Alle ${r.quests.length} Teile abgeschlossen.`,
      symbol: REIHE_SYMBOL, bedingung: { art: "reihe", reihe: r.id },
      // Das Item der Reihe steht an ihrer ersten Quest (14.11).
      ...(r.quests[0].reiheItem ? { item: r.quests[0].reiheItem } : {}),
    }))
}

/**
 * Die Erfolge eines Menschen aus seinem Spielstand: zuerst die erreichten,
 * dann die offenen, je in der Reihenfolge Kern, Space, Reihen.
 */
export function erfolge(s: Spielstand, eigene: readonly Erfolg[] = []): ErfolgsStand[] {
  const bestaetigt = zaehlende(s)
  const alle = [...ERFOLGE, ...eigene.filter((e) => !KERN_IDS.has(e.id)), ...reihenErfolge(s)].map((erfolg): ErfolgsStand => {
    const w = weg(erfolg.bedingung, s, bestaetigt)
    if (!w) return { erfolg, erreicht: false, ist: 0, soll: 0, unbekannt: true }
    return { erfolg, erreicht: w.ist >= w.soll, ist: Math.min(w.ist, w.soll), soll: w.soll, unbekannt: false }
  })
  return [...alle.filter((e) => e.erreicht), ...alle.filter((e) => !e.erreicht)]
}

/** Was am Katalog nicht stimmt; leer heißt in Ordnung. */
export function erfolgeKatalogPruefen(katalog: readonly Erfolg[]): string[] {
  const probleme: string[] = []
  const gesehen = new Set<string>()
  for (const e of katalog) {
    const k = erfolgSchluessel(e)
    if (gesehen.has(k)) probleme.push(`${k} steht doppelt`)
    gesehen.add(k)
    if (!(ERFOLGS_ARTEN as readonly string[]).includes(e.bedingung.art)) probleme.push(`${k}: Art ${e.bedingung.art} unbekannt`)
    if (!e.beschreibung) probleme.push(`${k}: Beschreibung fehlt`)
  }
  return probleme
}
