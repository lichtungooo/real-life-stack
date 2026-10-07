// Die Spielwelt (DEFINITION 14.14, freigegeben von Timo am 07.10.2026):
// Herbarium am Tag, Himmel in der Nacht, dieselben sechs Formen.
//
// Hier steht, was die Welt zeigt, ohne React: Form, Platz, Farben und Wörter
// je Lebens-Attribut, die Anordnung der Bereiche zwei Ebenen tief, die
// Kaskade einer bestätigten Tat als Unterschied zweier Spielstände, die
// Gefährten und die Stimme. Gerechnet wird nichts Neues: Alle Zahlen kommen
// aus `spielstand` (14.6), die Welt ordnet sie nur an.

import {
  bereichsKette,
  bezeugt,
  LEBENS_ATTRIBUTE,
  SPIELPAKET_MACHER,
  nachZeit,
  spielstand,
  stufeAus,
  zaehlt,
  type Bestaetigung,
  type LebensAttribut,
  type Quest,
  type QuestEintrag,
  type Spielpaket,
  type Spielstand,
  type StufenStand,
  type Teilnahme,
} from "./spiel.js"
import { taetigkeitAus, type Taetigkeit } from "./taetigkeiten.js"

// ── Formen, Plätze, Farben, Wörter ─────────────────────────────────────────

/** Ein Zeichen, das als Blütenblatt und als Stern lesbar ist. */
export type WeltForm = "spirale" | "ring" | "raute" | "dreieck" | "paar" | "gruppe" | "neutral"

export interface WeltAttribut {
  id: string
  name: string
  form: WeltForm
  /** Fester Platz, Grad im Uhrzeigersinn ab oben. */
  winkel: number
  farbe: { tag: string; nacht: string }
  /** Je ein Wort für die Stufen ab 1, 5, 10, 20 und 35 (`STUFEN_GRENZEN`). */
  worte: readonly [string, string, string, string, string]
}

/** Ab welcher Stufe das nächste Stufenwort gilt. Ab 35 bleibt das Wort, die Zahl wächst weiter. */
export const STUFEN_GRENZEN: readonly number[] = /* @__PURE__ */ Object.freeze([1, 5, 10, 20, 35])

/**
 * Die sechs Lebens-Attribute in der Welt. Die inneren (Seele, Bewusstsein,
 * Geist) stehen oben, die äußeren (Körper, Soziales, Gemeinschaft) unten.
 * Farben aus der Recherche (Herbarium hell, Gewächshaus bei Nacht), je mindestens
 * 3 : 1 zum Grund; nie Farbe allein, immer mit Form, Name und Platz.
 */
export const WELT_ATTRIBUTE: readonly WeltAttribut[] = /* @__PURE__ */ Object.freeze([
  { id: "seele", name: "Seele", form: "spirale", winkel: 300, farbe: { tag: "#B0475E", nacht: "#E89AAA" }, worte: ["suchend", "offen", "warm", "gütig", "leuchtend"] },
  { id: "bewusstsein", name: "Bewusstsein", form: "ring", winkel: 0, farbe: { tag: "#8A5E0E", nacht: "#E3C06A" }, worte: ["bemerkend", "aufmerksam", "achtsam", "gegenwärtig", "hellsichtig"] },
  { id: "geist", name: "Geist", form: "raute", winkel: 60, farbe: { tag: "#3F6FA0", nacht: "#93B9E0" }, worte: ["neugierig", "lernend", "wach", "klar", "weise"] },
  { id: "koerper", name: "Körper", form: "dreieck", winkel: 120, farbe: { tag: "#A9512F", nacht: "#E39A78" }, worte: ["regsam", "kräftig", "ausdauernd", "stark", "unermüdlich"] },
  { id: "soziales", name: "Soziales", form: "paar", winkel: 180, farbe: { tag: "#7A4F8C", nacht: "#C3A2D4" }, worte: ["freundlich", "nahbar", "verbunden", "vertraut", "herzlich"] },
  { id: "gemeinschaft", name: "Gemeinschaft", form: "gruppe", winkel: 240, farbe: { tag: "#3D7A45", nacht: "#97CF8F" }, worte: ["dabei", "mitwirkend", "tragend", "verbindend", "wegbereitend"] },
] satisfies WeltAttribut[])

/** Grund und Schrift der beiden Häute. */
export const WELT_GRUND = /* @__PURE__ */ Object.freeze({
  tag: { grund: "#F7F2E6", tinte: "#2B3326", leise: "#5B6352" },
  nacht: { grund: "#101A2E", tinte: "#F3EBDD", leise: "#A9B4CC" },
})

