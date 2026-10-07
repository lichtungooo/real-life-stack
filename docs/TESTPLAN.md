# Testplan

**Wofür:** Der große Durchgang, bevor der Prototyp einer Stiftung gezeigt wird.

Ein Test ohne Plan ist Herumklicken. Dieser Plan sagt, **was** geprüft wird, **woran** man sieht, dass es taugt, und **was ein Fund kostet**.

---

## Was vorher zu klären ist

Drei Entscheidungen. Ohne sie prüft der Test etwas anderes, als er soll.

### 1. Inhalte, oder bewusst leer?

**Der Prototyp zeigt heute fünf Spaces mit Namen, Bildern und Farben, aber keine Inhalte.** Feed, Kalender und Karte sind leer, denn die Items aus Timos Dev-Server blieben draußen: Es waren echte Beiträge von Menschen (Entscheidung E3).

Damit hat der Test zwei mögliche Formen:

| Form | Was geprüft wird | Wann sie richtig ist |
|---|---|---|
| **Leer** | Trägt die Struktur? Netzwerke, Arten, Zuordnung, die beiden neuen Bereiche | Der Test prüft **uns**, nicht die Wirkung |
| **Gefüllt** | Wie sich die App anfühlt, wenn etwas drinsteht | Der Test prüft, was eine Stiftung sehen würde |

**Empfehlung:** Erst leer testen, dann füllt Timo ein bis zwei Spaces von Hand, dann gefüllt testen. Das trennt zwei Fragen, die sonst durcheinandergehen.

### 2. Die Space-Farben: erledigt

trustdonation trug `#d97706` und kam mit weißem Text auf 3,19:1. Jetzt `#b16105`, derselbe Farbton eine Stufe dunkler, 4,58:1.

Gerechnet traf es **einen** von fünf Spaces, nicht drei: Lichtung bekommt schwarzen Text und liegt bei 16,5:1. Wer im Test eine Farbe ändert, prüft danach den Reiter noch einmal.

### 3. Wer testet, und mit welchem Gerät?

Die Funde unterscheiden sich stark. Mindestens: ein Rechner mit großem Bildschirm und ein Telefon. Wenn möglich jemand, der die App **nicht** gebaut hat.

---

## Der maschinelle Teil läuft von selbst

Die Abschnitte A bis F unten sind als Test geschrieben und laufen in achtzehn Sekunden:

```bash
cd apps/reference
npx playwright test --config playwright.trustdonation.config.ts
npx playwright test --config playwright.trustdonation.config.ts --headed   # zum Zusehen
```

Zwölf Erwartungen: Ankommen ohne Anmeldung, Überschrift, Zoomen, die fünf Spaces, Netzwerke oben, eigene Bilder, Gliederung nach Arten, ein Space in zwei Abschnitten, die sechs Dialog-Bereiche, Landingpage nur für Netzwerke, die Modul-Reiter, die Karte.

Sie sind auch das sechste Tor in `td-tools/pruefen.py`; das siebte ist das Gedächtnis.

**Was sie nicht können:** Abschnitt G. Ob sich etwas falsch anfühlt, ob ein Wort unverständlich ist, ob es nach Baustelle aussieht, sieht nur ein Mensch. Dafür ist der Durchgang da; die Maschine nimmt ihm die Buchhaltung ab.

## Vor dem Test, maschinell

```bash
cd /d/Workspace/20-repos/rls-uebersicht
python td-tools/pruefen.py                             # acht Tore, voll
python td-tools/anton-stand.py                         # steht Anton still?
pnpm --filter reference exec vite preview --port 4173 &
python td-tools/zugang.py                              # null Funde erwartet
python td-tools/startlast.py                           # unter 1200 KB
```

Und gegen die laufende Instanz:

```bash
python td-tools/zugang.py https://trustdonation.org/app/
python td-tools/startlast.py https://trustdonation.org/app/
curl -s -o /dev/null -w '%{http_code}\n' https://trustdonation.org/app/
```

