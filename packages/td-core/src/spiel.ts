// Das Real Life Game (DEFINITION Teil 14, freigegeben von Timo am 03.10.2026),
// das Modell und die XP-Rechnung.
//
// Timo: *"Wir brauchen eine Experience-Point-Logik, damit wir das auf Level
// münzen können … verschiedenste Bereiche oder Gewerke, etwa für Macher-Map
// oder Macher-Network."*
//
// Grundsatz nach Anton (real-life-game, RLNP): XP werden nie gespeichert,
// sondern aus bestätigten Teilnahmen gerechnet. Die Seite behauptet nicht
// mehr, als die Bestätigungen tragen. Keine Rangliste.

import { liste, objekt, sichererBildPfad, text, texte, zahl, type Roh } from "./schleuse.js"
import { taetigkeitAus, type Niveau, type Rolle, type Taetigkeit } from "./taetigkeiten.js"
import { erfolge, type Erfolg, type ErfolgsStand } from "./erfolge.js"
import { reihen, type ReihenBild } from "./reihen.js"

// ── Das Spielpaket eines Netzwerks ─────────────────────────────────────────

/** Ein Bereich (Gewerk) im Baum, etwa Holz → Möbelbau. */
export interface Bereich {
  id: string
  name: string
  /** Der Oberbereich; ohne ist es eine Wurzel. */
  eltern?: string
  /** Ein Symbol (lucide-Name). */
  symbol?: string
}

/** Ein Attribut des Charakters, gespeist aus Bereichen (Rollenspiel-Logik). */
export interface Attribut {
  id: string
  name: string
  /** Die Wurzel-Bereiche, deren XP es trägt. */
  aus: readonly string[]
}

export interface Spielpaket {
  id: string
  name: string
  bereiche: readonly Bereich[]
  attribute: readonly Attribut[]
}

/** Das Spielpaket der Macher (Macher-Map, Macher-Network), ein Vorschlag zum Weiterbauen. */
export const SPIELPAKET_MACHER: Spielpaket = /* @__PURE__ */ Object.freeze({
  id: "macher",
  name: "Macher",
  bereiche: Object.freeze([
    { id: "holz", name: "Holz", symbol: "trees" },
    { id: "holz-moebelbau", name: "Möbelbau", eltern: "holz" },
    { id: "holz-reparatur", name: "Reparatur", eltern: "holz" },
    { id: "metall", name: "Metall", symbol: "anvil" },
    { id: "metall-schweissen", name: "Schweißen", eltern: "metall" },
    { id: "elektro", name: "Elektro", symbol: "zap" },
    { id: "elektro-installation", name: "Installation", eltern: "elektro" },
    { id: "garten", name: "Garten", symbol: "sprout" },
    { id: "garten-gemuese", name: "Gemüsebau", eltern: "garten" },
    { id: "textil", name: "Textil", symbol: "scissors" },
    { id: "digital", name: "Digital", symbol: "cpu" },
    { id: "digital-programmieren", name: "Programmieren", eltern: "digital" },
    { id: "zusammenarbeit", name: "Zusammenarbeit", symbol: "users" },
    { id: "zusammenarbeit-lehren", name: "Lehren", eltern: "zusammenarbeit" },
    { id: "zusammenarbeit-moderation", name: "Moderation", eltern: "zusammenarbeit" },
  ]),
  attribute: Object.freeze([
    { id: "handwerk", name: "Handwerk", aus: ["holz", "metall", "elektro", "textil"] },
    { id: "natur", name: "Natur", aus: ["garten"] },
    { id: "wissen", name: "Wissen", aus: ["digital"] },
    { id: "zusammenarbeit", name: "Zusammenarbeit", aus: ["zusammenarbeit"] },
  ]),
})

// ── Das Lebens-Universum ───────────────────────────────────────────────────

