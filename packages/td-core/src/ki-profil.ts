// Die KI füllt das offene Profil aus (DEFINITION 13.12), der Kern ohne React.
//
// Zwei Werkzeuge entlang der Feldliste, die ein Profil seinem Haken gibt:
// `profil_lesen` sagt, welche Felder es gibt und was darin steht;
// `profil_ausfuellen` legt Vorschläge in eine Arbeitskopie, durch dieselbe
// Schleuse wie das Formular. Gespeichert wird hier nichts; das tut der Mensch
// mit „Speichern“, und `vorschlagSpeichern` baut ihm die ganzen Daten dazu.

import { bereinigt, feldHinweise, schlagworte, type EingabeFeld } from "./profil-felder.js"
import { ortAus, ENTWURF_HOECHSTENS } from "./projekt-entwurf.js"
import { objekt, type Roh } from "./schleuse.js"
import type { Sichtbarkeit } from "./person-profil.js"

const GEFAEHRLICH = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"])
const STUFEN = /* @__PURE__ */ new Set(["oeffentlich", "kontakte", "privat"])
/** Länger geht ein Wert nicht an die KI; eingebettete Bilder bleiben so bei uns. */
const WERT_HOECHSTENS = 2_000

/** Wie ein Profil die Sichtbarkeit seiner Angaben liest (Person, Blind Date); ohne: alles sichtbar. */
export type SichtbarkeitLesen = (daten: Roh | null | undefined, feld: string) => Sichtbarkeit

export interface KiProfilFeld {
  id: string
  name: string
  frage: string
  hinweis: string
  form: string
  kern: boolean
  /** Der heutige Wert; fehlt, wenn das Feld leer oder privat ist. */
  wert?: unknown
  zustand: "leer" | "belegt" | "privat" | "vorgeschlagen"
  sichtbar?: Sichtbarkeit
}

const leer = (v: unknown) => bereinigt(v) === undefined

function ohneEingebettetes(v: unknown): unknown {
  if (typeof v === "string") return v.startsWith("data:") ? "(eingebettetes Bild)" : v
  if (Array.isArray(v)) return v.map(ohneEingebettetes)
  const o = objekt(v)
  return o ? Object.fromEntries(Object.entries(o).map(([k, x]) => [k, ohneEingebettetes(x)])) : v
}

function fuerKi(roh: unknown): unknown {
  const v = ohneEingebettetes(roh)
  const s = JSON.stringify(v)
  return s && s.length > WERT_HOECHSTENS ? `${s.slice(0, WERT_HOECHSTENS)} … (gekürzt)` : v
}

/**
 * Der Vorschlag der KI: nur was sie vorschlägt, nie eine ganze Momentaufnahme.
 * Er liegt beim Zeigen, Lesen und Speichern über dem zuletzt Gespeicherten;
 * so bleibt alles, was inzwischen anderswo geschrieben wurde.
 */
export interface KiVorschlagTeile {
  /** Feld-Id → vorgeschlagener Wert; `null` heißt: das Feld leeren. */
  werte: Roh
  /** Feld-Id → vorgeschlagene Sichtbarkeit, nur bei Profilen, die sie tragen. */
  stufen: Roh
}

/** Alle Felder, die der Vorschlag berührt, Werte und Stufen. */
export function vorschlagIds(v: KiVorschlagTeile | null | undefined): string[] {
  return v ? [...new Set([...Object.keys(v.werte), ...Object.keys(v.stufen)])] : []
}

/** Den Vorschlag über den gespeicherten Stand legen, für Vorschau und Formular. */
export function vorschlagAuflegen(stand: Roh, v: KiVorschlagTeile | null | undefined): Roh {
  if (!v) return stand
  const aus: Roh = { ...stand }
  for (const [id, w] of Object.entries(v.werte)) {
    if (GEFAEHRLICH.has(id)) continue
    if (w === null) delete aus[id]
    else aus[id] = w
  }
  if (Object.keys(v.stufen).length) aus.sichtbar = { ...(objekt(stand.sichtbar) ?? {}), ...v.stufen }
  return aus
}

