"""Kontoauszüge lesen: aus einem PDF werden Buchungen, und die Kette der Kontostände wird geprüft.

Regel 16.9.3: Das Konto ist die Wahrheit. Jeder Auszug muss vom Anfangsstand über seine Buchungen
auf den Cent zum Endstand führen. Sonst steht er als Fehler da, und es wird nicht weitergerechnet.
Regel 16.9.6: Ein Auszug in unbekanntem Format bleibt erhalten und trägt den Hinweis, statt zu verschwinden.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import asdict, dataclass, field
from decimal import Decimal
from pathlib import Path

BETRAG = re.compile(r"-?\d{1,3}(?:\.\d{3})*,\d{2}")
KONTO = re.compile(r"(\d{6,12}), (DE\d{2}(?: \d{4}){4} \d{2})")
ANFANG = re.compile(r"Kontostand am (\d\d\.\d\d\.\d{4}), Auszug Nr\. ?(\d+) (" + BETRAG.pattern + r")$")
ENDE = re.compile(r"Kontostand am (\d\d\.\d\d\.\d{4}) um .*? (" + BETRAG.pattern + r")$")
DATUMZEILE = re.compile(r"(\d\d)\.(\d\d)\.(\d{4}) (.+)$")


def euro(text: str) -> Decimal:
    return Decimal(text.replace(".", "").replace(",", "."))


def iso(tt_mm_jjjj: str) -> str:
    t, m, j = tt_mm_jjjj.split(".")
    return f"{j}-{m}-{t}"


@dataclass
class Buchung:
    id: str
    datum: str            # JJJJ-MM-TT
    art: str              # wie die Bank sie nennt, etwa „Lastschrift CORE“
    text: str             # Verwendungszweck und Gegenüber
    betrag: Decimal
    auszug: str           # Dateiname des Auszugs

    def als_dict(self) -> dict:
        d = asdict(self)
        d["betrag"] = str(self.betrag)
        return d


@dataclass
class Auszug:
    datei: str
    kontonummer: str = ""
    iban: str = ""
    anfang: Decimal | None = None
    ende: Decimal | None = None
    anfang_datum: str = ""
    ende_datum: str = ""
    buchungen: list[Buchung] = field(default_factory=list)
    hinweis: str = ""

    @property
    def kette_ok(self) -> bool:
        if self.anfang is None or self.ende is None:
            return False
        return self.anfang + sum((b.betrag for b in self.buchungen), Decimal("0")) == self.ende

    def als_dict(self) -> dict:
        return {"datei": self.datei, "kontonummer": self.kontonummer, "iban": self.iban,
                "anfang": None if self.anfang is None else str(self.anfang),
                "ende": None if self.ende is None else str(self.ende),
                "anfang_datum": self.anfang_datum, "ende_datum": self.ende_datum,
                "kette_ok": self.kette_ok, "hinweis": self.hinweis,
                "buchungen": [b.als_dict() for b in self.buchungen]}


def text_aus_pdf(pfad: Path) -> str:
    from pypdf import PdfReader
    return "\n".join((s.extract_text() or "") for s in PdfReader(str(pfad)).pages)


def _zeilen(text: str) -> list[str]:
    return [re.sub(r"\s+", " ", z).strip() for z in text.splitlines() if z.strip()]


def lesen_text(text: str, datei: str) -> Auszug:
    """Liest den Text eines Sparkassen-Auszugs (Kreissparkasse, Zweitschrift oder Postfach)."""
    a = Auszug(datei=datei)
    if m := KONTO.search(text):
        a.kontonummer, a.iban = m.group(1), m.group(2)
    offen: dict | None = None
    fertig = False
    for z in _zeilen(text):
        if m := ANFANG.match(z):
            a.anfang_datum, a.anfang = iso(m.group(1)), euro(m.group(3))
            continue
        if m := ENDE.match(z):
            a.ende_datum, a.ende = iso(m.group(1)), euro(m.group(2))
            fertig, offen = True, None
            continue
        if fertig:
            continue
        if m := DATUMZEILE.match(z):
            offen = {"datum": f"{m.group(3)}-{m.group(2)}-{m.group(1)}", "art": m.group(4), "text": []}
            continue
        if offen is not None:
            if BETRAG.fullmatch(z):
                text_ = " ".join(offen["text"])
                betrag = euro(z)
                schluessel = f"{a.iban}|{offen['datum']}|{betrag}|{text_}|{len(a.buchungen)}"
                a.buchungen.append(Buchung(hashlib.sha1(schluessel.encode()).hexdigest()[:12],
                                           offen["datum"], offen["art"], text_, betrag, datei))
                offen = None
            else:
                offen["text"].append(z)
    if a.anfang is None and a.ende is None and not a.buchungen:
        a.hinweis = "Format unbekannt: keine Kontostände und keine Buchungen erkannt."
    elif not a.kette_ok:
        a.hinweis = "Die Kontostände gehen nicht auf. Dieser Auszug wird nicht gerechnet."
    return a


def lesen(pfad: Path) -> Auszug:
    try:
        return lesen_text(text_aus_pdf(pfad), pfad.name)
    except Exception as e:  # die Fläche zeigt den Fehler am Auszug, statt ihn zu verlieren
        return Auszug(datei=pfad.name, hinweis=f"Nicht lesbar: {e}")


def ordner_lesen(ordner: Path) -> list[Auszug]:
    # Ein Durchgang mit Endung ohne Groß/klein: unter Windows träfen *.pdf und *.PDF dieselben Dateien doppelt
    return [lesen(p) for p in sorted(ordner.iterdir()) if p.is_file() and p.suffix.lower() == ".pdf"]