/** Die sechs Lebens-Attribute; kein Spielpaket darf ihre Namen tragen (14.5). */
export const LEBENS_ATTRIBUTE = /* @__PURE__ */ Object.freeze([
  { id: "seele", name: "Seele" },
  { id: "geist", name: "Geist" },
  { id: "bewusstsein", name: "Bewusstsein" },
  { id: "koerper", name: "Körper" },
  { id: "soziales", name: "Soziales" },
  { id: "gemeinschaft", name: "Gemeinschaft" },
] as const)

export type LebensAttribut = (typeof LEBENS_ATTRIBUTE)[number]["id"]

/** Was an einem Spielpaket nicht stimmt; leer heißt in Ordnung. */
export function paketPruefen(paket: Spielpaket): string[] {
  const probleme: string[] = []
  const lebensNamen = new Set<string>(LEBENS_ATTRIBUTE.flatMap((l) => [l.id, l.name.toLowerCase()]))
  for (const x of [...paket.bereiche, ...paket.attribute]) {
    if (lebensNamen.has(x.id) || lebensNamen.has(x.name.toLowerCase())) probleme.push(`„${x.id}“ trägt einen Lebens-Namen`)
  }
  const wurzelIn = new Map<string, number>()
  for (const at of paket.attribute) for (const w of at.aus) wurzelIn.set(w, (wurzelIn.get(w) ?? 0) + 1)
  for (const [w, n] of wurzelIn) if (n > 1) probleme.push(`Wurzel „${w}“ speist ${n} Attribute`)
  return probleme
}

// ── Die Wertung einer Quest (regel_v1) ─────────────────────────────────────

export const REGEL_V1 = Object.freeze({ id: "regel_v1", xpJePunkt: 10, maxStundenJeTag: 8 })

export type Groesse = "klein" | "mittel" | "gross" | "episch"

/** Körper-Stufe aus dem MET-Wert des Compendium of Physical Activities. */
export function koerperKlasse(met: number): 1 | 2 | 3 {
  return met < 3 ? 1 : met < 6 ? 2 : 3
}

/** Die Größe ist nur eine Anzeige; die XP folgen allein aus der Wertung. */
export function groesseAus(xp: number): Groesse {
  return xp <= 120 ? "klein" : xp <= 360 ? "mittel" : xp <= 1080 ? "gross" : "episch"
}

export interface WertungEingabe {
  /** Aktive Stunden ohne Anreise und Pausen. */
  stunden: number
  tage?: number
  K: 1 | 2 | 3
  G: 1 | 2 | 3
  S: 0 | 1 | 2
  I: 0 | 1 | 2
  innenZiel?: "seele" | "bewusstsein"
}

export interface Wertung {
  regel: string
  stunden: number
  punkte: number
  xp: number
  groesse: Groesse
  leben: Record<LebensAttribut, number>
  teile: { K: number; G: number; S: number; I: number }
}

const zahlDe = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 1 })

/** Der Rechenweg in einer Zeile, damit jeder Mensch die Zahl nachrechnen kann. */
export function rechenweg(w: Wertung): string {
  const { K, G, S, I } = w.teile
  return `${zahlDe(w.stunden)} h × (Körper ${K} + Geist ${G} + Sozial ${S} + Innen ${I}) = ${zahlDe(w.punkte)} Punkte → ${zahlDe(w.xp)} XP`
}

/**
 * P = h × (K + G + S + I), XP = 10 × P. Ort, Gruppengröße und Stufe der Person
 * gehen nicht ein: dieselbe Tätigkeit bringt überall dieselben XP.
 */
