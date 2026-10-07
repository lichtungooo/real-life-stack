"""Die Kategorien der Einnahmen-Überschuss-Rechnung: ein Register, eine Quelle.

Definition: Real Life Stack, `docs/DEFINITION.md` Teil 16.8 (freigegeben von Timo am 07.10.2026).

Jede Fläche, jede Frage und jede Rechnung leitet ihre Liste hieraus ab. Eine Kategorie trägt ihre Art
(Einnahme, Ausgabe, neutral) und den Bereich eines gemeinnützigen Vereins (für die Anlage Gem).
"""

from __future__ import annotations

from dataclasses import dataclass

ARTEN = ("einnahme", "ausgabe", "neutral")
BEREICHE = ("ideell", "vermoegen", "zweckbetrieb", "wirtschaftlich", "keiner")


@dataclass(frozen=True)
class Kategorie:
    id: str
    name: str
    art: str
    bereich: str = "ideell"
    erklaerung: str = ""


KATEGORIEN: tuple[Kategorie, ...] = (
    Kategorie("spenden", "Spenden", "einnahme", erklaerung="Geld, das jemand ohne Gegenleistung gibt."),
    Kategorie("mitgliedsbeitraege", "Mitgliedsbeiträge", "einnahme"),
    Kategorie("zuschuesse", "Zuschüsse und Förderungen", "einnahme"),
    Kategorie("sonstige_einnahmen", "Sonstige Einnahmen", "einnahme",
              erklaerung="Zum Beispiel ein Überschuss aus einer gemeinsamen Kasse."),
    Kategorie("zinsen", "Zinsen", "einnahme", bereich="vermoegen"),
    Kategorie("kontofuehrung", "Kontoführung", "ausgabe"),
    Kategorie("it_hosting", "Website, Server, Domains", "ausgabe"),
    Kategorie("versicherungen", "Versicherungen", "ausgabe"),
    Kategorie("grundbesitz", "Grundstück: Grundsteuer, Strom, Pflege", "ausgabe"),
    Kategorie("fahrtkosten", "Fahrtkosten", "ausgabe"),
    Kategorie("beitraege_an_andere", "Beiträge an andere Vereine", "ausgabe"),
    Kategorie("beratung", "Steuerberatung, Rechtsberatung", "ausgabe"),
    Kategorie("sonstige_ausgaben", "Sonstige Ausgaben", "ausgabe"),
    Kategorie("darlehen", "Darlehen (Einzahlung und Rückzahlung)", "neutral", bereich="keiner",
              erklaerung="Geld, das zurückgezahlt wird. Weder Einnahme noch Ausgabe."),
    Kategorie("durchlauf", "Durchlaufender Posten", "neutral", bereich="keiner",
              erklaerung="Geld, das nur durch das Konto läuft und einem anderen gehört."),
    Kategorie("privat", "Private Zahlung über das Konto", "neutral", bereich="keiner",
              erklaerung="Gehört nicht zum Mandanten. Wird mit einem Darlehen oder einer Erstattung verrechnet."),
)


def finde(kid: str) -> Kategorie | None:
    return next((k for k in KATEGORIEN if k.id == kid), None)


def als_liste() -> list[dict]:
    return [k.__dict__ for k in KATEGORIEN]