**Ist etwas rot, wird nicht getestet, sondern behoben.** Ein Test auf kaputtem Stand findet die falschen Dinge.

---

## Der Durchgang

Jede Zeile ist eine Handlung mit einer Erwartung. Was abweicht, kommt in die Fundliste, ohne dass der Durchgang abbricht.

### A. Ankommen

*Die ersten drei Zeilen und das Vergrößern prüfen sich selbst. Was bleibt: neu laden, Telefon, zwei Finger.*

| Handlung | Erwartung |
|---|---|
| `trustdonation.org/app` öffnen, ohne Anmeldung | Die App lädt und zeigt etwas. Keine Anmeldemaske. |
| Auf den Umschalter oben links sehen | **Netzwerke:** trustdonation, Real Life, Blind Date, Lichtung. **Projekte:** Lichtung. **Stiftungen:** Software AG-Stiftung. |
| Die Bilder ansehen | Jeder Space trägt sein eigenes Bild, keine Platzhalter. |
| Die Seite neu laden | Derselbe Space ist noch aktiv. |
| Die Seite im Telefon öffnen | Bedienbar, nichts läuft über den Rand. |
| Mit zwei Fingern vergrößern | **Geht.** (War bis heute abgeschaltet.) |

### B. Die Gliederung

*Prüfen sich selbst. Was bleibt: wie es sich beim Wechseln anfühlt.*

| Handlung | Erwartung |
|---|---|
| In ein anderes Netzwerk wechseln | Darunter stehen nur dessen Spaces, nach Arten gegliedert. |
| Auf "Mein Netzwerk" gehen | Die Übersicht über alle Spaces. |
| Einen Space öffnen, der Projekt **und** Netzwerk ist (Lichtung) | Er steht bei den Netzwerken **und** als Projekt in trustdonation. Nur einmal je Abschnitt. |

### C. Der Bereich Netzwerk

| Handlung | Erwartung |
|---|---|
| Zahnrad an trustdonation, Reiter **Netzwerk** | Häkchen gesetzt, zwei Arten (Stiftung, Projekt) mit Farben. |
| Eine Art umbenennen | Der Umschalter zeigt den neuen Namen. Die Zuordnung der Spaces bleibt. |
| Eine Art hinzufügen, ohne Mehrzahl | Wird nicht geschrieben, die übrigen bleiben. |
| Eine Art entfernen, die Spaces nutzen | Die Spaces bleiben, sie stehen unter "Gruppen". |
| Bei einem anderen Space Netzwerk und Art wählen | Er wandert im Umschalter in den richtigen Abschnitt. |
| Das Häkchen "Netzwerk" abwählen | Der Reiter **Landingpage** verschwindet. |

### D. Der Bereich Landingpage

| Handlung | Erwartung |
|---|---|
| Zahnrad an trustdonation, Reiter **Landingpage** | Die Domain (heute noch `wir.ooo`) und ein kopierbarer Link. |
| Domain auf `trustdonation.org` ändern | Der Link darunter baut sich neu. |
| Auf "Kopieren" | Haken erscheint, der Link liegt in der Ablage. |
| Den Link in einem neuen Fenster öffnen | Führt in diesen Space. |

### E. Aussehen

| Handlung | Erwartung |
|---|---|
| Reiter **Aussehen**, Primärfarbe ändern | Die App übernimmt sie sofort. |
| Auf hell und dunkel umschalten | Alles bleibt lesbar. |
| Ein Bild für den Space setzen | Erscheint im Umschalter. |

### F. Die Module

*Der letzte Punkt prüft sich selbst. Was bleibt: ab- und anwählen.*

| Handlung | Erwartung |
|---|---|
| Reiter **Module**, eines abwählen | Der Tab verschwindet, die übrigen bleiben. |
| Alle abwählen | Mindestens einer bleibt. Kein Space ohne Tab. |
| Auf die Karte gehen | Sie lädt (kurz "Karte wird geladen"), dann erscheint sie. |
| Zwischen Modulen wechseln und zurück zur Karte | Sie baut sich **nicht** neu auf. |

