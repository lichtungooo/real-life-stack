# -*- coding: utf-8 -*-
"""Fährt alle Tore und zeigt eine Ampel.

Ein Befehl statt acht, und nichts wird vergessen. Jedes Tor kommt aus
docs/ARCHITEKTUR.md Teil 7.

    python td-tools/pruefen.py            # alles
    python td-tools/pruefen.py --schnell  # ohne Bau und Tests (Sekunden)

Rückgabe 0, wenn alles grün ist. Sonst 1: so lässt es sich in eine CI
hängen, ohne dass jemand den Text lesen muss.
"""
import json
import os
import re
import shutil
import socket
import subprocess
import sys
from pathlib import Path

# Die Ausgabe der Testlaeufe trägt Zeichen, die Windows in seiner
# Standardkodierung nicht kennt (ein schmales Leerzeichen aus Vitest hat
# den Bericht abbrechen lassen, kurz bevor er das Ergebnis zeigte).
for strom in (sys.stdout, sys.stderr):
    try:
        strom.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

REPO = Path(__file__).resolve().parent.parent
SCHNELL = "--schnell" in sys.argv

# Was in unseren Paketen nie stehen darf: Protokoll-Aufrufe binden uns an eine
# Version des Web of Trust, und Antons nächster Fortschritt wäre unser
# Problem (ARCHITEKTUR Teil 6).
VERBOTEN = re.compile(
    r"did:key|\bdid:|@web_of_trust|@real-life/wot-|@real-life/adapter-yjs"
    r"|from\s+['\"]yjs['\"]|\bY\.[A-Z]|applyUpdate|encodeStateAsUpdate"
    r"|IndexeddbPersistence|WebsocketProvider"
    r"|\bJWS\b|\bjose\b|compactSign|flattenedSign"
)
UNSERE_PFADE = [
    "packages/td-core",
    "packages/td-ui",
    "packages/kreis-core",
    "packages/kreis-ui",
    "packages/kreis-livekit",
    "packages/musik-core",
    "packages/musik-ui",
    "apps/reference/src/views/trackforge-view.tsx",
    "packages/steuer-core",
    "packages/steuer-ui",
    "apps/reference/src/views/taxforge-view.tsx",
    "apps/reference/src/module-register.tsx",
    "apps/reference/src/views/profil-view.tsx",
    "apps/reference/src/views/companion-view.tsx"
]

# Budget aus ARCHITEKTUR Teil 7 und dem Skill td-performance.
#
# Gemessen wird die **unkomprimierte** Größe im dist-Ordner. Über die
# Leitung geht rund ein Drittel davon. Die ehrlichere Zahl ist die Startlast,
# und die misst `td-tools/startlast.py` im Browser; dieses Tor hier ist der
# grobe Wächter, der ohne Browser auskommt.
GROESSTES_STUECK_KB = 2000

ergebnisse = []


def tor(name, ok, text, hinweis="", blockiert=True):
    """Ein Tor. `blockiert=False` warnt nur.

    Ein Werkzeug, das immer rot leuchtet, wird nach zwei Tagen ignoriert.
    Darum halten nur die Tore die Auslieferung auf, deren Bruch etwas kaputt
    macht: Typen, Regeln, unbenannte Nähte, die Grenze zum Protokoll. Das
    Budget warnt, denn es beschreibt ein Ziel, keinen Schaden.
    """
    ergebnisse.append({"name": name, "ok": ok, "text": text,
                       "hinweis": hinweis, "blockiert": blockiert})


def freier_port():
    """Ein Port, den gerade niemand hält; je Lauf ein eigener, damit zwei Sitzungen sich nicht treffen."""
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def lauf(*args, cwd=None, env=None):
    """Ruft ein Programm auf und fängt seine Ausgabe.

    `pnpm` ist auf Windows eine `.cmd` und lässt sich ohne Shell nicht
    starten: `subprocess` findet dann keine Datei. `shutil.which` löst den
    richtigen Namen auf, auf jedem System. Im Schnelllauf fiel das nicht auf,
    weil dort kein pnpm gerufen wird.
    """
    befehl = list(args)
    pfad = shutil.which(befehl[0])
    if pfad:
        befehl[0] = pfad
    return subprocess.run(befehl, cwd=str(cwd or REPO), capture_output=True, text=True,
                          encoding="utf-8", errors="replace",
                          env={**os.environ, **env} if env else None)


# --- Tor 1: Typen ------------------------------------------------------------
if SCHNELL:
    tor("Typen", None, "uebersprungen (--schnell)")
else:
    # Antons Webseite `apps/site` baut unter Windows nicht: `scripts/site/lib.mjs`
    # erwartet LF-Zeilenenden, git liefert CRLF (29.09.2026). Sie gehoert nicht
    # zum Prototyp und bleibt draussen.
    r = lauf("pnpm", "turbo", "run", "build", "--filter=!@real-life-stack/site")
    if r.returncode == 0:
        tor("Typen", True, "pnpm build laeuft durch")
    else:
        zeilen = [z for z in (r.stdout + r.stderr).splitlines() if "error" in z.lower()][:3]
        tor("Typen", False, "pnpm build bricht ab", "\n".join(zeilen))

