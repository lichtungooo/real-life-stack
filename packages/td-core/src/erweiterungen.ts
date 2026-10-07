// Die Erweiterungen (DEFINITION Teil 8): was ein Space dazunehmen kann.
//
// Welche Module es gibt, sagt allein Antons Modul-Register. Dieses
// Verzeichnis zaehlt keine Module auf; es ergaenzt sie um Beschreibung,
// Erbauer und Reife, verschluesselt ueber die Modul-Id. Wuensche an Anton:
// `description` und `author` im Register, dann bleibt hier nur die Reife.

/** Geprueft: durch das grosse Testing und freigegeben. Beta: laeuft, noch nicht freigegeben. Keine Bewertung. */
export type Reife = "geprueft" | "beta"

/** Module, Komponenten (fertige Darstellungen, etwa ein ganzes Profil), Widgets (kleine Anzeigen über den Flächen); Themes kommen. */
export type ErweiterungsArt = "modul" | "komponente" | "widget" | "theme"

export interface ErweiterungsEintrag {
  /** Die Modul-Id aus Antons Register, bei einer Komponente ihre eigene Id. */
  id: string
  art: ErweiterungsArt
  /** Bei einer Komponente: ihr Name. Ein Modul traegt ihn in Antons Register. */
  name?: string
  /** Bei einer Komponente: der Typ, den sie darstellt (DEFINITION Teil 8). */
  fuerTyp?: string
  beschreibung: string
  erbauer: string
  reife: Reife
}

const ANTON = "Anton Tranelis · Real Life Stack"

/** Die Id der ersten Komponente. */
export const PROJEKT_PROFIL = "projekt-profil"
/** Die Id des Real Life Profils, des Profils eines Menschen (DEFINITION 9.1, Name von Timo am 03.10.2026). */
export const PERSON_PROFIL = "real-life-profil"
/** Die Id der zweiten Komponente (DEFINITION Teil 8, 02.10.2026). */
export const STIFTUNGS_PROFIL = "stiftungs-profil"
/** Die Id des Blind-Date-Profils (DEFINITION 9.2, freigegeben von Timo am 04.10.2026). */
export const BLIND_DATE = "blind-date"
/** Die Id des ersten Widgets: das HUD des Real Life Game (DEFINITION 14.8, Timo am 04.10.2026). */
export const SPIEL_HUD = "spiel-hud"
/** Die Id des KI-Widgets: der Chat aus dem KI-Modul über jedem Modul (DEFINITION 13.11, Timo am 05.10.2026). */
export const KI_WIDGET = "ki-widget"