### F2. Die Quest (DEFINITION 14.7)

*Prüft sich selbst (`e2e-td/quest.spec.ts`). Was bleibt: ansehen, ob sie sich gut anfühlt.*

| Handlung | Erwartung |
|---|---|
| Auf der Karte das Plus, Typ **Quest**, Titel, Ablauf, Tätigkeit „Bogenschießen“, 2 Stunden | „Quest anlegen“ legt sie an; im Feed steht sie mit Fahne. |
| Die Quest öffnen | „Was sie bringt“: 100 XP mit Rechenweg, Lebens-Anteile. Gleich an jedem Ort. |
| **Quest annehmen**, Rolle wählen, **Als getan melden** | „Gemeldet. Der Gastgeber bestätigt.“ |
| In der Beispielwelt **Beispiel-Bestätigung** | „Bestätigt. Die Erfahrung zählt.“; keine Teilnahme als eigene Karte im Feed. |

### F3. Das HUD (DEFINITION 14.8 und 14.9)

*Prüft sich selbst (`e2e-td/spiel-hud.spec.ts`). Was bleibt: auf dem Handy ansehen, ob es gut liegt.*

| Handlung | Erwartung |
|---|---|
| Space bearbeiten, **Erweiterungen**, „Alle Erweiterungen ansehen“, Reiter **Widgets**, Beta, **HUD** dazunehmen | Unten mittig schwebt „Stufe 1“ mit Balken; auf dem Handy über der unteren Leiste. |
| Eine Quest „Hochbeet bauen“, 12 Stunden, 2 Tage, allein, abschließen | Das HUD zeigt Stufe 4. |
| Das HUD antippen | Fenster „Stufe 4 im Leben“: Quest-Log mit der Quest, Skilltree (Holz Stufe 2), Charakter (Körper Stufe 3); Wischen wechselt die Reiter. |
| Im Quest-Log nach unten zu **Erfolge** | „Erster Schritt“ erreicht und hervorgehoben; darunter die offenen, blasser, mit Weg („1 von 10“). |
| Reiter **Charakter** | Bild und Name aus dem Profil, darunter das Abzeichen „Erster Schritt“, der Abschnitt Items, dann die Lebens-Attribute. |
| Im Quest-Log der Erfolg **Bogenschütze** | „bringt: Goldener Bogen · Episch“, lila gerahmt, auch solange er offen ist. |
| Im Quest-Log die Quest antippen | Das Fenster schließt, die Quest öffnet sich. |
| Die Kapsel unten mittig (seit 14.14 statt des HUD) | Links der Stufenring, daneben die Quest, die du verfolgst, sonst „Heute für dich“. Antippen öffnet das Blatt **Heute für dich** mit bis zu drei Quests und den fünf Räumen; Hochziehen öffnet gleich die Welt. |
| Eine Quest bestätigen lassen, dann auf die Kapsel schauen | Ein Punkt am Ring, „Neu: …“ und „+… XP · ansehen“. Antippen führt gleich in die Welt. |
| Die Welt nach einer Bestätigung (14.14, Schritt 4) | Schritt für Schritt: Funken an den Bereichen, das Licht wandert über die Äste in dein Bild und von dort in die Attribute, mit Marken wie „+240“; was aus dem Nebel tritt, pulsiert. Rechts die Tafel „Neu bestätigt“ mit Rechenweg und dem, was gewachsen ist. Antippen der Welt oder „Alles zeigen“ springt ans Ende; „Weiter“ schließt. Danach zeigt die Kapsel wieder den Alltag. Mit reduzierter Bewegung steht alles sofort da. |
| Im Raum **Ich** dein Bild antippen (14.14, Schritt 5) | Unten am Kranz ein gesticktes Zeichen je Erfolg; die Tafel sagt „Dein Band trägt … Zeichen: …“. |
| Gefährten in der Welt | Wer deine Taten bestätigt hat, steht an dem Bereich, in dem ihr am meisten getan habt: am Tag als kleiner Vogel am Zweig, in der Nacht als Stern, mit Vornamen. Antippen zeigt die gemeinsamen Taten. |
| Im Blatt **Ich** wählen | Das Fenster öffnet; unten die fünf Räume **Weg · Tagebuch · Ich · Netz · Gefährten**, „Ich“ in der Mitte. |
| **Tagebuch** | Jede bestätigte Tat als Seite mit ihren XP und den Attributen, in die sie floss; Antippen der XP zeigt den Rechenweg. Darunter Abzeichen und Items. |
| **Netz** | Dieselbe Welt ohne die sechs Attribute, die Bereiche größer; in der Mitte das Spielpaket. |
| **Gefährten** | Wer deine Taten bestätigt hat, mit der Zahl gemeinsamer Taten und der jüngsten. |
| Raum **Ich** | Die Welt: in der Mitte dein Bild mit einem Kranz aus sechs Farben, um dich sechs Blätter (am Tag) oder Sternbilder (in der Nacht) mit Name und Stufenwort, außen die Bereiche; was noch keine XP hat, steht blass als „unentdeckt“. |
| Ein Attribut antippen | Rechts (am Handy darunter) die Tafel: Stufe, XP, Balken und „Stufe n beginnt bei … XP: 100 × (n−1)^1,6“. |
| Einen gelebten Bereich antippen | Er rückt in die Mitte, seine Unterbereiche erscheinen; „Zurück“ oder die Mitte führt ins Ich. |
| Modus der App auf dunkel stellen | Dieselbe Welt als Nachthimmel, gleiche Plätze und Zahlen. |


