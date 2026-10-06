// Das Gespräch des KI-Widgets mit dem Agent-Dienst (DEFINITION 13.11).
//
// Wie im KI-Modul (13.10), dazu das Angebot des offenen Moduls: Ruft die KI
// eines seiner Werkzeuge, führt der Browser es aus und schickt das Ergebnis
// unter `/ki/ergebnis` zurück. Schreibt das Werkzeug, fragt er vorher den
// Menschen (Regel 3).

import { kiAngebotBeschreiben, kiLeser, type KiEreignis, type KiModulAngebot, type KiNachricht } from "@trustdonation/core"

export interface WidgetSenden {
  dienst: string
  zugang: string
  mcp: string
  angebot: KiModulAngebot | null
  /** Den Menschen fragen; `true` heißt erlaubt. Endet das Gespräch, endet auch die Frage (Signal). */
  fragen: (text: string, signal: AbortSignal) => Promise<boolean>
  holen?: typeof fetch
}

export async function* widgetSenden(verlauf: KiNachricht[], signal: AbortSignal, o: WidgetSenden): AsyncGenerator<KiEreignis> {
  const holen = o.holen ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  const kopf = { "Content-Type": "application/json", "X-KI-Zugang": o.zugang }
  const angebot = o.angebot
  const r = await holen(o.dienst, {
    method: "POST",
    headers: kopf,
    body: JSON.stringify({ verlauf, mcp: o.mcp, ...(angebot ? { angebot: kiAngebotBeschreiben(angebot) } : {}) }),
    signal,
  })
  if (!r.ok || !r.body) {
    const k = (await r.json().catch(() => ({}))) as { fehler?: string }
    yield { typ: "fehler", text: k.fehler ?? `Die KI ist gerade nicht erreichbar (${r.status}).` }
    return
  }
  let gespraech = ""
  const antworten = (id: string, inhalt: { ergebnis: unknown } | { fehler: string }) =>
    holen(`${o.dienst.replace(/\/+$/, "")}/ergebnis`, { method: "POST", headers: kopf, body: JSON.stringify({ gespraech, id, ...inhalt }), signal })

  const ausfuehren = async (e: Extract<KiEreignis, { typ: "aufruf" }>) => {
    const w = angebot?.werkzeuge.find((x) => x.name === e.werkzeug)
    if (!w) return antworten(e.id, { fehler: `Das Modul bietet „${e.werkzeug}“ nicht an.` })
    if (w.schreibt) {
      const text = w.frage?.(e.angaben) ?? `Die KI möchte „${w.titel ?? w.name}“ ausführen.`
      // Ein „Erlauben“ nach „Anhalten“ schreibt nie (Kimi, 06.10.2026): Die Frage endet mit dem Gespräch.
      const beendet = new Promise<boolean>((fertig) => signal.addEventListener("abort", () => fertig(false), { once: true }))
      const erlaubt = signal.aborted ? false : await Promise.race([o.fragen(text, signal), beendet])
      if (signal.aborted) return
      if (!erlaubt) return antworten(e.id, { fehler: "Der Mensch hat das nicht erlaubt." })
    }
    if (signal.aborted) return
    try {
      return antworten(e.id, { ergebnis: await w.ausfuehren(e.angaben) })
    } catch (f) {
      return antworten(e.id, { fehler: f instanceof Error ? f.message : String(f) })
    }
  }

  const lesen = kiLeser()
  const leser = r.body.pipeThrough(new TextDecoderStream()).getReader()
  for (;;) {
    const { done, value } = await leser.read()
    if (done) break
    for (const e of lesen(value)) {
      if (e.typ === "gespraech") gespraech = e.id
      else if (e.typ === "aufruf") await ausfuehren(e)
      else yield e
    }
  }
}
