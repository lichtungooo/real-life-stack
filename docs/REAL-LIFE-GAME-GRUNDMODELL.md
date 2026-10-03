# Real Life Game: Grundmodell

*Stand 2026-10-03. Synthese aus Timos drei Fäden: `td-core/src/spiel.ts` (freigegeben 03.10.), `rln/src/modules/gamification/*` (lebender Code, April bis Mai 2026) und den Konzept-Dokumenten `SKILL-TREE-NEUBAU.md` sowie `07-GAMIFICATION-DEEP-DIVE.md` (Mai 2026).*

Timos Richtlinie vom 03.10.2026: *"Lass uns erstmal diese Anfangsmodelle bauen, gucken, wie könnte sowas aussehen. Wir müssen uns Rollenspielerkenntnisse holen."* Das Material lag bei ihm. Dieses Dokument bringt die drei Fäden auf einen Nenner und schlägt vor, wie das Grundmodell und der Dummy entstehen.

---

## I. Die Kern-Idee

Jeder will sehen, wie er sein Leben levelt. Nicht nur in einem Spiel. Im kompletten Leben.

Daraus folgen zwei Schichten:

1. **Spiel-Universen**: konkrete Spielwelten mit eigenen Bereichen, eigenen Attributen, eigenen Quests. Macher-Space ist eines. Schulprojekte sind eines. Adventure wird eines. Jedes Universum ist für sich spielbar.
2. **Lebens-Universum**: die übergeordnete Sicht. Sechs Lebens-Attribute: **Seele, Geist, Bewusstsein, Körper, Soziales, Gemeinschaft**. Rechnet aus allen Spiel-Universen zusammen, trägt selbst keine Quests. Zeigt dem Menschen seinen Weg als Ganzes.

Beide tragen das gleiche Grundmodell. Nur die Füllung ist verschieden.

---

## II. Das Grundmodell: was alle Universen teilen

```
┌─────────────────────────────────────────────────────┐
│                   U N I V E R S U M                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │
│  │ BEREICHE │─▶│ ATTRIBUTE│  │     QUESTS       │   │
│  │  (Baum)  │  │  (4 bis  │  │ (mit Belohnung,  │   │
│  │          │  │   8)     │  │  Bestätigung,    │   │
│  │          │  │          │  │  Lohn)           │   │
│  └──────────┘  └──────────┘  └──────────────────┘   │
│         ▲             ▲               │             │
│         │             │               ▼             │
│         └──── XP aus bestätigten Teilnahmen ────────┤
│                                                     │
│  STUFE (Gesamt) · BEREICHS-STUFE · ATTRIBUT-STUFE   │
└─────────────────────────────────────────────────────┘
```

Fünf Teile, immer gleich benannt:

| Teil | Was | Beispiel Macher | Beispiel Leben |
|------|-----|-----------------|----------------|
| **Bereich** | Ein Gewerk oder Themen-Baum, mit Oberbereich und Unterbereichen | Holz → Möbelbau | Körper → Beweglichkeit |
| **Attribut** | Ein Rollenspiel-Wert des Charakters, gespeist aus mehreren Bereichen | Handwerk (aus Holz, Metall, Elektro, Textil) | Körper (aus allen körperlichen Bereichen aller Spiel-Universen) |
| **Quest** | Eine konkrete Sache, die man tut; mit XP pro Bereich, Lohn in der Realität, Bestätigungsweg | Werkbank bauen (groß, 50 XP Holz) | Täglich dreißig Minuten Qigong (klein, 10 XP Bewegung) |
| **Teilnahme** | Dass ein Mensch an einer Quest teilgenommen hat, angenommen oder gemeldet | Lukas meldet "Werkbank fertig" | Mira meldet "zehnte Qigong-Woche" |
| **Bestätigung** | Dass die Teilnahme von einem Berechtigten bezeugt wurde | Mentor im Werkraum scannt QR | Peer-Kreis bestätigt gegenseitig |

**XP werden nie gespeichert.** Sie werden aus bestätigten Teilnahmen gerechnet, jedes Mal frisch. Was zählt, zählen die Bestätigungen. Grundsatz aus Antons `real-life-game` und aus `td-core/src/spiel.ts`.

---

## III. Die zwei Universen zum Start

### 1. Macher-Universum (einfach, Rollenspiel-nah)

Für Macher-Map, Macher-Network, Hornbach-Pitch, Schul-Werkstätten.

**Bereiche** (Baum mit Oberbereichen):