### F4. Folgequests und Reihen (DEFINITION 14.10)

*Prüft sich selbst (`e2e-td/reihe.spec.ts`; die Sperre `src/quest-reihe.test.tsx`, weil in der Beispielwelt jeder seine Quests selbst anlegt).*

| Handlung | Erwartung |
|---|---|
| Eine Quest anlegen und öffnen | Abschnitt „Reihe“: „Diese Quest steht allein.“ und der Knopf **Folgequest anlegen**. |
| **Folgequest anlegen** | Das Formular kommt mit vorbelegtem „Kommt nach“. |
| Die Folgequest anlegen und öffnen | „Reihe · Teil 2 von 2“, beide Teile, die eigene als „diese“; ein Tipp auf Teil 1 öffnet ihn. |
| An der ersten Quest „Item für die Reihe“: Gärtnerhut | Die Reihe zeigt „Lohn der Reihe: Gärtnerhut“; nach beiden bestätigten Teilen steht der Hut im Charakter unter **Items**, grün gerahmt. |
| Eine Folgequest eines anderen Gastgebers, die Quest davor offen | Statt „Quest annehmen“ der Grund „Erst ‚…‘ abschließen.“; Beobachten geht. |

### F5. Das Gamification Dashboard (DEFINITION 14.12)

*Prüft sich selbst (`e2e-td/gamification-dashboard.spec.ts`).*

| Handlung | Erwartung |
|---|---|
| Space bearbeiten, **Erweiterungen**, „Alle Erweiterungen ansehen“, Reiter **Module**, Beta, **Gamification Dashboard** dazunehmen | Oben steht der Reiter „Gamification Dashboard“. |
| Den Reiter öffnen | Oben „Stufe 1 im Leben“ mit Balken, darunter die Karten Als Nächstes für dich, Quests im Space, Quest-Log, Erfolge, Charakter, Skilltree; auf dem Handy untereinander. |
| Eine Quest anlegen und annehmen, zurück zum Gamification Dashboard | Unter Quests im Space steht sie mit „1 Mensch“, im Quest-Log unter Offen. Kein Name eines anderen Menschen erscheint. |
| **Anpassen**, Erfolge ausschalten, Fertig | Die Karte Erfolge verschwindet; nach dem Neuladen bleibt sie weg (die Wahl gilt in diesem Browser). |
| **Anpassen**, Skilltree „nach oben“ oder am Griff ziehen | Die Karten stehen in der neuen Reihenfolge. |
| **Anpassen**, **Zurücksetzen** | Alle Karten stehen wieder in der Reihenfolge der Liste. |
| Die Quest in der Rangliste antippen | Die Quest öffnet sich. |

