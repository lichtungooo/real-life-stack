import { describe, expect, it } from "vitest"
import { elternPfad, istErgebnisOrdner, meldungAus, werkstatt, zeilenLesen, type LaufMeldung } from "../src/index.js"

function strom(text: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder()
  return new ReadableStream({
    start(c) {
      for (const t of text) c.enqueue(enc.encode(t))
      c.close()
    },
  })
}

async function alle(it: AsyncIterable<LaufMeldung>) {
  const aus: LaufMeldung[] = []
  for await (const m of it) aus.push(m)
  return aus
}

describe("Datenstrom des Laufs", () => {
  it("liest Zeilen, auch wenn eine über zwei Stücke verteilt ankommt", async () => {
    const m = await alle(zeilenLesen(strom([
      '{"fortschritt":{"schritt":"klartext","nr":1,"gesamt":2,"datei":"a.mp3"}}\n{"fortsch',
      'ritt":{"schritt":"klartext","nr":2,"gesamt":2,"datei":"b.mp3"}}\n{"ergebnis":{"tracks":2}}\n',
    ])))
    expect(m.map((x) => x.art)).toEqual(["fortschritt", "fortschritt", "ergebnis"])
  })

  it("⚠ unbekannte Angaben einer Fortschrittszeile bleiben erhalten", () => {
    const m = meldungAus('{"fortschritt":{"schritt":"stil_jahr","nr":3,"gesamt":9,"datei":"x","stil":"Ambient","neu":1}}')
    expect(m.art === "fortschritt" && m.mehr.stil === "Ambient" && m.mehr.neu === 1).toBe(true)
  })

  it("⚠ eine unlesbare Zeile wird sichtbar, nicht verschluckt", () => {
    expect(meldungAus("kein json").art).toBe("fehler")
    expect(meldungAus('{"was":"anderes"}').art).toBe("fehler")
  })
})

describe("Weg zur Werkstatt", () => {
  it("ruft Werkzeuge unter /werkzeug/<name> mit den Angaben", async () => {
    const aufrufe: [string, RequestInit | undefined][] = []
    const holen = (async (url: string, init?: RequestInit) => {
      aufrufe.push([url, init])
      return new Response(JSON.stringify({ pfad: "D:\\Music", tracks: 3, unbekannt: true }), { status: 200 })
    }) as typeof fetch
    const w = werkstatt("http://127.0.0.1:8765/", holen)
    const b = await w.bestand("D:\\Music", false)
    expect(aufrufe[0][0]).toBe("http://127.0.0.1:8765/werkzeug/bestand")
    expect(JSON.parse(String(aufrufe[0][1]?.body))).toEqual({ pfad: "D:\\Music", rekursiv: false })
    expect(b.unbekannt).toBe(true)
  })

  it("meldet eine Ablehnung des Dienstes als Fehler mit Status", async () => {
    const holen = (async () => new Response("Es fehlt: pfad", { status: 422 })) as typeof fetch
    await expect(werkstatt(undefined, holen).bestand("")).rejects.toMatchObject({ status: 422 })
  })
})

describe("Pfade", () => {
  it.each([
    ["D:\\Music\\Downtempo", "D:\\Music"],
    ["D:\\Music", "D:\\"],
    ["D:\\", ""],
    ["D:", ""],
  ])("%s → %s", (pfad, eltern) => expect(elternPfad(pfad)).toBe(eltern))

  it("erkennt fertige Ordner", () => {
    expect(istErgebnisOrdner("D:\\Music\\Beat (432 Hz)")).toBe(true)
    expect(istErgebnisOrdner("D:\\Music\\Beat")).toBe(false)
  })
})