| Oberbereich | Unterbereiche |
|---|---|
| **Holz** | Möbelbau, Reparatur, Drechseln, Schnitzen |
| **Metall** | Schweißen, Schmieden, Feilen, Gewinde |
| **Elektro** | Installation, Löten, Arduino, Reparatur |
| **Garten** | Gemüsebau, Permakultur, Imkerei, Wildkräuter |
| **Textil** | Nähen, Flicken, Weben, Filzen |
| **Digital** | Programmieren, 3D-Druck, Lasern, KI-Werkzeuge |
| **Gemeinschaft** | Lehren, Moderation, Fest-Organisation |

Der aktuelle `SPIELPAKET_MACHER` in `td-core/src/spiel.ts` trägt diese Bereiche in erster Fassung (sieben Oberbereiche, acht Unterbereiche). Ausbau folgt nach dem Dummy.

**Attribute** (vier, einfach gehalten):

| Attribut | gespeist aus |
|---|---|
| **Handwerk** | Holz, Metall, Elektro, Textil |
| **Natur** | Garten |
| **Wissen** | Digital |
| **Gemeinschaft** | Gemeinschaft |

Dieser Vorschlag steht im Code. Beim Dummy prüfen wir, ob er für das Macher-Feld trägt oder ob eine Rollenspiel-nähere Variante besser passt (etwa Kraft/Geschick/Verstand/Herz).

### Zwischen den Universen: unendliche Spielwelten, eine Schnittstelle (Timo-Richtlinie 03.10. abends)

Timo erweitert: *"Es gibt unendliche Möglichkeiten bei Quests, und ganz viele verschiedene Spieluniversen. Die Leute werden eigene generieren. Wir müssen immer eine Schnittstelle bilden zum Lebens-Universum. Das wäre das Geniale überhaupt, weil dann bleibt das Spiel bestehen. Man sieht: boah, wenn ich das mache, kann ich noch was gewinnen."*

Daraus folgt die Haltung: **Spiel-Universen sind offen.** Jeder darf eigene bauen: kleine (eine Dorf-Werkstatt), große (eine Schule, ein Netzwerk), seltsame (ein Fantasy-Rollenspiel in Mannheim). Hunderte, tausende. Das Grundmodell trägt sie alle.

**Pflicht-Teil jedes Spielpakets: `lebensMapping`.** Welcher seiner Bereiche speist welche Lebens-Attribute mit welchem Anteil. Dadurch wandert jede XP aus jedem Spiel ins Lebens-Universum. Der Mensch sieht: Was ich hier tue, zählt für mein ganzes Leben.

Vorschlag im Code:

```typescript
export interface Spielpaket {
  id: string
  name: string
  bereiche: readonly Bereich[]
  attribute: readonly Attribut[]
  /** Abbildung: welcher Bereich speist welches Lebens-Attribut mit welchem Anteil. */
  lebensMapping: { [bereichId: string]: { [lebensAttributId: string]: number } }
  /** Lesbare Anleitung für die AI, wie Quests zu lesen sind (siehe Abschnitt IV.b). */
  attributLogik: string
}
```

Beispiel Macher-Universum (Auszug):

| Bereich | → Lebens-Attribute (Anteil) |
|---|---|
| Holz | Körper 0,4 · Seele 0,2 (Freude am Werk) |
| Garten | Körper 0,3 · Bewusstsein 0,5 (Natur-Rückverbindung) |
| Elektro | Geist 0,6 · Körper 0,1 |
| Gemeinschaft/Lehren | Soziales 0,5 · Gemeinschaft 0,5 |
| Digital | Geist 0,7 |

Die Anteile müssen pro Bereich nicht 1 ergeben: ein Bereich kann in mehrere Lebens-Attribute strahlen, der Rest ist Bereich-XP, die nur im Spiel-Universum zählt.

### 2. Lebens-Universum (komplex, trägt das Ganze)

Für den Menschen, der sein Leben als Ganzes sehen will. Keine eigenen Quests. Keine eigenen Bereiche im klassischen Sinn. Nur Attribute, die aus allen gespielten Spiel-Universen rechnen.

**Lebens-Attribute** (Timos sechs):

| Attribut | Was es trägt |
|---|---|
| **Seele** | Herz, Hingabe, Ausdruck, Beziehungstiefe |
| **Geist** | Denken, Lernen, Verstehen, Verknüpfen |
| **Bewusstsein** | Stille, Achtsamkeit, Selbsterkenntnis, Rückverbindung |
| **Körper** | Bewegung, Kraft, Atem, Gesundheit |
| **Soziales** | Nähe, Zuhören, Freundschaft, Familie |
| **Gemeinschaft** | Wirkung in Gruppen, Teilen, Beitragen, Mittragen |

Jedes Spiel-Universum legt fest, welche seiner Bereiche welchen Lebens-Attributen welche XP geben. Beispiel aus Macher:

- Holz → Körper + Handwerk-Freude (Seele)
- Garten → Körper + Natur-Verbundenheit (Bewusstsein)
- Gemeinschaft/Lehren → Soziales + Gemeinschaft
- Digital → Geist

So levelt sich das Leben aus allen Spielen von selbst. Die Zuordnung ist Teil jedes Spielpakets, nicht fest im Lebens-Universum.

---

## IV. Quests: Anspruch, Lohn, Ketten

### Die Quest als Ding (Timo, 03.10.2026 abends)

Timo: *"Eine Quest braucht eine ordentliche Beschreibung. Gut gegliedert, nicht einfach nur Text, gute Bilder dabei, Material, was die Leute mitbringen sollen, welches Level es braucht, oder es ist eine Einstiegsquest."*

Eine Quest ist wie eine Veranstaltung: Sie hat einen Ort auf der Karte, ein Datum und eine Uhrzeit. Dazu trägt sie, was ein Spiel braucht.

| Teil | Was darin steht |
|---|---|
| **Kopf** | Titel, Titelbild, ein Satz, worum es geht |
| **Bilder** | mehrere, zeigen das Werk, den Ort, die Menschen |
| **Ablauf** | gegliedert in Schritte statt Fließtext |
| **Material** | was mitzubringen ist, und was vor Ort bereitliegt |
| **Voraussetzung** | Einstiegsquest für alle, oder Stufe X in Bereich Y, oder eine vorige Quest der Reihe |
| **Ort und Zeit** | Pin auf der Karte, Datum, Uhrzeit, Plätze |
| **Gastgeber** | wer leitet, wer bestätigt |
| **Belohnung** | XP je Bereich, Lohn in der Realität, Item oder Badge |
| **Bestätigung** | welche Wege gelten (siehe Abschnitt V) |

**Zwei Handlungen für den Menschen:** *Annehmen* (ich mache mit) und *Beobachten* (ich behalte sie im Blick). Ablehnen gibt es keines; wer nicht will, geht einfach weiter.

**Anlegen über Antons Aktionsknopf** (das Plus unten). Dort stehen schon Veranstaltung, Ort und weitere Typen, die auf die Karte gehen. Die Quest kommt als weiterer Typ dazu, über Antons Typ-Register. Vor dem Bau prüft `/td-naht`, welcher Haken das trägt.

**Einzelquest oder Quest-Reihe.** Beispiel Hochbeet: erst den Rahmen bauen, dann füllen, dann bepflanzen. Die Quests bauen aufeinander auf; die nächste öffnet sich, wenn die vorige bestätigt ist. Wer die Reihe abschließt, bekommt einen Abschluss-Bonus, meist ein Item.

Timo: *"Sehr flexibel, das Quest-Modul. Da wird es ganz viele unterschiedliche Sachen noch geben."* Die Tabelle ist deshalb ein Anfang. Neue Teile kommen als weitere Felder dazu, ohne das Modell umzubauen.

### Anspruch (feste XP-Größen)

Für den Start drei feste Größen, aus `XP_GROESSEN` in `spiel.ts`:

| Größe | XP | Beispiel |
|---|---|---|
| **klein** | 10 | Erste Lötverbindung, erste Kräuter-Bestimmung, drei Qigong-Minuten |
| **mittel** | 25 | Vogelhaus bauen, zehn Pflanzen setzen, eine Reflexions-Woche |
| **groß** | 50 | Werkbank bauen, Hochbeet anlegen, Grundkurs halten |

Die Kurve nach oben (Lebenswerk, 250 XP) kommt später, wenn Monate-Projekte gebraucht werden. Erst klein, mittel, groß.

### Lohn in der Realität

Jede Quest trägt neben XP einen echten Lohn:

- **Wissen** (das Werk ist das Wissen)
- **Werkzeug** (eigenes Stück, bleibt)
- **Essen** (Ernte, Mahlzeit)
- **Kontakt** (Mentor, Mitmacher, neue Freundschaft)
- **Materialien** (Hornbach-Gutschein, Werkstatt-Zeit)

Das `Quest.lohn: string[]`-Feld in `spiel.ts` trägt diese Liste bereits. Darum geht es bei trustdonation: Stiftungen füllen die Lohn-Seite, Macher füllen die Werk-Seite.

### Folgequests und Ketten

Rollenspiel-Prinzip: Haupt- und Nebenquest. Übernommen aus Skyrim-Stages und Witcher-Outcomes.

- **Lineare Kette**: Vogelhaus → Werkbank → Gartenhaus. Jede baut auf der vorigen auf.
- **Verzweigung an einer Schwelle**: Nach "Hobeln" wählt der Mensch *Möbel-Pfad* (Leimen, Furnieren) oder *Kunst-Pfad* (Schnitzen, Intarsie).
- **Finisher-Bonus**: Wer eine Kette abschließt, erhält einen Anker (etwa "Holz-Hüter": darf Holz-Quests in allen Werkstätten leiten).

