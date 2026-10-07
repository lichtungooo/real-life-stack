"""Sammeln: Belege aus Postfächern und offenen Quellen in die Ablage des Mandanten holen.

Regel 16.9.1: Die Unterlagen bleiben beim Menschen; alles landet in seinem Ablageordner.
Regel 16.9.2: Das Original bleibt. Sammeln legt Kopien ab, überschreibt nie, löscht nie.
Name nach der Ablage-Regel: JJJJ-MM-TT_Absender_Thema.ext
"""

from __future__ import annotations

import csv
import email
import imaplib
import re
import ssl
from email.header import decode_header
from email.utils import parsedate_to_datetime
from pathlib import Path

import requests
import yaml

OC_API = "https://api.opencollective.com/graphql/v2"


def _ascii(text: str) -> str:
    ersatz = {"ä": "ae", "ö": "oe", "ü": "ue", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue", "ß": "ss"}
    text = "".join(ersatz.get(c, c) for c in text)
    return re.sub(r"[^A-Za-z0-9.-]+", "-", text).strip("-")


def opencollective(slug: str, jahr: str, ziel: Path) -> dict:
    """Alle Buchungen eines Collective in einem Jahr als CSV. Die Schnittstelle ist offen, ohne Anmeldung."""
    abfrage = ('query($slug:String,$von:DateTime,$bis:DateTime){account(slug:$slug){name '
               'transactions(limit:1000,dateFrom:$von,dateTo:$bis){nodes{createdAt kind description '
               'amount{valueInCents} fromAccount{name} toAccount{name}}}}}')
    antwort = requests.post(OC_API, json={"query": abfrage, "variables": {
        "slug": slug, "von": f"{jahr}-01-01T00:00:00Z", "bis": f"{int(jahr) + 1}-01-01T00:00:00Z"}}, timeout=30)
    antwort.raise_for_status()
    daten = antwort.json()
    if daten.get("errors"):
        raise RuntimeError(daten["errors"][0].get("message", "Open Collective meldet einen Fehler."))
    knoten = sorted(daten["data"]["account"]["transactions"]["nodes"], key=lambda t: t["createdAt"])
    ziel.mkdir(parents=True, exist_ok=True)
    datei = ziel / f"{jahr}-12-31_OpenCollective_{_ascii(slug)}-Buchungen-{jahr}.csv"
    with datei.open("w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh, delimiter=";")
        w.writerow(["Datum", "Art", "Von", "An", "Betrag EUR", "Text"])
        for t in knoten:
            w.writerow([t["createdAt"][:10], t["kind"], (t["fromAccount"] or {}).get("name"),
                        (t["toAccount"] or {}).get("name"),
                        f"{t['amount']['valueInCents'] / 100:.2f}".replace(".", ","), t["description"]])
    return {"quelle": f"opencollective:{slug}", "datei": str(datei), "buchungen": len(knoten)}


def _dekodieren(s: str | None) -> str:
    if not s:
        return ""
    return "".join(t.decode(c or "utf-8", errors="replace") if isinstance(t, bytes) else t
                   for t, c in decode_header(s))


def mail_datum(kopf: str | None) -> str:
    """Das Datum einer Mail als JJJJ-MM-TT, leer wenn es fehlt oder unlesbar ist. Eine kaputte Mail hält den Lauf nie auf."""
    try:
        d = parsedate_to_datetime(kopf or "")
    except (TypeError, ValueError, IndexError):
        return ""
    return d.strftime("%Y-%m-%d") if d else ""


def postfach(zugang: dict, absender: list[str], jahr: str, ziel: Path) -> dict:
    """PDF-Anhänge eines Jahres von den genannten Absendern. Liest nur (readonly), speichert Kopien."""
    gmail = "gmail" in zugang["host"]
    m = imaplib.IMAP4_SSL(zugang["host"], 993, ssl_context=ssl.create_default_context())
    m.login(zugang["user"], zugang["pass"])
    neu, schon, hinweise = [], 0, []
    try:
        ordner = ['"[Google Mail]/Alle Nachrichten"'] if gmail else ['"INBOX"']
        for box in ordner:
            if m.select(box, readonly=True)[0] != "OK":
                continue
            for wer in absender:
                _, d = m.search(None, "SINCE", f"01-Jan-{jahr}", "BEFORE", f"01-Jan-{int(jahr) + 1}", "FROM", wer)
                for nr in d[0].split():
                    _, roh = m.fetch(nr, "(RFC822)")
                    msg = email.message_from_bytes(roh[0][1])
                    datum = mail_datum(msg.get("Date"))
                    if not datum:
                        hinweise.append(f"Mail {nr.decode()} von {wer}: ohne lesbares Datum, ausgelassen.")
                        continue
                    for teil in msg.walk():
                        name = _dekodieren(teil.get_filename())
                        if not name.lower().endswith(".pdf"):
                            continue
                        unter = ziel / _ascii(wer.split("@")[-1].split(".")[0].capitalize())
                        unter.mkdir(parents=True, exist_ok=True)
                        datei = unter / f"{datum}_{_ascii(wer.split('@')[-1].split('.')[0].capitalize())}_{_ascii(Path(name).stem)}.pdf"
                        if datei.exists():
                            schon += 1
                            continue
                        datei.write_bytes(teil.get_payload(decode=True))
                        neu.append(str(datei))
    finally:
        m.logout()
    return {"quelle": f"postfach:{zugang['user']}", "neu": neu, "schon_da": schon, "hinweise": hinweise}


def zugaenge_laden(pfad: str) -> dict[str, dict]:
    """Zugänge liegen in einer Datei des Menschen (etwa credentials.yaml), nie im Space, nie im Browser."""
    daten = yaml.safe_load(Path(pfad).read_text(encoding="utf-8")) or {}
    aus = {name: k for name, k in (daten.get("konten") or {}).items()}
    if daten.get("smtp_user"):
        aus.setdefault("gmail", {"host": "imap.gmail.com", "user": daten["smtp_user"], "pass": daten.get("smtp_pass", "")})
    return aus
