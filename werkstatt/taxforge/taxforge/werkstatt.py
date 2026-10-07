"""TaxForge, die Steuer-Werkstatt: ein Werkzeug-Register für Fläche und Agent.

Definition: Real Life Stack, `docs/DEFINITION.md` Teil 16 (freigegeben von Timo am 07.10.2026, Stufe 1).

Ein Register (`WERKZEUGE`) ist die eine Quelle. Daraus leiten sich ab:
- die Schnittstelle für die Fläche im Space (`dienst.py`, http://127.0.0.1:8766)
- der MCP-Server für einen Agenten (`mcp_server.py`)

Der Lauf: Sammeln → Sichten → Fragen → Rechnen → Erklären. Die Unterlagen verlassen nie den Rechner.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any, Callable, Optional

from . import auszuege, kategorien, rechnen as rechnen_mod, sammeln as sammeln_mod
from .mandant import Mandant, Regel, alle
from .zuordnen import fragen as fragen_mod, zuordnen as zuordnen_mod

VERSION = "0.1.0"
PORT = int(os.environ.get("TAXFORGE_PORT", "8766"))
# Seiten, die den Dienst ansprechen dürfen: die Instanz und die Entwicklung (Vite 5173, Playwright 5175).
# Weitere über TAXFORGE_HERKUNFT, durch Komma getrennt.
HERKUNFT = ["https://trustdonation.org", "https://blinddate.wir.ooo", "http://localhost:5173", "http://127.0.0.1:5173",
            "http://localhost:5175", "http://127.0.0.1:5175",
            *[h.strip() for h in os.environ.get("TAXFORGE_HERKUNFT", "").split(",") if h.strip()]]


@dataclass(frozen=True)
class Werkzeug:
    name: str
    beschreibung: str
    schreibt: bool
    schritt: str
    fn: Callable[..., Any]


WERKZEUGE: list[Werkzeug] = []


def werkzeug(name: str, beschreibung: str, schritt: str = "", schreibt: bool = False):
    def eintragen(fn):
        WERKZEUGE.append(Werkzeug(name, beschreibung, schreibt, schritt, fn))
        return fn
    return eintragen


def finde(name: str) -> Optional[Werkzeug]:
    return next((w for w in WERKZEUGE if w.name == name), None)


# --- Hilfen ------------------------------------------------------------------------------------

def _auszuege(m: Mandant, jahr: str) -> tuple[list[auszuege.Auszug], list[auszuege.Auszug]]:
    """Die Auszüge des Mandanten in einem Jahr, und die fremden (andere Kontonummer) zum Hinweis."""
    if not m.auszuege or not Path(m.auszuege).is_dir():
        return [], []
    eigen, fremd = [], []
    for a in auszuege.ordner_lesen(Path(m.auszuege)):
        if a.kontonummer and not m.gehoert(a.kontonummer, a.iban):
            fremd.append(a)
        elif any(b.datum.startswith(jahr) for b in a.buchungen) or a.ende_datum.startswith(jahr):
            eigen.append(a)
    return eigen, fremd


def _buchungen(m: Mandant, jahr: str) -> list[auszuege.Buchung]:
    eigen, _ = _auszuege(m, jahr)
    return [b for a in eigen for b in a.buchungen if b.datum.startswith(jahr)]


def faellige_monate(jahr: str, heute: date | None = None) -> list[str]:
    """Monate, für die schon ein Auszug da sein kann: im laufenden Jahr bis zum Vormonat, künftige Jahre keine."""
    heute = heute or date.today()
    j = int(jahr)
    if j > heute.year:
        return []
    bis = 12 if j < heute.year else heute.month - 1
    return [f"{i:02d}" for i in range(1, bis + 1)]


def _kette_bruch(eigen: list[auszuege.Auszug]) -> list[str]:
    """Auszüge, deren Stände nicht aufgehen, und Lücken zwischen zwei Auszügen."""
    bruch = [f"{a.datei}: {a.hinweis}" for a in eigen if not a.kette_ok]
    folge = sorted((a for a in eigen if a.kette_ok), key=lambda a: a.ende_datum)
    for vor, nach in zip(folge, folge[1:]):
        if vor.ende != nach.anfang:
            bruch.append(f"Lücke zwischen {vor.datei} (Ende {vor.ende}) und {nach.datei} (Anfang {nach.anfang})")
    return bruch


# --- Werkzeuge ---------------------------------------------------------------------------------

@werkzeug("zustand", "Was die Werkstatt kann: Version, Mandanten, Kategorien, Schritte.")
def zustand() -> dict:
    return {"name": "TaxForge", "version": VERSION, "mandanten": [m.id for m in alle()],
            "kategorien": kategorien.als_liste(),
            "schritte": ["Sammeln", "Sichten", "Fragen", "Rechnen", "Erklären"]}


@werkzeug("mandanten", "Die angelegten Mandanten (Verein, Mensch, Firma) mit Steuernummer und Konten.")
def mandanten() -> list[dict]:
    return [{"id": m.id, "name": m.name, "art": m.art, "steuernummer": m.steuernummer,
             "finanzamt": m.finanzamt, "konten": m.konten} for m in alle()]


@werkzeug("mandant_einstellen", "Legt einen Mandanten an oder ändert Angaben. Angaben, die fehlen, bleiben, "
          "wie sie sind. Zugänge und Zertifikat nur als Pfad.", schreibt=True)
def mandant_einstellen(id: str, angaben: dict) -> dict:
    try:
        m = Mandant.laden(id)
        daten = {**m.__dict__, "regeln": [r.__dict__ for r in m.regeln]}
    except FileNotFoundError:
        daten = {"id": id, "name": angaben.get("name", id)}
    daten.update(angaben)
    neu = Mandant.aus_dict({**daten, "id": id})
    neu.speichern()
    return {"id": neu.id, "gespeichert": True}


@werkzeug("bestand", "Was für ein Jahr da ist und was fehlt: Auszüge je Monat, Ketten der Kontostände, "
          "fremde Auszüge (andere Kontonummer), offene Buchungen.", schritt="Sammeln")
def bestand(mandant: str, jahr: str) -> dict:
    m = Mandant.laden(mandant)
    eigen, fremd = _auszuege(m, jahr)
    monate = sorted({b.datum[5:7] for a in eigen for b in a.buchungen if b.datum.startswith(jahr)})
    zu = zuordnen_mod(_buchungen(m, jahr), m)
    return {"mandant": m.id, "jahr": jahr, "auszuege": len(eigen),
            "monate_mit_buchungen": monate,
            "monate_ohne_auszug": [m for m in faellige_monate(jahr)
                                   if not any(a.anfang_datum <= f"{jahr}-{m}-28" and a.ende_datum >= f"{jahr}-{m}-01"
                                              for a in eigen)],
            "kette": _kette_bruch(eigen) or "geht auf den Cent auf",
            "fremde_auszuege": [f"{a.datei} (Konto {a.kontonummer})" for a in fremd],
            "buchungen": len(zu), "offen": sum(1 for z in zu if z.quelle == "offen")}


@werkzeug("auszuege_lesen", "Liest die Kontoauszüge des Mandanten: Buchungen und je Auszug, ob die Kontostände "
          "auf den Cent aufgehen.", schritt="Sichten")
def auszuege_lesen(mandant: str, jahr: str) -> dict:
    eigen, fremd = _auszuege(Mandant.laden(mandant), jahr)
    return {"auszuege": [a.als_dict() for a in eigen], "fremde": [a.datei for a in fremd]}


@werkzeug("zuordnen", "Jede Buchung eines Jahres mit Kategorie und Grund: aus der Antwort des Menschen, "
          "aus einer Regel, oder offen.", schritt="Sichten")
def zuordnen(mandant: str, jahr: str) -> list[dict]:
    m = Mandant.laden(mandant)
    return [z.als_dict() for z in zuordnen_mod(_buchungen(m, jahr), m)]


@werkzeug("fragen", "Die offenen Fragen eines Jahres in klarer Sprache, je mit Grund und Auswahl.", schritt="Fragen")
def fragen(mandant: str, jahr: str) -> list[dict]:
    m = Mandant.laden(mandant)
    return fragen_mod(zuordnen_mod(_buchungen(m, jahr), m))


@werkzeug("antworten", "Hält die Antwort des Menschen zu einer Buchung fest. Mit `als_regel` wird daraus eine Regel "
          "für alle gleichen Buchungen.", schritt="Fragen", schreibt=True)
def antworten(mandant: str, buchung: str, kategorie: str, text: str = "", notiz: str = "",
              als_regel: str = "") -> dict:
    if kategorien.finde(kategorie) is None:
        raise ValueError(f"Unbekannte Kategorie: {kategorie}")
    m = Mandant.laden(mandant)
    m.antworten[buchung] = {"kategorie": kategorie, "text": text, "notiz": notiz}
    if als_regel:
        m.regeln.append(Regel(muster=als_regel, kategorie=kategorie, text=text))
    m.speichern()
    return {"gespeichert": True, "regel": bool(als_regel)}


@werkzeug("rechnen", "Die Einnahmen-Überschuss-Rechnung eines Jahres: Einnahmen, Ausgaben, neutral, Übertrag. "
          "Mit `schreiben` als CSV in die Ablage. Rechnet nicht, wenn eine Kette nicht aufgeht.", schritt="Rechnen")
def rechnen(mandant: str, jahr: str, schreiben: bool = False) -> dict:
    m = Mandant.laden(mandant)
    eigen, _ = _auszuege(m, jahr)
    if bruch := _kette_bruch(eigen):
        return {"gerechnet": False, "grund": bruch}
    zu = zuordnen_mod(_buchungen(m, jahr), m)
    uebertrag = Decimal(m.vorjahr[jahr]) if jahr in m.vorjahr else None
    ergebnis = rechnen_mod.euer(zu, jahr, uebertrag)
    if schreiben and m.ablage:
        ergebnis["datei"] = str(rechnen_mod.schreiben(zu, jahr, ergebnis, Path(m.ablage), m.id))
    return {"gerechnet": True, **ergebnis}


@werkzeug("sammeln", "Holt Belege eines Jahres in die Ablage: Anhänge der genannten Absender aus den Postfächern, "
          "Buchungen offener Quellen (Open Collective). Legt Kopien ab, überschreibt nie.",
          schritt="Sammeln", schreibt=True)
def sammeln(mandant: str, jahr: str) -> dict:
    m = Mandant.laden(mandant)
    ziel = Path(m.belege or m.ablage)
    bericht = []
    def versuchen(quelle: str, arbeit):
        try:
            bericht.append(arbeit())
        except Exception as e:  # eine Quelle, die scheitert, hält die anderen nicht auf
            bericht.append({"quelle": quelle, "fehler": str(e)})

    for q in m.quellen:
        if q.get("art") == "opencollective":
            versuchen(f"opencollective:{q.get('slug')}", lambda q=q: sammeln_mod.opencollective(q["slug"], jahr, Path(m.ablage)))
        else:
            bericht.append({"quelle": q.get("art", "?"), "hinweis": "Diese Quelle kennt die Werkstatt noch nicht."})
    if m.postfaecher and m.absender and m.zugaenge:
        zugaenge = sammeln_mod.zugaenge_laden(m.zugaenge)
        for name in m.postfaecher:
            if name in zugaenge:
                versuchen(f"postfach:{name}", lambda name=name: sammeln_mod.postfach(zugaenge[name], m.absender, jahr, ziel))
            else:
                bericht.append({"quelle": f"postfach:{name}", "hinweis": "Kein Zugang in der Zugangsdatei."})
    return {"mandant": m.id, "jahr": jahr, "bericht": bericht}


@werkzeug("kategorien_liste", "Alle Kategorien mit Art (Einnahme, Ausgabe, neutral) und Bereich.")
def kategorien_liste() -> list[dict]:
    return kategorien.als_liste()


@werkzeug("ausfuellzettel", "Die Summen eines Jahres je Bereich (ideell, Vermögen, Zweckbetrieb, wirtschaftlich) "
          "und je Kategorie, zum Übertragen in die Erklärung. Zeilen und Kennzahlen folgen aus den amtlichen "
          "Vordrucken.", schritt="Erklären")
def ausfuellzettel(mandant: str, jahr: str) -> dict:
    r = rechnen(mandant, jahr)
    if not r.get("gerechnet"):
        return r
    bereiche: dict[str, dict[str, str]] = {}
    for kid, betrag in r["je_kategorie"].items():
        k = kategorien.finde(kid)
        if k is None or k.art == "neutral":
            continue
        b = bereiche.setdefault(k.bereich, {"einnahmen": "0", "ausgaben": "0"})
        feld = "einnahmen" if k.art == "einnahme" else "ausgaben"
        wert = Decimal(betrag) if k.art == "einnahme" else -Decimal(betrag)
        b[feld] = str(Decimal(b[feld]) + wert)
    return {"jahr": jahr, "entwurf": r["entwurf"], "bereiche": bereiche, "je_kategorie": r["je_kategorie"],
            "einnahmen": r["einnahmen"], "ausgaben": r["ausgaben"], "ergebnis": r["ergebnis"],
            "hinweis": "Zeilen und Kennzahlen der Formulare sind noch nicht hinterlegt (16.2: amtliche Vordrucke, "
                       "später ELSTER-Schemata)."}