Umsetzung: Jede Quest bekommt ein optionales Feld `vorausgesetzt: Quest-ID[]`. Freie DAG-Struktur, keine Rangfolge. In `spiel.ts` ergänzen, wenn die Dummy-Oberfläche das zeigt.

### AI vergibt Attribute und XP (Timo-Richtlinie 03.10. abends)

Timos Wort: *"Ich würde Quests mit MCP, mit AI, generieren wollen. Und dass die AI eine Logik hat, wie sie bei der Quest die Attribute vergibt. Da brauchen wir Unterstützung. Wenn das jeder selber macht oder wir das vorgeben, ist das nicht so tolle."*

Die festen Größen (klein 10, mittel 25, groß 50) sind der Hand-Fall. Für die unendliche Vielfalt braucht es AI, die mitdenkt.

**Zwei Ebenen:**

1. **Jedes Spielpaket trägt eine Attribut-Logik** als lesbaren Text (`Spielpaket.attributLogik`). Diese Logik beschreibt, wie Quests im Universum zu lesen sind. Keine Regel pro Quest, sondern ein Muster für das ganze Spiel.

   Beispiel Macher-Universum:
   > *"Quests, in denen Hände arbeiten, geben Handwerk-XP im passenden Bereich: klein 10, mittel 25, groß 50. Wenn andere mitmachen oder lernen, kommt Gemeinschaft dazu (dieselbe Größe). Wenn draußen und mit Pflanzen, Boden oder Tieren, kommt Natur dazu. Wenn mit Rechnern, Schaltungen oder Code, kommt Wissen dazu. Mehrere Attribute auf einmal sind der Normalfall."*

2. **MCP-Werkzeug** nimmt eine Quest-Beschreibung und das aktuelle Spielpaket, antwortet mit der XP-Verteilung:

   ```
   quest.verteile(titel, beschreibung, universum) → {
     belohnung: [{ bereich: "holz", xp: 50 }, { bereich: "gemeinschaft", xp: 25 }],
     lohn: ["Werkzeug", "Kontakt"],
     bestaetigtVon: "gastgeber"
   }
   ```

Der Mensch bestätigt oder passt an. Niemand tippt rohe XP ein, niemand bekommt eine starre Tabelle.

**Weg der AI**: lokal zuerst (transformers.js, Embedding-Matching auf bestehende Quests im Universum) als schnelle Grund-Verteilung. LLM über MCP für den Feinschliff und die Begründung. Beides zusammen: schnell, günstig, nachvollziehbar.

**Angrenzend**: Timos Richtlinie vom 03.10.2026 für jede KI in unseren Apps: ein Agent mit eigenem Abo plus MCP, wie in VS Code.

### Wiederholbarkeit

Zwei Arten:

- **Einmalig**: Werkbank gebaut, einmal XP. Zweite Werkbank zählt nicht erneut. Grundsatz in `spielstand()`: eine Quest zählt pro Mensch einmal.
- **Rhythmisch** (Beispiel Qigong): Eigene Quest-Art mit Cooldown. "Qigong-Woche" ist eine Quest, die alle sieben Tage erneut zählt. Umsetzung später, erstmal nur einmalig.

---

## V. Bestätigung: breit gefächert, nach Universum passend

Timos Wort vom 03.10.: *"Das ist auch wieder nicht so einfach."* Es gibt nicht einen Weg, sondern mehrere. Jede Quest wählt bei der Anlage, welche Wege gelten.

| Weg | Wann | Wer darf |
|---|---|---|
| **QR-Code vor Ort** | Veranstaltung, Festival-Station, Werkstatt-Tag | Teilnehmer scannt den Aushang des Gastgebers |
| **Gastgeber** | Der die Quest anlegt und leitet, bestätigt am Ende | immer sinnvoll als Standard |
| **Mentor im Bereich** | Lehrer in Schulprojekten, Meister in Werkstätten | nur Menschen mit entsprechender Rolle oder höherer Stufe im Bereich |
| **Peer** | andere Teilnehmer bestätigen gegenseitig | Mindestzahl offen (Vorschlag: zwei) |
| **Gruppe** | wenn aus einer Quest eine Gruppe entsteht, bestätigt die Gruppe | Mindestgröße offen (Vorschlag: drei) |
| **Bild/Video** | Beleg bei Solo-Quests oder nachträglich | immer möglich, zählt als zusätzlicher Beleg, nie allein |

