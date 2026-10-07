"""Der echte Fall vom 07.10.2026: Kollektiv Lichtung e.V. Läuft nur, wo der Mandant und die Auszüge liegen."""

import os

import pytest

from taxforge import werkstatt
from taxforge.mandant import Mandant

MID = "kollektiv-lichtung"


def _da():
    try:
        m = Mandant.laden(MID)
    except FileNotFoundError:
        return False
    return bool(m.auszuege) and os.path.isdir(m.auszuege)


pytestmark = pytest.mark.skipif(not _da(), reason="Mandant Kollektiv Lichtung liegt nicht auf diesem Rechner")


def test_2025_wie_am_07_10():
    r = werkstatt.rechnen(MID, "2025")
    assert r["gerechnet"] and not r["entwurf"]
    assert (r["einnahmen"], r["ausgaben"], r["ergebnis"]) == ("534.22", "643.38", "-109.16")
    assert r["bestand_ende"] == "17.36"


def test_2026_bis_juni_wie_am_07_10():
    r = werkstatt.rechnen(MID, "2026")
    assert r["gerechnet"]
    assert (r["einnahmen"], r["ausgaben"], r["neutral"]) == ("507.60", "462.59", "26.28")


def test_bestand_2025_ohne_luecke():
    b = werkstatt.bestand(MID, "2025")
    assert b["kette"] == "geht auf den Cent auf"
    assert b["monate_ohne_auszug"] == []
    assert b["offen"] == 0