export function wertung(e: WertungEingabe): Wertung {
  const tage = Math.max(1, Math.floor(e.tage ?? 1))
  const roh = Number.isFinite(e.stunden) && e.stunden > 0 ? e.stunden : 0
  const h = Math.floor(Math.min(roh, REGEL_V1.maxStundenJeTag * tage) * 2) / 2
  const je = (w: number) => REGEL_V1.xpJePunkt * h * w
  const leben: Record<LebensAttribut, number> = { seele: 0, geist: je(e.G), bewusstsein: 0, koerper: je(e.K), soziales: 0, gemeinschaft: 0 }
  if (e.S === 1) leben.soziales = je(e.S)
  if (e.S === 2) leben.gemeinschaft = je(e.S)
  if (e.I > 0) leben[e.innenZiel ?? "bewusstsein"] = je(e.I)
  const punkte = h * (e.K + e.G + e.S + e.I)
  const xp = REGEL_V1.xpJePunkt * punkte
  return { regel: REGEL_V1.id, stunden: h, punkte, xp, groesse: groesseAus(xp), leben, teile: { K: e.K, G: e.G, S: e.S, I: e.I } }
}

/** Wer eine Teilnahme bestätigen darf (RLNP §10, vereinfacht). */
export type BestaetigtVon = "gastgeber" | "mentor" | "dabei"

/** Die Wurzel eines Bereichs und alle Oberbereiche, von unten nach oben. */
export function bereichsKette(paket: Spielpaket, id: string): string[] {
  const je = new Map(paket.bereiche.map((b) => [b.id, b]))
  const kette: string[] = []
  let jetzt = je.get(id)
  while (jetzt && !kette.includes(jetzt.id)) {
    kette.push(jetzt.id)
    jetzt = jetzt.eltern ? je.get(jetzt.eltern) : undefined
  }
  return kette
}

// ── Stufe aus XP ───────────────────────────────────────────────────────────

/** Stufe n beginnt bei 100 · (n−1)^1,6 XP (14.5). */
export function xpFuerStufe(stufe: number): number {
  return stufe <= 1 ? 0 : Math.ceil(100 * Math.pow(stufe - 1, 1.6))
}

/** Das größte n mit xpFuerStufe(n) ≤ xp; ganzzahlig, weil die Umkehr mit pow auf Schwellen eine Stufe verliert. */
export function stufeVon(xp: number): number {
  const x = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0
  let n = Math.max(1, Math.floor(Math.pow(x / 100, 1 / 1.6)) + 1)
  while (xpFuerStufe(n + 1) <= x) n++
  while (n > 1 && xpFuerStufe(n) > x) n--
  return n
}

export interface StufenStand {
  xp: number
  stufe: number
  /** XP seit Beginn der Stufe. */
  inStufe: number
  /** XP von Beginn dieser bis zur nächsten Stufe. */
  stufeBreite: number
  /** Anteil 0 bis 1 bis zur nächsten Stufe. */
  anteil: number
}

export function stufeAus(xp: number): StufenStand {
  const x = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0
  const stufe = stufeVon(x)
  const beginn = xpFuerStufe(stufe)
  const breite = xpFuerStufe(stufe + 1) - beginn
  return { xp: x, stufe, inStufe: x - beginn, stufeBreite: breite, anteil: breite > 0 ? (x - beginn) / breite : 0 }
}

// ── Quest und Teilnahme ────────────────────────────────────────────────────

export interface Quest {
  id: string
  titel: string
  beschreibung: string | null
  /** Was getan wird, als `id@version` aus dem Katalog (14.6). */
  taetigkeit: string | null
  /** Aktive Stunden über alle Tage. */
  stunden: number | null
  tage: number | null
  niveau: Niveau
  /** Was man in der Realität gewinnt: Wissen, Werkzeug, Essen, Kontakt. */
  lohn: string[]
  /** Was mitzubringen ist oder bereitliegt. */
  material: string[]
  /** Bilder aus `data.media`, nur sichere Quellen. */
  bilder: string[]
  bestaetigtVon: BestaetigtVon
  /** Wer die Quest angelegt hat und bestätigt (`createdBy`). */
  gastgeber: string | null
  plaetze: number | null
  ort: string | null
  zeit: string | null
  /** Die Quest davor (14.10); macht diese zur Folgequest. */
  nach: string | null
  /** Stufe im Leben, ab der man annimmt (14.10). */
  abStufe: number | null
  /** Das Item für die ganze Reihe, als `id@version`; gilt an der ersten Quest (14.11). */
  reiheItem: string | null
}

