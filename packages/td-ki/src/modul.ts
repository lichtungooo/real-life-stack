/**
 * Die Werkzeuge des offenen Moduls (DEFINITION 13.11): ein MCP-Server im
 * Dienst selbst, dessen Werkzeuge nichts tun als auf den Browser zu warten.
 * Der Browser führt sie aus (dort läuft etwa die Musik-Werkstatt auf
 * 127.0.0.1) und schickt das Ergebnis unter `/ki/ergebnis` zurück.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js"
import type { McpSdkServerConfigWithInstance } from "@anthropic-ai/claude-agent-sdk"
import { KI_ANGEBOT_GRENZEN, type KiAngebotBeschreibung, type KiErgebnis } from "@trustdonation/core"

export type Aufrufen = (werkzeug: string, angaben: Record<string, unknown>) => Promise<KiErgebnis>

/** Der MCP-Server `modul` für ein Angebot. */
export function modulServer(angebot: KiAngebotBeschreibung, aufrufen: Aufrufen): McpSdkServerConfigWithInstance {
  const server = new McpServer({ name: "modul", version: "0.1.0" }, { capabilities: { tools: {} } })
  server.server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: angebot.werkzeuge.map((w) => ({
      name: w.name,
      description: w.schreibt ? `${w.beschreibung} Schreibt: Der Mensch bestätigt vorher.` : w.beschreibung,
      inputSchema: w.parameter as { type: "object"; [k: string]: unknown },
    })),
  }))
  server.server.setRequestHandler(CallToolRequestSchema, async (anfrage) => {
    const name = anfrage.params.name
    if (!angebot.werkzeuge.some((w) => w.name === name)) {
      return { content: [{ type: "text" as const, text: `Unbekanntes Werkzeug: ${name}` }], isError: true }
    }
    const e = await aufrufen(name, (anfrage.params.arguments ?? {}) as Record<string, unknown>)
    return { content: [{ type: "text" as const, text: e.text }], isError: e.fehler }
  })
  return { type: "sdk", name: "modul", instance: server, timeout: KI_ANGEBOT_GRENZEN.wartenMs + 10_000 }
}
