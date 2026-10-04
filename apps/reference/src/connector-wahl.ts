// Welcher Connector beim Start gilt: Demo oder Login.
//
// Timo am 03.10.2026: *"Wenn ich eingeloggt bin mit meinem Web of Trust und
// drücke auf Aktualisieren, lande ich immer wieder im Demo-Bereich … Es ist
// wichtig, dass wir zwei getrennte Bereiche haben. Demo, Login."*
//
// Timo am 04.10.2026, „Konto zuerst“: Ein Link in die Beispielwelt setzte die
// gemerkte Wahl auf die Demo, und jedes Neuladen landete wieder dort, wo nichts
// mit dem Web of Trust abgeglichen wird. Darum merkt sich der Browser nur ein
// Konto, nie eine Beispielwelt. Die Reihenfolge: die Adresse (Spec 11), dann
// das gemerkte Konto, dann die Vorgabe der Instanz.

/** Welten, die nur ein Besuch sind: Sie werden nie gemerkt. */
export const BEISPIELWELTEN: readonly string[] = ["local", "mock"]

export function connectorWahl(q: { url: string | null; gespeichert: string | null; vorgabe: string | undefined; bekannt: readonly string[] }): string {
  const gilt = (id: string | null | undefined): id is string => !!id && q.bekannt.includes(id)
  if (gilt(q.url)) return q.url
  if (gilt(q.gespeichert) && !BEISPIELWELTEN.includes(q.gespeichert)) return q.gespeichert
  if (gilt(q.vorgabe)) return q.vorgabe
  return "wot"
}

/** Merkt sich der Browser diese Wahl? Nur ein Konto. */
export function wahlMerken(id: string): boolean {
  return !BEISPIELWELTEN.includes(id)
}