const NEUTRAL: WeltAttribut = { id: "", name: "", form: "neutral", winkel: 0, farbe: { tag: "#5B6352", nacht: "#A9B4CC" }, worte: ["", "", "", "", ""] }

/** Das Attribut der Welt; ein unbekanntes erscheint mit neutraler Form und seinem Namen (Regel 4). */
export function weltAttribut(id: string, name = id): WeltAttribut {
  return WELT_ATTRIBUTE.find((a) => a.id === id) ?? { ...NEUTRAL, id, name }
}

/** Das Stufenwort eines Attributs; leer für ein unbekanntes. */
export function stufenwort(id: string, stufe: number): string {
  const a = WELT_ATTRIBUTE.find((x) => x.id === id)
  if (!a) return ""
  let i = 0
  for (let k = 0; k < STUFEN_GRENZEN.length; k++) if (stufe >= STUFEN_GRENZEN[k]) i = k
  return a.worte[i]
}

// ── Die Anordnung der Bereiche, zwei Ebenen tief ───────────────────────────

/** Wie weit vom Mittelpunkt die Ebenen stehen, 0 bis 1. */
export const WELT_RADIUS = /* @__PURE__ */ Object.freeze({ kranz: 0.47, ebene1: 0.62, ebene2: 0.87 })

export interface WeltKnoten {
  id: string
  name: string
  /** Der Oberbereich in der Welt; null auf der ersten Ebene. */
  eltern: string | null
  ebene: 1 | 2
  /** Grad im Uhrzeigersinn ab oben. */
  winkel: number
  /** 0 bis 1, siehe `WELT_RADIUS`. */
  radius: number
  stand: StufenStand
  /** Gelebt (XP aus bestätigten Taten) oder Silhouette am Rand. */
  zustand: "gelebt" | "silhouette"
  /** Hat er Unterbereiche? Dann führt Tippen tiefer. */
  tiefer: boolean
}

export interface WeltAnordnung {
  /** Der Bereich in der Mitte; null: das Ich. */
  mitte: { id: string; name: string; stand: StufenStand } | null
  knoten: WeltKnoten[]
}

/**
 * Die Bereiche um eine Mitte, zwei Ebenen tief (Regel 3). Auf der ersten Ebene
 * steht jeder Unterbereich, gelebt oder als Silhouette; auf der zweiten nur die
 * Unterbereiche gelebter Bereiche, die übrigen liegen im Nebel. Jeder Bereich
 * bekommt einen Kreisabschnitt nach der Zahl seiner sichtbaren Kinder; die
 * Reihenfolge folgt dem Paket, damit Plätze bleiben.
 */
export function weltAnordnung(paket: Spielpaket, bereiche: Readonly<Record<string, StufenStand>>, fokus: string | null = null): WeltAnordnung {
  const ids = new Set(paket.bereiche.map((b) => b.id))
  // Ein unbekannter Oberbereich macht einen Bereich zur Wurzel (Regel 4).
  const elternVon = (id: string) => {
    const e = paket.bereiche.find((b) => b.id === id)?.eltern
    return e && ids.has(e) ? e : null
  }
  const kinder = (id: string | null) => paket.bereiche.filter((b) => elternVon(b.id) === id && b.id !== id)
  const stand = (id: string) => bereiche[id] ?? stufeAus(0)
  const gelebt = (id: string) => stand(id).xp > 0

  const fokusDa = fokus !== null && ids.has(fokus) ? fokus : null
  const erste = kinder(fokusDa)
  const zweite = new Map(erste.map((b) => [b.id, gelebt(b.id) ? kinder(b.id) : []]))
  const gewicht = (id: string) => Math.max(1, zweite.get(id)?.length ?? 0)
  const summe = erste.reduce((s, b) => s + gewicht(b.id), 0) || 1

  const knoten: WeltKnoten[] = []
  let anfang = 0
  for (const b of erste) {
    const breite = (360 * gewicht(b.id)) / summe
    const unten = zweite.get(b.id) ?? []
    knoten.push({
      id: b.id, name: b.name, eltern: null, ebene: 1, winkel: runden(anfang + breite / 2), radius: WELT_RADIUS.ebene1,
      stand: stand(b.id), zustand: gelebt(b.id) ? "gelebt" : "silhouette", tiefer: kinder(b.id).length > 0,
    })
    unten.forEach((k, i) => {
      knoten.push({
        id: k.id, name: k.name, eltern: b.id, ebene: 2, winkel: runden(anfang + (breite * (i + 0.5)) / unten.length), radius: WELT_RADIUS.ebene2,
        stand: stand(k.id), zustand: gelebt(k.id) ? "gelebt" : "silhouette", tiefer: kinder(k.id).length > 0,
      })
    })
    anfang += breite
  }
  const m = fokusDa ? paket.bereiche.find((b) => b.id === fokusDa)! : null
  return { mitte: m ? { id: m.id, name: m.name, stand: stand(m.id) } : null, knoten }
}

