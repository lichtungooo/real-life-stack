// Die Items des Real Life Game (DEFINITION 14.11).
//
// Ein Item ist die sichtbare Gestalt eines Erfolgs und verweist auf ihn. Wer
// den Erfolg erreicht, besitzt das Item; gespeichert wird nichts. Verdient,
// nie gezogen, nie gekauft. Ein Space ergänzt eigene Items additiv.
//
// Bewusst ohne Import aus `erfolge.ts`: Das Formular der Quest braucht
// `ITEM_AUSWAHL` beim Start, und mehr soll davon nicht in den Hauptteil.

import { liste, objekt, text, zahl } from "./schleuse.js"

/** Die acht Plätze am Avatar (Recherche 08, Items und Badges). */
export const ITEM_PLAETZE = /* @__PURE__ */ Object.freeze([
  { id: "kopf", name: "Kopf" },
  { id: "haar", name: "Haar" },
  { id: "gesicht", name: "Gesicht" },
  { id: "oberteil", name: "Oberteil" },
  { id: "beine", name: "Beine" },
  { id: "schuhe", name: "Schuhe" },
  { id: "hand", name: "Hand" },
  { id: "begleiter", name: "Begleiter" },
] as const)

/** Die sechs Stufen mit der Farbleiter der Spiele; gewöhnlich ist hell statt weiß, damit es auf hellem Grund sichtbar bleibt. */
export const ITEM_STUFEN = /* @__PURE__ */ Object.freeze([
  { id: "gewoehnlich", name: "Gewöhnlich", farbe: "#a8a29e" },
  { id: "ungewoehnlich", name: "Ungewöhnlich", farbe: "#1eff00" },
  { id: "selten", name: "Selten", farbe: "#0070dd" },
  { id: "episch", name: "Episch", farbe: "#a335ee" },
  { id: "legendaer", name: "Legendär", farbe: "#ff8000" },
  { id: "einmalig", name: "Einmalig", farbe: "#e6cc80" },
] as const)

export type ItemStufe = (typeof ITEM_STUFEN)[number]

export interface Item {
  id: string
  version: number
  name: string
  /** Ein Platz aus `ITEM_PLAETZE`; andere Werte bleiben und stehen unter „Sonstiges“. */
  platz: string
  /** Name aus Antons Symbol-Register oder ein Emoji. */
  symbol: string
  /** Eine Stufe aus `ITEM_STUFEN`; unbekannt gilt als gewöhnlich. */
  stufe: string
  /** Im Formular der Quest als „Item für die Reihe“ wählbar. */
  fuerReihen: boolean
}

export const ITEMS: readonly Item[] = /* @__PURE__ */ Object.freeze<Item[]>([
  { id: "goldener-bogen", version: 1, name: "Goldener Bogen", platz: "hand", symbol: "🏹", stufe: "episch", fuerReihen: false },
  { id: "gaertnerhut", version: 1, name: "Gärtnerhut", platz: "kopf", symbol: "👒", stufe: "ungewoehnlich", fuerReihen: true },
  { id: "schmiedehammer", version: 1, name: "Schmiedehammer", platz: "hand", symbol: "🔨", stufe: "selten", fuerReihen: true },
  { id: "saege", version: 1, name: "Säge", platz: "hand", symbol: "🪚", stufe: "ungewoehnlich", fuerReihen: true },
  { id: "teeschale", version: 1, name: "Teeschale", platz: "begleiter", symbol: "🍵", stufe: "ungewoehnlich", fuerReihen: true },
])

export const itemSchluessel = (i: Pick<Item, "id" | "version">): string => `${i.id}@${i.version}`

/** Die Auswahl „Item für die Reihe“ im Formular, abgeleitet aus dem Katalog. */
export const ITEM_AUSWAHL: readonly { id: string; label: string }[] = /* @__PURE__ */ Object.freeze(
  ITEMS.filter((i) => i.fuerReihen).map((i) => ({ id: itemSchluessel(i), label: i.name })),
)

const KERN_IDS = new Set(ITEMS.map((i) => i.id))

