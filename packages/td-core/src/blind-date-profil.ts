// Blind Date, das Profil für die spontane reale Begegnung (DEFINITION 9.2,
// freigegeben von Timo am 04.10.2026).
//
// Timo am 04.10.2026: *"Eine Dating-Profil-Variante, die da heißt Blind Date.
// Hängt zusammen mit dem Web of Trust, weil es funktioniert auch nur, wenn
// Menschen sich im Web of Trust vertrauen, um sich dann spontan an
// irgendwelchen Orten der Realität zu begegnen und sich dafür einzuladen."*
//
// Die Komponente setzt auf Antons `person`-Typ auf. Sie teilt die drei Stufen
// der Sichtbarkeit mit dem Real Life Profil (9.1), trägt aber eine eigene
// Feldliste und einen Vertrauens-Haken: Der Knopf „Einladen“ erscheint nur,
// wenn ein Vertrauenspfad vom Betrachter zur Person besteht.

import type { EingabeFeld } from "./profil-felder.js"
import { liste, objekt, sichererBildPfad, text, texte, type Roh } from "./schleuse.js"
import { SICHTBARKEITEN, SICHTBARKEIT_NAME, type Sichtbarkeit } from "./person-profil.js"

export { SICHTBARKEITEN, SICHTBARKEIT_NAME, type Sichtbarkeit }

/** Die Angaben eines Blind-Date-Profils, in der Reihenfolge der Seite. */
export const BLIND_DATE_FELDER: readonly EingabeFeld[] = /* @__PURE__ */ Object.freeze([
  { id: "rufname", name: "Rufname", abschnitt: "kopf", frage: "Wie wirst du gerufen?", form: "text", kern: true, hinweis: "ein Name, mit dem man dich anspricht; nicht dein voller Name" },
  { id: "einSatz", name: "Ein Satz", abschnitt: "kopf", frage: "Welcher Satz trägt dich?", form: "text", kern: true, hinweis: "höchstens 140 Zeichen, etwas, das zu dir gehört" },
  { id: "jahrzehnt", name: "Jahrzehnt", abschnitt: "kopf", frage: "In welchem Jahrzehnt bist du?", form: "text", hinweis: "einer von: 20er, 30er, 40er, 50er, 60er, 70er+" },
  { id: "bilder", name: "Bilder", abschnitt: "bilder", frage: "Welche Bilder zeigen dich?", form: "list", pruefung: "bild", hoechstens: 4, hinweis: "höchstens vier, hochgeladen oder als Adresse (https://…), ein Gesicht und ein, zwei aus dem Alltag; nur Bilder, auf denen andere Menschen zugestimmt haben" },
  { id: "wasMichBewegt", name: "Was mich bewegt", abschnitt: "bewegt", frage: "Was bewegt dich gerade?", form: "longtext", hinweis: "zwei, drei Sätze" },
  { id: "wasIchGerneTeile", name: "Was ich gerne teile", abschnitt: "teile", frage: "Was teilst du gerne mit anderen Menschen?", form: "tags", hinweis: "Spaziergang, Essen, Konzert, Werkstatt, Stille, Tanz; eigene Worte gehen auch" },
  { id: "klingt", name: "Klingt nach mir", abschnitt: "klingt", frage: "Ein Lied, ein Buch oder ein Bild, das zu dir passt?", form: "text", hinweis: "ein Link oder ein Titel" },
  { id: "woIchGeradeBin", name: "Wo ich gerade bin", abschnitt: "ort", frage: "In welcher Region bist du?", form: "text", hinweis: "Kassel, Nordhessen, Berlin-Mitte; eine Region, keine Anschrift" },
  { id: "position", name: "Punkt auf der Karte", abschnitt: "ort", frage: "Wo auf der Karte?", form: "ort", anschrift: "woIchGeradeBin", hinweis: "{ lat, lng } der Region", hilfe: "aus der Region gesucht, nie eine Anschrift" },
  { id: "wasIchSuche", name: "Was ich suche", abschnitt: "sucht", frage: "Wonach ist dir?", form: "longtext", hinweis: "freier Text, keine Haken, keine Kategorien" },
] satisfies EingabeFeld[])

/** Höchstens so viele Bilder trägt ein Profil (DEFINITION 9.2.1). */
export const BLIND_DATE_BILDER_HOECHSTENS = 4

/**
 * Vorgabe der Sichtbarkeit je Feld (DEFINITION 9.2). Rufname, Jahrzehnt
 * und Bilder beginnen bei „Kontakte“, der eine Satz und das, was man gerne
 * teilt, dürfen öffentlich stehen. Im Netzwerk sehen heute alle Mitglieder
 * alles (9.2.1); die Stufen bleiben für den Leseweg aus Teil 12.
 */
export const BLIND_DATE_VORGABE: Readonly<Record<string, Sichtbarkeit>> = /* @__PURE__ */ Object.freeze({
  rufname: "kontakte",
  einSatz: "oeffentlich",
  jahrzehnt: "kontakte",
  bilder: "kontakte",
  wasMichBewegt: "kontakte",
  wasIchGerneTeile: "oeffentlich",
  klingt: "kontakte",
  woIchGeradeBin: "kontakte",
  position: "kontakte",
  wasIchSuche: "kontakte",
})

