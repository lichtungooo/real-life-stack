"""Tests für die Listen und Regeln aus DEFINITION Teil 16 (Stufe 1)."""

from decimal import Decimal

import pytest

from taxforge import kategorien
from taxforge.auszuege import lesen_text
from taxforge.mandant import Mandant, Regel
from taxforge.rechnen import euer
from taxforge.zuordnen import fragen, zuordnen

AUSZUG = """Kreissparkasse Schwalm-Eder
Kontoauszug 11/2025 (Zweitschrift)
Vereinskonto 30000350, DE52 5205 2154 0030 0003 50
Datum Erläuterung Betrag EUR
 Kontostand am 31.10.2025, Auszug Nr.   10                10,58
03.11.2025 Lastschrift CORE
Allianz Versicherungs-AG Vertrag AS-1 Betriebshaftpflicht
             -104,86
04.11.2025 Rückbuchungen / Wert: 03.11.2025
Allianz Versicherungs-AG Vertrag AS-1
              104,86
06.11.2025 GutschriftÜberweisung
Stripe Technology Europe Ltd STRIPE N2Y7P7
                9,60
17.11.2025 Gutschrift Überw.
Erika Muster Spende
               25,00
20.11.2025 Überweisung online
Gerichtskasse X1
              -30,00
Kontostand am 28.11.2025 um 20:04 Uhr 15,18
"""


def test_kategorien_ids_eindeutig_und_arten_bekannt():
    ids = [k.id for k in kategorien.KATEGORIEN]
    assert len(ids) == len(set(ids))
    assert all(k.art in kategorien.ARTEN for k in kategorien.KATEGORIEN)
    assert all(k.bereich in kategorien.BEREICHE for k in kategorien.KATEGORIEN)
    assert {k.art for k in kategorien.KATEGORIEN} == set(kategorien.ARTEN)


def test_auszug_lesen_und_kette():
    a = lesen_text(AUSZUG, "a.pdf")
    assert a.kontonummer == "30000350"
    assert a.anfang == Decimal("10.58") and a.ende == Decimal("15.18")
    assert [b.betrag for b in a.buchungen] == [Decimal(x) for x in ("-104.86", "104.86", "9.60", "25.00", "-30.00")]
    assert a.buchungen[0].datum == "2025-11-03"
    assert a.kette_ok and a.hinweis == ""


def test_kette_bricht_sichtbar():
    a = lesen_text(AUSZUG.replace("15,18", "15,19"), "b.pdf")
    assert not a.kette_ok
    assert "nicht auf" in a.hinweis


def test_unbekanntes_format_bleibt_mit_hinweis():
    a = lesen_text("Irgendein Brief ohne Buchungen", "brief.pdf")
    assert a.datei == "brief.pdf" and a.buchungen == []
    assert "Format unbekannt" in a.hinweis


def _mandant():
    return Mandant(id="test", name="Test e.V.", konten=["30000350"], regeln=[
        Regel("stripe", "spenden", "Spenden Open Collective", richtung="ein"),
        Regel("spende", "spenden", "Spende", richtung="ein"),
        Regel("allianz", "versicherungen", "Haftpflicht"),
    ])


def test_zuordnen_antwort_vor_regel_vor_offen():
    a = lesen_text(AUSZUG, "a.pdf")
    m = _mandant()
    z = zuordnen(a.buchungen, m)
    assert [x.quelle for x in z] == ["regel", "regel", "regel", "regel", "offen"]
    m.antworten[a.buchungen[1].id] = {"kategorie": "durchlauf", "notiz": "Test"}
    assert zuordnen(a.buchungen, m)[1].quelle == "antwort"


def test_fragen_nur_fuer_offene_mit_grund_und_auswahl():
    a = lesen_text(AUSZUG, "a.pdf")
    f = fragen(zuordnen(a.buchungen, _mandant()))
    assert len(f) == 1
    assert "30,00 €" in f[0]["frage"] and "Gerichtskasse" in f[0]["frage"]
    assert f[0]["grund"]
    assert "privat" in f[0]["vorschlaege"] and "spenden" not in f[0]["vorschlaege"]