/**
 * `profil_lesen`: jedes Feld der Liste mit Frage, Hinweis und heutigem Wert.
 * Was nur der Mensch sieht, geht als „privat“ hinaus, ohne Wert (Regel 4).
 * Die Stufe zählt aus dem Gespeicherten und aus der Vorschau; ist eine von
 * beiden privat, bleibt der Wert bei uns. So öffnet kein Vorschlag der KI
 * selbst ein privates Feld.
 */
export function kiProfilLesen(
  felder: readonly EingabeFeld[],
  arbeit: Roh,
  o: { sichtbarkeit?: SichtbarkeitLesen; gespeichert?: Roh; vorgeschlagen?: ReadonlySet<string> } = {},
): KiProfilFeld[] {
  return felder.map((f) => {
    const stufe = o.sichtbarkeit?.(arbeit, f.id)
    const privat = stufe === "privat" || (o.sichtbarkeit && o.gespeichert ? o.sichtbarkeit(o.gespeichert, f.id) === "privat" : false)
    const feld: KiProfilFeld = {
      id: f.id, name: f.name ?? f.id, frage: f.frage, hinweis: f.hinweis, form: f.form, kern: Boolean(f.kern),
      zustand: "leer",
    }
    if (stufe) feld.sichtbar = stufe
    const v = arbeit[f.id]
    if (leer(v)) return feld
    if (privat) return { ...feld, zustand: "privat" }
    return { ...feld, wert: fuerKi(v), zustand: o.vorgeschlagen?.has(f.id) ? "vorgeschlagen" : "belegt" }
  })
}

export interface KiProfilBericht {
  uebernommen: string[]
  /** Was die Schleuse beim Anzeigen weglassen würde, wie im Formular. */
  hinweise: string[]
  verworfen: string[]
  /** Kernfelder, die danach noch leer sind. */
  noch_leer: string[]
}

export interface KiProfilVorschlag {
  /** Der ganze Vorschlag danach: der bisherige und dieser zusammen. */
  teile: KiVorschlagTeile
  /** Der gespeicherte Stand mit dem Vorschlag darüber. */
  arbeit: Roh
  /** Die Felder, deren Wert dieser Aufruf gesetzt hat (ohne reine Stufen). */
  werte: string[]
  /** Alle Felder, die dieser Aufruf berührt hat, Werte und Stufen. */
  felder: string[]
  bericht: KiProfilBericht
}

/**
 * `profil_ausfuellen`: Vorschläge Feld für Feld durch die Schleuse des
 * Formulars. Ein Feld, das der Mensch selbst zuletzt geändert hat,
 * überschreibt die KI nur, wenn sie es in `ueberschreiben` nennt (Regel 3).
 * `null` leert ein Feld.
 */