/** Bilder nie als Vorgabe öffentlich (DEFINITION 9.2, Regel 7). */
export const NIE_VORGABE_OEFFENTLICH: readonly string[] = ["bilder"]

/** Die erlaubten Jahrzehnt-Spannen. */
export const JAHRZEHNTE: readonly string[] = ["20er", "30er", "40er", "50er", "60er", "70er+"]

const IDS = new Set(BLIND_DATE_FELDER.map((f) => f.id))
const istStufe = (v: unknown): v is Sichtbarkeit => v === "oeffentlich" || v === "kontakte" || v === "privat"

/** Die Stufe einer Angabe. Vorgabe aus `BLIND_DATE_VORGABE`. */
export function blindDateSichtbarkeit(daten: Roh | null | undefined, feld: string): Sichtbarkeit {
  const s = objekt(daten?.sichtbar)?.[feld]
  return istStufe(s) ? s : BLIND_DATE_VORGABE[feld] ?? "privat"
}

/** Eine Stufe setzen; gibt die ganzen Daten zurück (jeder Connector ersetzt `data`). */
export function blindDateSichtbarkeitSetzen(daten: Roh | null | undefined, feld: string, stufe: Sichtbarkeit): Roh {
  const aus: Roh = { ...(daten ?? {}) }
  if (!IDS.has(feld)) return aus
  aus.sichtbar = { ...(objekt(daten?.sichtbar) ?? {}), [feld]: stufe }
  return aus
}

/** Für wen die Seite rechnet: ich selbst, Kontakte, die Öffentlichkeit. */
export type BlindDateAnsicht = "ich" | "kontakte" | "oeffentlich"

export interface BlindDateProfil {
  rufname: string
  einSatz: string | null
  jahrzehnt: string | null
  bilder: string[]
  wasMichBewegt: string | null
  wasIchGerneTeile: string[]
  klingt: string | null
  woIchGeradeBin: string | null
  wasIchSuche: string | null
  kennung: string | null
}

/**
 * Das Profil für die Anzeige. `fuer: "oeffentlich"` zeigt nur, was auf
 * „Öffentlich“ steht; `fuer: "kontakte"` dazu, was auf „Kontakte“ steht.
 */
