/**
 * Was die Musik-Werkstatt der KI anbietet (DEFINITION 13.11): ihre Werkzeuge,
 * ausgeführt im Browser gegen den Dienst auf dem eigenen Rechner. Die Form
 * passt zu `KiModulAngebot` aus `@trustdonation/core`, ohne davon abzuhängen.
 * Löschen bietet die Werkstatt der KI nicht an (13.11, Regel 3).
 */
import type { LaufErgebnis, Werkstatt } from "./index.js"

export interface MusikKiWerkzeug {
  name: string
  titel: string
  beschreibung: string
  parameter: Record<string, unknown>
  schreibt: boolean
  frage?: (angaben: Record<string, unknown>) => string
  ausfuehren: (angaben: Record<string, unknown>) => Promise<unknown>
}

export interface MusikKiAngebot {
  modul: string
  kontext: string
  beispiele: string[]
  werkzeuge: MusikKiWerkzeug[]
}

const PFAD = { pfad: { type: "string", description: "Windows-Pfad, etwa D:\\Music\\Downtempo" } }
const REKURSIV = { rekursiv: { type: "boolean", description: "Unterordner mitnehmen (Vorgabe: ja)" } }
const name = (pfad: string) => pfad.split(/[\\/]/).filter(Boolean).pop() ?? pfad

const KONTEXT = `TrackForge läuft auf dem Rechner des Menschen. Sie räumt Musikordner auf: Klarnamen „Interpret - Titel“, 432 Hz, saubere Tags, Cover, Stil im Format „Stil / Stil“, Originaljahr.
Ein Lauf schreibt nie ins Original, sondern in einen neuen Ordner „<Ordner> (432 Hz)“ daneben. Ordner mit „(432 Hz)“ im Namen sind fertig.
Kennst du den Ort nicht, beginne mit ordner ohne Pfad (Laufwerke) und geh hinein. Ein Lauf dauert Minuten: Starte ihn und frag den Stand mit lauf_stand nach.
Das Original löschen kann nur der Mensch selbst in der Werkstatt.`