### F6. TrackForge (DEFINITION Teil 15, Maske nach 15.2)

*Prüft sich selbst (`e2e-td/trackforge.spec.ts`, der Dienst nachgebildet). Was bleibt: mit laufendem `python forge.py --werkstatt` einen eigenen Ordner aufräumen, auf dem Handy ansehen.*

| Handlung | Erwartung |
|---|---|
| Space bearbeiten, **Erweiterungen**, Reiter **Module**, Beta, **TrackForge** dazunehmen | Oben steht der Reiter „TrackForge“. |
| Den Reiter öffnen, ohne laufenden Dienst | „TrackForge läuft auf deinem Rechner“, die zwei Schritte zum Start und der Knopf **Erneut verbinden**. |
| Mit laufendem Dienst | Oben die Quellenleiste (Ordner · Liste · Mix · Shazam · Wunschliste, beim Ordner die Adresszeile), darunter die Rezeptleiste mit je einem Schalter pro Teil (Erklärung beim Darüberfahren) und rechts das Zahnrad; die Tabelle füllt den Rest und ist die einzige Fläche, die scrollt; unten ein Knopf. |
| Das Zahnrad | Rechts die Schublade „Werkstatt“: Dienst, Werkzeuge mit Punkt je Werkzeug, Discogs, Soulseek, Musikordner, Korrekturliste. Fehlt etwas, trägt das Zahnrad einen roten Punkt. |
| Ein Stück der Adresszeile oder „n Ordner“ antippen | Die Maske springt dorthin; ein Ordner nur aus Unterordnern zeigt sie als Kacheln mit „Alles darin laden“. |
| Ein Häkchen oder eine Vorlage ändern | Die neuen Namen werden neu geplant, das Ziel daneben passt sich an. |
| Eine Zeile antippen | Rechts (am Handy als Vollbild) der Inspektor mit allen Feldern, Lücken rot, „Name berichtigen“; ↑ ↓ blättert, Esc schließt. |
| **Inspektor anheften** | Er bleibt offen; im fertigen Ordner springt ein gewähltes Cover zum nächsten Track ohne Cover. |
| **n Tracks schreiben** | Der Balken läuft, die Zeilen bekommen ihren Zustand; am Ende **Ergebnis öffnen** und **Original in den Papierkorb …**. |
| **Ergebnis öffnen** | Der fertige Ordner, jede Datei mit Jahr, Stil und Cover; Lücken rot. |
| Im fertigen Ordner eine Zeile antippen | Im Inspektor unter „Cover“ das heutige Cover mit Größe, darunter Kandidaten von Beatport, iTunes und Discogs mit Quelle und Jahr (alte Tracks: Discogs zuerst). |
| Einen Kandidaten antippen oder ein eigenes Bild hineinziehen | „Cover gesetzt, n px.“; die Zeile verliert ihre Cover-Lücke. Vor dem Schreiben steht dort nur der Hinweis auf danach. |
| Oben **Liste**, Tracks hineinkopieren oder eine TXT, CSV, M3U wählen, **Liste lesen** | Die Tracks stehen untereinander, Doppelte einmal; ein Feld „Name“ zeigt das Ziel „<Name> (432 Hz)“. |
| Ohne Soulseek-Zugang | Der Hinweis „Soulseek-Zugang … unter Werkstatt eintragen“, der Knopf ist gesperrt. Links unter Werkstatt „Soulseek einrichten“: Benutzer, Passwort, Bitrate, Formate. |
| **n Tracks laden und schreiben** | Der Balken zeigt „Lädt über Soulseek“, dann „Namen, 432 Hz, Tags, Cover“; je Track ein grüner Haken oder ein rotes Kreuz. Am Ende „n geladen · m in die Wunschliste“ und **Ergebnis öffnen**. |
| Oben **Mix**, einen YouTube-Link einsetzen, **Trackliste holen** | Die Tracks aus den Kapiteln oder der Beschreibung; mit „am Klang erkennen“ hört Shazam hinein. |
| Oben **Shazam**, **Meine Shazam-Bibliothek holen** | Die eigene Bibliothek als Liste. |
| Oben **Wunschliste** | Was fehlte, mit „n× versucht“; streichen geht je Zeile, laden wie oben. |
| In einem fertigen Ordner **Stil und Jahr neu** oder **Cover neu prüfen** | Der Balken läuft, danach steht die Prüfung neu da. |