# --- Tor 2: Regeln -----------------------------------------------------------
if SCHNELL:
    tor("Regeln", None, "uebersprungen (--schnell)")
else:
    r = lauf("pnpm", "-r", "test")
    text = r.stdout + r.stderr
    dateien = re.findall(r"Test Files.*?(\d+) passed", text)
    summe = sum(int(d) for d in dateien)
    if r.returncode == 0:
        tor("Regeln", True, str(summe) + " Testdateien gruen")
    else:
        fehl = [z.strip() for z in text.splitlines() if "FAIL" in z][:3]
        tor("Regeln", False, "Tests schlagen fehl", "\n".join(fehl))

# --- Tor 3: Nähte -----------------------------------------------------------
r = lauf(sys.executable, "td-tools/anton-stand.py", "--ohne-fetch")
aus = r.stdout
def zahl(feld):
    m = re.search(feld + r"\s+(\d+)", aus)
    return int(m.group(1)) if m else None

naehte, unbenannt, kollision = zahl("Unsere Naehte"), zahl("Unbenannt"), zahl("Kollisionen")
if unbenannt is None:
    tor("Naehte", False, "Bericht liess sich nicht lesen", (r.stderr or "").strip()[:200])
elif unbenannt > 0:
    tor("Naehte", False, str(unbenannt) + " unbenannte Naehte",
        "In docs/NAEHTE.md eintragen. Skill td-naht.")
else:
    tor("Naehte", True, str(naehte) + " Naehte, alle im Register, " + str(kollision or 0) + " Kollisionen")

# --- Tor 4: Grenze zum Protokoll ---------------------------------------------
treffer = []
vorhanden = [p for p in UNSERE_PFADE if (REPO / p).exists()]
for p in vorhanden:
    pfad_obj = REPO / p
    if pfad_obj.is_file():
        dateien = [pfad_obj]
    else:
        dateien = list(pfad_obj.rglob("*"))
    for datei in dateien:
        if not datei.is_file() or (datei.suffix not in (".ts", ".tsx", ".js", ".mjs") and datei.name != "package.json"):
            continue
        if "node_modules" in str(datei) or "/dist/" in datei.as_posix():
            continue
        for nr, zeile in enumerate(datei.read_text(encoding="utf-8", errors="replace").splitlines(), 1):
            if VERBOTEN.search(zeile):
                treffer.append(datei.relative_to(REPO).as_posix() + ":" + str(nr))
if not vorhanden:
    tor("Grenze", None, "eigene Pakete gibt es noch nicht (Etappe 0.5)")
elif treffer:
    tor("Grenze", False, str(len(treffer)) + " Protokoll-Aufrufe in unseren Paketen", "\n".join(treffer[:5]))
else:
    tor("Grenze", True, "keine Protokoll-Aufrufe in " + ", ".join(vorhanden))

# --- Tor 5: Pfade ------------------------------------------------------------
#
# Ein Windows-Pfad in einem Python-String ohne r-Praefix zerlegt sich still:
# `\t` wird Tabulator, `\f` Seitenvorschub, `\20` eine Oktalzahl. Der Schaden
# ist unsichtbar und traf fuenfmal Dateien, die jede Sitzung liest.
r = subprocess.run([sys.executable, str(REPO / "td-tools" / "pfade.py")],
                   capture_output=True, text=True, encoding="utf-8", errors="replace")
if r.returncode == 0:
    tor("Pfade", True, (r.stdout or "").strip().split("\n")[-1])
else:
    erste = [z for z in (r.stdout or "").split("\n") if z.strip()][:6]
    tor("Pfade", False, "zerbrochene Pfade in Text", "\n".join(erste))

# --- Tor 6: Budget -----------------------------------------------------------
dist = REPO / "apps" / "reference" / "dist" / "assets"
stuecke = sorted(dist.glob("*.js"), key=lambda p: p.stat().st_size, reverse=True) if dist.exists() else []
if not stuecke:
    tor("Budget", None, "kein Bau vorhanden, erst pnpm build")
else:
    kb = stuecke[0].stat().st_size / 1024
    if kb <= GROESSTES_STUECK_KB:
        tor("Budget", True, "groesstes Stueck " + str(round(kb)) + " KB")
    else:
        tor("Budget", False, "groesstes Stueck " + str(round(kb)) + " KB, Budget " + str(GROESSTES_STUECK_KB) + " KB",
            stuecke[0].name + ". Skill td-performance.", blockiert=False)
    gesamt = sum(p.stat().st_size for p in dist.parent.rglob("*") if p.is_file()) / 1024 / 1024
    ergebnisse[-1]["text"] += ", dist gesamt " + str(round(gesamt, 1)) + " MB"

# --- Tor 7: Durchgang --------------------------------------------------------
# Die prüfbaren Zeilen aus docs/TESTPLAN.md, mit Playwright gefahren. Sie
# brauchen einen Bau und starten sich ihre Vorschau selbst, darum laufen sie
# nur im vollen Lauf.
if SCHNELL:
    tor("Durchgang", None, "uebersprungen (--schnell)")