const runden = (x: number) => Math.round(x * 100) / 100

/** Der Weg zurück: der Oberbereich der Mitte, oder das Ich. */
export function weltZurueck(paket: Spielpaket, fokus: string | null): string | null {
  if (!fokus) return null
  const kette = bereichsKette(paket, fokus)
  return kette[1] ?? null
}

// ── Die Kaskade: was eine bestätigte Tat bewirkt hat ───────────────────────

export interface KaskadenSchritt {
  id: string
  name: string
  plus: number
  vorher: StufenStand
  nachher: StufenStand
}

export interface Kaskade {
  /** Die Bereiche, die gewachsen sind, von unten nach oben (der tiefste zuerst). */
  bereiche: (KaskadenSchritt & { tiefe: number })[]
  /** Die Lebens-Attribute, die gewachsen sind, in der Reihenfolge der Welt. */
  leben: KaskadenSchritt[]
  /** Die Lebensstufe vorher und nachher. */
  gesamt: { plus: number; vorher: StufenStand; nachher: StufenStand }
  /** Bereiche, die mit dieser Tat zum ersten Mal gelebt sind; ihre Kinder treten aus dem Nebel. */
  erstmals: string[]
}

/** Der Unterschied zweier Spielstände als Kaskade (Regel 2: gerechnet, nie gespeichert). */
export function kaskade(paket: Spielpaket, vorher: Spielstand, nachher: Spielstand): Kaskade {
  const bereiche = paket.bereiche
    .map((b) => {
      const v = vorher.bereiche[b.id] ?? stufeAus(0)
      const n = nachher.bereiche[b.id] ?? stufeAus(0)
      return { id: b.id, name: b.name, plus: n.xp - v.xp, vorher: v, nachher: n, tiefe: bereichsKette(paket, b.id).length }
    })
    .filter((s) => s.plus > 0)
    .sort((a, b) => b.tiefe - a.tiefe)
  const leben = WELT_ATTRIBUTE.map((w) => {
    const v = vorher.leben.attribute.find((a) => a.id === w.id)?.stand ?? stufeAus(0)
    const n = nachher.leben.attribute.find((a) => a.id === w.id)?.stand ?? stufeAus(0)
    return { id: w.id, name: w.name, plus: n.xp - v.xp, vorher: v, nachher: n }
  }).filter((s) => s.plus > 0)
  return {
    bereiche,
    leben,
    gesamt: { plus: nachher.leben.gesamt.xp - vorher.leben.gesamt.xp, vorher: vorher.leben.gesamt, nachher: nachher.leben.gesamt },
    erstmals: bereiche.filter((s) => s.vorher.xp === 0).map((s) => s.id),
  }
}

type SpielstandEingabe = Parameters<typeof spielstand>[0]

/**
 * Was seit dem zuletzt Gesehenen neu bestätigt ist, als Kaskade: der Spielstand
 * mit und ohne die neuen Teilnahmen. `gesehen` sind die Quest-Ids, die der
 * Mensch schon gesehen hat (der Browser merkt sie sich). Null, wenn nichts neu ist.
 */
export function kaskadeSeit(a: SpielstandEingabe, gesehen: ReadonlySet<string>): { kaskade: Kaskade; neu: QuestEintrag[]; nachher: Spielstand } | null {
  const nachher = spielstand(a)
  // Eine Quest zählt für einen Menschen einmal (spielstand); hier ebenso, die erste Teilnahme in der Reihenfolge der Eingabe (Kimi, 07.10.2026).
  const je = new Map<string, QuestEintrag>()
  for (const q of nachher.quests) if (q.stand === "bestaetigt" && q.wertung && !gesehen.has(q.quest.id) && !je.has(q.quest.id)) je.set(q.quest.id, q)
  const neu = [...je.values()]
  if (!neu.length) return null
  // Vorher: ohne jede eigene Teilnahme an den neuen Quests, sonst zählte eine zweite Teilnahme die Quest schon vorher.
  const vorher = spielstand({ ...a, teilnahmen: a.teilnahmen.filter((t) => !(t.person === a.person && je.has(t.quest))) })
  // Ohne Paket rechnet `spielstand` mit dem Macher-Paket; dasselbe gilt hier.
  return { kaskade: kaskade(a.paket ?? SPIELPAKET_MACHER, vorher, nachher), neu, nachher }
}