/** Die Id hinter einem Verweis: `item:<id>` aus Antons Feld `item-ref` oder die blanke Id. */
function verweisId(v: unknown): string | null {
  const t = text(v)
  if (!t) return null
  const id = t.startsWith("item:") ? t.slice(5) : t
  return id || null
}

const NIVEAUS: readonly Niveau[] = ["einsteiger", "fortgeschritten", "meister"]
const ROLLEN: readonly Rolle[] = ["allein", "mit-anderen", "traegt"]

/** Eine Quest aus rohen Daten. Felder, die die Quest nicht mehr liest (etwa `belohnung`), bleiben in `data` und zählen nicht. */
export function questAus(id: string, daten: Roh | null | undefined, gastgeber: string | null = null): Quest | null {
  const d = daten ?? {}
  const titel = text(d.title) ?? text(d.titel)
  if (!titel) return null
  const von = text(d.bestaetigtVon)
  const niveau = text(d.niveau)
  return {
    id,
    titel,
    beschreibung: text(d.description) ?? text(d.beschreibung),
    taetigkeit: text(d.taetigkeit),
    stunden: zahl(d.stunden),
    tage: zahl(d.tage),
    niveau: NIVEAUS.includes(niveau as Niveau) ? (niveau as Niveau) : "einsteiger",
    lohn: texte(d.lohn),
    material: texte(d.material),
    bilder: liste(d.media).map((m) => sichererBildPfad(objekt(m)?.url)).filter((u): u is string => u !== null),
    bestaetigtVon: von === "mentor" || von === "dabei" ? von : "gastgeber",
    gastgeber,
    plaetze: zahl(d.plaetze),
    ort: text(d.ort) ?? text(d.address),
    zeit: text(d.zeit) ?? text(d.start),
    nach: verweisId(d.nach),
    abStufe: ganzeStufe(d.abStufe),
    reiheItem: text(d.reiheItem),
  }
}

function ganzeStufe(v: unknown): number | null {
  const z = zahl(v)
  return z !== null && Number.isInteger(z) && z > 1 ? z : null
}

export type TeilnahmeStand = "beobachtet" | "angenommen" | "gemeldet"

const STAENDE: readonly TeilnahmeStand[] = ["beobachtet", "angenommen", "gemeldet"]

export interface Teilnahme {
  id: string
  quest: string
  person: string
  stand: TeilnahmeStand
  /** Allein, mit anderen, oder trägt die Gruppe (leitet an, richtet aus). */
  rolle: Rolle | null
  /** Wann die Teilnahme entstand (ISO, `createdAt` des Records); ordnet „jüngste“ und Tagebuch (Kimi, 07.10.2026). */
  zeit?: string | null
}

/**
 * Teilnahmen in der Reihenfolge ihrer Entstehung. Die Reihenfolge der Records ist
 * Sache des Connectors (nach einem Abgleich etwa die Reihenfolge des Dokuments);
 * die Zeit ist es nicht. Ohne Zeit gilt eine Teilnahme als die älteste; sonst bleibt
 * die gelieferte Reihenfolge (stabil).
 */
export function nachZeit<T extends { zeit?: string | null }>(liste: readonly T[]): T[] {
  return [...liste].sort((a, b) => (a.zeit ?? "").localeCompare(b.zeit ?? ""))
}

export function teilnahmeAus(id: string, daten: Roh | null | undefined): Teilnahme | null {
  const d = daten ?? {}
  const quest = text(d.quest)
  const person = text(d.person)
  if (!quest || !person) return null
  const rolle = text(d.rolle)
  return {
    id, quest, person,
    stand: d.stand === "gemeldet" || d.stand === "beobachtet" ? d.stand : "angenommen",
    rolle: ROLLEN.includes(rolle as Rolle) ? (rolle as Rolle) : null,
  }
}

