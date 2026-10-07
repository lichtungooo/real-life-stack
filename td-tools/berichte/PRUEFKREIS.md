# Prüfkreis: alle Läufe

Claude baut, Kimi prüft. Je Lauf eine Zeile. Was daraus gelernt wurde,
steht in der Spalte Lehre (von Claude nachgetragen).

| Datum | Runde | Basis | Dateien | Befunde | kritisch | Dauer | Bericht | Lehre |
|---|---|---|---|---|---|---|---|---|
| 2026-10-01-2153 | 1 | proto-62 | 4 | 3 | 0 | 332 s | [kimi-2026-10-01-2153-runde1.md](kimi-2026-10-01-2153-runde1.md) | Erster Lauf, prüfte das Werkzeug selbst. Ein Schutz, der nach git-Status schaut, sieht neue Dateien nicht und hält fremde Commits für Eingriffe: nach Inhalt vergleichen. |
| 2026-10-01-215948 | 2 | d014508 | 4 | 1 | 0 | 106 s | [kimi-2026-10-01-215948-runde2.md](kimi-2026-10-01-215948-runde2.md) | Fortgesetzte Sitzung braucht ein Drittel der Zeit. Die Korrektur brachte wieder einen Fehler (zu breite Ausnahme). Runde 2 bleibt Pflicht. |
| 2026-10-01-220947 | 1 | 1f38f7b0 | 22 | – | – | 344 s | (verworfen) | Kimi hörte nach dem ersten Satz auf, ohne Sitzung; das Werkzeug legte den halben Bericht trotzdem als Prüfung ab. Seitdem: Rohausgabe bleibt liegen, fehlende Sitzung bricht laut ab. Ein Lauf ohne Ergebnis-Zeile ist keine Prüfung. |
| 2026-10-01-230712 | 1 | 1f38f7b0 | 23 | 0 | 0 | 1354 s | [kimi-2026-10-01-230712-runde1.md](kimi-2026-10-01-230712-runde1.md) | Nachprüfung proto-58 bis 64 (ohne Kimi ausgeliefert). 0 Befunde. Die zwei echten Fehler (Betrag hing beim Projektwechsel, doppelte Schlüssel) hatte ich schon vorher beim **Schreiben des Prüfauftrags** selbst gefunden: Wer einem Prüfer erklärt, wonach er suchen soll, prüft dabei selbst. Runde 2 entfällt, es gab nichts zu korrigieren. Großer Unterschied (95 KB) kostet 22 Minuten statt 5: lieber je Auslieferung prüfen. |
| 2026-10-02-0710 | 1 | Werkzeuge | 7 | 11 | 2 | ~10 Min. | [kimi-werkzeuge-2026-10-02-runde1.md](kimi-werkzeuge-2026-10-02-runde1.md) | Kimi prüfte die Prüfwerkzeuge selbst. Das Tor ließ sich mit einem Bericht über den letzten Commit allein öffnen, der Wächter hätte ohne Etikett im Ernstfall geschwiegen. Die Lock-Datei war unsichtbar, und genau so ein Sprung (@types/node 24 auf 26) brach am selben Morgen die CI. Wer prüft, braucht selbst einen Prüfer. |
| 2026-10-02-071035 | 1 | proto-64 | 18 | 5 | 0 | 770 s | [kimi-2026-10-02-071035-runde1.md](kimi-2026-10-02-071035-runde1.md) | | Zwei mittlere Befunde, die ich nie gesehen hätte: Antons Supabase-Connector ersetzt `Group.data` statt zu ergänzen, und ein Fehler nach dem Anlegen hätte zum doppelten Projekt geführt. Lehre: Ein Schreibweg über einen fremden Connector braucht die Frage „Patch oder Ersatz?“; ein Ablauf mit zwei Schreibschritten braucht die Frage „was, wenn nur der zweite scheitert?“. |
| 2026-10-02-0750 | 2 | Werkzeuge | 7 | 5 | 0 | ~12 Min. | [kimi-werkzeuge-2026-10-02-runde2.md](kimi-werkzeuge-2026-10-02-runde2.md) | Alle neun Korrekturen bestätigt. Neu: Die Korrektur des Tors schuf eine Sackgasse für große Unterschiede, und ein Fix im eigenen Worktree heilt nicht den Pfad, den der Skill fährt. Werkzeug-Änderungen sagen, ab wann sie wo wirken. |
| 2026-10-02-081113 | – | eaf89ca4 | – | – | – | – | ohne Kimi ausgeliefert | Timo, 02.10.2026: weiterarbeiten ohne Kimi, Kontingent erschöpft; Runde 1 der Profil-Entwürfe ist durch, alle 5 Befunde behoben, Runde 2 folgt nach dem Reset |
| 2026-10-02-090126-3440 | 1 | 31d13fc3 | 23 | 2 | 0 | 478 s | [kimi-2026-10-02-090126-3440-runde1.md](kimi-2026-10-02-090126-3440-runde1.md) | |
| 2026-10-02-090927-1576 | 1 | 31d13fc3 | 17 | 4 | 1 | 653 s | [kimi-2026-10-02-090927-1576-runde1.md](kimi-2026-10-02-090927-1576-runde1.md) | |
| 2026-10-02-100628 | – | a535dfb1 | – | – | – | – | ohne Kimi ausgeliefert | Timo, 02.10.2026: weiterarbeiten ohne Kimi; Kimi hat td-core und td-ui nachgeprüft, alle 6 Befunde (1 kritisch) behoben; Karte (Naht A-Cluster) und Runde 2 folgen, sobald das Kontingent zurück ist |
| 2026-10-02-115908 | – | 1e15473d | – | – | – | – | ohne Kimi ausgeliefert | Fehlerbehebung zum kritischen Kimi-Befund (Stiftungs-Import), Timo bestätigt mehrere Läufe im echten Space; td-ui ist von Kimi geprüft, Kontingent für Runde 2 erschöpft |
| 2026-10-02-140720-5764 | 1 | 31d13fc3 | 31 | 3 | 0 | 738 s | [kimi-2026-10-02-140720-5764-runde1.md](kimi-2026-10-02-140720-5764-runde1.md) | |
| 2026-10-02-141939-5292 | 1 | 31d13fc3 | 27 | 2 | 0 | 1132 s | [kimi-2026-10-02-141939-5292-runde1.md](kimi-2026-10-02-141939-5292-runde1.md) | |
| 2026-10-02-152224 | – | 38b09583 | – | – | – | – | ohne Kimi ausgeliefert | Timo, 02.10.2026: weiterarbeiten ohne Kimi; Stiftungsprofil von Timo freigegeben, Kontingent erschöpft, Kimi prüft nach |
| 2026-10-02-172847 | – | ee88a955 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer seit dem Nachmittag (5-Stunden-Grenze); Timo: weiterarbeiten ohne Kimi. Nachprüfung folgt, sobald das Kontingent zurück ist. |
| 2026-10-02-184916 | – | b29fb074 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent weiter leer (5-Stunden-Grenze); Timo: weiterarbeiten ohne Kimi. Auftritt der Stiftungen von Timo freigegeben. Nachprüfung folgt. |
| 2026-10-02-190059-7404 | 1 | 31d13fc3 | 30 | 4 | 0 | 544 s | [kimi-2026-10-02-190059-7404-runde1.md](kimi-2026-10-02-190059-7404-runde1.md) || Circeling: Beitreten nach Verlassen blieb draußen (mittel). Lebenszyklus jetzt der Reihe nach; kreis-livekit hat erstmals Tests, die am alten Code scheitern. |
| 2026-10-02-210005 | – | 64e1ce81 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer; Timo: weiterarbeiten ohne Kimi. Umbau von Timo freigegeben, Probe zum Ansehen. |
| 2026-10-02-212646 | – | 7f2d2cfa | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer; Timo: weiterarbeiten ohne Kimi und alle Stiftungen freigegeben. Nur Daten der zweiten Runde. |
| 2026-10-03-044215-4572 | 1 | c07c2c82 | 14 | 1 | 0 | 602 s | [kimi-2026-10-03-044215-4572-runde1.md](kimi-2026-10-03-044215-4572-runde1.md) || Nachprüfung proto-65 bis 72, td-core: nur ein leeres Schlagwort. Zwei Normalisierungen derselben Sache sind ein Fehler, der wartet: eine Stelle (schlagworte). |
| 2026-10-03-045219-8020 | 1 | c07c2c82 | 9 | 2 | 1 | 937 s | [kimi-2026-10-03-045219-8020-runde1.md](kimi-2026-10-03-045219-8020-runde1.md) || td-ui: **kritisch**, der Reste-Kehrer hätte fremde namenlose Orte gelöscht. Eine Teilmengen-Regel ist kein Fingerabdruck: an unser Symbol binden und vor dem Löschen zeigen. Ohne Kimi wäre das live gegangen. |
| 2026-10-03-050758-9804 | 1 | c07c2c82 | 10 | 4 | 0 | 1038 s | [kimi-2026-10-03-050758-9804-runde1.md](kimi-2026-10-03-050758-9804-runde1.md) || App und Toolkit: Fächer verstreute Marker bei kleinem Zoom über Kilometer. Bildschirm-Pixel in Meter rechnen braucht eine Obergrenze; als reine Funktion jetzt testbar. |
| 2026-10-03-052517-7924 | 1 | c07c2c82 | 10 | 0 | 0 | 578 s | [kimi-2026-10-03-052517-7924-runde1.md](kimi-2026-10-03-052517-7924-runde1.md) || td-mcp: keine Befunde. |
| 2026-10-03-053456-2624 | 1 | c07c2c82 | 4 | 3 | 0 | 428 s | [kimi-2026-10-03-053456-2624-runde1.md](kimi-2026-10-03-053456-2624-runde1.md) || Werkzeuge: die Kontingent-Erkennung verwarf fertige Prüfungen (sie hat auch meine Warteschlange genarrt). SVG-Säuberung per Erlaubnisliste statt Verbotsliste. |
| 2026-10-03-075626 | – | fb3a5e0c | – | – | – | – | ohne Kimi ausgeliefert | Behebt Kimis Befunde der Nachprüfung (darunter einen kritischen, der in proto-72 live steckt). Kontingent leer; Runde 2 über die Korrekturen folgt. |
| 2026-10-03-100456-5784 | 1 | e22bb8a0 | 15 | 0 | 0 | 684 s | [kimi-2026-10-03-100456-5784-runde1.md](kimi-2026-10-03-100456-5784-runde1.md) | |
| 2026-10-03-100520-6352 | 1 | c07c2c82 | 4 | ? | ? | 877 s | [kimi-2026-10-03-100520-6352-runde1.md](kimi-2026-10-03-100520-6352-runde1.md) | |
| 2026-10-03-101621-6416 | 1 | e22bb8a0 | 10 | 3 | 0 | 933 s | [kimi-2026-10-03-101621-6416-runde1.md](kimi-2026-10-03-101621-6416-runde1.md) | |
| 2026-10-03-103157-4572 | 1 | e22bb8a0 | 2 | 1 | 0 | 316 s | [kimi-2026-10-03-103157-4572-runde1.md](kimi-2026-10-03-103157-4572-runde1.md) | |
| 2026-10-03-122201 | – | 4f6b6b04 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer (5-Stunden-Grenze); Timo hat am 03.10.2026 ausdrücklich freigegeben: jetzt ausliefern, Kimi prüft danach (Warteschlange ab 4f553cac läuft). |
| 2026-10-03-125636 | – | 98c8ad41 | – | – | – | – | ohne Kimi ausgeliefert | Timo 03.10.2026: fertig Gebautes ausliefern, Kimi prüft nach (feedback_ausliefern_vor_kimi) |
| 2026-10-03-133022 | – | 4e56d8ee | – | – | – | – | ohne Kimi ausgeliefert | Timo 03.10.2026: fertig Gebautes ausliefern, Kimi prüft nach (feedback_ausliefern_vor_kimi) |
| 2026-10-03-134844 | – | 289e8d42 | – | – | – | – | ohne Kimi ausgeliefert | Fehlerbehebung Login nach Neuladen; Timo 03.10.2026: ausliefern, Kimi prüft nach |
| 2026-10-03-140425 | – | 8f41d338 | – | – | – | – | ohne Kimi ausgeliefert | Kleiner Link auf dem Anmeldebildschirm; Timo 03.10.2026: ausliefern, Kimi prüft nach |
| 2026-10-03-144633 | – | 6e0f94ac | – | – | – | – | ohne Kimi ausgeliefert | Timo 03.10.2026: fertig Gebautes ausliefern, Kimi prüft nach (feedback_ausliefern_vor_kimi) |
| 2026-10-03-150750-8728 | 1 | 4f553cac | 5 | 1 | 0 | 624 s | [kimi-2026-10-03-150750-8728-runde1.md](kimi-2026-10-03-150750-8728-runde1.md) | |
| 2026-10-03-152210 | – | 9468739f | – | – | – | – | ohne Kimi ausgeliefert | Feinschliff KI-Chat; Timo 03.10.2026: ausliefern, Kimi prüft nach |
| 2026-10-03-151816-4420 | 1 | 4f553cac | 2 | ? | ? | 253 s | [kimi-2026-10-03-151816-4420-runde1.md](kimi-2026-10-03-151816-4420-runde1.md) | |
| 2026-10-03-151355-5744 | 1 | 4f553cac | 42 | 3 | 1 | 1201 s | [kimi-2026-10-03-151355-5744-runde1.md](kimi-2026-10-03-151355-5744-runde1.md) | |
| 2026-10-03-160711 | – | 532f4c1c | – | – | – | – | ohne Kimi ausgeliefert | Timo 03.10.2026: fertig Gebautes ausliefern, Kimi prüft nach (feedback_ausliefern_vor_kimi) |
| 2026-10-03-163854 | – | 3e7bd82c | – | – | – | – | ohne Kimi ausgeliefert | Timo 03.10.2026: fertig Gebautes ausliefern, Kimi prüft nach (feedback_ausliefern_vor_kimi) |
| 2026-10-03-174428 | – | 2465c9a2 | – | – | – | – | ohne Kimi ausgeliefert | Behebt Kimis kritischen Befund (Entwurfs-Links); Timo: ausliefern, Kimi prüft nach |
| 2026-10-04-091244 | – | 25bf0b3d | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Quest, Schritt 2) |
| 2026-10-04-064142 | – | 33b5d697 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach. Blind Date als Muster auf die Karte, damit Timo designen kann. |
| 2026-10-04-074007 | – | 8c553475 | – | – | – | – | ohne Kimi ausgeliefert | Fehlerbehebung Karte beim Space-Wechsel, Timo: ausliefern, Kimi prüft nach |
| 2026-10-04-093051 | – | 3fd1d13b | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach. Konto zuerst (12.1) und eigenes Blind-Date-Profil (9.2.1), beide freigegeben |
| 2026-10-04-094322-7064 | 1 | 963d4787 | 8 | 3 | 0 | 942 s | [kimi-2026-10-04-094322-7064-runde1.md](kimi-2026-10-04-094322-7064-runde1.md) | Zwei Schreibwege auf `data` hätte ich ausgeliefert: Kopf und Bild kurz hintereinander, eine Änderung war weg. |
| 2026-10-04-100210-0000 | 1 | proto-87 | 4 | 2 | 0 | 297 s | [kimi-2026-10-04-100210-0000-runde1.md](kimi-2026-10-04-100210-0000-runde1.md) | Meine Korrektur schloss nur das schnelle Fenster; bei langsamem Netz und offenem Abschnitt blieb der Fehler. Speichern gehört in eine Reihe. |
| 2026-10-04-100958-9884 | 2 | proto-87 | 4 | 1 | 0 | 266 s | [kimi-2026-10-04-100958-9884-runde2.md](kimi-2026-10-04-100958-9884-runde2.md) | Entfernen nach Wert braucht eindeutige Werte: keine doppelten Bilder. |
| 2026-10-04-103941 | – | d003dea0 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (HUD, Schritt 3 und 4) |
| 2026-10-04-105153 | – | 57a1f4da | – | – | – | – | ohne Kimi ausgeliefert | Kimi Runde 1 und 2 über die Blind-Date-Korrekturen ohne kritischen Befund; der kleine Befund aus Runde 2 (doppelte Bilder) ist behoben und getestet |
| 2026-10-04-121145 | – | fb23930d | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Erfolge, Schritt 5) |
| 2026-10-04-133707 | – | 01466473 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach. Profil-Reiter (9.3, freigegeben), eigenes Profil nachgeladen, Beispielwelt ohne Marker & Maps und Löwenherz (Timos Wunsch) |
| 2026-10-04-151551 | – | bd09731c | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Reihen, Schritt 6) |
| 2026-10-04-162115 | – | 88a3527d | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Items, Schritt 7, mit Budget 1b2b6493) |
| 2026-10-04-175355 | – | ec4da74b | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Dashboard, Schritt 8) |
| 2026-10-04-183252 | – | 11be6591 | – | – | – | – | ohne Kimi ausgeliefert | Nur Musterdaten: Timos Logo und Hausfarbe für Blind Date |
| 2026-10-04-190218 | – | 8a517527 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Gamification Dashboard: Name und Anpassen, Schritt 9) |
| 2026-10-04-193453 | – | 4f3c4ea9 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (Kreis-Dienste unter trustdonation.org, klein) |
| 2026-10-06-073240 | – | e57bb810 | – | – | – | – | ohne Kimi ausgeliefert | Timo: ausliefern, Kimi prüft nach (06.10.2026: als Modul auf trustdonation nutzen) |
| 2026-10-06-073516-2112 | 1 | proto-97 | 44 | 4 | 0 | 762 s | [kimi-2026-10-06-073516-2112-runde1.md](kimi-2026-10-06-073516-2112-runde1.md) | |
| 2026-10-06-123028-6384 | 2 | proto-97 | 44 | 1 | 0 | 378 s | [kimi-2026-10-06-123028-6384-runde2.md](kimi-2026-10-06-123028-6384-runde2.md) | |
| 2026-10-06-123857-4000 | 2 | proto-97 | 44 | 0 | 0 | 92 s | [kimi-2026-10-06-123857-4000-runde2.md](kimi-2026-10-06-123857-4000-runde2.md) | |
| 2026-10-06-135945-4596 | 1 | proto-98 | 10 | 3 | 0 | 734 s | [kimi-2026-10-06-135945-4596-runde1.md](kimi-2026-10-06-135945-4596-runde1.md) | |
| 2026-10-06-141316-6584 | 2 | proto-98 | 10 | 0 | 0 | 174 s | [kimi-2026-10-06-141316-6584-runde2.md](kimi-2026-10-06-141316-6584-runde2.md) | |
| 2026-10-06-170443 | – | 416ced53 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer (5-Stunden-Fenster); Claude-Prüfer zwei Runden: 12 Befunde, 1 kritisch, alle behoben; Runde 2 ein mittlerer, behoben. Timo: ausliefern, Kimi prüft nach | Ohne Prüfer wäre live gegangen: Die KI konnte ein privates Feld lesen, nachdem sie selbst seine Stufe vorgeschlagen hatte; und ein Vorschlag als ganze Momentaufnahme hätte Änderungen von außen überschrieben. Lehre: Vorschläge nur als Differenz halten, Sichtbarkeit immer aus dem Gespeicherten prüfen. |
| 2026-10-06-173001 | – | 957d04bc | – | – | – | – | ohne Kimi ausgeliefert | Kleine Korrektur an proto-100 nach Timos Test (Rädchen, Schritt im Balken), Logiktests; Kimi-Kontingent leer, Kimi prüft nach |
| 2026-10-07-065645-6252 | 1 | proto-101 | 7 | 1 | 0 | 672 s | [kimi-2026-10-07-065645-6252-runde1.md](kimi-2026-10-07-065645-6252-runde1.md) | |
| 2026-10-07-070838-2728 | 2 | proto-101 | 7 | 0 | 0 | 103 s | [kimi-2026-10-07-070838-2728-runde2.md](kimi-2026-10-07-070838-2728-runde2.md) | |
| 2026-10-07-100915-8212 | 1 | proto-102 | 7 | 2 | 0 | 807 s | [kimi-2026-10-07-100915-8212-runde1.md](kimi-2026-10-07-100915-8212-runde1.md) | |
| 2026-10-07-102541-7532 | 2 | proto-102 | 12 | 0 | 0 | 258 s | [kimi-2026-10-07-102541-7532-runde2.md](kimi-2026-10-07-102541-7532-runde2.md) | |
| 2026-10-07-105539-9580 | 1 | proto-103 | 6 | 1 | 0 | 393 s | [kimi-2026-10-07-105539-9580-runde1.md](kimi-2026-10-07-105539-9580-runde1.md) | |
| 2026-10-07-110519-4564 | 2 | proto-103 | 6 | 0 | 0 | 223 s | [kimi-2026-10-07-110519-4564-runde2.md](kimi-2026-10-07-110519-4564-runde2.md) | |
| 2026-10-07-115900 | – | 8a360621 | – | – | – | – | ohne Kimi ausgeliefert | Kimi-Kontingent leer (5-Stunden-Fenster); eigener Prüfer zwei Runden: 3 mittel und 5 klein, behoben; Runde 2 ein mittlerer, behoben. Timo: ausliefern, Kimi prüft nach |
| 2026-10-07-145437-3888 | 1 | proto-105 | 41 | 6 | 0 | 857 s | [kimi-2026-10-07-145437-3888-runde1.md](kimi-2026-10-07-145437-3888-runde1.md) | TaxForge. Ohne Kimi wäre ausgeliefert: ein Dienst, den die Fläche lokal nie erreicht (CORS-Herkunft aus TrackForge mit Port 5174 abgeschrieben, die App läuft auf 5173; der Durchgang sieht CORS nie, weil `page.route` vorher abfängt), und zwei Knöpfe, die bei einem Fehler lautlos zurückspringen. Lehre: Jeder Knopf, der schreibt, bekommt `catch` mit sichtbarer Meldung und einen Test mit scheiterndem Dienst; Herkunft eines lokalen Dienstes aus den echten Ports ableiten, nie abschreiben. |
