"""Rechnen: die Einnahmen-Überschuss-Rechnung eines Jahres aus den zugeordneten Buchungen.

Regel 16.9.4: Neutral ist eine eigene Spalte (Darlehen, Durchlauf, Privates).
Eine Gutschrift in einer Ausgaben-Kategorie (etwa eine Rückbuchung) mindert die Ausgaben, sie ist keine Einnahme.
"""

from __future__ import annotations

import csv
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

from . import kategorien
from .zuordnen import Zuordnung

NULL = Decimal("0")


def euer(zuordnungen: list[Zuordnung], jahr: str, uebertrag: Decimal | None = None) -> dict:
    zeilen = [z for z in zuordnungen if z.buchung.datum.startswith(jahr)]
    summen = {"einnahmen": NULL, "ausgaben": NULL, "neutral": NULL}
    je_kategorie: dict[str, Decimal] = defaultdict(lambda: NULL)
    offen = []
    for z in zeilen:
        k = kategorien.finde(z.kategorie)
        b = z.buchung.betrag
        if k is None:
            offen.append(z.buchung.id)
            continue
        je_kategorie[k.id] += b
        if k.art == "neutral":
            summen["neutral"] += b
        elif k.art == "einnahme":
            summen["einnahmen"] += b
        else:
            summen["ausgaben"] -= b
    ergebnis = summen["einnahmen"] - summen["ausgaben"]
    return {
        "jahr": jahr,
        "einnahmen": str(summen["einnahmen"]), "ausgaben": str(summen["ausgaben"]),
        "ergebnis": str(ergebnis), "neutral": str(summen["neutral"]),
        "uebertrag": None if uebertrag is None else str(uebertrag),
        "bestand_ende": None if uebertrag is None else str(uebertrag + ergebnis + summen["neutral"]),
        "je_kategorie": {k: str(v) for k, v in sorted(je_kategorie.items())},
        "offen": offen,
        "entwurf": bool(offen),
    }


def _eur(d: Decimal) -> str:
    return f"{d:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def schreiben(zuordnungen: list[Zuordnung], jahr: str, ergebnis: dict, ziel: Path, name: str) -> Path:
    """Schreibt die EÜR als CSV in der Form der Vorjahre (Datum, Beschreibung, Beleg, Einnahme, Ausgabe, neutral)."""
    ziel.mkdir(parents=True, exist_ok=True)
    datei = ziel / f"EUeR_{jahr}_{name}{'_Entwurf' if ergebnis['entwurf'] else ''}.csv"
    with datei.open("w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow([f"Einnahmen-Überschuss-Rechnung {jahr}"])
        w.writerow(["Datum", "Beschreibung", "Beleg", "Einnahme", "Ausgabe", "Neutral", "Grund", "Bankbuchung"])
        if ergebnis["uebertrag"] is not None:
            w.writerow([f"01.01.{jahr}", "Übertrag Vorjahr", "B1", _eur(Decimal(ergebnis["uebertrag"])), "", "", "", ""])
        for i, z in enumerate((z for z in zuordnungen if z.buchung.datum.startswith(jahr)), 2):
            b, k = z.buchung, kategorien.finde(z.kategorie)
            d = f"{b.datum[8:10]}.{b.datum[5:7]}.{b.datum[:4]}"
            ein = aus = neu = ""
            if k is None:
                neu = "offen"
            elif k.art == "neutral":
                neu = _eur(b.betrag)
            elif k.art == "einnahme":
                ein = _eur(b.betrag)
            else:
                aus = _eur(-b.betrag)
            w.writerow([d, z.text, f"B{i}", ein, aus, neu, z.grund, b.text[:80]])
        w.writerow(["Summe", "", "", _eur(Decimal(ergebnis["einnahmen"])), _eur(Decimal(ergebnis["ausgaben"])),
                    _eur(Decimal(ergebnis["neutral"]))])
        w.writerow(["Ergebnis", "", "", _eur(Decimal(ergebnis["ergebnis"]))])
    return datei