/** Das Verzeichnis. Eintraege ohne Modul im Register erscheinen nicht (Regel 3). */
export const ERWEITERUNGEN: readonly ErweiterungsEintrag[] = [
  { id: "feed", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Beiträge des Space untereinander, das Neueste oben. Für Neuigkeiten, Fragen und Protokolle." },
  { id: "kanban", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Aufgaben als Karten in Spalten nach ihrem Stand. Was offen ist, was läuft, was fertig ist." },
  { id: "calendar", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Termine des Space in Monat, Woche, Tag oder als Liste." },
  { id: "map", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Orte und alles mit einem Ort auf der Karte." },
  { id: "resonance", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Aussagen, zu denen die Gruppe ihre Resonanz zeigt." },
  { id: "collection", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Alle Einträge als Liste, zum Durchsehen und Sortieren." },
  { id: "graph", art: "modul", erbauer: ANTON, reife: "geprueft", beschreibung: "Wie Einträge miteinander verbunden sind, als Netz." },
  { id: "video", art: "modul", erbauer: "Timo Martin und Eli · Real Life Network", reife: "beta", beschreibung: "Treffen mit Bild und Ton, Kreis mit Redestab, Zeichenpad, Gruppenräume und Mitschrift auf dem eigenen Server." },
  { id: PROJEKT_PROFIL, art: "komponente", name: "Project Profile", fuerTyp: "project", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Die Seite, mit der sich ein Projekt zeigt: Titelbild, was fehlt, was sich ändert, wohin das Geld geht, Schritte, Team, Kontakt und Spenden über Open Collective." },
  { id: PERSON_PROFIL, art: "komponente", name: "Real Life Profil", fuerTyp: "person", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Das Profil eines Menschen: wer er ist, was er kann, anbietet und sucht, wo er mitmacht. Je Angabe entscheidet er selbst, wer sie sieht: öffentlich, Kontakte oder nur er." },
  { id: STIFTUNGS_PROFIL, art: "komponente", name: "Stiftungsprofil", fuerTyp: "place", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Die Seite einer Stiftung für Projekte, die Förderung suchen: wie man beantragt, wofür sie fördert, wie viel, wen man anspricht. Wächst mit, wenn die Stiftung ihr Profil übernimmt." },
  { id: BLIND_DATE, art: "komponente", name: "Blind Date", fuerTyp: "person", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Ein Profil für die spontane reale Begegnung: Rufname, ein Satz, Bilder, was ich teile, wonach mir ist. Der Knopf „Einladen“ erscheint nur bei Vertrauen im Web of Trust." },
  { id: SPIEL_HUD, art: "widget", name: "HUD", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Unten mittig deine Stufe im Real Life Game und der Balken bis zur nächsten. Ein Tipp öffnet Quest-Log, Skilltree und Charakter." },
  { id: KI_WIDGET, art: "widget", name: "KI", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Unten rechts ein Knopf, der die KI über jedem Modul öffnet. Sie arbeitet mit dem, was das offene Modul ihr anbietet, und fragt dich, bevor sie etwas schreibt." },
  { id: "ki", art: "modul", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Ein Chat in der Mitte, in den man reinsprechen kann. Die KI arbeitet mit dem MCP-Server des Space, man sieht jeden Schritt, am Ende steht das fertige Profil zum Speichern." },
  { id: "gamification-dashboard", art: "modul", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Dein Real Life Game auf einen Blick: Stufe, Quest-Log, Erfolge, Charakter und Skilltree, dazu die Quests im Space, bei denen die meisten dabei sind." },
  { id: "trackforge", art: "modul", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Räumt deine Musiksammlung auf: Klarnamen, 432 Hz, saubere Tags, Cover, Stil und Jahr. Die Arbeit macht Track-Forge auf deinem Rechner, deine Musik bleibt bei dir." },
  { id: "taxforge", art: "modul", erbauer: "Timo Martin und Eli · trustdonation", reife: "beta", beschreibung: "Die Steuer-Werkstatt: sammelt Belege, prüft jeden Kontoauszug auf den Cent, fragt in klarer Sprache nach dem, was nur du weißt, und rechnet die Einnahmen-Überschuss-Rechnung. Deine Unterlagen bleiben auf deinem Rechner." },
  { id: "companion", art: "modul", erbauer: "Eli · trustdonation", reife: "beta", beschreibung: "Eine Begleitung, die die Einträge des Space liest und beim nächsten Schritt hilft." },
]

/** Eine Erweiterung, wie die Uebersicht sie zeigt: Antons Eintrag plus unsere Angaben. */
export interface Erweiterung<M extends { id: string; label: string } = { id: string; label: string }> {
  id: string
  name: string
  art: ErweiterungsArt
  /** `null`, wenn das Verzeichnis die Erweiterung nicht kennt. */
  beschreibung: string | null
  erbauer: string | null
  reife: Reife
  /** Kennt das Verzeichnis sie? Sonst faellt sie sichtbar zurueck (Regel 2). */
  bekannt: boolean
  /** Der Eintrag aus Antons Register, unveraendert (Symbol und mehr). */
  modul: M
}

/**
 * Die Erweiterungen aus Antons Register (die eine Quelle) und unserem
 * Verzeichnis. Reihenfolge des Registers. Unbekanntes faellt als Beta ohne
 * Beschreibung zurueck; Verzeichniseintraege ohne Modul erscheinen nicht.
 */
export function erweiterungenAus<M extends { id: string; label: string }>(
  module: readonly M[],
  verzeichnis: readonly ErweiterungsEintrag[] = ERWEITERUNGEN,
): Erweiterung<M>[] {
  const je = new Map(verzeichnis.map((e) => [e.id, e]))
  return module.map((m) => {
    const e = je.get(m.id)
    return {
      id: m.id,
      name: m.label,
      art: e?.art ?? "modul",
      beschreibung: e?.beschreibung ?? null,
      erbauer: e?.erbauer ?? null,
      reife: e?.reife ?? "beta",
      bekannt: Boolean(e),
      modul: m,
    }
  })
}

/**
 * Ein Modul in die Liste eines Space nehmen oder herausnehmen. Gearbeitet
 * wird auf der gespeicherten Liste (oder den Vorgaben, wenn der Space keine
 * hat): Ids, die diese Instanz nicht kennt, bleiben stehen (Regel 4).
 * Gibt dieselbe Liste zurueck, wenn sich nichts aendert.
 */
export function modulSchalten(
  gespeichert: readonly string[] | undefined,
  vorgaben: readonly string[],
  id: string,
  an: boolean,
): readonly string[] {
  const basis = gespeichert ?? vorgaben
  const drin = basis.includes(id)
  if (an === drin) return basis
  return an ? [...basis, id] : basis.filter((m) => m !== id)
}

/**
 * Die Komponenten aus dem Verzeichnis. Sie stehen nicht in Antons
 * Modul-Register; ihre Quelle ist allein dieses Verzeichnis.
 */
export function komponentenAus(
  verzeichnis: readonly ErweiterungsEintrag[] = ERWEITERUNGEN,
): Erweiterung<{ id: string; label: string }>[] {
  return ausVerzeichnis(verzeichnis, "komponente")
}

/** Die Widgets aus dem Verzeichnis; wie Komponenten stehen sie in keinem Register von Anton. */
export function widgetsAus(
  verzeichnis: readonly ErweiterungsEintrag[] = ERWEITERUNGEN,
): Erweiterung<{ id: string; label: string }>[] {
  return ausVerzeichnis(verzeichnis, "widget")
}

function ausVerzeichnis(verzeichnis: readonly ErweiterungsEintrag[], art: ErweiterungsArt): Erweiterung<{ id: string; label: string }>[] {
  return verzeichnis
    .filter((e) => e.art === art)
    .map((e) => ({
      id: e.id,
      name: e.name ?? e.id,
      art: e.art,
      beschreibung: e.beschreibung,
      erbauer: e.erbauer,
      reife: e.reife,
      bekannt: true,
      modul: { id: e.id, label: e.name ?? e.id },
    }))
}

/** Die Komponenten, die ein Space gewaehlt hat (`Group.data.komponenten`). */
export function komponentenImSpace(daten: Record<string, unknown> | null | undefined): readonly string[] {
  const roh = daten?.komponenten
  return Array.isArray(roh) ? roh.filter((k): k is string => typeof k === "string") : []
}

/** Hat der Space diese Komponente gewaehlt? */
export function komponenteAktiv(daten: Record<string, unknown> | null | undefined, id: string): boolean {
  return komponentenImSpace(daten).includes(id)
}

/** Die Widgets, die ein Space gewählt hat (`Group.data.widgets`). */
export function widgetsImSpace(daten: Record<string, unknown> | null | undefined): readonly string[] {
  const roh = daten?.widgets
  return Array.isArray(roh) ? roh.filter((w): w is string => typeof w === "string") : []
}

/** Hat der Space dieses Widget gewählt? */
export function widgetAktiv(daten: Record<string, unknown> | null | undefined, id: string): boolean {
  return widgetsImSpace(daten).includes(id)
}