else:
    r = lauf("npx", "playwright", "test", "--config", "playwright.trustdonation.config.ts",
             cwd=REPO / "apps" / "reference", env={"TD_DURCHGANG_PORT": str(freier_port())})
    text = r.stdout + r.stderr
    m = re.search(r"(\d+) passed", text)
    anzahl = m.group(1) if m else "?"
    if r.returncode == 0:
        tor("Durchgang", True, anzahl + " Erwartungen aus dem Testplan erfuellt")
    else:
        fehl = [z.strip() for z in text.splitlines() if z.strip().startswith(("✘", "1)", "2)"))][:3]
        tor("Durchgang", False, "Durchgang scheitert", "\n".join(fehl) or text[-300:])

# --- Tor 8: Gedächtnis ------------------------------------------------------
# Streng seit 03.10.2026 (Timo: "Ich möchte, dass das automatisiert läuft,
# egal ob die Session lang ist oder nicht"). Rot, wenn etwas Gebautes nicht
# festgehalten ist:
# - jeder Einstieg von td-ui im Werkstattbuch (docs/KOMPONENTEN.md), im Repo,
#   darum auch in der CI;
# - jeder Einstieg im Skill td-erweiterung, die jüngste Auslieferung im Stand
#   und in den Erfahrungen der Forge. Das liegt im Arbeitsbereich; auf einem
#   fremden Rechner oder in der CI bleibt dieser Teil offen.
WORKSPACE = Path("D:/Workspace")
fehlt = []
einstiege = [k[2:] for k in json.loads((REPO / "packages/td-ui/package.json").read_text(encoding="utf-8"))["exports"] if k.startswith("./")]
werkstattbuch = (REPO / "docs/KOMPONENTEN.md").read_text(encoding="utf-8")
fehlt += ["KOMPONENTEN.md: Einstieg " + e for e in einstiege if e not in werkstattbuch]
lieferungen = [int(n) for n in re.findall(r"\*\*proto-(\d+)\*\*", (REPO / "docs/AUSLIEFERUNGEN.md").read_text(encoding="utf-8"))]
juengste = f"proto-{max(lieferungen)}" if lieferungen else None
stand = WORKSPACE / "memory/stand_trustdonation.md"
skill = WORKSPACE / ".claude/skills/td-erweiterung/SKILL.md"
erfahrungen = WORKSPACE / "40-forge/Real-Life-Forge/ERFAHRUNGEN.md"
if WORKSPACE.exists():
    for datei in (stand, skill, erfahrungen):
        if not datei.exists():
            fehlt.append(f"{datei.name} fehlt")
    if skill.exists():
        text = skill.read_text(encoding="utf-8")
        fehlt += ["Skill td-erweiterung: Einstieg " + e for e in einstiege if e not in text]
    if juengste:
        for datei in (stand, erfahrungen):
            if datei.exists() and not re.search(re.escape(juengste) + r"(?!\d)", datei.read_text(encoding="utf-8")):
                fehlt.append(f"{datei.name}: {juengste} fehlt (Lehren nach jeder Auslieferung)")
if fehlt:
    tor("Gedaechtnis", False, f"{len(fehlt)} Dinge nicht festgehalten", "\n".join(fehlt[:8]))
elif not WORKSPACE.exists():
    tor("Gedaechtnis", None, "Werkstattbuch vollständig; Arbeitsbereich nicht vorhanden (fremder Rechner oder CI)")
else:
    kopf = stand.read_text(encoding="utf-8")[:600]
    m = re.search(r"Gepflegt:\s*(\d{4}-\d{2}-\d{2})", kopf)
    tor("Gedaechtnis", True, f"Stand {m.group(1) if m else 'ohne Datum'}, {len(einstiege)} Einstiege, {juengste} in Stand und Erfahrungen")

# --- Ausgabe -----------------------------------------------------------------
print()
breite = max(len(e["name"]) for e in ergebnisse)
schlecht, gewarnt = 0, 0
for e in ergebnisse:
    if e["ok"] is False and e["blockiert"]:
        zeichen, _ = "ROT   ", None
        schlecht += 1
    elif e["ok"] is False:
        zeichen = "gelb  "
        gewarnt += 1
    elif e["ok"]:
        zeichen = "gruen "
    else:
        zeichen = "offen "
    print(zeichen + e["name"].ljust(breite + 2) + e["text"])
    if e["hinweis"]:
        for z in e["hinweis"].splitlines():
            print("       " + " " * (breite + 2) + z)
print()
if schlecht:
    print(str(schlecht) + " Tor(e) rot. Nicht ausliefern, bis sie gruen sind.")
elif gewarnt:
    print(str(gewarnt) + " Warnung(en). Ausliefern geht, das Ziel ist noch nicht erreicht.")
else:
    print("Alles gruen. Ausliefern mit Skill td-ausliefern.")
sys.exit(1 if schlecht else 0)