// ── Die Teilnahme als Record `attends` (14.7) ─────────────────────────────

/** Was von Antons `RelationRecord` hier gebraucht wird. */
export interface TeilnahmeRecord {
  id: string
  predicate: string
  from: string
  to: string
  fields?: Record<string, unknown>
  createdAt?: string
}

export const TEILNAHME_PRAEDIKAT = "attends"

/** Die Teilnahme aus einem Record Person → Quest; ohne Stand gilt „beobachtet“. */
export function teilnahmeAusRecord(r: TeilnahmeRecord): Teilnahme | null {
  if (r.predicate !== TEILNAHME_PRAEDIKAT || !r.from.startsWith("global:") || !r.to.startsWith("item:")) return null
  const f = r.fields ?? {}
  const rolle = text(f.rolle)
  return {
    id: r.id,
    quest: r.to.slice("item:".length),
    person: r.from.slice("global:".length),
    stand: STAENDE.includes(f.stand as TeilnahmeStand) ? (f.stand as TeilnahmeStand) : "beobachtet",
    rolle: ROLLEN.includes(rolle as Rolle) ? (rolle as Rolle) : null,
    zeit: typeof r.createdAt === "string" && r.createdAt ? r.createdAt : null,
  }
}

/** Wo kein Connector bestätigen kann, steht die Bestätigung der Beispielwelt im Record (14.7, Regel 3). */
export function beispielBestaetigungAus(r: TeilnahmeRecord): Bestaetigung | null {
  return text(r.fields?.demoBestaetigung) ? { subjectId: r.id, issuerId: "beispielwelt", trustLevel: "demo" } : null
}

/** Melden darf, wer die Quest angenommen hat. */
export function darfMelden(t: Teilnahme, ich: string | null | undefined): boolean {
  return Boolean(ich) && t.person === ich && t.stand === "angenommen"
}

/** Bestätigen darf der Gastgeber eine gemeldete Teilnahme, nie die eigene. */
export function darfBestaetigen(q: Quest, t: Teilnahme, ich: string | null | undefined, schonBestaetigt: boolean): boolean {
  return Boolean(ich) && ich === q.gastgeber && t.person !== ich && t.stand === "gemeldet" && !schonBestaetigt
}

/** Die Beispiel-Bestätigung gibt es nur, wo der Connector nicht bestätigen kann. */
export function darfBeispielBestaetigen(t: Teilnahme, ohneBestaetiger: boolean, schonBestaetigt: boolean): boolean {
  return ohneBestaetiger && t.stand === "gemeldet" && !schonBestaetigt
}

// ── Wertung aus der Tätigkeit (14.6) ───────────────────────────────────────

const NIVEAU_WERT: Record<Niveau, 1 | 2 | 3> = { einsteiger: 1, fortgeschritten: 2, meister: 3 }
const ROLLE_WERT: Record<Rolle, 0 | 1 | 2> = { allein: 0, "mit-anderen": 1, traegt: 2 }

/** Die Wertung einer Teilnahme: K aus MET, G aus Niveau und Zusatz (wer trägt, mindestens 2), S aus der Rolle, I aus dem Katalog. */
export function wertungFuer(t: Taetigkeit, q: { stunden: number; tage?: number | null; niveau: Niveau }, rolle: Rolle): Wertung {
  let G = Math.min(3, NIVEAU_WERT[q.niveau] + t.geistZusatz)
  if (rolle === "traegt") G = Math.max(G, 2)
  return wertung({
    stunden: q.stunden, tage: q.tage ?? 1,
    K: koerperKlasse(t.met), G: G as 1 | 2 | 3, S: ROLLE_WERT[rolle], I: t.innen, innenZiel: t.innenZiel,
  })
}

