"""Der MCP-Server der Werkstatt: dieselben Werkzeuge für einen Agenten (Eli, Claude, Kimi).

Leitet sich vollständig aus dem Register `werkstatt.WERKZEUGE` ab (eine Quelle).
In Claude Code: `claude mcp add taxforge -- python -m taxforge --mcp`
"""

from __future__ import annotations

from mcp.server.mcpserver import MCPServer

from .werkstatt import WERKZEUGE


def server_bauen() -> MCPServer:
    server = MCPServer("taxforge", instructions=(
        "TaxForge, die Steuer-Werkstatt. Lauf: bestand → sammeln → zuordnen → fragen/antworten → rechnen → "
        "ausfuellzettel. Die KI erklärt und schlägt vor, der Mensch entscheidet: antworten und sammeln nur "
        "nach seiner Erlaubnis. Zugehörigkeit entscheidet die Konto- oder Steuernummer, nie der Dateiname."))
    for w in WERKZEUGE:
        server.add_tool(w.fn, name=w.name, description=w.beschreibung)
    return server


def starten() -> None:
    server_bauen().run("stdio")