/** Das Item zu `id@version`, zuerst im Kern, dann in den eigenen des Space. */
export function itemAus(ref: string | null | undefined, eigene: readonly Item[] = []): Item | null {
  const m = /^([a-z0-9-]+)@(\d+)$/.exec(ref ?? "")
  if (!m) return null
  const passt = (i: Item) => i.id === m[1] && i.version === Number(m[2])
  return ITEMS.find(passt) ?? eigene.find((i) => !KERN_IDS.has(i.id) && passt(i)) ?? null
}

/** Die Stufe eines Items; unbekannt gilt als gewöhnlich. */
export function itemStufe(i: Pick<Item, "stufe">): ItemStufe {
  return ITEM_STUFEN.find((s) => s.id === i.stufe) ?? ITEM_STUFEN[0]
}

/** Der Name des Platzes; unbekannt heißt „Sonstiges“. */
export function itemPlatzName(i: Pick<Item, "platz">): string {
  return ITEM_PLAETZE.find((p) => p.id === i.platz)?.name ?? "Sonstiges"
}

/** Eigene Items aus `Group.data.items`; was nicht trägt oder den Kern berührt, wird abgewiesen und benannt. */
export function itemsAusSpace(roh: unknown): { eigene: Item[]; abgewiesen: string[] } {
  const eigene: Item[] = []
  const abgewiesen: string[] = []
  const gesehen = new Set<string>()
  for (const x of liste(roh)) {
    const o = objekt(x)
    const id = text(o?.id)
    const v = zahl(o?.version)
    const version = v !== null && Number.isInteger(v) && v > 0 ? v : null
    const name = text(o?.name)
    if (!o || !id || !version || !name) {
      abgewiesen.push(`${id ?? "ohne Kennung"}: Kennung, Version und Name fehlen oder tragen nicht`)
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
    eigene.push({ id, version, name, platz: text(o.platz) ?? "", symbol: text(o.symbol) ?? "🎁", stufe: text(o.stufe) ?? "gewoehnlich", fuerReihen: false })
  }
  return { eigene, abgewiesen }
}

/** Was ein Erfolg an Item trägt: das Item, „unbekannt“ bei einem Schlüssel ohne Eintrag, sonst null. */
export function itemVon(erfolg: { item?: string }, eigene: readonly Item[] = []): Item | "unbekannt" | null {
  if (!erfolg.item) return null
  return itemAus(erfolg.item, eigene) ?? "unbekannt"
}

/** Die Items eines Menschen: je erreichtem Erfolg sein Item, nach Platz geordnet, jedes einmal. */
export function items(erfolge: readonly { erfolg: { item?: string; name: string }; erreicht: boolean }[], eigene: readonly Item[] = []): { item: Item; von: string }[] {
  const je = new Map<string, { item: Item; von: string }>()
  for (const e of erfolge) {
    if (!e.erreicht) continue
    const i = itemVon(e.erfolg, eigene)
    if (i && i !== "unbekannt" && !je.has(itemSchluessel(i))) je.set(itemSchluessel(i), { item: i, von: e.erfolg.name })
  }
  const rang = (i: Item) => { const r = ITEM_PLAETZE.findIndex((p) => p.id === i.platz); return r < 0 ? ITEM_PLAETZE.length : r }
  return [...je.values()].sort((a, b) => rang(a.item) - rang(b.item))
}

/** Was am Katalog nicht stimmt; leer heißt in Ordnung. */
export function itemsKatalogPruefen(katalog: readonly Item[]): string[] {
  const probleme: string[] = []
  const gesehen = new Set<string>()
  for (const i of katalog) {
    const k = itemSchluessel(i)
    if (gesehen.has(k)) probleme.push(`${k} steht doppelt`)
    gesehen.add(k)
    if (!ITEM_PLAETZE.some((p) => p.id === i.platz)) probleme.push(`${k}: Platz ${i.platz} unbekannt`)
    if (!ITEM_STUFEN.some((s) => s.id === i.stufe)) probleme.push(`${k}: Stufe ${i.stufe} unbekannt`)
  }
  return probleme
}