`BestaetigtVon` in `spiel.ts` trägt bereits `"gastgeber" | "mentor" | "dabei"`. Für den Vollausbau erweitern zu `"gastgeber" | "mentor" | "peer" | "gruppe" | "qr" | "selbst-mit-beleg"`.

Antons `ConfirmationView` (RLS) liefert vier Vertrauensstufen (demo, local, server-confirmed, signed-attested). Der Grundsatz: **signed-attested** (Antons WoT-Signatur) oder **server-confirmed** zählen immer. Demo zählt nur in der Beispielwelt, erkennbar markiert.

---

## VI. Die Komponenten: HUD, Quest-Log, Charakter, Skilltree

Timos Vision vom 01.10.: HUD unten mittig, Skilltree pro Spiel plus übergeordneter Lebens-Skilltree, Avatar, Quest-Log getrennt von Quests, Widgets als neue Erweiterungs-Art (fürs Handy).

### Erweiterungs-Arten im RLS-Fork

| Art | Was | Beispiel aus dem Spiel |
|---|---|---|
| **Modul** | Großer Baustein mit eigener Seite | Dashboard, Spiegel |
| **Komponente** | Fertige Darstellung für einen Typ, in Module eingebettet | HUD, Quest-Log, Charakter, Skilltree |
| **Theme** | Farben, Schrift, Stimmung | Macher-Welt, Lichtung-Welt |
| **Widget** | Kleine, frei setzbare Anzeige für Handy-Homescreen oder Dashboard-Slot | HUD-Variante, nächste Quest, nächster Termin |

### HUD (unten mittig)

Eine kleine schwebende Anzeige. Zeigt vier Dinge:

- Gesamt-Stufe des aktuellen Spiel-Universums
- XP-Balken bis zur nächsten Stufe
- Name des aktuellen Spiels
- Ein Hinweis, wenn eine Quest in der Nähe ist

Antippen öffnet das große Fenster.

Niemals im HUD: Streak, Herzen, Gold, rote Zahlen, Werbung. Weiße Gamification. (Siehe `SKILL-TREE-NEUBAU.md`, Kernsatz 8.)

### Großes Fenster mit drei Reitern

Antippen des HUD öffnet eine Fläche, die den halben Bildschirm oder mehr füllt. Drei Reiter:

| Reiter | Was zeigt er |
|---|---|
| **Quest-Log** | Angenommene, gemeldete, bestätigte Quests. Haupt- und Nebenquests. Was war, was läuft, was kommt. |
| **Charakter** | Avatar, Attribute (Werte), Stufen pro Bereich, Items, Titel |
| **Skilltree** | Bereiche-Baum des aktuellen Spiel-Universums. Was offen ist, was begonnen, was gemeistert. |

**Quest-Log und Quests sind zwei Paar Schuhe** (Timo, 01.10.2026). Eine Quest ist ein Erlebnis da draußen, eine Veranstaltung oder ein Abenteuer. Das Log ist der Rückblick und Ausblick eines Menschen. Nie in einer Komponente zusammenlegen.

### Quest-Log in drei Teilen (Timo, 03.10.2026 abends)

| Teil | Was steht dort |
|---|---|
| **Offen** | angenommene und beobachtete Quests, laufende Reihen mit dem nächsten Schritt |
| **Abgeschlossen** | bestätigte Quests, nach Zeit oder Bereich geordnet |
| **Erfolge** | abgeschlossene Reihen, gewonnene Items und Badges, Stufen-Sprünge |

### Items und Badges

Timo: *"Wenn man zum Beispiel Bogenschütze Level 10 ist, kann man mit den Items seinen Avatar schmücken. Badges muss es auf jeden Fall auch geben für gewisse Erfolge."*

- **Item**: schmückt den Avatar, sichtbar am Charakter. Kommt aus Quest-Reihen und Stufen (Bogenschütze Stufe 10).
- **Badge**: ein Zeichen für einen Erfolg (erste Werkbank, zehn Menschen etwas gezeigt).
- **Beide leben im Avatar-Menü**, und jeder Erfolg steht zusätzlich im Quest-Log unter „Erfolge“.
- Beide sind Soulbound über Antons WoT: eine signierte Bestätigung, gebunden an den Menschen.

### Wischen wie im Rollenspiel

Timo: *"Dass man von dem einen ins andere sehr schnell springen kann, wie im Rollenspiel. Wisch nach rechts, wisch nach links."*

Im großen Fenster wechseln die Reiter Quest-Log, Charakter und Skilltree per Wischen nach links und rechts, wie die Schultertasten im Menü eines Rollenspiels. Dazu springen Querverweise direkt hinüber: Die Quest zeigt ihren Bereich im Skilltree, das Item zeigt die Quest, aus der es kam.