// ── Gefährten und Stimme ───────────────────────────────────────────────────

export interface Gefaehrte {
  /** Die Kennung (DID) dessen, der bestätigt hat. */
  id: string
  /** Wie viele meiner Taten er bestätigt hat. */
  taten: number
  /** Die jüngste gemeinsame Tat, nach der Zeit der Teilnahmen. */
  zuletzt: string
  /** Der Bereich, in dem ihr am meisten zusammen getan habt (nach den Anteilen der Tätigkeiten); null ohne Bereich. Dort steht der Gefährte in der Welt (14.14, Schritt 5). */
  bereich: string | null
}

/** Wer meine Taten bestätigt hat, die meisten gemeinsamen zuerst. Niemand ist sein eigener Gefährte. */
export function gefaehrten(a: {
  person: string
  quests: readonly Quest[]
  teilnahmen: readonly Teilnahme[]
  bestaetigungen: readonly Bestaetigung[]
  beispielwelt?: boolean
  paket?: Spielpaket
  /** Eigene Tätigkeiten des Space. */
  eigene?: readonly Taetigkeit[]
}): Gefaehrte[] {
  const paket = a.paket ?? SPIELPAKET_MACHER
  const questJe = new Map(a.quests.map((q) => [q.id, q]))
  const je = new Map<string, { quests: Set<string>; zuletzt: string }>()
  for (const t of nachZeit(a.teilnahmen)) {
    if (t.person !== a.person) continue
    const q = questJe.get(t.quest)
    if (!q) continue
    for (const b of a.bestaetigungen) {
      if (!b.issuerId || b.issuerId === a.person || !zaehlt(b, Boolean(a.beispielwelt)) || !bezeugt(b, t)) continue
      const g = je.get(b.issuerId) ?? { quests: new Set<string>(), zuletzt: "" }
      g.quests.add(q.id)
      g.zuletzt = q.titel
      je.set(b.issuerId, g)
    }
  }
  // Der Bereich eines Gefährten: die Anteile der Tätigkeiten aller gemeinsamen Quests, der stärkste gewinnt.
  const bereichVon = (quests: ReadonlySet<string>): string | null => {
    const gewicht = new Map<string, number>()
    for (const id of quests) {
      const q = questJe.get(id)
      const t = taetigkeitAus(q?.taetigkeit, a.eigene)
      // Wie spielstand: nur Quests mit Wertung (Tätigkeit und Stunden) und nur Bereiche, die das Paket kennt.
      if (!t || !q?.stunden) continue
      for (const [b, anteil] of Object.entries(t.bereiche[paket.id] ?? {})) {
        if (!Number.isFinite(anteil) || anteil <= 0 || !bereichsKette(paket, b).length) continue
        gewicht.set(b, (gewicht.get(b) ?? 0) + anteil)
      }
    }
    let best: string | null = null
    for (const [b, w] of gewicht) if (best === null || w > (gewicht.get(best) ?? 0)) best = b
    return best
  }
  return [...je].map(([id, g]) => ({ id, taten: g.quests.size, zuletzt: g.zuletzt, bereich: bereichVon(g.quests) })).sort((x, y) => y.taten - x.taten)
}

/**
 * Die Stimme: ein Satz aus den letzten bestätigten Taten. Das Attribut, das in
 * ihnen am meisten gewachsen ist, spricht, mit bis zu zwei Taten als Beleg.
 * Leer, solange nichts bestätigt ist.
 */
export function stimme(s: Spielstand, wieviele = 3): string {
  const letzte = s.quests.filter((q) => q.stand === "bestaetigt" && q.wertung).slice(-wieviele)
  if (!letzte.length) return ""
  const summe = new Map<LebensAttribut, number>()
  for (const q of letzte) for (const [id, x] of Object.entries(q.wertung!.leben) as [LebensAttribut, number][]) summe.set(id, (summe.get(id) ?? 0) + x)
  const [staerkstes] = [...summe].sort((x, y) => y[1] - x[1])
  const name = LEBENS_ATTRIBUTE.find((l) => l.id === staerkstes?.[0])?.name ?? ""
  const titel = letzte.slice(-2).reverse().map((q) => q.quest.titel)
  return `${name} wächst gerade am stärksten: ${titel.join(", ")}.`
}