/** XP auf Bereiche nach Anteilen, ganzzahlig nach größtem Rest; Gleichstand in Reihenfolge der Anteile. */
export function bereichsXp(xp: number, anteile: Readonly<Record<string, number>>): Record<string, number> {
  const eintraege = Object.entries(anteile)
  const roh = eintraege.map(([b, a]) => ({ b, voll: Math.floor(xp * a), rest: xp * a - Math.floor(xp * a) }))
  let offen = Math.round(xp * eintraege.reduce((s, [, a]) => s + a, 0)) - roh.reduce((s, r) => s + r.voll, 0)
  for (const r of [...roh].sort((x, y) => y.rest - x.rest)) {
    if (offen <= 0) break
    r.voll++
    offen--
  }
  return Object.fromEntries(roh.map((r) => [r.b, r.voll]))
}

// ── Bestätigungen ──────────────────────────────────────────────────────────

/** Was von Antons `ConfirmationView` hier gebraucht wird. */
export interface Bestaetigung {
  subjectId: string
  issuerId?: string
  relations?: readonly { predicate: string; target: string }[]
  trustLevel: "demo" | "local" | "server-confirmed" | "signed-attested"
}

/** Welche Vertrauensstufen zählen; in der Beispielwelt auch die Demo, gekennzeichnet. */
export function zaehlt(b: Bestaetigung, beispielwelt: boolean): boolean {
  if (b.trustLevel === "signed-attested" || b.trustLevel === "server-confirmed") return true
  return beispielwelt
}

/** Bezeugt diese Bestätigung die Teilnahme? Niemand bestätigt sich selbst. */
export function bezeugt(b: Bestaetigung, t: Teilnahme): boolean {
  if (b.issuerId && b.issuerId === t.person) return false
  return b.subjectId === t.id || Boolean(b.relations?.some((r) => r.predicate === "attests" && r.target === t.id))
}

// ── Der Spielstand eines Menschen ──────────────────────────────────────────

export type Hinweis = "taetigkeit-fehlt" | "rolle-fehlt"

export interface QuestLog {
  /** Beobachtet, angenommen oder gemeldet. */
  offen: QuestEintrag[]
  /** Bestätigt. */
  abgeschlossen: QuestEintrag[]
  /** Erst die erreichten, dann die offenen mit ihrem Weg (14.9). */
  erfolge: ErfolgsStand[]
}

/** Das Quest-Log eines Menschen aus seinem Spielstand (14.8); `eigene` sind die Erfolge des Space. */
export function questLog(s: Spielstand, eigene: readonly Erfolg[] = []): QuestLog {
  return {
    offen: s.quests.filter((e) => e.stand !== "bestaetigt"),
    abgeschlossen: s.quests.filter((e) => e.stand === "bestaetigt"),
    erfolge: erfolge(s, eigene),
  }
}

export interface QuestEintrag {
  quest: Quest
  teilnahme: Teilnahme
  /** „bestaetigt“ nur mit einer zählenden Bestätigung. */
  stand: TeilnahmeStand | "bestaetigt"
  /** Was die Teilnahme bringt oder bringen wird; null, solange Tätigkeit oder Stunden fehlen. */
  wertung: Wertung | null
  hinweise: Hinweis[]
}

export interface Spielstand {
  /** Das Universum des Pakets: nur XP, die in seine Bereiche fließen. */
  gesamt: StufenStand
  bereiche: Record<string, StufenStand>
  attribute: { id: string; name: string; stand: StufenStand }[]
  /** Das Lebens-Universum: jede bestätigte Teilnahme, in jedem Paket gleich. */
  leben: { gesamt: StufenStand; attribute: { id: LebensAttribut; name: string; stand: StufenStand }[] }
  quests: QuestEintrag[]
  /** Gemeldet, aber noch nicht bestätigt: zählt nicht als XP. */
  wartend: number
  /** Die Reihen aus allen Quests (14.10). */
  reihen: ReihenBild
}