### F7. Die KI als Widget (DEFINITION 13.11)

*Prüft sich selbst (`e2e-td/ki-widget.spec.ts`, KI-Dienst und Werkstatt nachgebildet). Was bleibt: mit echtem Zugangswort und laufender Werkstatt ein Gespräch führen.*

| Handlung | Erwartung |
|---|---|
| Unter Erweiterungen, Reiter **Widgets**, Beta, **KI** dazunehmen | Unten rechts über dem Erstellen-Knopf steht ein runder Knopf mit Roboter. |
| In einem Modul ohne Angebot (etwa Feed) den Knopf tippen | Das Fenster sagt „Arbeitet mit: Profile bauen“; die KI baut Profile wie im KI-Modul. |
| In TrackForge den Knopf tippen | „Arbeitet mit: TrackForge“, darunter der Satz, dass Namen und Tags an die KI gehen, Dateien nie. |
| „Räum mir Beat auf.“ | Die Schritte laufen ein; vor dem Aufräumen fragt das Fenster mit **Erlauben** und **Nein**. |
| **Nein** | Nichts läuft; die KI fragt nach, was du stattdessen willst. |
| Fenster schließen, während die KI fragt | Am Knopf steht ein roter Punkt. |
| Erlaubt: Die KI räumt auf | Oben im Fenster ein schmaler Balken „Die KI räumt ‚Beat‘ auf · 23 von 55“; in der Maske derselbe Balken mit „Die KI räumt auf“ und **Anhalten**, die Zeilen füllen sich. Fenster zu: Der Knopf trägt den Stand als Ring. |
| Während die KI aufräumt, einen anderen Ordner öffnen | Unten in der Maske eine Zeile „Die KI räumt ‚Beat‘ auf“ mit Balken, **Ansehen** und **Anhalten**; „Tracks schreiben“ wartet, bis sie fertig ist. |

### F8. Die KI im Profil (DEFINITION 13.12)

*Prüft sich zum Teil selbst (`e2e-td/ki-widget.spec.ts`, zweiter Fall; `src/ki-profil.test.tsx`). Was bleibt: mit echtem Zugangswort ein eigenes Profil ausfüllen, am Rechner und am Handy.*

| Handlung | Erwartung |
|---|---|
| KI-Widget im Space, ein Projekt öffnen, **Ganzes Profil öffnen** | Oben neben „Profil bearbeiten“ steht **Mit KI ausfüllen**. Ohne Recht zum Bearbeiten steht beides nicht. |
| **Mit KI ausfüllen** | Rechts öffnet sich die KI als Spalte im Profil, „Arbeitet mit: Profil ‚…‘“; am Handy als Blatt unten. |
| „Schreib den ersten Satz neu.“ | Der neue Satz steht sofort im Kopf, darüber „Vorschlag der KI“. Unten die Leiste „1 Angabe von der KI · noch nicht gespeichert“. |
| **Speichern** | Die Leiste verschwindet, der Satz bleibt. Neu laden: Er ist gespeichert. |
| Mit offenem Vorschlag das Profil schließen | Es bleibt offen, die Leiste wird gelb: „Schließt du noch einmal, verwirfst du 1 Angabe.“ Zweites Schließen: zu, nichts gespeichert. |
| Im eigenen Profil eine Angabe auf „Nur ich“ stellen, dann die KI fragen, was dort steht | Die KI sagt, dass sie es nicht sieht, und bittet dich, es ihr zu nennen. |