/** Das Angebot für einen Dienst. Der Lauf läuft im Hintergrund weiter, `lauf_stand` liest ihn. */
export function musikKiAngebot(dienst: Werkstatt): MusikKiAngebot {
  let lauf: { pfad: string; nr: number; gesamt: number; schritt: string; ergebnis: LaufErgebnis | null; fehler: string } | null = null

  const laufStarten = (pfad: string, rekursiv: boolean) => {
    lauf = { pfad, nr: 0, gesamt: 0, schritt: "", ergebnis: null, fehler: "" }
    const stand = lauf
    void (async () => {
      try {
        for await (const m of dienst.lauf(pfad, rekursiv)) {
          if (m.art === "fortschritt") Object.assign(stand, { nr: m.nr, gesamt: m.gesamt, schritt: m.schritt })
          else if (m.art === "ergebnis") stand.ergebnis = m.ergebnis
          else stand.fehler = m.text
        }
      } catch (e) {
        stand.fehler = e instanceof Error ? e.message : String(e)
      }
    })()
  }

  return {
    modul: "TrackForge",
    kontext: KONTEXT,
    beispiele: [
      "Welche meiner Musikordner sind noch nicht in 432 Hz?",
      "Welche Tracks haben noch kein Cover?",
      "Räum mir einen Ordner auf.",
    ],
    werkzeuge: [
      {
        name: "ordner", titel: "Schaut in die Ordner", schreibt: false,
        beschreibung: "Laufwerke (ohne Pfad) oder die Unterordner eines Ordners, je mit der Zahl der Tracks darin.",
        parameter: { type: "object", properties: { pfad: { type: "string", description: "leer für die Laufwerke" } } },
        ausfuehren: (a) => dienst.ordner(String(a.pfad ?? "")),
      },
      {
        name: "bestand", titel: "Zählt die Tracks", schreibt: false,
        beschreibung: "Zahlen eines Ordners: Tracks, Formate, schon in 432 Hz, ohne Jahr, ohne Stil, ohne Cover, Stil uneinheitlich.",
        parameter: { type: "object", properties: { ...PFAD, ...REKURSIV }, required: ["pfad"] },
        ausfuehren: (a) => dienst.bestand(String(a.pfad), a.rekursiv !== false),
      },
      {
        name: "vorschau", titel: "Plant die neuen Namen", schreibt: false,
        beschreibung: "Plan für einen Ordner: alter Name → neuer Name je Track, mit Album, Doppel und Logo-Cover. Schreibt nichts.",
        parameter: { type: "object", properties: { ...PFAD, ...REKURSIV }, required: ["pfad"] },
        ausfuehren: async (a) => {
          const v = await dienst.vorschau(String(a.pfad), a.rekursiv !== false)
          return { ziel: v.ziel, tracks: v.tracks.map((t) => ({ alt: t.alt, neu: t.neu, album: t.album || undefined, doppel_von: t.doppel_von || undefined, logo_cover: t.cover_schrott || undefined })) }
        },
      },
      {
        name: "pruefung", titel: "Prüft jede Datei", schreibt: false,
        beschreibung: "Liest jede Datei eines Ordners aus: Jahr, Stil, Cover-Größe, dazu die Listen der Lücken.",
        parameter: { type: "object", properties: PFAD, required: ["pfad"] },
        ausfuehren: async (a) => {
          const p = await dienst.pruefung(String(a.pfad))
          return { luecken: p.luecken, tracks: p.tracks.map((t) => ({ datei: t.datei, pfad: t.pfad, jahr: t.jahr || null, stil: t.stil || null, cover_px: t.cover_px || null })) }
        },
      },
      {
        name: "korrektur", titel: "Merkt sich einen Namen", schreibt: true,
        beschreibung: "Trägt für eine Datei den richtigen Interpreten und Titel in die Korrekturliste ein; der nächste Lauf nimmt ihn.",
        parameter: { type: "object", properties: { datei: { type: "string" }, interpret: { type: "string" }, titel: { type: "string" } }, required: ["datei", "interpret", "titel"] },
        frage: (a) => `Die KI möchte sich für „${String(a.datei)}“ den Namen „${String(a.interpret)} - ${String(a.titel)}“ merken.`,
        ausfuehren: (a) => dienst.korrektur(String(a.datei), String(a.interpret), String(a.titel)),
      },
      {
        name: "lauf", titel: "Startet das Aufräumen", schreibt: true,
        beschreibung: "Räumt einen Ordner auf, in einen neuen Ordner „<Ordner> (432 Hz)“ daneben. Kehrt sofort zurück; den Stand liest lauf_stand.",
        parameter: { type: "object", properties: { ...PFAD, ...REKURSIV }, required: ["pfad"] },
        frage: (a) => `Die KI möchte „${name(String(a.pfad))}“ aufräumen: Klarnamen, 432 Hz, Tags, Cover, Stil und Jahr in „${name(String(a.pfad))} (432 Hz)“. Das Original bleibt.`,
        ausfuehren: async (a) => {
          if (lauf && !lauf.ergebnis && !lauf.fehler) return { laeuft_schon: lauf.pfad }
          laufStarten(String(a.pfad), a.rekursiv !== false)
          return { gestartet: String(a.pfad) }
        },
      },
      {
        name: "lauf_stand", titel: "Fragt den Stand des Laufs", schreibt: false,
        beschreibung: "Stand des zuletzt gestarteten Laufs: Schritt, Nummer, Gesamtzahl, am Ende Ziel und Lücken.",
        parameter: { type: "object", properties: {} },
        ausfuehren: async () => {
          if (!lauf) return { lauf: "keiner" }
          const l = lauf
          if (l.fehler) return { pfad: l.pfad, fehler: l.fehler }
          if (l.ergebnis) return { pfad: l.pfad, fertig: true, ziel: l.ergebnis.ziel, tracks: l.ergebnis.tracks, doppel: l.ergebnis.doppel, luecken: l.ergebnis.pruefung?.luecken }
          return { pfad: l.pfad, schritt: l.schritt, nr: l.nr, gesamt: l.gesamt }
        },
      },
      {
        name: "cover_kandidaten", titel: "Sucht Cover zur Wahl", schreibt: false,
        beschreibung: "Cover zur Wahl für eine Datei (voller Pfad aus pruefung): je Quelle Beatport, iTunes, Discogs bis zu vier, in der Reihenfolge der Regel.",
        parameter: { type: "object", properties: { datei: { type: "string", description: "voller Pfad der Datei" } }, required: ["datei"] },
        ausfuehren: (a) => dienst.coverKandidaten(String(a.datei)),
      },
      {
        name: "cover_setzen", titel: "Setzt ein Cover", schreibt: true,
        beschreibung: "Setzt das Cover einer Datei aus der url eines Kandidaten. Nur in fertigen Ordnern „(432 Hz)“.",
        parameter: { type: "object", properties: { datei: { type: "string" }, url: { type: "string" } }, required: ["datei", "url"] },
        frage: (a) => `Die KI möchte für „${name(String(a.datei))}“ ein neues Cover setzen.`,
        ausfuehren: (a) => dienst.coverSetzen(String(a.datei), { url: String(a.url) }),
      },
    ],
  }
}