export function blindDateProfil(daten: Roh | null | undefined, fuer: BlindDateAnsicht = "ich"): BlindDateProfil {
  const d = daten ?? {}
  const zeigt = (feld: string) => {
    if (fuer === "ich") return true
    const s = blindDateSichtbarkeit(d, feld)
    return s === "oeffentlich" || (fuer === "kontakte" && s === "kontakte")
  }
  const nur = <T>(feld: string, wert: T, leer: T): T => (zeigt(feld) ? wert : leer)
  const rohesJahrzehnt = text(d.jahrzehnt)
  const jahrzehnt = rohesJahrzehnt && JAHRZEHNTE.includes(rohesJahrzehnt) ? rohesJahrzehnt : null
  const bilder = liste(d.bilder).map(sichererBildPfad).filter((x): x is string => !!x).slice(0, BLIND_DATE_BILDER_HOECHSTENS)
  return {
    rufname: text(d.rufname) ?? text(d.displayName) ?? "Ohne Rufnamen",
    einSatz: nur("einSatz", text(d.einSatz), null),
    jahrzehnt: nur("jahrzehnt", jahrzehnt, null),
    bilder: nur("bilder", bilder, []),
    wasMichBewegt: nur("wasMichBewegt", text(d.wasMichBewegt), null),
    wasIchGerneTeile: nur("wasIchGerneTeile", texte(d.wasIchGerneTeile).map((t) => t.replace(/^#+/, "")), []),
    klingt: nur("klingt", text(d.klingt), null),
    woIchGeradeBin: nur("woIchGeradeBin", text(d.woIchGeradeBin), null),
    wasIchSuche: nur("wasIchSuche", text(d.wasIchSuche), null),
    kennung: text(d.did),
  }
}

/** Trägt dieser Eintrag ein Blind-Date-Profil? Ein Rufname genügt. */
export function traegtBlindDateProfil(daten: Roh | null | undefined): boolean {
  return Boolean(text(daten?.rufname))
}

/** Was ein Eintrag mindestens trägt, damit hier ein Profil gefunden wird. */
interface EintragKurz { id: string; type: string; createdBy?: string; data?: Roh | null }

/**
 * Das eigene Blind-Date-Profil in einem Space (DEFINITION 9.2.1): ein
 * `person`-Eintrag mit Rufnamen, angelegt von mir. Eins je Mensch und Space;
 * liegen aus einem Wettlauf zwei da, gilt das zuerst gefundene.
 */
export function meinBlindDate<T extends EintragKurz>(eintraege: readonly T[] | null | undefined, ich: string | null | undefined): T | null {
  if (!ich || !eintraege) return null
  return eintraege.find((e) => istEigenesBlindDate(e, ich)) ?? null
}

/** Gehört dieses Profil mir? Ein Muster der Beispielwelt gehört niemandem. */
export function istEigenesBlindDate(e: EintragKurz, ich: string | null | undefined): boolean {
  return Boolean(ich) && e.type === "person" && e.createdBy === ich && e.data?.muster !== true && traegtBlindDateProfil(e.data ?? null)
}

/** Die Daten eines neuen Profils: nur der Rufname, alles andere ergänzt der Mensch. */
export function neuesBlindDate(name: string | null | undefined): Roh {
  const rufname = (text(name) ?? "").split(/\s+/)[0] || "Ich"
  return { rufname, displayName: rufname }
}

/**
 * Die Bilder setzen; gibt die ganzen Daten zurück (jeder Connector ersetzt
 * `data`). Nur sichere Bildpfade, jedes nur einmal, höchstens vier, in der
 * gegebenen Reihenfolge. Ohne Doppelte trifft Entfernen nach Wert genau ein
 * Bild (Kimi, 04.10.2026).
 */
export function bilderSetzen(daten: Roh | null | undefined, bilder: readonly unknown[]): Roh {
  const sicher = [...new Set(bilder.map(sichererBildPfad).filter((b): b is string => !!b))].slice(0, BLIND_DATE_BILDER_HOECHSTENS)
  return { ...(daten ?? {}), bilder: sicher }
}

/**
 * Darf der Betrachter die Person zu einem Blind Date einladen?
 *
 * Blind Date lebt vom Vertrauen (DEFINITION 9.2, Regel 3). Der Knopf
 * „Einladen“ erscheint nur, wenn der Betrachter die Person über eine Kette
 * von Bestätigungen im Web of Trust erreicht, bis zu einer Tiefe aus der
 * Instanz-Konfiguration (Spec 11).
 *
 * Diese reine Funktion arbeitet gegen eine Abbildung, die der Aufrufer
 * liefert: zu jeder Person die Menge ihrer direkten Vertrauten. So bleibt
 * das Modul UI-frei; `td-ui` reicht die Daten aus Antons Haken herein.
 *
 * Der Weg selbst ist Breitensuche. Jemand, der sich selbst betrachtet, darf
 * sich nicht einladen; eine fehlende Person liefert `false`.
 */
export function darfEinladen(
  betrachter: string | null | undefined,
  person: string | null | undefined,
  vertraute: ReadonlyMap<string, ReadonlySet<string>>,
  tiefe = 3,
): boolean {
  if (!betrachter || !person || betrachter === person) return false
  if (tiefe < 1) return false
  const gesehen = new Set<string>([betrachter])
  let kante: string[] = [betrachter]
  for (let n = 0; n < tiefe && kante.length > 0; n++) {
    const naechste: string[] = []
    for (const wer of kante) {
      const nachbarn = vertraute.get(wer)
      if (!nachbarn) continue
      for (const andere of nachbarn) {
        if (andere === person) return true
        if (!gesehen.has(andere)) { gesehen.add(andere); naechste.push(andere) }
      }
    }
    kante = naechste
  }
  return false
}

/**
 * Was Antons `updateMyProfile` erreicht: Name und Bild aus dem Blind-Date-
 * Profil, wenn der Mensch sie öffentlich stellt. Der Rufname trägt den
 * Namen auf dem Profil-Server; das erste öffentlich gestellte Bild trägt
 * den Avatar. Alles andere bleibt im Eintrag.
 */
export function oeffentlichesBlindDate(daten: Roh | null | undefined): { name: string; bio: string; avatar?: string } {
  const p = blindDateProfil(daten, "oeffentlich")
  const avatar = p.bilder[0]
  return { name: p.rufname, bio: p.einSatz ?? "", ...(avatar ? { avatar } : {}) }
}

/** Ein Muster-Mensch für die Beispielwelt, zum Ansehen auf der Karte. */
export const MUSTER_BLIND_DATE: Roh = /* @__PURE__ */ Object.freeze({
  rufname: "Nora",
  displayName: "Nora",
  einSatz: "Ich mag Umwege und frisches Brot.",
  jahrzehnt: "30er",
  bilder: [
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=80",
    "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80",
  ],
  wasMichBewegt: "Wie viel ein ehrliches Gespräch gerade mehr trägt als ein geplanter Abend.",
  wasIchGerneTeile: ["Spaziergang am Fluss", "selbst gebackenes Brot", "lange Küchengespräche", "Konzert ohne Vorwissen"],
  klingt: "Mazzy Star · Fade Into You",
  woIchGeradeBin: "Kassel, Nordstadt",
  wasIchSuche: "Jemanden, der mit mir in den Habichtswald geht und über etwas Albernes lacht.",
  sichtbar: {
    rufname: "kontakte",
    einSatz: "oeffentlich",
    jahrzehnt: "kontakte",
    bilder: "kontakte",
    wasMichBewegt: "kontakte",
    wasIchGerneTeile: "oeffentlich",
    klingt: "kontakte",
    woIchGeradeBin: "kontakte",
    wasIchSuche: "kontakte",
  },
  muster: true,
})
