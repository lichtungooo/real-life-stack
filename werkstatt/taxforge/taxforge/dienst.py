"""Die Schnittstelle der Werkstatt für die Fläche im Space: http://127.0.0.1:8766

Leitet sich vollständig aus dem Register `werkstatt.WERKZEUGE` ab (eine Quelle).
Nur von diesem Rechner erreichbar; nur die eingestellten Seiten dürfen sie ansprechen.
"""

from __future__ import annotations

import inspect
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from . import werkstatt
from .werkstatt import WERKZEUGE, finde


def parameter(w: werkstatt.Werkzeug) -> list[dict]:
    aus = []
    for name, p in inspect.signature(w.fn).parameters.items():
        aus.append({"name": name, "pflicht": p.default is inspect.Parameter.empty,
                    "vorgabe": None if p.default is inspect.Parameter.empty else p.default,
                    "typ": getattr(p.annotation, "__name__", str(p.annotation))})
    return aus


def beschreibung() -> list[dict]:
    return [{"name": w.name, "beschreibung": w.beschreibung, "schreibt": w.schreibt, "schritt": w.schritt,
             "parameter": parameter(w)} for w in WERKZEUGE]


def app_bauen(herkunft: list[str] | None = None) -> FastAPI:
    app = FastAPI(title="TaxForge Werkstatt", version=werkstatt.VERSION)
    app.add_middleware(CORSMiddleware, allow_origins=herkunft or werkstatt.HERKUNFT,
                       allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["*"])

    @app.middleware("http")
    async def privates_netz(request: Request, call_next):
        antwort = await call_next(request)
        if request.headers.get("access-control-request-private-network") == "true":
            antwort.headers["Access-Control-Allow-Private-Network"] = "true"
        return antwort

    @app.get("/gesundheit")
    def gesundheit() -> dict:
        return {"name": "TaxForge Werkstatt", "version": werkstatt.VERSION, "werkzeuge": [w.name for w in WERKZEUGE]}

    @app.get("/werkzeuge")
    def werkzeuge() -> list[dict]:
        return beschreibung()

    @app.post("/werkzeug/{name}")
    async def aufrufen(name: str, request: Request) -> Any:
        w = finde(name)
        if not w:
            raise HTTPException(404, f"Unbekanntes Werkzeug: {name}")
        try:
            daten = await request.json()
        except Exception:
            daten = {}
        erlaubt = {p["name"] for p in parameter(w)}
        if fremd := set(daten) - erlaubt:
            raise HTTPException(422, f"Unbekannte Angaben für {w.name}: {', '.join(sorted(fremd))}")
        if fehlt := [p["name"] for p in parameter(w) if p["pflicht"] and p["name"] not in daten]:
            raise HTTPException(422, f"Es fehlt: {', '.join(fehlt)}")
        try:
            return w.fn(**daten)
        except FileNotFoundError as e:
            raise HTTPException(404, str(e))
        except ValueError as e:
            raise HTTPException(422, str(e))

    return app


def starten() -> None:
    import uvicorn
    uvicorn.run(app_bauen(), host="127.0.0.1", port=werkstatt.PORT, log_level="warning")