/**
 * Der Spielstand eines Menschen aus Quests, Teilnahmen und Bestätigungen.
 * Jede bestätigte Teilnahme wird aus ihrer Tätigkeit gewertet; die XP zählen
 * in ihren Bereichen und deren Oberbereichen und vollständig im Leben.
 */
export function spielstand(a: {
  person: string
  quests: readonly Quest[]
  teilnahmen: readonly Teilnahme[]
  bestaetigungen: readonly Bestaetigung[]
  paket?: Spielpaket
  /** Eigene Tätigkeiten des Space (`taetigkeitenAusSpace`). */
  eigene?: readonly Taetigkeit[]
  beispielwelt?: boolean
}): Spielstand {
  const paket = a.paket ?? SPIELPAKET_MACHER
  const questJe = new Map(a.quests.map((q) => [q.id, q]))
  const xpJe = new Map<string, number>()
  const lebenJe = new Map<LebensAttribut, number>()
  let gesamt = 0
  let lebenGesamt = 0
  let wartend = 0
  const quests: QuestEintrag[] = []
  const gezaehlt = new Set<string>()
  // In der Reihenfolge der Entstehung: Die Liste der Quests ist damit auch die Zeitleiste (Tagebuch, „jüngste“).
  for (const t of nachZeit(a.teilnahmen)) {
    if (t.person !== a.person) continue
    const q = questJe.get(t.quest)
    if (!q) continue
    const taetigkeit = taetigkeitAus(q.taetigkeit, a.eigene)
    const hinweise: Hinweis[] = []
    if (!taetigkeit) hinweise.push("taetigkeit-fehlt")
    if (!t.rolle) hinweise.push("rolle-fehlt")
    const w = taetigkeit && q.stunden ? wertungFuer(taetigkeit, { stunden: q.stunden, tage: q.tage, niveau: q.niveau }, t.rolle ?? "allein") : null
    const bestaetigt = a.bestaetigungen.some((b) => zaehlt(b, Boolean(a.beispielwelt)) && bezeugt(b, t))
    quests.push({ quest: q, teilnahme: t, stand: bestaetigt ? "bestaetigt" : t.stand, wertung: w, hinweise })
    if (!bestaetigt) {
      if (t.stand === "gemeldet") wartend++
      continue
    }
    // Eine Quest zählt für einen Menschen einmal, auch bei mehreren Teilnahmen.
    if (gezaehlt.has(q.id) || !w || !taetigkeit) continue
    gezaehlt.add(q.id)
    lebenGesamt += w.xp
    for (const [id, x] of Object.entries(w.leben) as [LebensAttribut, number][]) lebenJe.set(id, (lebenJe.get(id) ?? 0) + x)
    for (const [bereich, x] of Object.entries(bereichsXp(w.xp, taetigkeit.bereiche[paket.id] ?? {}))) {
      const kette = bereichsKette(paket, bereich)
      if (kette.length) gesamt += x
      for (const id of kette) xpJe.set(id, (xpJe.get(id) ?? 0) + x)
    }
  }
  const bereiche: Record<string, StufenStand> = {}
  for (const b of paket.bereiche) bereiche[b.id] = stufeAus(xpJe.get(b.id) ?? 0)
  const attribute = paket.attribute.map((at) => ({
    id: at.id,
    name: at.name,
    stand: stufeAus(at.aus.reduce((s, id) => s + (xpJe.get(id) ?? 0), 0)),
  }))
  const leben = {
    gesamt: stufeAus(lebenGesamt),
    attribute: LEBENS_ATTRIBUTE.map((l) => ({ id: l.id, name: l.name, stand: stufeAus(lebenJe.get(l.id) ?? 0) })),
  }
  return { gesamt: stufeAus(gesamt), bereiche, attribute, leben, quests, wartend, reihen: reihen(a.quests) }
}
