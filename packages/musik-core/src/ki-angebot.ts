/**
 * Was die Musik-Werkstatt der KI anbietet (DEFINITION 13.11): ihre Werkzeuge,
 * ausgeführt im Browser gegen den Dienst auf dem eigenen Rechner. Die Form
 * passt zu `KiModulAngebot` aus `@trustdonation/core`, ohne davon abzuhängen.
 * Löschen bietet die Werkstatt der KI nicht an (13.11, Regel 3).
 */
import type { LadenErgebnis, LaufErgebnis, StromMeldung, Werkstatt } from "./index.js"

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
Fehlende Tracks lädt laden über Soulseek (Listen aus liste_lesen, mix_tracklist oder der wunschliste).
Das Original löschen kann nur der Mensch selbst in der Werkstatt.`

/** Das Angebot für einen Dienst. Der Lauf läuft im Hintergrund weiter, `lauf_stand` liest ihn. */
export function musikKiAngebot(dienst: Werkstatt): MusikKiAngebot {
  let lauf: { pfad: string; nr: number; gesamt: number; schritt: string; ergebnis: LaufErgebnis | LadenErgebnis | null; fehler: string } | null = null

  /** Ein Lauf oder ein Laden im Hintergrund; `lauf_stand` liest ihn. */
  const laufStarten = (pfad: string, meldungen: AsyncIterable<StromMeldung<LaufErgebnis | LadenErgebnis>>) => {
    lauf = { pfad, nr: 0, gesamt: 0, schritt: "", ergebnis: null, fehler: "" }
    const stand = lauf
    void (async () => {
      try {
        for await (const m of meldungen) {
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
          laufStarten(String(a.pfad), dienst.lauf(String(a.pfad), a.rekursiv !== false))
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
          if (l.ergebnis && "geladen" in l.ergebnis) {
            const e = l.ergebnis as LadenErgebnis
            return { name: l.pfad, fertig: true, geladen: e.geladen, fehlt: e.fehlt, ziel: e.lauf?.ziel ?? e.ziel, grund: e.grund }
          }
          if (l.ergebnis) {
            const e = l.ergebnis as LaufErgebnis
            return { pfad: l.pfad, fertig: true, ziel: e.ziel, tracks: e.tracks, doppel: e.doppel, luecken: e.pruefung?.luecken }
          }
          return { pfad: l.pfad, schritt: l.schritt, nr: l.nr, gesamt: l.gesamt }
        },
      },
      {
        name: "liste_lesen", titel: "Liest eine Trackliste", schreibt: false,
        beschreibung: "Macht aus Text (eine Zeile je Track, auch CSV oder M3U) eine Liste „Interpret - Titel“, Doppelte einmal.",
        parameter: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
        ausfuehren: (a) => dienst.liste(String(a.text)),
      },
      {
        name: "mix_tracklist", titel: "Holt die Trackliste eines Mixes", schreibt: false,
        beschreibung: "Trackliste eines Mixes (YouTube, SoundCloud, Mixcloud) aus Kapiteln, Beschreibung und Kommentaren.",
        parameter: { type: "object", properties: { url: { type: "string", description: "https-Link zum Mix" } }, required: ["url"] },
        ausfuehren: async (a) => {
          for await (const m of dienst.mix(String(a.url))) {
            if (m.art === "ergebnis") return m.ergebnis
            if (m.art === "fehler") return { grund: m.text }
          }
          return { grund: "Keine Antwort vom Dienst." }
        },
      },
      {
        name: "wunschliste", titel: "Liest die Wunschliste", schreibt: false,
        beschreibung: "Tracks, die Soulseek beim Laden nicht fand, mit der Zahl der Versuche.",
        parameter: { type: "object", properties: {} },
        ausfuehren: () => dienst.wunschliste(),
      },
      {
        name: "laden", titel: "Lädt Tracks über Soulseek", schreibt: true,
        beschreibung: "Lädt Tracks („Interpret - Titel“) über Soulseek in einen Ordner <name> und räumt sie danach auf in „<name> (432 Hz)“. Kehrt sofort zurück; den Stand liest lauf_stand.",
        parameter: { type: "object", properties: { tracks: { type: "array", items: { type: "string" } }, name: { type: "string" } }, required: ["tracks", "name"] },
        frage: (a) => `Die KI möchte ${(a.tracks as unknown[] | undefined)?.length ?? 0} Tracks über Soulseek in „${String(a.name)}“ laden und aufräumen.`,
        ausfuehren: async (a) => {
          if (lauf && !lauf.ergebnis && !lauf.fehler) return { laeuft_schon: lauf.pfad }
          const tracks = Array.isArray(a.tracks) ? a.tracks.map(String) : []
          laufStarten(String(a.name), dienst.laden(tracks, String(a.name)))
          return { gestartet: String(a.name), tracks: tracks.length }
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
