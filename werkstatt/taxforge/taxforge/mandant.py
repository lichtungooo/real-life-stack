"""Der Mandant: wofür die Erklärung entsteht. Lebt auf dem Rechner, nie im Space (Teil 16.4).

Gespeichert als YAML unter dem Konfigurationsordner von TaxForge (`mandanten/<id>.yaml`).
Unbekannte Angaben bleiben erhalten (Regel 16.9.6): Was diese Fassung nicht kennt, steht unter `weitere`
und wird beim Speichern unverändert zurückgeschrieben.
"""

from __future__ import annotations

import os
import re
from dataclasses import asdict, dataclass, field, fields
from pathlib import Path

import yaml
from platformdirs import user_config_dir


def konfig_ordner() -> Path:
    return Path(os.environ.get("TAXFORGE_KONFIG") or user_config_dir("taxforge"))


@dataclass
class Regel:
    muster: str                 # regulärer Ausdruck, gesucht in Art und Text der Buchung (ohne Groß/klein)
    kategorie: str
    text: str = ""              # Beschreibung für die EÜR, etwa „Hosting Hetzner“
    jahr: str = ""              # leer: jedes Jahr
    richtung: str = ""          # leer, „ein“ (nur Gutschriften) oder „aus“ (nur Abbuchungen)


@dataclass
class Mandant:
    id: str
    name: str
    art: str = "verein"                                   # verein, person, firma
    steuernummer: str = ""
    finanzamt: str = ""
    konten: list[str] = field(default_factory=list)       # Kontonummern oder IBANs
    ablage: str = ""
    auszuege: str = ""                                    # Ordner mit den Kontoauszügen
    belege: str = ""                                      # Ordner, in den Sammeln die Belege legt
    postfaecher: list[str] = field(default_factory=list)  # Namen aus der Zugangsdatei
    absender: list[str] = field(default_factory=list)     # wessen Anhänge Belege sind, etwa „hetzner“
    zugaenge: str = ""                                    # Pfad zur Zugangsdatei des Menschen
    quellen: list[dict] = field(default_factory=list)     # etwa {art: opencollective, slug: …}
    regeln: list[Regel] = field(default_factory=list)
    antworten: dict[str, dict] = field(default_factory=dict)   # Buchungs-Id → {kategorie, text, notiz}
    vorjahr: dict[str, str] = field(default_factory=dict)      # Jahr → Übertrag aus dem Vorjahr
    zertifikat: str = ""                                  # nur der Pfad, nie die Datei
    weitere: dict = field(default_factory=dict)

    def gehoert(self, kontonummer: str, iban: str) -> bool:
        """Zugehörigkeit entscheidet die Nummer, nie der Dateiname (16.4)."""
        sauber = {re.sub(r"\s", "", k) for k in self.konten}
        return bool(sauber & {kontonummer, re.sub(r"\s", "", iban)})

    @staticmethod
    def pfad(mid: str) -> Path:
        if not re.fullmatch(r"[a-z0-9-]{1,60}", mid):
            raise ValueError("Die Id eines Mandanten besteht aus kleinen Buchstaben, Ziffern und Bindestrichen.")
        return konfig_ordner() / "mandanten" / f"{mid}.yaml"

    @classmethod
    def aus_dict(cls, daten: dict) -> "Mandant":
        bekannt = {f.name for f in fields(cls)}
        werte = {k: v for k, v in daten.items() if k in bekannt and k != "weitere"}
        werte["regeln"] = [Regel(**r) for r in werte.get("regeln", [])]
        weitere = dict(daten.get("weitere") or {})
        weitere.update({k: v for k, v in daten.items() if k not in bekannt})
        return cls(**werte, weitere=weitere)

    @classmethod
    def laden(cls, mid: str) -> "Mandant":
        p = cls.pfad(mid)
        if not p.exists():
            raise FileNotFoundError(f"Mandant {mid} ist nicht angelegt.")
        return cls.aus_dict(yaml.safe_load(p.read_text(encoding="utf-8")) or {})

    def speichern(self) -> None:
        p = self.pfad(self.id)
        p.parent.mkdir(parents=True, exist_ok=True)
        daten = asdict(self)
        weitere = daten.pop("weitere")
        daten.update(weitere)
        p.write_text(yaml.safe_dump(daten, allow_unicode=True, sort_keys=False), encoding="utf-8")


def alle() -> list[Mandant]:
    ordner = konfig_ordner() / "mandanten"
    return [Mandant.laden(p.stem) for p in sorted(ordner.glob("*.yaml"))] if ordner.exists() else []
