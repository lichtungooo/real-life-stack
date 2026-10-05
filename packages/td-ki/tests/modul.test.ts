/**
 * Die KI als Widget (DEFINITION 13.11): Das offene Modul bietet Werkzeuge an,
 * der Browser führt sie aus. Hier spielt der Test den Browser, eine
 * nachgebildete KI ruft das Werkzeug über den MCP-Server `modul` im Dienst.
 */
import { afterEach, describe, expect, it } from "vitest"
import type { AddressInfo } from "node:net"
import type { Server } from "node:http"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { kiAngebot, kiLeser, type KiEreignis } from "@trustdonation/core"
import { optionen, type Abfrage } from "../src/agent"
import { kiServer } from "../src/http"

const ANGEBOT = {
  modul: "Musik-Werkstatt",
  kontext: "Räumt Musikordner auf.",
  werkzeuge: [
    { name: "bestand", titel: "Zählt die Tracks", beschreibung: "Zahlen eines Ordners.", parameter: { type: "object", properties: { pfad: { type: "string" } }, required: ["pfad"] }, schreibt: false },
    { name: "lauf", titel: "Räumt auf", beschreibung: "Räumt einen Ordner auf.", parameter: { type: "object", properties: { pfad: { type: "string" } } }, schreibt: true },
  ],
}

/** Eine KI, die das Werkzeug `bestand` des Moduls ruft und das Ergebnis vorliest. */
const mitModul: Abfrage = async function* ({ options }) {
  const instanz = (options.mcpServers?.modul as { instance: McpServer }).instance
  const [a, b] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: "nachgebildet", version: "0" })
  await Promise.all([instanz.connect(a), client.connect(b)])
  const liste = await client.listTools()
  yield { type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "mcp__modul__bestand", input: { pfad: "D:\\Music" } }] } } as never
  const r = await client.callTool({ name: "bestand", arguments: { pfad: "D:\\Music" } })
  const text = (r.content as { text: string }[])[0].text
  yield { type: "stream_event", parent_tool_use_id: null, event: { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: `${liste.tools.length} Werkzeuge; ${r.isError ? "Fehler" : "Ergebnis"}: ${text}` } } } as never
  yield { type: "result", subtype: "success" } as never
  await client.close()
}

let server: Server | null = null
afterEach(() => { server?.close(); server = null })

async function starten(abfrage: Abfrage) {
  server = kiServer({ zugang: "geheim", herkunft: ["https://trustdonation.org"], abfrage })
  await new Promise<void>((r) => server!.listen(0, r))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

const KOPF = { "Content-Type": "application/json", Origin: "https://trustdonation.org", "X-KI-Zugang": "geheim" }

/** Der Browser: liest den Strom und beantwortet jeden Aufruf mit `antwort`. */
async function gespraech(url: string, antwort: (e: Extract<KiEreignis, { typ: "aufruf" }>) => Record<string, unknown>) {
  const r = await fetch(`${url}/ki`, { method: "POST", headers: KOPF, body: JSON.stringify({ verlauf: [{ rolle: "mensch", text: "Wie viele Tracks?" }], angebot: ANGEBOT }) })
  const lesen = kiLeser()
  const leser = r.body!.pipeThrough(new TextDecoderStream()).getReader()
  const alle: KiEreignis[] = []
  let id = ""
  for (;;) {
    const { done, value } = await leser.read()
    if (done) break
    for (const e of lesen(value)) {
      alle.push(e)
      if (e.typ === "gespraech") id = e.id
      if (e.typ === "aufruf") {
        const a = await fetch(`${url}/ki/ergebnis`, { method: "POST", headers: KOPF, body: JSON.stringify({ gespraech: id, id: e.id, ...antwort(e) }) })
        expect(a.status).toBe(204)
      }
    }
  }
  return alle
}

describe("Werkzeuge des offenen Moduls", () => {
  it("die KI ruft ein Werkzeug, der Browser antwortet, die KI liest das Ergebnis", async () => {
    const url = await starten(mitModul)
    const e = await gespraech(url, () => ({ ergebnis: { tracks: 55 } }))
    expect(e[0].typ).toBe("gespraech")
    expect(e).toContainEqual({ typ: "schritt", werkzeug: "bestand", titel: "Zählt die Tracks" })
    expect(e.find((x) => x.typ === "aufruf")).toMatchObject({ werkzeug: "bestand", angaben: { pfad: "D:\\Music" } })
    expect(e).toContainEqual({ typ: "text", text: '2 Werkzeuge; Ergebnis: {"tracks":55}' })
    expect(e.at(-1)).toEqual({ typ: "fertig" })
  })

  it("ein Fehler des Browsers geht als Fehler an die KI", async () => {
    const url = await starten(mitModul)
    const e = await gespraech(url, () => ({ fehler: "Die Werkstatt läuft nicht." }))
    expect(e).toContainEqual({ typ: "text", text: "2 Werkzeuge; Fehler: Die Werkstatt läuft nicht." })
  })

  it("ein unbekannter Aufruf und ein falsches Zugangswort werden abgewiesen", async () => {
    const url = await starten(mitModul)
    const fremd = await fetch(`${url}/ki/ergebnis`, { method: "POST", headers: KOPF, body: JSON.stringify({ gespraech: "x", id: "y", ergebnis: 1 }) })
    expect(fremd.status).toBe(404)
    const ohne = await fetch(`${url}/ki/ergebnis`, { method: "POST", headers: { ...KOPF, "X-KI-Zugang": "falsch" }, body: "{}" })
    expect(ohne.status).toBe(401)
  })

  it("mit Angebot bekommt die KI die Werkzeuge des Moduls dazu, sonst nichts", () => {
    const angebot = kiAngebot(ANGEBOT)!
    const o = optionen("https://trustdonation.org/mcp", new AbortController(), { angebot, server: { type: "sdk", name: "modul", instance: {} as McpServer } })
    expect(o.allowedTools).toEqual(["mcp__profil__*", "mcp__modul__*"])
    expect(Object.keys(o.mcpServers ?? {})).toEqual(["profil", "modul"])
    expect(o.tools).toEqual([])
    expect(String(o.systemPrompt)).toContain("Musik-Werkstatt")
  })
})

describe("kiAngebot", () => {
  it("schneidet zu: falsche Namen, Doppelte und fremde Schemata fallen weg", () => {
    const a = kiAngebot({
      modul: "M",
      werkzeuge: [
        { name: "gut", beschreibung: "x", parameter: { type: "object", properties: {} } },
        { name: "gut", beschreibung: "doppelt" },
        { name: "Böse Name" },
        { name: "array_schema", parameter: { type: "array" } },
      ],
    })!
    expect(a.werkzeuge.map((w) => w.name)).toEqual(["gut", "array_schema"])
    expect(a.werkzeuge[1].parameter).toEqual({ type: "object", properties: {} })
    expect(a.werkzeuge[0].schreibt).toBe(false)
  })

  it("ohne Werkzeug gibt es kein Angebot", () => {
    expect(kiAngebot({ modul: "M", werkzeuge: [] })).toBeNull()
    expect(kiAngebot(null)).toBeNull()
  })
})
