# TaxForge

Die Steuer-Werkstatt des Real Life Stack. Sie sammelt Belege, liest Kontoauszüge, prüft jede Kette von Kontoständen auf den Cent, ordnet jede Buchung mit Grund zu, fragt in klarer Sprache nach dem, was nur der Mensch weiß, und rechnet die Einnahmen-Überschuss-Rechnung.

Teil des Real Life Stack (`werkstatt/taxforge/`), Definition `docs/DEFINITION.md` Teil 16 (freigegeben von Timo am 07.10.2026, Stufe 1).

**Die Unterlagen verlassen nie den Rechner.** Der Dienst läuft auf `127.0.0.1:8766`; Zugänge und Zertifikat stehen nur als Pfad in der Einstellung des Mandanten.

## Der Lauf

| Schritt | Werkzeug | schreibt |
|---|---|---|
| Sammeln | `bestand`, `sammeln` | `sammeln`: Kopien in die Ablage |
| Sichten | `auszuege_lesen`, `zuordnen` | nein |
| Fragen | `fragen`, `antworten` | `antworten`: Antwort und Regel des Mandanten |
| Rechnen | `rechnen` | mit `schreiben`: EÜR als CSV |
| Erklären | `ausfuellzettel` | nein |

Dazu `zustand`, `mandanten`, `mandant_einstellen`, `kategorien_liste`. Ein Register (`taxforge/werkstatt.py`) ist die eine Quelle; Schnittstelle und MCP-Server leiten sich daraus ab.

## Start

```bash
cd werkstatt/taxforge
pip install -e .[test]
python -m taxforge          # Dienst für die Fläche im Space, http://127.0.0.1:8766
python -m taxforge --mcp    # für einen Agenten: claude mcp add taxforge -- python -m taxforge --mcp
python -m pytest -q
```

Mandanten liegen als YAML im Konfigurationsordner (`TAXFORGE_KONFIG` oder der Ordner des Systems für `taxforge`).
