"""Start: `python -m taxforge` (Dienst auf 127.0.0.1:8766) oder `python -m taxforge --mcp` (für einen Agenten)."""

import sys

if "--mcp" in sys.argv:
    from .mcp_server import starten
else:
    from .dienst import starten

starten()