Hinweis: Im RLN gilt seit 11.05.2026, dass Pfeile nie Reiter wechseln. Das große Spiel-Fenster ist davon ausgenommen, weil es ein Rollenspiel-Menü ist und keine Modul-Seite.

### Avatar

Ein symbolischer Mensch. In RLN schon gebaut: `src/modules/avatar/Avatar.tsx`. Zentrum-Kreis plus fünf Halo-Items, Position nach Bereich.

Für den trustdonation-Prototyp: Erstmal den existierenden Avatar aus RLN übernehmen, später eigene Hand (2D SVG, acht Slots, Habitica-Pattern, siehe `04-avatar-items.md`).

Items sind **Soulbound durch Antons WoT**: signierte Attestations, gebunden an die DID des Empfängers. Keine Blockchain, kein Verkauf, kein Tausch.

### Lebens-Skilltree (übergeordnet)

Ein eigener Reiter oder eine eigene Seite im Spiegel-Modul. Zeigt die sechs Lebens-Attribute als Rad oder Blatt. Rechnet aus allen gespielten Spiel-Universen zusammen. Keine eigenen Quests. Nur Spiegel.

---

## VII. Was bereits gebaut ist: der Bestand

Nicht alles muss neu entstehen. Timo hat recht: unendlich viel Material. Dies ist der Stand:

### Code (lebend)

| Ort | Was lebt |
|---|---|
| `td-core/src/spiel.ts` | **Aktuelle funktionale XP-Logik** (03.10.): Spielpaket, Bereich, Attribut, Quest, Teilnahme, Bestätigung, `spielstand()`, Stufenkurve. Rein, getestet (6 Tests grün). |
| `rln/src/modules/gamification/types.ts` | Vollständiges Datenmodell: SkillData, UserProgress, LogEntry, QuestGamification, AvatarItem mit Rarity, PastExperience → 50/200/800 XP, VIA-24-Charakterstärken, Circle, ShareProfile |
| `rln/src/modules/gamification/tree.ts` | Altes System: 8 Bereiche (Körper, Geist, Seele, Bewusstsein, Soziales, Gemeinschaft, Handwerk, Natur), Synergien, Level-Kurven |
| `rln/src/modules/gamification/skill-system.ts` | Neues System (Mai 2026): 8 Potenzialfelder, 6 Handwerks- und 12 Bildungs-Bereiche, Skill-Ketten, 6 Tier-Stufen (gespürt→probiert→kann→kann-lehren→meistert→gibt-weiter), Mentoren-Achse, Drei-Hände-Lizenz |
| `rln/src/modules/gamification/archetypes.ts` | 7 Archetypen: Pionier, Heiler, Weiser, Bauer, Brückenbauer, Mutter, Krieger |
| `rln/src/modules/gamification/HudBar.tsx` | HUD lebt bereits (schwebend oben rechts, in RLN) |
| `rln/src/modules/quest/quest-engine.ts` | `planQuestCompletion()` rechnet XP, Items, Log |
| `rln/src/modules/quest/QrVerificationDialog.tsx` | QR-Weg existiert bereits |
| `rln/src/modules/avatar/Avatar.tsx` | Symbol-Avatar mit Halo nach Bereich |
| `rln/src/modules/skill-bahn/*` | Skill-Visualisierung: Bahn, Konstellation, Querschnitt, Attestation-Inbox |
| `rln/src/modules/spiegel/*` | Spiegel-Modul mit vier Linsen: Avatar, Quest, Skill, Log |
| 18 Seed-Pakete in `rln/.../gamification/` | holz, metall, garten, elektronik, bau, reparieren, mathe, sport, sprache, naturwiss, kunst, musik, hauswirtschaft, lernen-lernen, fremdsprachen, gesellschaft, religion-ethik, berufsorientierung, mentoren, drei-haende |

### Konzept (reichhaltig)