def test_euer_rueckbuchung_mindert_ausgaben_und_neutral_eigene_spalte():
    a = lesen_text(AUSZUG, "a.pdf")
    m = _mandant()
    m.regeln.append(Regel("gerichtskasse", "privat", "Privat"))
    r = euer(zuordnen(a.buchungen, m), "2025", Decimal("10.58"))
    assert r["einnahmen"] == "34.60"
    assert r["ausgaben"] == "0.00"
    assert r["neutral"] == "-30.00"
    assert r["bestand_ende"] == "15.18"
    assert r["offen"] == [] and r["entwurf"] is False


def test_offene_buchung_macht_entwurf():
    a = lesen_text(AUSZUG, "a.pdf")
    r = euer(zuordnen(a.buchungen, _mandant()), "2025")
    assert r["entwurf"] is True and len(r["offen"]) == 1


def test_mandant_bewahrt_unbekannte_angaben(tmp_path, monkeypatch):
    monkeypatch.setenv("TAXFORGE_KONFIG", str(tmp_path))
    m = Mandant.aus_dict({"id": "x", "name": "X", "kuenftiges_feld": {"a": 1}})
    m.speichern()
    wieder = Mandant.laden("x")
    assert wieder.weitere == {"kuenftiges_feld": {"a": 1}}


def test_zugehoerigkeit_an_der_nummer():
    m = _mandant()
    assert m.gehoert("30000350", "")
    assert not m.gehoert("1139075772", "DE13 5205 2154 1139 0757 72")


def test_mandant_id_nur_sichere_zeichen():
    with pytest.raises(ValueError):
        Mandant.pfad("../boese")


def test_ordner_liest_jeden_auszug_einmal(tmp_path, monkeypatch):
    """Unter Windows trafen *.pdf und *.PDF dieselbe Datei doppelt (gefunden am 07.10.2026 am echten Fall)."""
    from taxforge import auszuege
    (tmp_path / "a.PDF").write_bytes(b"x")
    (tmp_path / "b.pdf").write_bytes(b"x")
    (tmp_path / "notiz.txt").write_text("x")
    monkeypatch.setattr(auszuege, "lesen", lambda p: p.name)
    assert auszuege.ordner_lesen(tmp_path) == ["a.PDF", "b.pdf"]


def test_faellige_monate_nur_vergangene():
    """Kimi Runde 1, Befund 5: künftige Monate fehlen nie."""
    from datetime import date
    from taxforge.werkstatt import faellige_monate
    heute = date(2026, 10, 7)
    assert faellige_monate("2025", heute) == [f"{i:02d}" for i in range(1, 13)]
    assert faellige_monate("2026", heute) == [f"{i:02d}" for i in range(1, 10)]
    assert faellige_monate("2027", heute) == []


def test_mail_ohne_datum_haelt_nichts_auf():
    """Kimi Runde 1, Befund 4: fehlender oder kaputter Datumskopf ergibt leer, nie eine Ausnahme."""
    from taxforge.sammeln import mail_datum
    assert mail_datum(None) == ""
    assert mail_datum("kein Datum") == ""
    assert mail_datum("Mon, 20 Oct 2025 10:00:00 +0200") == "2025-10-20"


def test_herkunft_kennt_die_entwicklung():
    """Kimi Runde 1, Befund 1: die Fläche läuft lokal auf 5173 (Vite) und 5175 (Playwright)."""
    from taxforge.werkstatt import HERKUNFT
    for h in ("https://trustdonation.org", "http://localhost:5173", "http://localhost:5175"):
        assert h in HERKUNFT


def test_scheiternde_quelle_haelt_die_anderen_nicht_auf(tmp_path, monkeypatch):
    monkeypatch.setenv("TAXFORGE_KONFIG", str(tmp_path))
    from taxforge import sammeln as s, werkstatt
    Mandant(id="m", name="M", ablage=str(tmp_path),
            quellen=[{"art": "opencollective", "slug": "a"}, {"art": "opencollective", "slug": "b"}]).speichern()

    def oc(slug, jahr, ziel):
        if slug == "a":
            raise RuntimeError("Netz weg")
        return {"quelle": f"opencollective:{slug}", "buchungen": 1}
    monkeypatch.setattr(s, "opencollective", oc)
    b = werkstatt.sammeln("m", "2025")["bericht"]
    assert b[0] == {"quelle": "opencollective:a", "fehler": "Netz weg"}
    assert b[1]["buchungen"] == 1
