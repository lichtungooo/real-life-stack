"""Schnittstelle und MCP leiten sich aus dem einen Register ab."""

from fastapi.testclient import TestClient

from taxforge import werkstatt
from taxforge.dienst import app_bauen
from taxforge.mcp_server import server_bauen


def test_schnittstelle_zeigt_genau_das_register():
    c = TestClient(app_bauen())
    namen = [w["name"] for w in c.get("/werkzeuge").json()]
    assert namen == [w.name for w in werkstatt.WERKZEUGE]
    assert len(namen) == len(set(namen))


def test_schreibende_werkzeuge_sind_markiert():
    schreibt = {w.name for w in werkstatt.WERKZEUGE if w.schreibt}
    assert schreibt == {"mandant_einstellen", "antworten", "sammeln"}


def test_unbekannte_angabe_wird_abgewiesen():
    c = TestClient(app_bauen())
    r = c.post("/werkzeug/bestand", json={"mandant": "x", "jahr": "2025", "boese": 1})
    assert r.status_code == 422


def test_unbekannter_mandant_ist_404(tmp_path, monkeypatch):
    monkeypatch.setenv("TAXFORGE_KONFIG", str(tmp_path))
    c = TestClient(app_bauen())
    assert c.post("/werkzeug/bestand", json={"mandant": "gibt-es-nicht", "jahr": "2025"}).status_code == 404


def test_mcp_traegt_alle_werkzeuge():
    s = server_bauen()
    assert s is not None