| Ort | Was trägt |
|---|---|
| `rln/Konzepte/SKILL-TREE-NEUBAU.md` | **Grundsatz** vom 14.05.: 3 Schichten, 260 Skills, 6 Tier-Stufen, Drei Hände, Mentoren-Achse, Innere Linie, Datenstruktur in TypeScript, Open Badges 3.0 |
| `rln/Konzepte/recherche/01-06` | Sechs Recherche-Berichte: Handwerks-Landschaft, Schul-Potenziale, Skill-Tree-Frameworks (ESCO, EU, Open Badges 3.0), Brücke Schule-Macher, Mentoren, Hornbach Baustoff |
| `10-vision/.../07-Gamification-Recherche/` | **Deep Dive** vom 11.05.: 7 Erkenntnisse, 3 Achsen (Skill, Bereich, Charakter), Soulbound-WoT, 2D-SVG-Avatar, Spiegel-Prinzip, 7 Reflexions-Prompt-Momente |
| `10-vision/.../07-Gamification-Recherche/skilltree-vertiefung/` | 5000+ Skills, DAG, Skyrim-CSF-Pattern, Drei Fäden (Lebens/Spiel/Reife), Bauhaus-Linie, SD-JWT-VC |
| `10-vision/Vision/KONZEPTE/real-life-game.md` | Quest-Typen (Orts, Sozial, Lern, Gemeinschaft, Habit), Anti-Konsum-Avatar |
| `10-vision/Vision/KONZEPTE/wir-sind-wertvoll.md` | Potenzial-Rad mit 8 Dimensionen (Vertrauen, Dankbarkeit, Aufmerksamkeit, Erklärfähigkeit, Hilfsbereitschaft, Kreativität, Empathie, Zuverlässigkeit) |
| `10-vision/Vision/projekte/real-life-game/quest-gamification-system.md` | XP-Formel `Basis × Level^Exponent + Offset`, segmentierte Kurve für Kinder, Schwierigkeits-Tabelle Trivial bis Legendär |
| `30-konzepte/money-printer/spieldynamik.md` | Rollen (Beobachter, Onboarder, Community, Wertschöpfer, Projektträger), Badge-Katalog, Pools, Wallet-Fluss |
| `40-forge/Real-Life-Forge/KONZEPT.md` | Rang: Lehrling → Geselle → Meister → Großmeister |

Was fehlt: Die **Synthese**. Drei Fäden auf einen Nenner. Darum dieses Dokument.

---

## VIII. Die drei bestehenden Fäden auf einen Nenner

| Faden | Zahl der Bereiche | Attribute | XP-Logik | Status |
|---|---|---|---|---|
| `td-core/src/spiel.ts` | 7 Oberbereiche Macher, 8 Unterbereiche | 4 (Handwerk, Natur, Wissen, Gemeinschaft) | eine Kurve `100·(n-1)^1,5`, XP werden berechnet | aktuell, freigegeben |
| `rln/.../tree.ts` | 8 (Körper, Geist, Seele, Bewusstsein, Soziales, Gemeinschaft, Handwerk, Natur) | implizit über Synergien | zwei Kurven (Skill, Bereich), XP werden gespeichert | lebend, alt |
| `rln/.../skill-system.ts` | 8 Potenzialfelder + 6 Handwerk + 12 Bildung | implizit über Tier-Stufen | 6 Tier-Stufen (gespürt→gibt-weiter) als narrative Stufen über XP | lebend, neu |

### Synthese-Entscheidungen (Vorschlag, Timo entscheidet)

1. **`td-core/src/spiel.ts` bleibt der Kern.** Rein, funktional, getestet, XP werden berechnet (nicht gespeichert). Die beiden RLN-Systeme sind Ideengeber, nicht Codequelle.

2. **Zwei Universen zum Start.** Macher (einfach) und Leben (komplex). Die acht Bereiche von `tree.ts` werden das Lebens-Universum (mit Timos sechs Lebens-Attributen Seele, Geist, Bewusstsein, Körper, Soziales, Gemeinschaft): Handwerk und Natur wandern dabei in die Spiel-Universen.

3. **Tier-Stufen als Übersetzung, nicht als zweites Zählsystem.** Die sechs Stufen aus `skill-system.ts` (gespürt→gibt-weiter) sind narrative Namen für XP-Bereiche eines Skills. Hinter den Kulissen zählt die XP-Kurve, dem Menschen zeigen wir die Stufe als Wort. Das trägt Kinder und Erwachsene gleichermaßen.

4. **Drei Hände, Mentoren-Achse, Innere Linie als Erweiterungen.** Für Schul-Pilot und Hornbach-Pitch wichtig, für den ersten Dummy nicht. In Phase 2 nach dem Dummy einziehen.

5. **Attestation-Flow über Antons WoT.** Open Badges 3.0, Verifiable Credentials, Ed25519. Was in `SKILL-TREE-NEUBAU.md` steht, bleibt der Weg. Antons `ConfirmationView` liefert das UI-Pattern.

6. **XP werden niemals gespeichert.** Grundsatz aus Antons `real-life-game` und `spiel.ts`. Das trägt Vertrauen: Was nicht da ist, lässt sich nicht fälschen. Die Seite behauptet nur, was Bestätigungen tragen.

---

## IX. Nächste Schritte

### Schritt 1 (jetzt): Grundmodell gelesen, Freigabe durch Timo

Dieses Dokument lesen, Vorschläge prüfen, Freigabe oder Änderungen. Timos Wort ist der Nordstern.

### Schritt 2: Kleiner Dummy

Eine Komponenten-Fläche in der trustdonation-App:

- **HUD** unten mittig (ganz klein, aus `td-core/src/spiel.ts` gespeist)
- **Großes Fenster** mit drei Reitern (Quest-Log, Charakter, Skilltree)
- **Musterdaten** aus dem Macher-Universum (echte Timo-Daten, keine erfundenen)
- **Keine QR-Logik**, keine Bestätigung-UI: nur das Lesen des Spielstands

Das zeigt die Form. Daraus fällt uns klarer vor Augen, was fehlt und wie es sich anfühlt.

### Schritt 3: Quest-Anlage (nach Dummy-Review)

Über den Aktionsknopf (plus-Symbol) eine Quest anlegen, annehmen, melden. Zuerst Gastgeber-Weg. QR und Peer folgen.

### Schritt 4: Lebens-Universum verbinden

Das zweite Spielpaket anlegen: `spielpakete/leben.ts`. Rechnet aus allen gespielten Spielen zusammen. Zeigt die sechs Lebens-Attribute.

### Schritt 5: Erweiterungen aus Antons Konzepten

Drei Hände, Mentoren-Achse, Innere Linie, Soulbound-Items. Entsteht in weiteren Runden, nachdem der Dummy getragen hat.

---

## IX.b Entschieden am 03.10.2026

Grundlage ist die Recherche `10-vision/Real-Life-Network/Visionen/Module/07-Gamification-Recherche/08-ROLLENSPIEL-MATHEMATIK.md` im Workspace.

1. **Stufenkurve mit Exponent 1,6**: `xpFuerStufe(n) = ceil(100 · (n−1)^1,6)`, Stufe ganzzahlig bestimmt (behebt den Rundungsfehler bei 800 XP).
2. **Quest-Wertung**: XP = 10 × aktive Stunden × (Körper + Geist + Sozial + Innen). Die Größen klein, mittel, groß und episch bleiben nur als Anzeige. Die KI wählt eine Tätigkeit aus dem gemeinsamen Katalog, der Code rechnet.
3. **„Zusammenarbeit“** heißt im Macher-Paket, was bisher „Gemeinschaft“ hieß. Die sechs Lebens-Namen sind keinem Spielpaket erlaubt.
4. **Seele** wächst aus Schaffen mit den Händen, Musik und Kunst, Schenken, Stille und Ritual. Ein eigener Seelen-Katalog mit Seelenstufen folgt nach Recherche.

Damit sind die Fragen 1 bis 3 unten zum Teil überholt; die Fragen 4 bis 6 bleiben offen.

## X. Offene Fragen für Timo

1. **Macher-Attribute**: Bleiben wir bei Handwerk, Natur, Wissen, Gemeinschaft? Oder Rollenspiel-näher mit Kraft, Geschick, Verstand, Herz?
2. **Lebens-Attribute**: Sechs reichen (Seele, Geist, Bewusstsein, Körper, Soziales, Gemeinschaft)? Oder Natur als siebtes dazu, wie es in `tree.ts` schon lebt?
3. **Tier-Stufen** (gespürt→gibt-weiter) als narrative Übersetzung aktivieren? Oder erstmal nur die rohe Stufenzahl aus der XP-Kurve zeigen?
4. **Quest-Ketten im Grundmodell** jetzt vorsehen (Feld `vorausgesetzt`) oder nach dem Dummy ergänzen?
5. **Wiederholbare Quests** (Habits, Cooldowns) im Dummy schon mitdenken oder später?
6. **Dummy-Universum**: Macher zuerst zeigen oder beides parallel?

---

## XI. Verwandte Werke

- `td-core/src/spiel.ts`: der aktuelle Code, Nordstern
- `docs/concepts/gamification.md`: kurze Notiz zu zwei Arten von Attestations (automatisch erfasst oder bezeugt), liegt gleich in Antons real-life-stack
- `docs/modules/quests.md`: Quest-Schema-Vorschlag für Antons Stack
- `rln/Konzepte/SKILL-TREE-NEUBAU.md`: der große Mai-Entwurf (3 Schichten, 260 Skills)
- `rln/Konzepte/recherche/`: sechs Deep-Dives zu Handwerk, Schule, Frameworks, Mentoren, Hornbach
- `10-vision/Real-Life-Network/Visionen/Module/07-Gamification-Recherche/`: die Deep-Dive-Pakete (5 Dateien plus skilltree-vertiefung mit 7)
- Memory: `project_real_life_game_grundmodell.md`, `project_gamification_komponenten.md`, `project_gamification_stack.md`, `project_real_life_rollenspiel.md`, `project_skill_tree_neubau.md`

---

*Das Grundmodell steht. Der Dummy folgt. Dann wächst der Rest aus dem, was wir sehen und fühlen.*