export function kiProfilVorschlag(
  felder: readonly EingabeFeld[],
  stand: Roh,
  bisher: KiVorschlagTeile | null,
  roh: unknown,
  o: { angefasst?: ReadonlySet<string>; sichtbarkeit?: SichtbarkeitLesen; nieOeffentlich?: readonly string[] } = {},
): KiProfilVorschlag {
  const r = objekt(roh) ?? {}
  const eingabe = objekt(r.felder) ?? {}
  const sichtbar = objekt(r.sichtbar) ?? {}
  const ueberschreiben = new Set(Array.isArray(r.ueberschreiben) ? r.ueberschreiben.filter((x): x is string => typeof x === "string") : [])
  const bericht: KiProfilBericht = { uebernommen: [], hinweise: [], verworfen: [], noch_leer: [] }
  const teile: KiVorschlagTeile = { werte: { ...(bisher?.werte ?? {}) }, stufen: { ...(bisher?.stufen ?? {}) } }
  const werte: string[] = []
  const gesetzt: string[] = []
  const ende = () => {
    const arbeit = vorschlagAuflegen(stand, teile)
    bericht.noch_leer = felder.filter((f) => f.kern && leer(arbeit[f.id])).map((f) => f.id)
    return { teile, arbeit, werte, felder: gesetzt, bericht }
  }
  if (JSON.stringify(roh ?? null).length > ENTWURF_HOECHSTENS) {
    bericht.verworfen.push(`Zu groß: höchstens ${ENTWURF_HOECHSTENS / 1000} KB auf einmal. Bilder als Adresse, nie eingebettet.`)
    return ende()
  }
  const nachId = new Map(felder.map((f) => [f.id, f]))
  for (const [id, v] of Object.entries(eingabe)) {
    const f = nachId.get(id)
    if (GEFAEHRLICH.has(id) || !f) { bericht.verworfen.push(`${id}: kein Feld dieses Profils, nicht übernommen`); continue }
    const name = f.name ?? f.id
    if (o.angefasst?.has(id) && !ueberschreiben.has(id)) {
      bericht.verworfen.push(`${name}: hat der Mensch gerade selbst geändert. Frag nach, bevor du es überschreibst (dann mit ueberschreiben: ["${id}"]).`)
      continue
    }
    if (v === null) teile.werte[id] = null
    else if (typeof v === "string" && v.trim().startsWith("data:")) { bericht.verworfen.push(`${name}: Bilder nur als Adresse (https://…), nie eingebettet`); continue }
    else if (f.form === "ort") {
      const ort = ortAus(v)
      if (!ort) { bericht.verworfen.push(`${name}: weder { lat, lng } noch ein gültiger Punkt`); continue }
      teile.werte[id] = ort
    } else {
      const b = f.form === "tags" ? schlagworte(v) : bereinigt(v)
      if (b === undefined || (Array.isArray(b) && !b.length)) { bericht.verworfen.push(`${name}: leer, nichts übernommen (null leert ein Feld)`); continue }
      teile.werte[id] = b
      bericht.hinweise.push(...feldHinweise(f, b))
    }
    werte.push(id)
    gesetzt.push(id)
    bericht.uebernommen.push(id)
  }
  // Sichtbarkeit nur bei Profilen, die sie tragen; Telefon und Co. nie öffentlich.
  if (o.sichtbarkeit) {
    for (const [id, s] of Object.entries(sichtbar)) {
      if (!nachId.has(id) || GEFAEHRLICH.has(id) || typeof s !== "string" || !STUFEN.has(s)) { bericht.verworfen.push(`sichtbar.${id}: keine Stufe (oeffentlich, kontakte, privat) oder kein Feld`); continue }
      teile.stufen[id] = s === "oeffentlich" && o.nieOeffentlich?.includes(id) ? "kontakte" : s
      if (!gesetzt.includes(id)) gesetzt.push(id)
    }
  } else if (Object.keys(sichtbar).length) {
    bericht.verworfen.push("sichtbar: dieses Profil trägt keine Sichtbarkeit je Angabe")
  }
  return ende()
}

/**
 * Den Vorschlag speichern: nur seine Werte und Stufen in die zuletzt
 * gespeicherten Daten. Alles andere bleibt, wie es ist, auch was inzwischen
 * anderswo geschrieben wurde, auch jede Stufe, die die KI nicht genannt hat.
 * `eintrag` trägt, was am Eintrag selbst steht (`tags`).
 */
export function vorschlagSpeichern(felder: readonly EingabeFeld[], basis: Roh | null | undefined, v: KiVorschlagTeile): { data: Roh; eintrag: Roh } {
  const data: Roh = {}
  for (const [k, x] of Object.entries(basis ?? {})) if (!GEFAEHRLICH.has(k)) data[k] = x
  const eintrag: Roh = {}
  for (const f of felder) {
    if (!(f.id in v.werte) || GEFAEHRLICH.has(f.id)) continue
    const w = v.werte[f.id]
    const b = w === null ? undefined : f.form === "ort" ? (ortAus(w) ?? undefined) : bereinigt(w)
    if (f.amEintrag) {
      eintrag[f.id] = b ?? []
      delete data[f.id]
    } else if (b === undefined) delete data[f.id]
    else data[f.id] = b
  }
  if (Object.keys(v.stufen).length) data.sichtbar = { ...(objekt(data.sichtbar) ?? {}), ...v.stufen }
  return { data, eintrag }
}
