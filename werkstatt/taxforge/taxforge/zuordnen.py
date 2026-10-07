"""Sichten und Fragen: jede Buchung bekommt eine Kategorie mit Grund, oder sie wird eine Frage.

Reihenfolge der Gründe: zuerst die Antwort des Menschen, dann eine Regel des Mandanten, sonst offen.
Teil 16.7: Die KI erklärt und schlägt vor, der Mensch entscheidet. Darum trägt jede Zuordnung ihren Grund.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from . import kategorien
from .auszuege import Buchung
from .mandant import Mandant


@dataclass
class Zuordnung:
    buchung: Buchung
    kategorie: str          # leer: offen
    text: str               # Beschreibung für die EÜR
    grund: str
    quelle: str             # antwort, regel, offen

    def als_dict(self) -> dict:
        return {**self.buchung.als_dict(), "kategorie": self.kategorie, "beschreibung": self.text,
                "grund": self.grund, "quelle": self.quelle}


def _passt(regel, b: Buchung) -> bool:
    if regel.jahr and not b.datum.startswith(regel.jahr):
        return False
    if regel.richtung == "ein" and b.betrag < 0 or regel.richtung == "aus" and b.betrag > 0:
        return False
    return re.search(regel.muster, f"{b.art} {b.text}", re.IGNORECASE) is not None


def zuordnen(buchungen: list[Buchung], m: Mandant) -> list[Zuordnung]:
    aus = []
    for b in buchungen:
        if a := m.antworten.get(b.id):
            aus.append(Zuordnung(b, a.get("kategorie", ""), a.get("text", ""),
                                 f"Antwort: {a.get('notiz') or 'vom Menschen festgelegt'}", "antwort"))
            continue
        regel = next((r for r in m.regeln if _passt(r, b)), None)
        if regel:
            aus.append(Zuordnung(b, regel.kategorie, regel.text or b.text[:60],
                                 f"Regel „{regel.muster}“", "regel"))
        else:
            aus.append(Zuordnung(b, "", b.text[:60], "Keine Regel passt.", "offen"))
    return aus


def fragen(zuordnungen: list[Zuordnung]) -> list[dict]:
    """Eine Frage je offener Buchung, in klarer Sprache, mit Grund und Auswahl (Teil 16.3)."""
    richtung = {True: "einnahme", False: "ausgabe"}
    aus = []
    for z in zuordnungen:
        if z.quelle != "offen":
            continue
        b = z.buchung
        ein = b.betrag > 0
        wort = "kam herein" if ein else "ging hinaus"
        vorschlaege = [k.id for k in kategorien.KATEGORIEN if k.art in (richtung[ein], "neutral")]
        aus.append({"id": b.id, "datum": b.datum, "betrag": str(b.betrag),
                    "frage": f"Am {b.datum[8:10]}.{b.datum[5:7]}.{b.datum[:4]} {wort}: "
                             f"{str(abs(b.betrag)).replace('.', ',')} € ({b.text[:70] or b.art}). Wozu gehört das?",
                    "grund": "Keine Regel und keine frühere Antwort passt zu dieser Buchung.",
                    "vorschlaege": vorschlaege})
    return aus