### G. Was einen Menschen stört

Ohne Erwartung, mit offenen Augen:

- Wo zögert die App?
- Wo ist unklar, was ein Knopf tut?
- Wo steht ein Wort, das jemand von außen nicht versteht?
- Wo sieht es nach Baustelle aus?

### F9. TaxForge (DEFINITION Teil 16, Stufe 1)

*Prüft sich selbst (`e2e-td/taxforge.spec.ts`, der Dienst nachgebildet). Was bleibt: mit laufendem `python -m taxforge` (in `werkstatt/taxforge`) den Verein für 2025 durchgehen, auf dem Handy ansehen.*

| Handlung | Erwartung |
|---|---|
| Space bearbeiten, **Erweiterungen**, Reiter **Module**, Beta, **TaxForge** dazunehmen | Oben steht der Reiter „TaxForge“. |
| Den Reiter öffnen, ohne laufenden Dienst | „TaxForge läuft auf deinem Rechner“, zwei Schritte zum Start, **Noch einmal verbinden**. |
| Mit laufendem Dienst, ohne Mandant | „Für wen machen wir die Steuer?“ mit Name, Konto, Ordner der Auszüge, Ablage. |
| Mit Mandant | Oben Mandant, Jahr, **Der Weg** · **Die Buchungen**. Der Weg zeigt die fünf Schritte, der aktuelle hervorgehoben. |
| Eine offene Buchung | „Frage 1 von n“, die Frage in einem Satz mit Betrag und Gegenüber, „Warum wir fragen“, Knöpfe je Kategorie, neutrale getrennt, „Bei allen Buchungen mit … genauso“. |
| Eine Kategorie antippen | Die nächste Frage; nach der letzten die Summen (Einnahmen, Ausgaben, Ergebnis, Bestand am Ende) und der Ausfüllzettel je Bereich. |
| Ein Auszug fehlt oder geht nicht auf | Der Weg hält bei „Sichten“ und nennt die Stelle. Gerechnet wird erst, wenn jeder Cent stimmt. |
| **Die Buchungen** | Filter Alle · Offen · Einnahmen · Ausgaben · Neutral mit Zahlen; die Tabelle ist die einzige Scrollfläche. |
| Eine Zeile antippen | Rechts (am Handy Vollbild) der Inspektor mit Verwendungszweck, Auszug, Grund der Zuordnung; Kategorie ändern und speichern. |

---

## Ein Fund wird so notiert

```markdown
### F<n>. <Was passiert>

- **Wo:** Space, Reiter, Geraet
- **Schritte:** 1. … 2. … 3. …
- **Erwartet:** …
- **Passiert:** …
- **Wiegt:** haelt auf / stoert / faellt auf
```

**"Hält auf"** heißt: Damit zeigen wir es keiner Stiftung. Das wird behoben, bevor der Link rausgeht. Alles andere kommt in `REIFE.md` und wartet.

---

## Nach dem Test

1. Funde sortieren: was hält auf, was stört, was fällt auf.
2. Was aufhält, wird behoben, dann derselbe Durchgang noch einmal für die betroffenen Zeilen.
3. Der Rest kommt in `REIFE.md`.
4. `memory/stand_trustdonation.md` nachziehen.
5. **Was aufgefallen ist und niemand vorhergesehen hat, kommt in den passenden Skill**, nicht nur in den Stand. Eine Falle nur im Stand hilft niemandem, der sie gerade ausläuft.
