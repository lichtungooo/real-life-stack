# Definition

**Status:** Arbeitsgrundlage des Prototyps trustdonation, Stand 17.09.2026
**Ort:** Branch `trustdonation` in `lichtungooo/real-life-stack`
**Verhältnis zur Spec:** ergänzend, nie widersprechend

Diese Datei sagt, wie wir weiterbauen. Sie steht neben Antons [Spec](spec/README.md) und erweitert sie um die Ebenen, die unser Vorhaben braucht: Arten von Spaces, Felder, Komponenten, Erweiterungen, Profile und das Matching.

**Die Spec gewinnt.** Wo diese Datei etwas anders sähe als `docs/spec/`, gilt die Spec, und diese Datei wird berichtigt. Wo die Spec schweigt, gilt diese Datei.

**Warum es sie gibt.** Bis hierher haben wir gebaut und danach beschrieben. Das trägt eine Runde weit. Ab der zweiten laufen die Listen auseinander, und niemand weiß mehr, welche Stelle die Wahrheit hat. Anton hat dagegen ein Mittel gefunden, das wir übernehmen: **ein Register je Frage, eine Quelle.** Was hier steht, ist der Versuch, dieses Mittel auf unsere Themen anzuwenden, bevor wir Code schreiben.

---

## Teil 1: Was gilt

Antons Spec ist der Vertrag. Diese Landkarte sagt, wo was steht, damit wir nachschlagen statt raten.

| Frage | Antwort steht in |
|---|---|
| Welche Schichten hat eine RLS-App? | [00-architecture](spec/00-architecture.md) |
| Was ist App Shell, Current Space, Space Module, Module Component? | [01-app-composition](spec/01-app-composition.md) |
| Welche Module gibt es und was folgt daraus? | [01, Modul-Register](spec/01-app-composition.md) |
| Wie sieht der Space-Wechsel aus? | [01, Space-Wechsel nach Netzwerk und Art](spec/01-app-composition.md) |
| Welche Flächen dürfen sich überlagern? | [01, Overlay-Flächen](spec/01-app-composition.md) |
| Was kann ein Connector lesen? | [02-data-interface](spec/02-data-interface.md) |
| Was kann ein Connector zusaetzlich? | [03-capabilities](spec/03-capabilities.md) |
| Was ist ein Item, eine Relation, ein Space? | [04-items-relations-groups-spaces](spec/04-items-relations-groups-spaces.md) |
| Was ist ein Netzwerk, was eine Space-Art? | [04, Netzwerk und Space-Art](spec/04-items-relations-groups-spaces.md) |
| Wie entsteht Vertrauen aus Bestaetigungen? | [05-confirmations-and-trust](spec/05-confirmations-and-trust.md) |
| Welche Felder hat ein Item und woher weiß man das? | [06-schema-composition](spec/06-schema-composition.md) |
| Welche Item-Typen gibt es und was folgt daraus? | [06, Typ-Register](spec/06-schema-composition.md) |
| Wie kategorisiert man ohne neuen Typ? | [07-tags](spec/07-tags.md) |
| Wie werden Beziehungen eigenständig? | [08-relation-records](spec/08-relation-records.md) |
| Wie steht ein Item in mehreren Spaces? | [09-mirror-bridge](spec/09-mirror-bridge.md) |
| Was ist im Space passiert? | [10-activity-log](spec/10-activity-log.md) |
| Was unterscheidet zwei Instanzen desselben Images? | [11-runtime-config-und-branding](spec/11-runtime-config-und-branding.md) |
| Wie funktioniert ein Profil? | [12-profile](spec/12-profile.md) |
| Was heißt welches Wort? | [glossary](spec/glossary.md) |
| Wie wird ein Modul spezifiziert? | [spec/modules/template](spec/modules/template.md) |
| Welche Bausteine teilen sich die Module? | [spec/modules/shared-components](spec/modules/shared-components.md) |

Dazu die Vokabulare in [spec/schemas/vocab/](spec/schemas/vocab/): `base`, `event`, `person`, `place`, `project`, `relation`, `resource`, `statement`, `task`.

Nicht normativ, aber lesenswert: `docs/concepts/` (Ideen, darunter `item-types.md`, `relations.md`, `access-control.md`) und `docs/modules/` (früher Modul-Brainstorm).

---

## Teil 2: Die sechs Muster

Antons Spec wiederholt sechs Bewegungen. Wer sie kennt, kann eine neue Sache so definieren, dass sie sich einfügt.

### Muster 1: Ein Register je Frage, eine Quelle

Ein Register beantwortet **genau eine** Frage und beantwortet sie an **genau einer** Stelle. Das Typ-Register beantwortet „was folgt daraus, dass ein Item diesen `type` trägt". Das Modul-Register beantwortet „was folgt daraus, dass ein Space dieses Modul führt".

Jede Fläche, die aufzählt, anbietet, benennt oder anzeigt, leitet ihre Liste aus dem Register ab. **Eine zweite Aufzählung ist ein Fehler.** Beide Register sind aus derselben Not entstanden: Dieselbe Frage war an vier bis fünf Stellen beantwortet, die Antworten liefen auseinander, und es fiel lautlos aus.

### Muster 2: Zwei Schichten entlang der Paketgrenze

Der Stack hängt in eine Richtung: `toolkit` kennt `data-interface`, nie umgekehrt. Daraus folgt die Teilung jedes Registers:

| Schicht | Paket | hält | ändert sich wenn |
|---|---|---|---|
| Manifest | `data-interface`, ohne UI | Identität, Vokabular-Bindung, Kanten | die Bedeutung der Daten sich ändert |
| Darstellung | `toolkit` | Name, Icon, Widgets, Slots | das Aussehen sich ändert |

Das Manifest ist die einzige Quelle für Identität. Die Darstellung hängt sich an Ids an und führt nichts Neues ein. Ein Connector zieht so keine React-Abhängigkeit.

### Muster 3: Schichten Core, App, Space, additiv

Register werden in fester Reihenfolge zusammengesetzt: **Core, dann App, dann Space.** Jede Schicht vollständig, bevor die nächste beginnt. Zwei Formen sind erlaubt:

1. Eine **Definition** führt eine neue Id ein. Eine schon vergebene Id ist ein Konflikt und wird abgelehnt.
2. Ein **Fragment** ergänzt eine vorhandene Id additiv. Mengen werden vereinigt. Ein Skalar, das die Basis schon setzt, darf ein Fragment nicht überschreiben.

**Kein Shadowing, weder still noch ausdrücklich.** Ein Konflikt bricht die Zusammensetzung ab und nennt Feld und beide Schichten.

### Muster 4: Feld-Präsenz statt Typ-Verzweigung

Was ein Modul zeigt, entscheidet, welche **Felder** ein Item hat, nie sein `type`. Ein Item mit `position` gehört auf die Karte, eines mit `start` in den Kalender, eines mit `status` ins Board. Ein `if (type === ...)` in Modul-Code ist verboten.

Die Richtung ist umgekehrt, als man erwartet: Nicht das Feld sucht ein Modul, sondern das **Modul erklärt**, welche Felder es darstellen kann (`presents`). So bringt eine App ihr eigenes Modul samt Feld mit, ohne dass das Toolkit davon weiß.

### Muster 5: Unbekanntes bleibt erhalten und fällt sichtbar zurück

Eine Modul-Id ohne Registereintrag ist kein Fehler: Sie stammt aus einer anderen Version oder einer anderen App. Sie **bleibt erhalten** und wird **nicht dargestellt**. Ein unbekannter Item-Typ fällt auf eine schlichte Darstellung zurück, nie auf eine leere Fläche.

Das ist die Regel, die Erweiterbarkeit erst möglich macht. Wer sie bricht, bestraft jeden, der etwas Eigenes baut.

### Muster 6: Die Spec gewinnt

Widersprechen Code und Spec einander, ist das ein Fehler in einem von beiden, nie ein Grund weiterzumachen. Neue Regeln entstehen nicht stillschweigend in Code, Hooks oder Konzeptpapieren.

---

## Teil 3: Wie wir erweitern

Sieben Regeln für alles, was wir ab jetzt bauen.

1. **Erst definieren, dann bauen.** Eine neue Sache bekommt einen Abschnitt in dieser Datei, bevor sie Code wird. Der Abschnitt beantwortet: Welche Frage beantwortet das? Wo ist die eine Quelle? Welche Schicht hält was? Was passiert bei Unbekanntem?
2. **Wir erfinden kein zweites Register für eine Frage, die Anton schon beantwortet.** Wir ergänzen seine Register über Fragmente, oder wir eröffnen ein Register für eine Frage, die er ausdrücklich offen lässt.
3. **Nichts wird hart verdrahtet, was eine Instanz unterscheiden kann.** Namen, Arten, Farben, Domains, Felder: alles kommt aus Daten oder aus Laufzeit-Konfiguration ([Spec 11](spec/11-runtime-config-und-branding.md)). Eine Liste im Code, die in einer anderen Instanz anders aussehen müsste, ist ein Fehler.
4. **Was ein Mensch eingibt, steht in `data`.** Die obersten Felder eines Item gehören dem Core. Dasselbe gilt für `Group.data`.
5. **Keine Bewertungen.** Keine Punkte, keine Sterne, keine Ranglisten, keine Passungszahl. Wo ein Vergleich nötig ist, nennen wir **Gründe**, und der Mensch entscheidet. Das ist eine Entscheidung über das Produkt, keine über die Technik, und sie steht hier, weil sie sonst im Code verloren geht.
6. **Ein Prototyp zeigt echte Daten.** Musterdaten kommen aus dem, was wirklich angelegt wurde. Erfundene Beispiele gehören in Konzeptpapiere, nicht in die laufende App.
7. **Was wir ändern, bekommt einen Test.** Nicht für alles, aber für jede Regel, die eine Liste betrifft. Genau dort laufen Dinge auseinander.

---

## Teil 4: Was wir gebaut haben

Nachgetragen, damit es eine Definition hat und nicht nur Code ist.

### 4.1 Netzwerk und Art

**Frage:** Wie gehören Spaces zusammen, ohne dass ein Space einem anderen untergeordnet wird?

Ein Space kann ein **Netzwerk** sein. Ein Netzwerk trägt die **Arten**, in denen seine Spaces geführt werden. Jeder andere Space wählt sein Netzwerk und darin seine Art. Ein Space kann beides zugleich sein: die Lichtung ist ein Projekt im Netzwerk trustdonation und selbst ein Netzwerk mit den Arten Ort und Gruppe.

| Feld in `Group.data` | Form | Bedeutung |
|---|---|---|
| `isNetwork` | `true` oder fehlt | Dieser Space ist ein Netzwerk |
| `spaceKinds` | Liste von `{id, label, labelPlural, color?}` | die Arten dieses Netzwerks |
| `network` | Space-Id | zu welchem Netzwerk dieser Space gehört |
| `kind` | Arten-Id | als was er dort geführt wird |
| `domain` | Text | unter welcher Domain die Landingpage liegt |

Regeln:

1. Die Gliederung ist **Darstellung**. Sie ändert weder Routing noch Rechte noch Sichtbarkeit noch Module. Das steht so in [Spec 01](spec/01-app-composition.md) und gilt unverändert.
2. Ein Space ist **nie sein eigenes Netzwerk**. Die Auswahl zeigt darum immer die anderen.
3. Eine `kind`, die im gewählten Netzwerk nicht vorkommt, ist **kein Fehler** (Muster 5): Sie bleibt erhalten und der Space steht unter „Gruppen".
4. Arten-Ids sind ASCII (`[a-z0-9-]{1,32}`) und werden **einmal** beim Anlegen aus dem Namen gebildet. Beim Umbenennen bleibt die Id, sonst verlieren Spaces ihre Zuordnung.

**Wo es geschrieben wird:** allein im Space-Dialog, Bereich **Netzwerk**. Eine zweite Schreibstelle wäre eine zweite Wahrheit.

### 4.2 Landingpage

**Frage:** Wie kommt ein Mensch von der Webseite eines Netzwerks in das Netzwerk?

Ein Netzwerk trägt seine `domain` und daraus gebaut einen Link. Beides steht im Space-Dialog im Bereich **Landingpage**, getrennt vom Bereich Netzwerk, weil beide Bereiche sonst zu lang für ein Fenster werden.

Regeln:

1. Der Bereich erscheint **nur für Netzwerke**. Ohne Netzwerk gibt es nichts zu verlinken.
2. `domain` ist **Auskunft, keine Wirkung**. Die App leitet nichts um und prüft nichts. Wer die Domain ändert, ändert den Text und den Link, sonst nichts.
3. Der Link zeigt auf den Space in dieser Instanz. Er wird **gebaut, nicht gespeichert**: ein gespeicherter Link wäre nach einem Umzug falsch.

### 4.3 Bereiche des Space-Dialogs

Die Frage „welche Bereiche hat die Space-Konfiguration" hat **eine** Quelle: `spaceConfigSections` im Toolkit. Menü, Inhalt und Startwert lesen daraus. Der Prototyp führt sechs Bereiche:

| Bereich | Bedingung | Inhalt |
|---|---|---|
| Mitglieder | immer | wer dabei ist |
| Einladen | wenn die App Einladen anbietet | wen man dazuholt |
| Aussehen | für Admins | Farbe, Tönung, Rundung, Flächen, Bild |
| Module | für Admins | welche Module dieser Space führt |
| Netzwerk | für Admins | Netzwerk-Schalter, Arten, Zugehörigkeit |
| Landingpage | für Admins **und** wenn der Space ein Netzwerk ist | Domain und Link |

Regel: Ein neuer Bereich wird **in dieser Funktion** eingeführt und nirgends sonst. Der Zähler-Satz (`sectionCounts`) und die Inhalts-Blöcke hängen an denselben Ids.

---

## Teil 5: Die Lücken

Was unser Vorhaben braucht und in Antons Spec bewusst offen ist.

| Lücke | Was fehlt | Antons Stand |
|---|---|---|
| **Felder je Art** | Eine Stiftung trägt andere Angaben als ein Projekt. `spaceKinds` trägt heute nur Name und Farbe. | offen |
| **Feld-Register** | Ein neues Feld erscheint heute nur, wenn jemand Code schreibt, der es kennt. | Typ-Register deckt Item-Typen, nicht einzelne Felder |
| **Baukasten** | Wie ein Baustein angeboten, gefunden und in eine Instanz genommen wird. | ausdrücklich offen: „Ein späteres Plugin-Konzept wäre eine eigene Sache mit eigenen Regeln" ([Spec 01, Regel 4](spec/01-app-composition.md)) |
| **Profil eines Space** | [Spec 12](spec/12-profile.md) definiert das Profil eines **Menschen**. Ein Stiftungsprofil ist ein Space. | offen |
| **Matching** | Wie ein Vorschlag entsteht und wie er begründet wird. | nicht Gegenstand der Spec |
| **Angebot und Bedarf** | `docs/modules/marketplace.md` hält zwei Sätze. | früher Brainstorm |
| **Ohne Anmeldung lesen** | Der Stack kennt keinen Leser ohne Identität. Eine Stiftung soll die Karte sehen, bevor sie zwölf Wörter aufschreibt. Siehe Teil 12 und `anwendungsfaelle/01-oeffentlich-lesen.md`. | „Jeder (öffentlich)" steht in `concepts/access-control.md` als Wunsch, ohne Code. [Spec 09](spec/09-mirror-bridge.md) Invariante 9 zieht die Grenze. |

Was **nicht** fehlt und was wir darum nicht neu bauen: Items, Relations, Tags, Vokabulare, Bestaetigungen, Vertrauen, Spiegel, Aktivitätslog, Laufzeit-Konfiguration, Modul-Register, Typ-Register.

---

## Teil 6: Eine Art trägt Felder

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Space als Stiftung geführt wird?

Heute folgt daraus eine Überschrift im Umschalter. Künftig folgt daraus auch, **welche Angaben der Space trägt**: eine Stiftung hat Förderschwerpunkte, einen Förderrahmen und einen Antragsweg; ein Projekt hat ein Vorhaben und Bedarfe.

Die Lösung folgt Muster 2 und Muster 4: Eine Art **bindet Vokabulare**, sonst nichts.

### Eintrag

`spaceKinds` wächst additiv um ein Feld:

| Feld | Form | Zweck |
|---|---|---|
| `id` | `[a-z0-9-]{1,32}` | stabile Identität, bleibt beim Umbenennen |
| `label` | Text | Anzeigename, Einzahl |
| `labelPlural` | Text | Anzeigename, Mehrzahl |
| `color` | `#rrggbb` | Akzent |
| `vocab` | Liste von Vokabular-URLs | welche Felder ein Space dieser Art trägt |

Beispiel:

```json
{
  "id": "stiftung",
  "label": "Stiftung",
  "labelPlural": "Stiftungen",
  "color": "#194294",
  "vocab": ["https://real-life-stack.org/vocab/foundation/v1"]
}
```

### Regeln

1. Die Art **bindet nur**. Sie trägt keine Darstellung, keine Reihenfolge der Felder, keine Pflichtangaben. Darstellung kommt aus dem Feld-Register (Teil 7).
2. Die Felder selbst leben in **`Group.data`**, flach, benannt wie im Vokabular. Was ein Mensch eingibt, steht in `data` (Teil 3, Regel 4).
3. Eine Art **ohne** `vocab` bleibt gültig. Sie trägt dann nur Name und Farbe, genau wie heute. Die Erweiterung ist additiv (Muster 3).
4. Ein **unbekanntes Vokabular** wird übergangen, der Space bleibt bedienbar (Muster 5). Ein Tippfehler in einer Art darf keinem Netzwerk seine Spaces nehmen.
5. Aendert ein Netzwerk die `vocab` einer Art, **verlieren bestehende Spaces nichts**. Felder, die kein aktives Vokabular mehr kennt, bleiben in `data` stehen und werden nicht angezeigt.
6. Wer die Arten eines Netzwerks setzt, setzt damit die Felder seiner Spaces. Das ist Admin-Sache und steht im Bereich **Netzwerk**.

### Woher die Vokabulare kommen

Neue Vokabulare entstehen wie Antons (`docs/spec/schemas/vocab/<name>/v1/`): ein `context.jsonld`, ein `schema.json`, Beispiele unter `examples/valid/`. Die CI validiert sie bereits. Wir brauchen zunächst:

| Vokabular | Für | Felder, erste Fassung |
|---|---|---|
| `foundation/v1` | Stiftungen | `foerderschwerpunkte` (Tags), `foerderrahmen` (`{min, max, waehrung}`), `antragsweg` (Text), `antragsfrist` (Text oder Datum), `zustiftung` (ja/nein), `quelle` (URL) |
| `initiative/v1` | Projekte | `vorhaben` (Text), `beginn` (Datum), `wirkungsraum` (Text), `traeger` (Text) |
| `need/v1` | Bedarfe | `worum` (Text), `umfang` (`{betrag, waehrung}` oder Text), `bis` (Datum), `art` (Sache, Geld, Zeit, Wissen) |

Jedes davon bekommt vor dem Bau einen eigenen Abschnitt hier, nach demselben Raster.

---

### Der Marker einer Art (01.10.2026)

**Frage:** Was folgt auf der Karte daraus, dass ein Eintrag zu einer Art gehört?

Timo: *"Für Stiftungen ein schönes Icon im Pin. Die Projekte hätte ich gern rund … alle Marker sollen Icons haben."* Man erkennt die Art auf einen Blick.

| Art | Form | Symbol | Farbe | Quelle |
|---|---|---|---|---|
| Stiftung (`place` mit Profil) | Stecknadel | `hands` | ihr eigenes Blau `data.color` | Felder der Musterdaten, `data.icon` |
| Projekt (`project`) | `round` | `sprout` | `#EA580C` (Orange aus dem Logo, seit 02.10.2026) | Vorgabe der Art (`marker`) in `type-register.tsx` |
| Mensch | eckig (`square`) | `person` | `#1B5E40` (Tannengrün aus dem Logo, Vorschlag) | kommt |

**Bündeln** (02.10.2026, Timo: *"man sieht die Projekte gar nicht, wenn die unter diesen blauen Punkten verschwinden"*): Eine Art mit `marker.cluster: false` wird nie gebündelt und liegt über den Sammelpunkten. Heute die Projekte; Stiftungen werden weiter gebündelt. Einträge auf demselben Punkt fächern im Kreis auf, sobald sie nicht mehr gebündelt sind (Naht A-Cluster).

Regeln: Die eine Quelle ist das Feld `marker` der Typ-Darstellung (Naht A-Marker, Wunsch an Anton). Was ein Eintrag selbst trägt (`data.color`, `data.icon`), gewinnt. Eine Art ohne Vorgabe fällt auf Antons Regel zurück (Farbe aus Schlagwort oder Space, Symbol aus dem ersten Schlagwort). Der Marker trägt keine Bewertung und keine Rechte.

#### Sammelpunkt mit Ring je Art (freigegeben von Timo am 03.10.2026)

**Frage:** Was folgt daraus, dass man einem Sammelpunkt ansehen soll, was in ihm steckt?

Timo am 02.10.2026, nach dem Vorbild der Utopia Map: *"Clustering … außenrum ein anderer Kreis … drei Farben … Umrandungen"*, und: *"Ja super, das können wir dann machen."*

**Wie es aussieht:** Der Sammelpunkt bleibt ein Kreis mit der Zahl in der Mitte. Um ihn liegt ein Ring, geteilt nach Anteilen: so viel Blau, wie Stiftungen darin sind, so viel Orange wie Projekte, so viel Tannengrün wie Menschen, Grau für alles andere. Ein Punkt nur aus Stiftungen trägt einen ganz blauen Ring, wie heute.

**Woher die Anteile kommen:** aus den Farben der Marker im Sammelpunkt. Antons Karte sammelt sie schon (`colorList`, daraus färbt sie den Punkt nach der häufigsten Farbe). Der Ring liest dieselbe Liste; je Zusammensetzung entsteht ein kleines Ringbild beim ersten Bedarf und bleibt im Speicher der Karte.

**Menschen in Tannengrün:** Die Art `person` bekommt die Vorgabe `#1B5E40` (Tannengrün aus dem Logo) mit eckigem Marker, wie in der Tabelle oben vorgeschlagen.

Regeln:

1. **Keine neue Quelle:** Die Anteile kommen aus den Markerfarben, keine zweite Zählung.
2. **Projekte bleiben ungebündelt** (Regel oben); der Ring zeigt, was gebündelt ist.
3. **Wo es sitzt:** eine Erweiterung der Naht A-Cluster in Antons Kartenadapter (eine Symbolebene über dem Kreis), eingetragen in NAEHTE.md, mit Wunsch an Anton.
4. **Lesbar:** Ring und Zahl bleiben auf hellen und dunklen Karten erkennbar; bei einem einzigen Anteil ist der Ring einfarbig.

## Teil 7: Das Feld-Register

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Datensatz dieses Feld trägt?

Antons Typ-Register beantwortet die Frage für ganze **Item-Typen**. Für einzelne Felder gibt es sie nicht: Ein neues Feld erscheint heute erst, wenn jemand eine Komponente schreibt, die es kennt, und diese Komponente steht dann an genau einer Fläche. Genau so entstehen die Listen, die auseinanderlaufen.

### Zwei Schichten

| Schicht | Paket | hält |
|---|---|---|
| **Feld-Manifest** | `data-interface` | `id` (Vokabular plus Feldname), Datenform, ob mehrfach |
| **Feld-Darstellung** | `toolkit` | `label`, `icon`, Eingabe-Widget, Anzeige, Kurzform |

### Eintrag

| Feld | Schicht | Zweck |
|---|---|---|
| `id` | Manifest | `<vokabular>#<feld>`, zum Beispiel `foundation/v1#foerderrahmen` |
| `shape` | Manifest | `text`, `longtext`, `number`, `money`, `range`, `date`, `bool`, `url`, `tags`, `position`, `ref` |
| `multiple` | Manifest | ob das Feld mehrfach vorkommt |
| `label` | Darstellung | Anzeigename |
| `icon` | Darstellung | Symbol in Zeilen und Karten |
| `input` | Darstellung | Widget im Composer und im Space-Dialog |
| `display` | Darstellung | Anzeige im Detail |
| `short` | Darstellung | Kurzform für Karten und Zeilen |

### Regeln

1. Jede Fläche, die ein Feld eingibt oder anzeigt, holt ihre Bausteine **aus dem Register**. Kein `if (feld === ...)` in einer Fläche.
2. Ein Feld **ohne** Darstellungs-Eintrag fällt auf seine `shape` zurück: ein Text wird als Text gezeigt, eine Zahl als Zahl (Muster 5). Nie leer, nie kaputt.
3. Das Register **trägt keine Pflicht und kein Recht**. Ob ein Feld ausgefüllt sein muss, sagt das JSON-Schema des Vokabulars. Ob jemand es ändern darf, sagt die Autorisierung.
4. Das Register gilt für **Item-Felder und Space-Felder gleichermaßen**. Ein `foerderrahmen` sieht im Stiftungs-Space so aus wie in einem Item, das ihn nennt. Zwei Darstellungen desselben Feldes wären zwei Wahrheiten.
5. Es wird wie die anderen Register zusammengesetzt: **Core, App, Space**, additiv, Konflikt statt Shadowing (Muster 3).
6. `shape` ist eine **geschlossene Liste**. Eine neue Form kommt nur mit einem Abschnitt in dieser Datei dazu. Sonst wird `shape` zu einem zweiten Typsystem neben JSON-Schema.

### Verhältnis zum Typ-Register

Das Typ-Register sagt, **welche Felder** ein Typ mitbringt (über die Vokabular-Bindung) und wie eine ganze Karte aussieht. Das Feld-Register sagt, **wie ein einzelnes Feld** aussieht. Das Typ-Register bleibt die Quelle für Typ-Identität; das Feld-Register führt keine Typen ein.

---

## Teil 8: Erweiterungen

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass es für einen Space eine Erweiterung gibt?

**Berichtigt am 01.10.2026.** Bis dahin hieß dieser Teil „Der Baukasten“, mit einer eigenen Fläche als Modul oben im Menü. Timo: *"Wir haben so etwas gebaut wie ein Baukastenmodul. Das ist vollkommen Quatsch und funktioniert auch nicht."* Wir bauen nichts, wir **wählen aus**. Der Name dafür ist **Erweiterungen** (Timo, 01.10.2026: *"da ja nicht nur Module drin sein werden, sondern auch fertige Komponenten und Themes"*). Das Modul `baukasten` und seine Fläche sind entfernt; die Recherche im Instanz-Repo unter `baukasten/` bleibt als Material liegen.

| Wort | Wofür es bei uns steht |
|---|---|
| **Erweiterung** | was ein Space dazunehmen kann: ein Modul, später eine fertige Komponente (etwa ein ganzes Profil), ein Theme |
| **Marktplatz** | wo Menschen einander Angebot und Bedarf zeigen. Siehe Teil 5, Lücke „Angebot und Bedarf" |

Eine Erweiterung ist Werkzeug. Ein Angebot ist ein Anliegen. Wer beides denselben Namen gibt, verwechselt sie später im Code.

### Arten von Erweiterungen

| Art | Was | Stand |
|---|---|---|
| **Module** | Flächen im Space: Feed, Kalender, Karte, Circeling | gebaut |
| **Komponenten** | fertige Teile, die man ganz nimmt, nicht zusammensetzt: ein Profil, eine Landingpage | erste gebaut: **Project Profile** |
| **Widgets** | kleine, frei zuschaltbare Anzeigen über den Flächen, die sich wenige Daten holen | erstes gebaut: **HUD** des Real Life Game (14.8) |
| **Themes** | das Aussehen eines Space | kommt |

Timo: *"Nicht einzelnes Baukastensystem, sondern wir bauen komplette Profile."*

**Widgets** (Timo, 04.10.2026): *"Der HUD ist praktisch ein Widget. Den kann ich ausblenden und einblenden über das Erweiterungsmenü, als spezieller Reiter Widgets. Das ist das erste Widget, was wir gebaut haben."* Ein Widget steht im Verzeichnis mit `art: "widget"`, die Wahl eines Space liegt in `Group.data.widgets` (Liste von Ids, geschrieben über `patchData`, unbekannte Ids bleiben stehen), gelesen über `widgetAktiv`. Ein Widget trägt keine eigene Funktion: Es zeigt Teile dessen, was ein Modul oder ein Kern rechnet (Teil 8, Modul trägt Funktion, Widgets zeigen sie). Vorgemerkt von Timo: ein Dashboard als Modul, auf dem Bausteine wie Stufe, Erfahrung, Skilltree und Quest-Log stehen.

### Reife: geprüft oder Beta

Jede Erweiterung steht in genau einem von zwei Reitern.

| Reife | Bedeutet |
|---|---|
| **geprüft** | durch das große Testing gegangen und von den Entwicklern freigegeben |
| **Beta** | läuft, ist aber noch nicht freigegeben. Circeling steht hier, bis es durch das Testing ist |

Reife ist **keine Bewertung**. Sie sagt, ob die Freigabe erfolgt ist, nicht, wie gut etwas ist. Keine Sterne, keine Rangliste (Teil 3, Regel 2).

### Die Übersicht

**Frage:** Wo sieht ein Mensch, welche Erweiterungen es gibt, und nimmt eine in seinen Space?

Timo und Anton am 01.10.2026: Die Übersicht ist kein Reiter oben im Menü. Sie öffnet sich aus der Modul-Auswahl eines Space, über einen Knopf, und zeigt alles groß, über den ganzen Bildschirm: *"nicht alle da reinpacken, das wird viel zu eng."* Jede Erweiterung als Karte mit Symbol, Name, Beschreibung und klein dem Erbauer.

**Der Haken:** Antons App-Abschnitte im Space-Dialog (`AppSpaceSection`, `GroupDialog appSections`, rls#551). Unsere App trägt den Abschnitt **Erweiterungen** ein. Er zeigt kurz, was es gibt, und den Knopf zur Übersicht. Geschrieben wird über `patchData({ modules })` nach `Group.data.modules`, Antons vorgesehener Weg. Keine Naht.

### Eintrag

| Feld | Schicht | Zweck |
|---|---|---|
| `id` | Antons Modul-Register | die eine Quelle dafür, **welche** Module es gibt |
| `label`, `icon` | Antons Modul-Register | Name und Symbol, wie überall in der App |
| `beschreibung` | `td-core`, Verzeichnis `erweiterungen.ts` | ein bis zwei Sätze, wofür es da ist |
| `erbauer` | `td-core`, Verzeichnis | wer es gebaut hat, klein gezeigt |
| `reife` | `td-core`, Verzeichnis | `geprueft` oder `beta` |
| `art` | `td-core`, Verzeichnis | `modul`, `komponente`; später `theme` |
| `fuerTyp` | `td-core`, Verzeichnis | bei einer Komponente: der Typ, den sie darstellt |

### Regeln

1. **Welche Module es gibt, sagt allein Antons Register** (`getModules()`). Das Verzeichnis in `td-core` zählt keine Module auf, es **ergänzt** Einträge um Beschreibung, Erbauer und Reife, verschlüsselt über die Modul-Id.
2. **Ein Modul ohne Eintrag im Verzeichnis erscheint trotzdem**, als Beta, ohne Beschreibung und mit „Erbauer unbekannt“. Nie wegfallen, nie leer (Muster 5).
3. **Ein Eintrag im Verzeichnis ohne Modul im Register erscheint nicht.** Er beschreibt etwas, das diese Instanz nicht führt. Ein Test hält beide Richtungen fest.
4. **Ein Space verliert nichts:** Eine Id in `Group.data.modules`, die die Instanz nicht kennt, bleibt beim Schreiben stehen.
5. **Wer darf:** wie Antons Modul-Auswahl, `canEdit` aus dem Abschnitt-Kontext. Wer nicht darf, sieht die Übersicht und kann nichts ändern.
6. **Was die Übersicht nicht trägt:** keine Bewertungen, keine Bezahlung, kein Nachladen von Code zur Laufzeit, keine Rechte. Sie wählt aus, was die Instanz schon mitbringt.
7. **Wunsch an Anton:** `description` und `author` als Felder im Modul-Register. Dann wandern Beschreibung und Erbauer aus unserem Verzeichnis zu ihm, und nur die Reife bleibt bei uns.

### Was ein Modul als Erweiterung ist

Antons Spec lässt das ausdrücklich offen und sagt zugleich, was **nicht** geht: Das Modul-Register wird vor dem ersten Render einmal zusammengesetzt und eingefroren. Ein Space wählt aus dem Katalog, er trägt nichts bei. Eine Übersicht, die zur Laufzeit fremden Code nachlädt, wäre ein Bruch dieser Regel und ein offenes Tor dazu.

Darum zwei Stufen, und die erste kommt ohne fremden Code aus.

#### Was ein Modul-Eintrag ist

**Ein Item, kein Code.** Wer ein Modul anbietet, veröffentlicht ein Item vom Typ `module` in einem Netzwerk. Es trägt:

| Feld in `data` | Zweck |
|---|---|
| `moduleId` | die Id, die in `Group.data.modules` landet |
| `name` | Anzeigename |
| `zweck` | wofür das Modul da ist, in Sätzen |
| `art` | `daten` oder `code` |
| `presents` | welche Felder es darstellt |
| `felder` | bei `art: "daten"`: die Feld-Ids, aus denen es besteht |
| `ansicht` | bei `art: "daten"`: `liste`, `karten`, `karte`, `kalender`, `board` |
| `herkunft` | wer es gebaut hat, als Relation auf einen Space oder ein Profil |
| `bezug` | bei `art: "code"`: wo das Paket liegt |

#### Stufe 1: Datenmodule

Ein Datenmodul besteht aus **Feldern aus dem Feld-Register** und einer der vorhandenen Ansichten. Es braucht keine Zeile fremden Code.

Ablauf:

1. Jemand beschreibt sein Modul als Item und veröffentlicht es.
2. Eine Instanz, die es führen will, nimmt den Eintrag in ihre **App-Schicht** des Modul-Registers. Das geschieht beim Bau der Instanz, nicht zur Laufzeit: Antons Regel 3 bleibt unangetastet.
3. Ein Space dieser Instanz nimmt die `moduleId` in `Group.data.modules`.

Regeln:

1. Ein Datenmodul **führt keine neuen Feldformen ein**. Es setzt zusammen, was das Feld-Register kennt. Wer eine neue Form braucht, erweitert das Feld-Register, und das ist ein eigener Schritt mit einem eigenen Abschnitt.
2. Ein Datenmodul **führt keine Typ-Verzweigung**. Es zeigt, was seine Felder tragen (Muster 4).
3. Eine Instanz, die den Eintrag **nicht** hat, lässt die Id in `Group.data.modules` stehen und zeigt sie nicht (Muster 5). Ein Space verliert sein Modul nicht, weil er gerade in einer anderen App geöffnet wird.

#### Stufe 2: Codemodule

Später und mit eigenen Regeln. Was jetzt schon feststeht:

1. Ein Codemodul kommt als **Paket mit Version**, nie als Quelltext zur Laufzeit.
2. Es wird **signiert**, und die Signatur hängt an einer Identität im Web of Trust. Wer ein Modul in seine Instanz nimmt, sieht, von wem es kommt.
3. Es wird beim **Bau der Instanz** eingebunden. Nachladen zur Laufzeit ist kein Ziel.
4. Bis dahin ist der Weg für ein Codemodul derselbe wie heute: ein Pull Request.


### Was eine Komponente ist

**Frage:** Was folgt daraus, dass ein Space eine Komponente gewählt hat?

Timo am 01.10.2026: *"Ein richtig cooles Projektprofil … mit Kontaktdaten … ein Spendenbereich, der über Open Collective läuft … Und das wird unsere erste Komponente, die wir fertig designen, die du auswählen kannst und die dann integriert werden kann. Und dann bauen wir verschiedene Profilmodelle, auch für Stiftungen."*

Eine Komponente ist **eine fertige Darstellung für einen Typ**. Ein Modul ist eine Fläche im Space; eine Komponente bestimmt, wie ein Eintrag aussieht, wenn man ihn öffnet.

| | |
|---|---|
| **Wo sie steht** | im Verzeichnis `td-core/erweiterungen.ts`, Art `komponente`, mit `fuerTyp` |
| **Wo die Wahl liegt** | `Group.data.komponenten`, eine Liste von Ids, geschrieben über `patchData` |
| **Wie sie andockt** | als eigene Darstellungsschicht im Typ-Register (`registerTypePresentation`, Slot `detail`). Keine Naht |
| **Wann sie greift** | der Space, in dem man gerade ist, hat sie gewählt, **und** der Eintrag trägt ihre Felder |
| **Sonst** | die Darstellung aus Antons Feld-Register, unverändert |

Regeln:

1. **Eine Komponente ersetzt keine Daten.** Sie zeigt, was der Eintrag trägt. Abwählen lässt jede Angabe stehen.
2. **Was fehlt, erscheint nicht.** Ein Abschnitt ohne Angabe fällt weg, kein Strich, kein „unbekannt“ (Teil 9).
3. **Ids, die die Instanz nicht kennt, bleiben** in `Group.data.komponenten` stehen (wie Regel 4 oben).
4. **Nachgeladen**, erst wenn ein Eintrag sie braucht. Wer nie ein Projekt öffnet, lädt sie nie.

#### Project Profile (`projekt-profil`, für `project`)

Die Seite, mit der sich ein Projekt einer Stiftung und Spendenden zeigt. Reihenfolge, wie ein Besucher liest:

| Abschnitt | Frage | Felder in `data` |
|---|---|---|
| **Kopf** | Was ist das? | `bilder` (erstes ist das Titelbild), `kurz`, `tags`, `address`, `zeitraum` |
| **Kennzahlen** | Wie groß ist das? | `kennzahlen [{ wert, was }]`, höchstens vier |
| **Unterstützen** | Wie kann ich helfen? | `spende { ziel, gesammelt, unterstuetzende, opencollective, beispiel, stufen [{ betrag, bewirkt }] }` |
| **Was fehlt** | Warum braucht es das? | `beduerfnis` (eine Lücke, kein Selbstbild) |
| **Worum es geht** | Was passiert da? | `description` |
| **Was sich ändert** | Was bewirkt es? | `wirkung` (Liste) |
| **Wohin das Geld geht** | Wofür genau? | `bedarfe [{ wofuer, betrag }]` |
| **Schritte** | Wo steht es? | `schritte [{ titel, wann, erledigt }]` |
| **Wer dahinter steht** | Mit wem habe ich es zu tun? | `team [{ name, rolle }]` |
| **Kontakt** | An wen wende ich mich? | `kontakt { person, rolle, mail, telefon, website }`, `address` |
| **Bilder** | Wie sieht es aus? | `bilder` ab dem zweiten |

**Zwei Ansichten, ein Guss** (Timo, 01.10.2026: *"ganz neue und unterschiedliche UX, die sich ähnlich anfühlen, jedoch vom Aufbau her verschieden sind"*). In Antons Detail-Leiste steht eine **Karte**: Titelbild, ein Satz, Spendenstand, Knopf, und „Ganzes Profil öffnen“. Die **ganze Ansicht** liegt über dem Bildschirm: großes Titelbild, Kennzahlen, die Geschichte als Bento-Raster, rechts eine mitlaufende Spendenkarte, auf dem Handy eine feste Spendenleiste unten. Vorbild sind Kampagnenseiten, die gerade gut funktionieren: Fortschritt sichtbar, Beträge mit ihrer Wirkung, der Knopf immer in Reichweite.

**Beträge mit Wirkung.** `spende.stufen` nennt Beträge und was jeder bewirkt („150 €: ein Hochbeet aus Lärchenholz“). Die Wahl führt zur Spendenseite bei Open Collective mit dem Betrag (`…/donate?amount=`).

**Spenden über Open Collective.** Der Knopf führt zur Seite des Projekts bei Open Collective, dort läuft das Geld. Den Stand (`gesammelt`, `unterstuetzende`) liest später ein Abruf bei Open Collective; bis dahin steht er im Eintrag. Trägt `spende.beispiel` den Wert `true`, steht sichtbar „Beispielzahlen“ daneben. Ohne `opencollective` steht der Knopf still mit „Spendenseite folgt“.

**Musterprojekt.** `muster: true` zeigt den Hinweis „Musterprojekt“. Das Musterprojekt in den Demodaten trägt Platzhalterbilder (gezeichnet, keine Fotos fremder Menschen) und erfundene Namen, sichtbar als Muster.

#### Stiftungsprofil (`stiftungs-profil`, für `place` mit Förderfeldern) (02.10.2026, von Timo freigegeben)

Timo am 02.10.2026: *"Dann lass uns erstmal die Vorlage für die Stiftungsprofile bauen."* Entschieden am 01.10.2026: „Stiftung“ statt „Ort“, Website und Anschrift mit Quelle, Bild mit Platzhalter, Kontakt und Antrag oben.

**Wer liest es:** ein Projekt, das Geld sucht. Seine Fragen in dieser Reihenfolge: *Passt mein Vorhaben? Wie beantrage ich? Wie viel? Wen spreche ich an?* Darum ein anderer Aufbau als beim Project Profile: kein großes Foto, sondern der Weg zum Antrag ganz oben.

**Die Vorlage wächst mit.** Von 193 recherchierten Stiftungen tragen fast alle nur Name, Anschrift mit Quelle, Website, Förderbereiche und einen Antragsweg als Satz. Das Profil sieht damit schon fertig aus. Übernimmt eine Stiftung ihr Profil und füllt Zweck, Zielgruppen, Fristen, Unterlagen, Summen, Bild, dann erscheinen diese Abschnitte, ohne neue Komponente.

| Abschnitt | Frage | Felder in `data` |
|---|---|---|
| **Kopf** | Wer ist das? | `title`, `bild` (sonst Monogramm in der Hausfarbe), `foerdererart`, `art`, `sitz`, `reichweite` |
| **So kommst du zur Förderung** (oben) | Wie beantrage ich? | `antragsweg`, `fristen`, `unterlagen`, `antragsportal`; Knopf zur Antragsseite, sonst zur Website |
| **Kennzahlen** | Wie viel? | `summeVon`/`summeBis`, `volumenJahr`, `zustiftung` |
| **Wofür sie fördert** | Passt mein Vorhaben? | `foerderbereiche`, `zielgruppen`, `zweck`, `hinweis` („Woran du erkennst, dass du passt“) |
| **Schon gefördert** | Wen hat sie unterstützt? | `bisherGefoerdert` |
| **Kontakt** (oben in der Karte) | Wen spreche ich an? | `website`, `address` mit `anschriftQuelle` („Quelle: Impressum“), `mail`, `ansprache` |
| **Geben** | Kann ich beitragen? | `zustiftung`, `spende`, `treuhand` |
| **Herkunft** | Woher stammen die Angaben? | `quelle`; Hinweis „aus öffentlicher Recherche“ und „Ist das Ihre Stiftung? Profil übernehmen“ |

Regeln wie beim Project Profile: Fehlendes fällt weg, Adressen nur sicher, nichts erfunden, keine Bewertung und keine Passungszahl (Teil 3). `false` ist eine Antwort („Zustiftung: nein“ wird gezeigt).

**Hausfarbe und Kartenfarbe getrennt:** `color` bleibt das Blau der Stiftungen auf der Karte (Timo: Stiftungen blau, Projekte orange). Das Profil nimmt `hausfarbe`, sonst `color`. In der dunklen Ansicht stehen Zahlen in der Vordergrundfarbe.

**„Stiftung“ statt „Ort“:** Das Etikett „Ort“ setzt Antons Typ `place` im Kopf der Detailansicht. Die Komponente zeigt „Stiftung“ groß im eigenen Kopf. Das Etikett selbst ändert sich erst mit einem eigenen Typ `stiftung` (Manifest-Schicht, Umzug der 193 Einträge über den Import-Link); das ist ein eigener Schritt.


#### Stiftungsprofil im Auftritt der Stiftung (freigegeben von Timo am 02.10.2026, Logos mit Hinweis)

**Frage:** Was folgt daraus, dass jede Stiftung in ihrem eigenen Auftritt erscheinen soll?

Timo am 02.10.2026: *"auf die Webseite gucken und das Stiftungsprofil so anpassen, wie die Stiftung wirklich ausgerichtet ist … das stiftungseigene Logo … die Farben vom Logo übernehmen … erstmal schön schreiben, was wir machen … die Hashtags, was wir fördern … den Antrag nicht gleich ganz oben … aus den Stiftungen die Feinheiten rausziehen."*

**Neue Felder in `data`** (alle optional, die Vorlage wächst weiter mit):

| Feld | Was | Woher |
|---|---|---|
| `bild` (gibt es) | das Logo der Stiftung, als Datei auf unserem Server (`/stiftungen/<id>.svg` oder `.png`) | Logo auf der Website |
| `hausfarbe` (gibt es) | die Hauptfarbe des Auftritts | Logo und Website |
| `akzent` | eine zweite Farbe | Logo und Website |
| `kurz` | ein bis zwei Sätze, was die Stiftung tut, in eigenen Worten | Startseite, „Über uns“ |
| `zweck`, `zielgruppen`, `hinweis`, `foerderbereiche` (gibt es) | die Feinheiten, nachgeschärft | Seiten zur Förderung |
| `auftrittQuelle`, `auftrittStand` | woher Logo, Farben und Texte stammen, und wann | Adresse und Datum |

**Neuer Aufbau der ganzen Ansicht**, von oben nach unten:

1. **Kopf** im Verlauf von Hausfarbe zu Akzent, mit dem Logo und dem Satz `kurz`.
2. **Was sie fördert:** Förderbereiche als Schlagworte (#Bildung #Kinder), Zweck, für wen, woran du erkennst, dass du passt.
3. **Kennzahlen** (Summe, Volumen, Reichweite).
4. **Schon gefördert.**
5. **So kommst du zur Förderung** (Antragsweg, Fristen, Unterlagen), weiter unten statt ganz oben. Die schmale Antragskarte rechts mit Summe und Knopf bleibt.
6. **Kontakt** und **Geben.**
7. **Hinweis ganz unten:** *„Angaben aus öffentlichen Quellen (Website der Stiftung, Stand …). Name, Logo und Farben gehören der Stiftung; trustdonation ist nicht mit ihr verbunden. Fehler oder Wunsch nach Entfernung: mail@reallife.network.“* Dazu wie bisher „Profil übernehmen“.

**Farben:** Flächen, Schatten und Hintergrund nehmen die Hausfarbe auf (zart gemischt), kein reines Weiß und kein Einheitsblau mehr. Lesbarkeit geht vor: Text auf Farbe wird auf Kontrast gerechnet (mindestens 4,5 zu 1), sonst dunkel oder hell gesetzt. Auf der Karte bleibt jede Stiftung blau.

**Erfassen:** Ein Werkzeug (`td-tools/stiftungen/auftritt.py`) holt je Website Logo-Kandidaten, Farben aus Logo und Seite und die Texte der wichtigsten Seiten in einen Zwischenspeicher. Daraus schreiben Agenten je Stiftung die Felder: nichts erfinden, eigene Worte statt kopierter Sätze, im Zweifel weglassen. Erst zehn Stiftungen als Probe zum Ansehen, dann alle 190 mit Website.

Regeln:

1. **Logos liegen bei uns,** nicht von fremden Servern geladen (sonst geht die Adresse jedes Besuchers an die Stiftung).
2. **Nichts erfunden:** Was die Website nicht hergibt, bleibt leer.
3. **Herkunft sichtbar:** `auftrittQuelle` und der Hinweis unten.
4. **Entfernen auf Wunsch** innerhalb eines Tages.
5. **Was es nicht trägt:** keine Fotos von der Website, keine Schriften der Stiftung, keine Texte im Wortlaut.

Der Import in echte Spaces zieht die neuen Felder über den Nachtrag nach (wie Anschrift und Förderbereiche).


#### Stiftungsprofil: das große Ganze statt des Antrags (freigegeben von Timo am 02.10.2026, eigene Bildmotive)

**Frage:** Was folgt daraus, dass ein Projekt zuerst verstehen soll, was eine Stiftung wirklich fördert, und nicht gleich zum Antrag geschickt wird?

Timo am 02.10.2026, nach proto-70: *"Das fördernd bringt gar nichts … es wäre blöd, wenn wir direkt auf die Förderung drauf gehen … wirklich in die Förderbereiche näher reingehen … Zahlen hinstellen oder Beispiele für Projekte … auf der kleinen Seite stichpunktartig, was gefördert wird, Förderschwerpunkte, wo die Stiftung herkommt … locker, nicht überladen … auf der großen Seite das große Ganze schön gegliedert, mit Bildern dazwischen."*

**Was wegfällt (Anzeige, die Daten bleiben):** das Etikett „fördernd“, der Abschnitt „So kommst du zur Förderung“, die Antragskarte, der Knopf „Zur Stiftung und zum Antrag“. Website und Kontakt bleiben.

**Neue Felder in `data`** (optional, aus der Website, nichts erfunden):

| Feld | Was |
|---|---|
| `schwerpunkte` | höchstens sechs `{ titel, text }`: was sie in diesem Bereich konkret fördert, ein bis zwei Sätze |
| `beispiele` | höchstens sechs geförderte Projekte `{ titel, text, ort?, jahr? }`, nur mit Namen belegt |
| `zahlen` | höchstens vier `{ wert, was }`, etwa „1964 · gegründet“, „120 · Projekte im Jahr“ |
| `herkunft` | ein bis drei Sätze, wie sie entstanden ist und wer dahinter steht |

**Kleine Karte (Leiste), locker und knapp:** Logo, Name, Sitz; der Satz `kurz`; die Schwerpunkte als Stichpunkte (nur Titel); eine Zeile Herkunft („seit 1964, gegründet von …“); Website und Kontakt; „Ganzes Profil“.

**Ganze Ansicht, das große Ganze:**

1. Kopf: Logo, Name, Satz, Schlagworte (wie proto-70, ohne „fördernd“).
2. Zahlen halb über dem Kopf.
3. **Was sie fördert:** je Schwerpunkt eine Karte mit Bild, Titel und ein, zwei Sätzen.
4. **Beispiele:** geförderte Projekte als Karten.
5. **Woher sie kommt:** Herkunft, daneben Für wen und Woran du erkennst, dass du passt.
6. Rechts mitlaufend: Website, Kontakt, Herkunft der Angaben; unten der Hinweis.

**Bilder:** keine Fotos von fremden Websites. Stattdessen eigene, gezeichnete Bildmotive je Förderbereich (Bildung, Umwelt, Kinder, Kultur, Gesundheit …), eingefärbt in der Hausfarbe der Stiftung. Eigene Fotos kommen, wenn eine Stiftung ihr Profil übernimmt.

**Erfassen:** dieselben Zwischenspeicher, dieselben Regeln, eine zweite Agentenrunde für `schwerpunkte`, `beispiele`, `zahlen`, `herkunft`. Wo der Speicher zu dünn ist, holt das Werkzeug gezielt die Seiten „Über uns“, „Geschichte“, „Projekte“ nach.


#### Profile bearbeiten (freigegeben von Timo am 02.10.2026)

**Frage:** Was folgt daraus, dass ein Projekt oder eine Stiftung ihr Profil selbst in der App füllt?

Timo am 02.10.2026 wählt das als nächsten Schritt. Bisher entsteht ein Profil nur über Daten, den Import oder einen Entwurfs-Link. Für den Pilot mit Stiftungen muss jeder sein Profil selbst pflegen können.

**Wo:** in der ganzen Ansicht beider Profile ein Knopf **„Profil bearbeiten“**. Er erscheint nur, wenn Antons Regel es erlaubt (`useItemPermissions(item).canEdit`: Mitglieder des Space dürfen bearbeiten). Im Bearbeiten-Modus trägt jeder Abschnitt einen Stift; ein Klick öffnet das Formular dieses Abschnitts direkt an seiner Stelle, die Vorschau daneben zeigt sofort, wie es aussieht. **Abschnitt für Abschnitt**, nicht ein langes Formular.

**Die eine Quelle:** die Feldlisten in td-core, `PROJEKT_PROFIL_FELDER` (gibt es schon, mit Frage, Form, Hinweis) und neu `STIFTUNGS_PROFIL_FELDER`. Jede Liste nennt je Feld seine Form; Listen von Objekten (Bedarfe, Schritte, Team, Kennzahlen, Spendenstufen) nennen ihre Teile. Das Formular baut sich aus der Liste, keine Feldliste im Formular selbst.

| Form | Eingabe |
|---|---|
| `text`, `longtext` | Zeile, Absatz |
| `tags` | Schlagworte mit Enter |
| `list` | Einträge hinzufügen, umsortieren, entfernen; bei Objekten je Eintrag die Teile |
| `objekt` | die Teile untereinander (Kontakt, Spende) |
| `ort` | Anschrift, Knopf „Auf der Karte suchen“ (OpenStreetMap) |
| `zeitraum` | von, bis |
| `geld` | Betrag in Euro |
| `zahl` | Anzahl ab null (Menschen, die schon geben) |
| `janein` | ja, nein, keine Angabe |

**Speichern:** je Abschnitt, mit `updateItem` und **den ganzen Daten** (alle Connectoren ersetzen `data`; Kimi-Befund vom 02.10.2026). Vorher geht die Änderung durch dieselbe Schleuse wie beim Anzeigen; was verworfen würde (unsichere Adresse, falsche Form), steht am Feld, bevor gespeichert wird.

Regeln:

1. **Eine Feldliste je Profil**, aus der Formular, Begleitung (MCP) und Prüfung lesen.
2. **Nichts geht verloren:** Felder, die das Formular nicht kennt, bleiben beim Speichern stehen.
3. **Wer darf,** entscheidet Antons Regel, nicht wir. Ohne Recht kein Knopf.
4. **Herkunft bleibt sichtbar:** Eine recherchierte Stiftung behält `quelle`, bis sie ihr Profil übernimmt (eigener Schritt).
5. **Was es nicht trägt:** kein Hochladen von Bildern (Bilder als Adressen, bis Antons Stack Dateien trägt), kein Verlauf, keine Freigabe durch Dritte.

Gebaut am 02.10.2026 (proto-69): Feldlisten und `abschnittSpeichern` in `td-core/src/profil-felder.ts`, Editor in `td-ui/src/profil-bearbeiten.tsx`, Bindung in `type-register.tsx`. Werkstattbuch: `KOMPONENTEN.md` Abschnitt 4c.


---

#### Profil übernehmen (freigegeben von Timo am 03.10.2026)

**Frage:** Was folgt daraus, dass eine Stiftung ihr recherchiertes Profil selbst in die Hand nehmen soll?

Bisher führt „Profil übernehmen“ zu einer Mail an mail@reallife.network. Für den Pilot mit Stiftungen braucht es den Weg in der App.

**Ablauf:**

1. Ein angemeldeter Mensch, Mitglied des Space, öffnet eine recherchierte Stiftung und wählt **„Das ist meine Stiftung“**. Ohne Anmeldung oder Mitgliedschaft erklärt der Dialog, wie er dahin kommt (Login, Beitritt).
2. Er nennt Namen, Rolle in der Stiftung und eine Mail-Adresse der Stiftung. Das wird eine **Übernahme-Anfrage** am Eintrag (`data.uebernahme`), sichtbar für alle Mitglieder.
3. Wer den Space verwaltet (`isAdmin`), sieht im Profil **„Übernahme angefragt von …“** mit **Bestätigen** und **Ablehnen**. Geprüft wird außerhalb der App: ein Anruf oder eine Mail an die Adresse aus dem Impressum der Stiftung, das Profil zeigt sie dafür mit Quelle an.
4. **Bestätigt:** `quelle` wird „Gepflegt von der Stiftung“, dazu `gepflegtVon` (Kennung des Menschen) und `gepflegtSeit`. Der Hinweis „aus öffentlicher Recherche“ und der Herkunfts-Hinweis unten weichen einem „Gepflegt von der Stiftung seit …“. „Profil bearbeiten“ zeigt sich für die Pflegenden und die Verwaltenden.
5. **Abgelehnt:** Die Anfrage verschwindet, der Eintrag bleibt Recherche.

| Feld in `data` | Was |
|---|---|
| `uebernahme` | `{ von, name, rolle, mail, wann, stand: "angefragt" }` |
| `quelle` | nach Bestätigung „Gepflegt von der Stiftung“ |
| `gepflegtVon`, `gepflegtSeit` | wer pflegt, seit wann |

Regeln:

1. **Ein Mensch bestätigt, keine Maschine:** Die Prüfung macht, wer den Space verwaltet. Später kann eine Bestätigung im Web of Trust (Attestation, mit Anton) sie tragen.
2. **Offen sichtbar:** Anfrage und Pflegende stehen am Eintrag, für alle Mitglieder lesbar.
3. **Ein Import überschreibt nie:** Eine übernommene Stiftung bleibt, wie sie sie pflegt (das gilt schon über `quelle`).
4. **Rechte bleiben Antons Regel:** Die Oberfläche zeigt das Bearbeiten den Pflegenden und Verwaltenden; geschrieben wird mit Antons Rechten.
5. **Wer verwaltet, entscheidet Antons Regel** (`resolveAdminView` im Toolkit): Trägt ein Mitglied `isAdmin`, gilt das; kennt der Connector keine Angabe (lokal, Muster), verwaltet das erste Mitglied. Nachgebildet in `verwaltetSpace` (td-core), ohne Naht.

**Gebaut am 03.10.2026:** Kern `packages/td-core/src/uebernahme.ts` (anfragen, bestätigen, ablehnen, je mit den ganzen Daten; `darfStiftungBearbeiten`, `verwaltetSpace`), Darstellung in `stiftungs-profil.tsx` (`Uebernahme`, ohne Anbindung bleibt der Weg per Mail), Bindung `StiftungMitUebernahme` in `apps/reference/src/type-register.tsx`. Tests: `td-core/tests/uebernahme.test.ts`, `apps/reference/src/uebernahme.test.tsx`.
5. **Was es nicht trägt:** keine Mail aus der App, keine Ausweisprüfung, keine Gebühr.

#### Modul Open Collective, überall einbindbar (freigegeben von Timo am 03.10.2026)

**Frage:** Was folgt daraus, dass Spenden über Open Collective überall dort erscheinen sollen, wo sie gebraucht werden?

Timo am 03.10.2026: *"Ich möchte das Open Collective ja in die Profile einbinden, wenn es gebraucht wird. Und deswegen als eigenständiges Modul. Brauche ich es in einem Projekt, brauche ich es in einer Person oder … integriert in ein Netzwerk … wie so ein Spendenwidget … auf der Netzwerkseite. … wenn wir Module bauen, muss es in alle Seiten offen sein und integrierbar sein."*

**Was es ist:** ein eigenständiger Baustein. Er steht für sich und wird in jede Seite eingebunden, die eine Open-Collective-Seite trägt. Keine Seite muss ihn kennen, um ihn zu tragen.

**Die eine Angabe:** die Adresse der Seite bei Open Collective, am jeweiligen Träger: `spende.opencollective` am Projekt (gibt es schon), `opencollective` an einer Person, an einem Space oder Netzwerk (`Group.data.opencollective`).

**Drei Größen aus einem Guss:**

| Größe | Wo | Was |
|---|---|---|
| **Knapp** | in einer Profilkarte, etwa der Spendenkarte des Project Profile | gesammelt, Unterstützende, Balken zum Ziel, Knopf „Unterstützen“ |
| **Widget** | auf einer Netzwerk- oder Landingpage, in einer Seitenspalte | Kopf mit Logo, die Zahlen, Beträge zur Wahl, Knopf |
| **Ganz** | als eigene Ansicht über den Bildschirm, aus Knapp oder Widget geöffnet | dazu „Wohin das Geld geht“ (bezahlte Ausgaben) und „Woher es kommt“ (Eingänge) |

**Woher die Zahlen kommen:** über unseren Dienst `trustdonation.org/oc/<name>` (neben der Begleitung unter `/mcp`), zehn Minuten Zwischenspeicher. Keine Adresse eines Besuchers geht an Open Collective.

**Was zuerst gebaut wird:** der Baustein mit allen drei Größen und der Dienst; eingebunden zuerst im **Project Profile** (Spendenkarte live, „Ganz“ zum Öffnen). Die Einbindung in Personen, Space-Profil, Netzwerkseite und Landingpage folgt je als eigener kleiner Schritt; in den Erweiterungen steht der Baustein als Modul.

Regeln:

1. **Nur, was Open Collective öffentlich zeigt.** Kein Schlüssel, kein Konto, nichts darüber hinaus. Bei den Eingängen nur Betrag und Datum, keine Namen (Timo, 03.10.2026).
2. **Lesen, nie schreiben:** Spenden und Ausgaben geschehen bei Open Collective.
3. **Ohne Seite oder bei Fehler:** Der Träger zeigt, was er selbst trägt (Beispielzahlen gekennzeichnet), ohne Fehlermeldung.
4. **Eine Quelle:** Der Kern in `td-core` liest die Antwort; jede Größe zeigt sie, keine rechnet selbst.
5. **Offen für alle Seiten:** eigener Einstieg `@trustdonation/ui/opencollective`, Eingabe nur die Adresse und optional ein Ziel.

##### Nächster Träger: Space und Netzwerk (freigegeben von Timo am 03.10.2026)

**Frage:** Wo trägt ein Space oder ein Netzwerk seine Spenden, ohne Antons Code zu öffnen?

1. **Abschnitt „Spenden“ im Space-Dialog** (eigener App-Abschnitt wie „Erweiterungen“, `spaceSections`): Wer verwaltet, trägt die Adresse bei Open Collective ein und optional ein Ziel in Euro. Gespeichert in `Group.data.opencollective` und `Group.data.spendenziel` über Antons `patchData`. Darunter die Vorschau als Widget.
2. **Knopf „Unterstützen“ in der Kopfzeile** des Space (`navbarEnd`, wie der Profil-Knopf), nur wenn der Space eine Adresse trägt. Er öffnet das Widget mit Zahlen und Beträgen, von dort „Ganz“.
3. **Gilt für jeden Space**, Netzwerk wie Gruppe; ein Netzwerk zeigt so sein Spendenwidget.

**Gebaut am 03.10.2026:** `spaceSpenden` und `spaceSpendenAenderung` (td-core), `OcEinstellungen` und `OcWidgetDialog` (td-ui), Bindung `apps/reference/src/views/spenden-abschnitt.tsx` (`SPENDEN_ABSCHNITT`, `SpendenKnopf`). Tests: `td-core/tests/opencollective.test.ts`, `apps/reference/src/spenden-abschnitt.test.tsx`.

**Nicht in diesem Schritt:** Person (das Profil eines Menschen ist bei Anton kein Item und trägt keine eigenen Felder; Wunsch an Anton), Landingpage (eigenes Skript für die statische Seite, eigener Schritt).

##### Live mitschneiden: Kling, es ist Geld reingekommen (vorgemerkt, Timo am 03.10.2026: später, nach proto-74)

Timo am 03.10.2026: *"Und vielleicht sogar noch als Widget auf dem Handy. Dass du siehst, oh, guck mal, klingen, schon wieder Kohle reingekommen. Dass du live mitschneiden kannst, was dein Projekt so gerade bekommt."*

**Stufe 1, in der App (klein, ohne neue Rechte):** Solange ein Widget offen ist, fragt es jede Minute nach (der Dienst hält eine Minute statt zehn für offene Widgets). Kommt ein neuer Eingang, zählt die Summe sichtbar hoch und eine leise Zeile erscheint: „Gerade eingegangen: 25 €“. Ein Ton nur, wenn der Mensch ihn einschaltet. Gilt in jeder Größe und an jedem Träger.

**Stufe 2, aufs Handy (größer):** Die App wird installierbar (Web-App-Manifest, Service Worker). Wer ein Projekt oder einen Space pflegt, schaltet „Bei neuer Spende melden“ ein. Der Dienst merkt sich je Anmeldung nur die Push-Adresse des Geräts und den Namen der Seite bei Open Collective, schaut alle fünf Minuten nach und schickt bei einem neuen Eingang eine Meldung: „25 € für Grünes Klassenzimmer“. Abmelden löscht den Eintrag. Ein echtes Startbildschirm-Widget erlaubt der Browser nicht; die Meldung und die installierte App mit Zähler kommen dem am nächsten.

Regeln: keine Namen von Gebenden (wie überall), nur Betrag und Seite; die Push-Adressen bleiben auf unserem Server und gehen nirgends hin.


### Was die Erweiterungen nicht sind

Kein Laden, keine Bezahlung, keine Bewertungen, keine Rangliste. Wer etwas sucht, sieht, was es tut, wer es gebaut hat und ob es freigegeben ist.

Und sie sind **kein Marktplatz**: Dort zeigen Menschen einander, was sie brauchen und was sie geben können. Das ist ein Anliegen, kein Werkzeug, und es bekommt eine eigene Definition.

---

## Teil 9: Profile

**Frage:** Wo stehen die Angaben eines Menschen, und wo die einer Stiftung?

[Spec 12](spec/12-profile.md) beantwortet die erste Hälfte und bleibt unverändert gültig: Das Profil eines Menschen ist ein `person`-Item in seinem persönlichen Space, und in jeden Gruppen-Space, für den er es freigibt, geht ein Spiegel.

Die zweite Hälfte fehlt. Unsere Antwort:

**Das Profil einer Stiftung, eines Projekts oder eines Netzwerks ist der Space selbst.** Seine Angaben stehen in `Group.data`, nach den Vokabularen seiner Art (Teil 6). Ein zweites Profil-Item daneben wäre eine zweite Wahrheit.

Regeln:

1. Ein Mensch hat ein Profil-**Item**. Eine Einrichtung hat einen **Space**. Beide werden von demselben Feld-Register dargestellt (Teil 7, Regel 4), damit sie sich gleich anfühlen.
2. Wer den Space verwaltet, verwaltet sein Profil. Es gibt keine getrennte Rechteebene dafür.
3. Ein Space-Profil ist **so öffentlich wie der Space**. Antons Freigabe-Mechanik aus Spec 12 gilt für Menschen; ein Space regelt das über seine Sichtbarkeit.
4. Was eine Einrichtung über **sich** sagt, steht im Space. Was **andere** über sie sagen, sind Bestaetigungen ([Spec 05](spec/05-confirmations-and-trust.md)) und Relationen ([Spec 08](spec/08-relation-records.md)). Die beiden werden nie vermischt.

Daraus folgt der Satz, der auf der Landingpage steht: Ein Eintrag, den wir recherchiert haben, gehört der Einrichtung, sobald sie ihn übernimmt.

### Der Weg vom Eintrag zum Space

Ein recherchierter Eintrag ist **noch kein Space**. Er ist ein `place`-Item mit Position, Namen und dem, was öffentlich bekannt ist.

| | Eintrag | Space |
|---|---|---|
| Form | `place`-Item auf der Karte | Group mit `kind: "stiftung"` |
| Wer pflegt ihn | wir, aus öffentlicher Recherche | die Einrichtung selbst |
| Was er trägt | Name, Sitz, Schwerpunkte, Quelle | dazu Mitglieder, Module, Profil, eigene Inhalte |
| Wieviele | hunderte | so viele, wie übernommen haben |

**Warum nicht gleich Spaces:** Ein Space ist ein Arbeitsraum. 234 davon wären im Umschalter unbenutzbar, und keiner hätte ein Mitglied. Ein Punkt auf der Karte braucht keinen Arbeitsraum, er braucht einen Ort und einen Namen.

**Der Uebergang** ist der Moment, auf den das ganze Vorhaben zielt: Eine Stiftung sieht ihren Eintrag, erkennt sich wieder und übernimmt ihn. Aus dem Item wird ein Space, sie wird sein Admin, und ab da sagt sie selbst, was sie fördert. Der Eintrag verschwindet dann als Item und lebt als Space weiter.

---

### 9.1 Das Real Life Profil: das Profil eines Menschen, mit Sichtbarkeit je Angabe (freigegeben von Timo am 03.10.2026)

**Name:** „Real Life Profil“ (Timo, 03.10.2026: *"Es wird wahrscheinlich ganz viele Profile für Menschen geben. Deswegen müssen wir da einen Namen verpassen."*). Eine Komponente im Verzeichnis (`real-life-profil`, Typ `person`), wählbar je Space wie Project Profile und Stiftungsprofil. Im Space erscheint ein Mensch, wie er für Kontakte freigegeben ist (Öffentlich und Kontakte), nie mit „Nur ich“. Dasselbe Bild öffnet oben rechts „Profil“.

Timo am 03.10.2026: *"Ein Profil, ähnlich wie die anderen Profile auch, nur für einen Menschen, für mich. Wenn ich oben rechts auf mein Account klicke, steht da Profil, und da steht bisher nur der Schlüssel. Bei meinem Profil ist es sehr, sehr wichtig, was ich wirklich freigeben will. Was will ich von mir eintragen, und was soll die Öffentlichkeit sehen, wenn sie auf mein Profil klicken?"*

**Was man sieht:** Oben rechts → „Profil“ öffnet das eigene Profil im selben Aufbau wie Project Profile und Stiftungsprofil: Kopf mit Bild, Name und einem Satz; darunter Über mich, Was ich kann, Was ich anbiete, Was ich suche, Wo ich wirke, Kontakt und Links. Bearbeiten je Abschnitt wie bei den anderen Profilen. Ein Umschalter „So sehen mich andere“ zeigt die Seite, wie die Öffentlichkeit sie sieht.

**Sichtbarkeit je Angabe:** Neben jeder Angabe ein Auge mit drei Stufen:

| Stufe | Wer es sieht | Wie es heute technisch läuft |
|---|---|---|
| Öffentlich | alle, auch ohne Anmeldung | über Antons Profil-Server (signiert); heute trägt er nur Name, Über mich, Bild |
| Kontakte und meine Spaces | wer mit mir verbunden ist | im Profil-Eintrag nach Spec 12; das Teilen mit anderen baut Anton noch, bis dahin sieht es nur der Mensch selbst |
| Nur ich | niemand außer mir | im Profil-Eintrag in meinem persönlichen Space |

Die Oberfläche sagt bei jeder Angabe ehrlich, wer sie **heute** sieht. Vorgabe für neue Angaben: „Nur ich“. Telefon und Anschrift nie öffentlich.

**Wo es liegt:** ein `person`-Eintrag nach Antons Spec 12 (`id = DID`, persönlicher Space), alle Angaben plus `data.sichtbar` (Stufe je Feld). Name, Über mich und Bild gehen zusätzlich über Antons `updateMyProfile`, wenn sie öffentlich sind, damit Kopfzeile, Kontakte und Profil-Server stimmen. Eine Feldliste `PERSON_PROFIL_FELDER` in td-core für Formular, Prüfung und MCP.

**Mit der KI bauen:** Der MCP-Server bekommt die vierte Art `person` (Vorgabe, Prüfen, Link); im KI-Modul erzählt man von sich, am Ende öffnet „Vorschau ansehen und speichern“ das eigene Profil. Die KI schlägt für jede Angabe eine Stufe vor, der Mensch entscheidet.

**Wünsche an Anton:** Spec 12 Regel 12 (der Eintrag ist die Quelle), das Teilen des Profils mit Kontakten und Spaces, und `setFieldVisibility` in Spec 12 festlegen. Anwendungsfall: dieses Profil.

**Gebaut am 03.10.2026:** Kern `td-core/src/person-profil.ts` (`PERSON_PROFIL_FELDER`, `sichtbarkeit`, `sichtbarkeitSetzen`, `werSiehtHeute`, `personProfil`, `oeffentlichesProfil`, `MUSTER_PERSON`), Seite `@trustdonation/ui/person-profil`, Bindung `apps/reference/src/views/mein-profil.tsx` (`ersterStand` übernimmt, was heute schon öffentlich ist), MCP-Art `person` (Vorgabe, Prüfen, Link mit vorgeschlagenen Stufen), Entwurfs-Dialog speichert als eigenes Profil.

**Nicht in diesem Schritt:** Bestätigungen anderer (Attestations), Profil in der Beispielwelt (der Local-Connector hat kein Profil; dort zeigt die Seite ein Musterprofil zum Ansehen).

---

### 9.2 Blind Date: ein Profil für die spontane reale Begegnung, getragen vom Web of Trust (freigegeben von Timo am 04.10.2026)

Timo am 04.10.2026: *"Eine Dating-Profil-Variante, die da heißt Blind Date. Hängt zusammen mit dem Web of Trust, weil es funktioniert auch nur, wenn Menschen sich im Web of Trust vertrauen, um sich dann spontan an irgendwelchen Orten der Realität zu begegnen und sich dafür einzuladen. Ein Profil, um ein bisschen was von sich zu erzählen. Natürlich kann man das auch mit AI ausfüllen, aber wo man Bilder von sich preisgibt und so ein bisschen was erzählt, so dass es verschiedene Möglichkeiten gibt, dass man schon mal so ein bisschen Gefühl dafür bekommt, wer das ist."* Und: *"Komponente ist im Real Life. Sie baut auf das Web of Trust auf, weil es wichtig ist, dass man dieses Trust-Protokoll am Laufen hat, damit das ganze Netzwerk funktioniert. Wir können das auch schön anlegen als Netzwerk. Ich werde dazu noch mal ein Logo machen."*

**Was es ist:** Eine dritte Profil-Komponente für Typ `person`, neben Real Life Profil (9.1) und den Space-Profilen (9). Sie zeigt einen Menschen so, dass ein anderer Mensch im Vertrauensnetz ein Gefühl für ihn bekommt und ihn für eine spontane reale Begegnung einladen kann. Sie steht und fällt mit dem Web of Trust: Ohne Vertrauenspfad kein Einladen.

**Wie das Vertrauen trägt:** Der Knopf „Einladen" erscheint nur, wenn der Betrachter und die Person im Web of Trust über eine Kette von Bestätigungen verbunden sind (Spec 05). Kein Pfad, kein Knopf. Dasselbe Profil sichtbar, aber keine Einladung möglich. Das ist der Unterschied zu Tinder: Vertrauen zuerst, Begegnung danach.

**Als Netzwerk:** Timo legt dafür ein eigenes Netzwerk an (Teil 4.1), mit eigener Domain und eigenem Logo. Spaces in diesem Netzwerk wählen die Komponente `blind-date` in ihren Erweiterungen. Die Komponente läuft aber auch in jedem anderen Space, der sie wählt. Netzwerk-Zugehörigkeit ist Darstellung, keine Bedingung (Teil 4.1, Regel 1).

### Eintrag

Verzeichnis in `td-core/src/erweiterungen.ts`:

| Feld | Wert |
|---|---|
| `id` | `blind-date` |
| `art` | `komponente` |
| `fuerTyp` | `person` |
| `name` | `Blind Date` |
| `erbauer` | `Timo Martin und Eli · trustdonation` |
| `reife` | `beta` |
| `beschreibung` | Ein Profil für die spontane reale Begegnung. Zeigt genug, dass ein Mensch im Vertrauensnetz einlädt, und zurückhaltend genug, dass die Begegnung die Antworten gibt. |

Feld-Register in `td-core/src/blind-date-profil.ts` (`BLIND_DATE_FELDER`), warm und knapp:

| Feld | Form | Zweck | Vorgabe Stufe |
|---|---|---|---|
| `rufname` | Text, kurz | wie man gerufen wird (nicht voller Name) | Kontakte |
| `bilder` | Liste von Bildern mit Reihenfolge | Gesicht und Alltag | Kontakte |
| `jahrzehnt` | eine der Spannen `20er`, `30er`, `40er`, `50er`, `60er`, `70er+` | grobe Alterseinordnung ohne genaues Datum | Kontakte |
| `einSatz` | Text, 140 Zeichen | ein Satz, der mich trägt | öffentlich |
| `wasMichBewegt` | Text, mehrzeilig | was mich gerade innerlich bewegt | Kontakte |
| `wasIchGerneTeile` | Liste von Vorschlägen | Spaziergang, Essen, Konzert, Werkstatt, Stille, Tanz … Freitext erlaubt | öffentlich |
| `klingt` | Lied, Buch oder Bild als Link oder Datei | ein Zeichen, das zu mir passt | Kontakte |
| `woIchGeradeBin` | Region, grob | Kassel, Nordhessen, Berlin-Mitte, nicht Adresse | Kontakte |
| `wasIchSuche` | Text, mehrzeilig | freier Text, keine Haken, keine Kategorien | Kontakte |

Technisch liegt ein Blind-Date-Profil als weiterer `person`-Eintrag nach Spec 12 (`id = DID`, persönlicher Space), die Angaben in `data`, Sichtbarkeit je Feld in `data.sichtbar`. Es teilt die Sichtbarkeits-Mechanik aus 9.1, trägt aber eine eigene Feldliste.

**Einladung (offen seit 04.10.2026):** Timos Idee ersetzt sie voraussichtlich: Wer eine Quest in die Welt setzt, wählt aus, wen er mitnimmt (siehe `memory/project_blind_date_quests.md`, ausgearbeitet mit der Quest aus Teil 14). Bis dahin wird hier nichts gebaut. Der ursprüngliche Entwurf: Ein Einladungseintrag als Typ `event` (Antons Vokabular), mit `relations[]` auf einladender und eingeladener Person, `data.art: "blind-date-einladung"`, `data.ort`, `data.zeit`, `data.nachricht` (ein Satz). Dadurch nutzen wir Antons Kalender- und Spiegel-Mechanik, ohne einen neuen Typ einzuführen. Der Empfänger entscheidet: annehmen, verschieben, höflich ablehnen. Alle drei Entscheidungen sind sichtbar für beide, für niemand sonst.

### Regeln

1. **Eine Quelle** für die Felder: `BLIND_DATE_FELDER` in `td-core`. Formular, Prüfung, MCP-Vorgabe lesen daraus.
2. **Zwei Schichten:** `td-core` trägt Felder, Sichtbarkeits-Logik, Prüfung und die Vertrauensprüfung (`darfEinladen(betrachter, person)`); `td-ui` trägt die Darstellung `@trustdonation/ui/blind-date` mit Seite, Voll-Ansicht und Einlade-Dialog.
3. **Vertrauen zuerst, Einladung danach.** Der Einlade-Knopf erscheint nur, wenn `darfEinladen` wahr ist. Die Funktion fragt den WoT nach einem Pfad bis zu einer Tiefe von drei Bestätigungen; ohne Pfad bleibt der Knopf aus. Die Grenze ist eine Zahl in der Instanz-Konfiguration (Spec 11), kein Code.
4. **Keine Bewertungen, keine Rangliste, keine Match-Prozente** (Teil 3, Regel 5). Vorschläge kommen über Teil 10 (Matching) und tragen Gründe, nie Zahlen.
5. **Keine Swipe-Mechanik, keine Streaks, keine Push-Jagd** (Teil 14, Regel 5). Blind Date ist Einladung, nicht Konsum.
6. **Keine Pflicht zum Namen oder zum Geburtsdatum.** Rufname und Jahrzehnt reichen. Die Begegnung bringt den Rest.
7. **Bilder nie Vorgabe öffentlich.** Ein Mensch stellt bewusst eins öffentlich, oder er lässt es bei Kontakten.
8. **Unbekanntes bleibt erhalten:** Eine ältere App, die `klingt` oder `wasIchGerneTeile` nicht kennt, lässt die Felder stehen und zeigt sie nicht (Muster 5).
9. **Was die Komponente nicht trägt:** keine Rangliste, keine Likes, keine Sterne, keine Match-Zahl, keine Swipes, keinen Einlade-Knopf ohne WoT-Pfad, keine Pflicht-Angaben, keine Rechteebene (es gelten die des Space), keine automatischen Nachrichten (ein Mensch schreibt den Satz).

### Wie die KI hilft

Eine neue Art im MCP-Server (`td-mcp`): `blind-date`, mit Werkzeugen `blind_date_profil_vorgabe`, `_pruefen`, `_link`. Ein Mensch erzählt im Companion von sich (Sprache oder Text), die KI schlägt für jedes Feld einen Entwurf vor, der Mensch bestätigt, verwirft oder berichtigt. Die KI vergibt keine Sichtbarkeit; die liegt immer beim Menschen. Vorgabe für neue Angaben: `Kontakte`.

### Als Netzwerk anlegen

Timo legt in trustdonation einen neuen Space als Netzwerk an, mit `isNetwork: true`, einer Art `blind-date-mitglied`, einer Domain (Vorschlag: `blinddate.wir.ooo` oder `blinddate.reallife.network`, Timo entscheidet) und einem Logo (Timo baut es). Die Komponente `blind-date` wird in diesem Netzwerk vorgewählt; andere Netzwerke können sie dazunehmen.

### Nähte in Antons Code

**Vermutlich eine neue:** Antons WoT-Haken für „gibt es einen Vertrauenspfad von A nach B, Tiefe N" muss geprüft werden. Besteht er, ist es keine Naht. Fehlt er, trägt `/td-naht` die Naht ein und formuliert den Wunsch an Anton. Alles andere baut auf bestehenden Haken: `useItemPermissions`, `updateMyProfile`, `createItem`.

### Nicht in diesem Schritt

- Treffen im Vorbeigehen (Standortfreigabe in Echtzeit, Umkreis-Hinweis). Kommt später als eigene Erweiterung.
- Gruppen-Blind-Dates (drei oder mehr).
- Bestätigung nach dem Treffen („Wir haben uns getroffen"). Baut auf Attestations auf, siehe 9.1 Nachtrag.
- Nachrichten-Faden zwischen zwei Menschen vor der Einladung. Die Einladung ist die erste Berührung.

**Freigegeben:** Timo, 2026-10-04

#### 9.2.1 Das eigene Blind-Date-Profil anlegen und bearbeiten (freigegeben von Timo am 04.10.2026)

Timo am 04.10.2026: Formular bauen, damit er im echten Netzwerk Blind Date sein eigenes Profil anlegt.

**Wo es liegt (berichtigt):** Ein `person`-Eintrag **im Space des Netzwerks Blind Date**, angelegt von dem Menschen selbst. Der persönliche Space reicht heute nicht: Antons Teilen eines Profils mit Kontakten und Spaces fehlt noch (9.1), dort sähe es niemand. Im Space sieht es jedes Mitglied, Ende zu Ende verschlüsselt wie alles im Space.

**Sichtbarkeit (berichtigt):** Im Space gibt es eine ehrliche Stufe: **alle im Netzwerk**. „Nur ich“ passt in einen geteilten Eintrag nicht; was niemand sehen soll, trägt man nicht ein. „Öffentlich“ wird möglich, sobald der Leseweg aus Teil 12 steht. `data.sichtbar` bleibt in den Daten für später, die Oberfläche sagt bei jeder Angabe: „Sehen alle im Netzwerk Blind Date“.

**Anlegen:** In einem Space, der die Komponente `blind-date` führt, steht oben der Knopf **„Mein Blind Date“**. Hat der Mensch dort noch kein Profil, legt der Knopf eines an (Rufname aus seinem Namen) und öffnet es zum Bearbeiten. Hat er eines, öffnet er es. Eins je Mensch und Space: gesucht wird nach `createdBy` und `data.rufname`.

**Bearbeiten:** Wie beim Real Life Profil, je Abschnitt ein Stift, Formular an Ort und Stelle, aus `BLIND_DATE_FELDER`. Den Knopf zeigt die App nur dem, der das Profil angelegt hat. Das ist Oberfläche, keine Grenze: Nach Antons Regel dürfen Mitglieder Inhalte anderer ändern; im Web of Trust macht eine fremde Änderung die Signatur ungültig. **Wunsch an Anton:** ein Profil als Aussage von jemandem schützen wie Kommentare (Spec 08, `isAuthoredItemType`).

**Ort:** „Wo ich gerade bin“ als Region, dazu ein Punkt auf der Karte über „Auf der Karte suchen“ (neues Feld `position`, Form `ort`). Der Punkt liegt auf der Mitte der Region, nie auf einer Anschrift.

**Bilder:** Hochladen vom Handy oder Rechner, verkleinert auf 800 px als WebP, höchstens vier, im Eintrag gespeichert. Adressen (https) gehen weiter.

**Was es nicht trägt:** keine Pflichtangaben außer dem Rufnamen, keine Anschrift, keine Telefonnummer, kein Geburtsdatum, keine Fotos anderer Menschen ohne deren Zustimmung (Hinweis am Feld).

**Freigegeben:** Timo, 2026-10-04

---

### 9.3 Ein Mensch, ein Profil, viele Gesichter (freigegeben von Timo am 04.10.2026)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Mensch in vielen Netzwerken und Spielen ist und jedes eine eigene Profil-Komponente zeigt?

Timo am 04.10.2026: *"Je nachdem, was für ein Netzwerk man drin ist, werden die Profile angezeigt und können da auch bearbeitet werden. Vielleicht kann man sie mit so einem Reiter weiter switchen. Wenn man in ganz vielen Games drin ist, hat man ganz viele unterschiedliche Profile. Und das muss dann schon zu der Person gespeichert werden. Und dann entscheidet man, was man nach außen hin weitergibt, je nach Netzwerk."*

**Was Antons Spec dazu sagt** ([Spec 12](spec/12-profile.md)): Eine Person hat **ein** Profil, das `person`-Item mit der DID als `id`, im persönlichen Space (Regel 1, 12). In jeden Space, für den sie es freigibt, geht ein signierter Spiegel; Spiegel sind nur lesbar, Bearbeiten öffnet immer das Home (Regel 10). Freigabe gilt je Space für das ganze Profil (Regel 4, 6, 14). Verschiedene Profile je Space („Personas“) sind ausdrücklich ein Nicht-Ziel, verschoben auf die RLTP-Umstellung. Und: Bis 09 gebaut ist, darf kein Code Profil-Spiegel erzeugen. Anton baut den Spiegel gerade (reine Hälfte in `wot-connector/src/mirror`, `MirrorCapable` in data-interface, Verdrahtung folgt).

**Unsere Antwort, im Rahmen der Spec:** Die vielen Profile sind **Gesichter des einen Profils**.

1. **Eine Quelle.** Alle Angaben eines Menschen stehen in seinem einen `person`-Item im persönlichen Space. Jede Profil-Komponente (Real Life Profil, Blind Date, später Macher und jedes Spiel) liest nur ihre eigene Feldliste aus diesem Item (Muster 4, Feld-Präsenz). Ihre Feld-Ids überschneiden sich nie; ein Test hält das fest.
2. **Reiter.** Oben rechts öffnet „Profil“ alle Gesichter als Reiter: das Real Life Profil immer, dazu jedes Gesicht, dessen Komponente in einem meiner Spaces gewählt ist. Bearbeiten geht in jedem Reiter und schreibt das eine Item.
3. **Im Netzwerk** zeigt die Komponente das Gesicht aus dem Spiegel; „Bearbeiten“ führt zum Reiter im eigenen Profil (Spec 12, Regel 10).
4. **Was nach außen geht.** Je Netzwerk entscheidet der Mensch, ob sein Profil dort erscheint (Antons Freigabe: annehmen, teilen, zurücknehmen). Je Angabe entscheidet er über die Stufen aus 9.1. **Je Netzwerk andere Angaben** sind Personas und damit Antons RLTP-Umstellung: **Wunsch an Anton** mit dem Anwendungsfall Blind Date (im Blind-Date-Netzwerk Bilder und „wonach mir ist“, im Macher-Netzwerk nur Werkstatt und Fähigkeiten).

**Übergang, bis Antons Spiegel verdrahtet ist:**

- Wir bauen **keinen eigenen Spiegel** (Spec 12, Status).
- **Jetzt baubar:** die Reiter in „Profil“ (Punkt 2) und das Real Life Profil im Home wie heute. Blind Date bleibt bis dahin, wie 9.2.1 es festlegt, ein eigener Eintrag im Netzwerk (ein gewöhnliches Item ohne `data.did`, Regel 3); der Reiter „Blind Date“ in „Profil“ zeigt und bearbeitet diesen Eintrag.
- **Sobald der Spiegel steht:** Die Blind-Date-Angaben wandern in das Home-Item (einmalig, mit Rückfrage), der Eintrag im Netzwerk wird entfernt, das Netzwerk zeigt den Spiegel. 9.2.1 („wo es liegt“) wird dann berichtigt.

**Was es nicht trägt:** keine zweite Quelle für dieselbe Angabe, keinen eigenen Spiegel, keine Personas vor Antons RLTP, keine Angaben, die ein Netzwerk über einen Menschen schreibt (das sind Bestätigungen, Spec 05).

**Freigegeben:** Timo, 2026-10-04

---

## Teil 10: Matching

**Frage:** Wie entsteht ein Vorschlag, und woran erkennt ein Mensch, ob er taugt?

Das Fachliche steht in [trustdonation/docs/05-matching.md](https://github.com/lichtungooo/trustdonation/blob/main/docs/05-matching.md). Hier steht die Form.

**Ein Vorschlag ist ein Item vom Typ `match`.** Er trägt zwei Relationen auf die beiden Seiten und eine Liste von **Gründen**.

| Feld | Zweck |
|---|---|
| `relations[]` mit `predicate: "matchSide"` | die beiden Seiten, je ein Space oder Item |
| `data.gruende[]` | warum dieser Vorschlag entstand |
| `data.erzeugtAm` | wann |
| `data.erzeugtVon` | welche Regel oder welcher Mensch |

Ein Grund ist selbst eine kleine Form:

```json
{ "feld": "foundation/v1#foerderschwerpunkte",
  "links": ["bildung", "jugend"],
  "rechts": ["jugend"],
  "art": "ueberschneidung" }
```

Regeln:

1. **Keine Zahl, kein Rang.** Ein Vorschlag hat Gründe oder er entsteht nicht. Eine Prozentzahl wäre eine Bewertung, und die gibt es hier nicht (Teil 3, Regel 5).
2. Ein Grund nennt immer das **Feld**, auf dem er beruht, und was auf beiden Seiten steht. Ein Mensch muss ihn nachprüfen können, ohne uns zu fragen.
3. Die Arten von Gründen sind eine **geschlossene Liste**: `ueberschneidung` (gemeinsame Werte), `naehe` (Ort), `rahmen` (Betrag passt in eine Spanne), `zeit` (Frist passt zum Vorhaben), `mensch` (jemand kennt beide Seiten).
4. Ein Vorschlag ist **eine Vermutung, keine Zusage**. Er wird angezeigt, bis eine Seite ihn annimmt oder verwirft. Angenommen wird er zu einer Relation zwischen den beiden Seiten; verworfen verschwindet er und kommt aus demselben Grund nicht wieder.
5. Wer keine Vorschläge will, bekommt keine. Die Mechanik ist ein Angebot, kein Zustand.

---

## Teil 11: Wie wir arbeiten

1. **Eine Sache kommt zuerst hierher.** Ein Abschnitt mit: welche Frage, wo die eine Quelle, welche Schicht hält was, was bei Unbekanntem passiert.
2. **Dann ein Test für die Regel**, die eine Liste betrifft.
3. **Dann der Bau.**
4. **Dann der Eintrag im Stand** (`memory/stand_trustdonation.md`) mit dem, was unterwegs schiefging.
5. Was Anton betrifft, geht als Pull Request an ihn, mit dem Anwendungsfall zuerst. Was nur uns betrifft, bleibt hier.

**Wo was liegt:**

| Was | Wo |
|---|---|
| Antons Vertrag | `docs/spec/` in `real-life-org/real-life-stack` |
| Unsere Definition | diese Datei, Branch `trustdonation` in `lichtungooo/real-life-stack` |
| Unser Konzept, fachlich | `docs/` in `lichtungooo/trustdonation` |
| Der laufende Prototyp | `trustdonation.org/app`, Image `trustdonation-app:proto-N` |
| Der Stand der Arbeit | `memory/stand_trustdonation.md` |

---

## Teil 12: Wer ohne Anmeldung sehen darf

Timo am 17.09.2026: *"Du kannst keine Daten öffentlich sehen. Wenn du auf die Karte klickst oder wenn du App anschauen klickst, dann müssten erst die Daten angezeigt werden und dann kann ich mich anmelden, damit ich da im Web of Trust interagieren kann."*

Er beschreibt die Reihenfolge, die jede Stiftung erwartet: **erst sehen, dann entscheiden.** Wer eine Anmeldung vor die Karte stellt, verliert den Besucher, bevor er verstanden hat, worum es geht.

### Was der Stack heute kennt

Der Stack kennt **keinen Leser ohne Identität**. Das ist kein Versehen, sondern eine Festlegung. Spec 09, Invariante 9:

> Die Bridge ist Mitglied beider Spaces und verschlüsselt für den Ziel-Space neu; Relay und Nicht-Mitglieder sehen weiterhin nur Ciphertext.

Ein Space ist Ende zu Ende verschlüsselt. Wer den Schlüssel nicht hat, sieht Rauschen. Das gilt für das Relay selbst, und darin liegt der Wert: Der Träger der Daten kann sie nicht lesen.

In `docs/concepts/access-control.md` steht "Jeder (öffentlich)" als Wunsch, ohne Code dahinter. Vier Stufen stehen dort, und die dritte ist die, die den Weg öffnet: **"Jeder mit link/secret/einladung"**.

### Die drei Wege, nach Kosten geordnet

**Weg 1: Die Beispielwelt.** Steht. `trustdonation.org/app` zeigt ohne Anmeldung 234 Stiftungen auf der Karte, aus dem local-Connector.

Es ist eine Kopie, kein Fenster. Was jemand im Web of Trust ändert, erscheint dort nie. Für den Pitch reicht es, und es hat den Vorteil, dass niemand versehentlich echte Daten sieht.

**Weg 2: Ein Space, dessen Schlüssel öffentlich ist.** Der kurze Weg zu echten Daten, und er bleibt innerhalb der Grenze.

Die Verschlüsselung bleibt, wie sie ist. Der Schlüssel des Space steht in der Adresse, wie bei einem geteilten Dokument. Der Besucher bekommt beim Öffnen eine wegwerfbare Identität und tritt als Leser bei. Den Code dafür gibt es schon: `authenticate("generate")` im wot-connector legt eine Identität ohne Passwort und ohne Speichern an.

Was der Besucher sieht, ist echt und lebt. Meldet er sich danach an, steht er mit seiner eigenen Identität da, und die Wegwerf-Identität verschwindet mit dem Tab.

Was daran zu klären bleibt:

| Frage | Warum sie zählt |
|---|---|
| Darf ein Leser schreiben? | Ein Space ohne Rollen macht jeden Besucher zum Autor |
| Was zeigt das Relay über Besucher? | Jede Wegwerf-Identität ist eine Verbindung mehr |
| Wie kommt der Schlüssel in die Adresse, ohne im Verlauf zu landen? | Ein Link im Browserverlauf ist ein Schlüssel im Browserverlauf |

Die erste Frage ist die harte: **Der Stack kennt keinen Leser-Rang.** Wer in einem Space ist, kann schreiben.

**Weg 3: Ein Veröffentlichungs-Dienst.** Die echte Öffentlichkeit, und Antons Baustelle.

Ein Brücken-Client liefert Mirror-Snapshots als offene Daten aus, so wie `profiles.web-of-trust.de` es für Profile tut. Ein Mirror ist bereits signiert statt verschlüsselt und bereits read-only, und er entsteht nur durch eine bewusste Freigabe. Die E2EE-Grenze bleibt darum unberührt: Veröffentlicht wird, was jemand veröffentlichen wollte.

Das trägt weiter als Weg 2: lesbar ohne jeden Client, von Suchmaschinen auffindbar, als Link teilbar. Eine Stiftung, die ihren Eintrag jemandem schicken will, braucht genau das.

### Was wir festlegen

1. **Weg 1 bleibt die Startseite.** `trustdonation.org/app` zeigt Beispieldaten und sagt es auch. Eine Stiftung soll die Karte sehen, bevor sie irgendetwas entscheidet.
2. **Weg 2 bauen wir, sobald der Leser-Rang steht.** Ohne ihn öffnet ein öffentlicher Schlüssel den Space für jeden Schreiber, und dann bleibt von den Daten nichts übrig.
3. **Weg 3 formulieren wir als Anwendungsfall für Anton**, nicht als Code. Er gehört in den Stack, und er berührt die Spec.
4. **Kein eigener Leseweg an Antons Verschlüsselung vorbei.** Die Grenze zum Protokoll gilt weiter (siehe `ARCHITEKTUR.md`). Wer hier abkürzt, baut eine zweite Wahrheit über die Sichtbarkeit, und die verliert gegen seine.

### Die Reihenfolge, die Timo beschreibt

Was unabhängig von allen drei Wegen gilt und heute schon gebaut werden kann:

**Anmelden gehört ans Ende, nicht an den Anfang.** Wer die Karte öffnet, sieht die Karte. Der Knopf zum Anmelden steht dort, wo er gebraucht wird: an der Stelle, an der jemand etwas beitragen will.

### 12.1 Konto zuerst (freigegeben von Timo am 04.10.2026)

**Frage:** In welcher Welt landet jemand, der `/app/` öffnet?

Timo am 04.10.2026: *"Immer wieder diese Marker Map und die Löwenherz-Stiftung. Das habe ich schon ein paar Mal gelöscht. Es kommt immer wieder rein. Der soll sich doch mit dem Web of Trust abgleichen."* Ein Link in die Beispielwelt hatte die gemerkte Wahl auf die Demo gesetzt; jedes Neuladen landete wieder dort, und am Handy war der Hinweis „Beispieldaten“ ausgeblendet.

1. **Die eine Quelle:** `connectorWahl` und `wahlMerken` in `apps/reference/src/connector-wahl.ts`. Reihenfolge: die Adresse (`?connector=`, Spec 11), dann das gemerkte Konto, dann die Vorgabe der Instanz.
2. **Gemerkt wird nur ein Konto.** Die Beispielwelten (`BEISPIELWELTEN`: `local`, `mock`) sind ein Besuch und überschreiben nie, was der Browser sich gemerkt hat. Ein alter gemerkter Stand `local` zählt nicht.
3. **Wer zum ersten Mal kommt, sieht die Beispielwelt** (Teil 12, Weg 1). Wer sich einmal angemeldet hat, landet in seinem Konto.
4. **Die Beispielwelt sagt, was sie ist,** auf jeder Größe: oben der Hinweis „Beispieldaten“ (am Handy ohne „Mein Konto“), dazu einmal je Besuch eine Karte: erfundene Beispiele, nur in diesem Browser, setzt sich bei jedem Update zurück, mit „Zu meinem Konto“.
5. **Was die Regel nicht trägt:** keinen Abgleich der Beispielwelt mit dem Web of Trust, keine Sperre für Löschen in der Beispielwelt, keine dritte Welt.

---

## Teil 13: Der Companion

**Frage:** Wie bekommt ein Mensch im Space eine Begleitung, die seine Sachen kennt, ohne dass die Instanz eine Rechnung dafür aufmacht?

Der Companion ist das erste Modul einer Familie. Er hängt eine AI an den Menschen im Space und stellt ihr Werkzeuge in die Hand. Vorlage ist das Modul in `lichtungooo/rln`, `src/modules/companion/` (1622 Zeilen); hier entsteht es neu im Sprachgebrauch des Stacks.

### 13.1 Was ihn vom Vorbild unterscheidet

| | RLN-Vorbild | Hier |
|---|---|---|
| Daten | Wissensfeld des Spaces | `useItems()` aus dem Toolkit |
| Einbringung | HumHub-Modul | Registerschicht `trustdonation`, Fläche in `td-ui` |
| Schlüssel | `localStorage` je Space | ebenso, **und ausdrücklich befristet**, siehe 13.4 |

### 13.2 Der Registereintrag

Eine Zeile in der vorhandenen Schicht `trustdonation` in `apps/reference/src/module-register.tsx`. Die Naht dort steht schon im Register (`NAEHTE.md`, Zeile 124) und ist als Erweiterungspunkt gedacht.

| Feld | Wert | Grund |
|---|---|---|
| `id` | `companion` | ASCII, zugleich URL-Segment |
| `label` | Begleitung | Anzeigename |
| `icon` | `Sparkles` | |
| `enabledByDefault` | `false` | Ein neuer Space bekommt ihn nicht ungefragt |
| `maxWidth` | `max-w-3xl` | Ein Gespräch liest sich schmal besser |
| `presents` | **leer** | Der Companion stellt **kein** Item-Feld dar |

`presents` leer zu lassen ist eine Aussage, keine Auslassung: Der Companion ist keine Sicht auf Items. Er liest sie, er zeigt sie nicht. Wer ihn in die Feld-Präsenz hängt, macht ihn zur Karte für ein Feld, das es nicht gibt.

### 13.3 Was er liest, und was nicht

Er liest über `useItems()` die Items des aktiven Space. Er verzweigt **nie** über `type` (Muster 4): Ein Werkzeug fragt nach Feldern, nicht nach Art.

**Lesend im ersten Schritt.** Kein Werkzeug schreibt. Der Grund steht in Teil 11 und in der Erfahrung des 18.09.2026: Ein Agent, der keinen Weg hat, denkt sich einen aus. Ein schreibendes Werkzeug bekommt erst dann einen Platz, wenn die Freigabe etwas verlangt, das der Agent nicht hat.

### 13.4 ⚠ Woher das Modell kommt, ist offen

Heute ruft das Vorbild `api.anthropic.com` unmittelbar aus dem Browser, mit dem Schlüssel des Nutzers im `localStorage`. Das trägt für einen Prototypen und **nicht für eine Instanz**:

1. Ein Schlüssel im `localStorage` ist ein Schlüssel in fremder Hand. Jedes Skript auf der Seite liest ihn.
2. Jeder Nutzer bräuchte einen eigenen Schlüssel und eine eigene Rechnung.
3. Timos Bedingung vom 18.09.2026 gilt für alles, was wir betreiben: *"Es soll gar nichts Geld kosten. Keine API."*

**Darum steht die Fläche zuerst ohne Modell.** Sie zeigt, was der Companion weiß und welche Werkzeuge er hat, und sie sagt offen, dass die Anbindung fehlt. Das ist ehrlicher als ein Eingabefeld für einen Schlüssel, den niemand dort ablegen sollte.

Drei Wege stehen offen, und die Wahl gehört Timo und Anton:

| Weg | Was er kostet | Was er verlangt |
|---|---|---|
| Schlüssel je Nutzer im Browser | nichts für die Instanz | jeder Nutzer einen eigenen Schlüssel; der Schlüssel liegt unsicher |
| Ein Dienst der Instanz | je Aufruf | ein Schlüssel der Instanz, eine Grenze je Nutzer |
| MCP-Server je Space | nichts, wenn der Nutzer seinen eigenen Agenten mitbringt | einen Weg, einen MCP-Server im Space zu nennen |

Der dritte ist der, der zum Rest passt: Der Werkzeug-Vertrag steht schon als Register, und ein Space, der einen MCP-Server nennen kann, bringt jede App ihre Werkzeuge selbst mit. Dasselbe Muster wie `presents` bei den Modulen.

### 13.6 Profil-Entwürfe über den eigenen Agenten (01.10.2026)

**Frage:** Was folgt daraus, dass ein Mensch seinen eigenen Agenten ein Projektprofil entwerfen lässt?

Timo am 01.10.2026: *"Profile selber zu generieren ist echt Profiarbeit … derjenige, der das Projekt präsentiert, gibt Text und Bilder ein und kann dann sein Profil erstellen … das wäre doch sinnvoll, jetzt mal zu testen, ob das funktioniert, so einen Begleiter aufzubauen."* Gewählt: gleich der MCP-Server (Stufe 2).

Das ist der erste Schritt des dritten Wegs aus 13.4. Der Mensch bringt seinen Agenten mit: Claude, Kimi oder ein offenes Modell, jeder MCP-fähige Client. Die Instanz zahlt nichts, und kein Schlüssel liegt im Browser.

**Der Agent entwirft, der Mensch speichert.** Ein fremder Agent kann nicht mit der Identität des Menschen im Web of Trust unterschreiben. Er legt also nichts im Space ab. Er liefert einen **Link**, der den geprüften Entwurf trägt. Der Mensch öffnet ihn in der App, sieht die Vorschau, wählt den Space und speichert selbst. Damit bleibt Regel 13.3 stehen: Kein Werkzeug schreibt.

**Der Entwurf reist im Fragment des Links** (`…#projekt-entwurf=<base64url>`). Der Teil nach `#` geht nie an einen Server, auch nicht an unseren. Es gibt keinen Zwischenspeicher, der Daten hält, kein Konto und keine Frist.

#### Die Werkzeuge

| Werkzeug | Was es tut | Schreibt |
|---|---|---|
| `projekt_profil_vorgabe` | gibt die Felder mit Frage und Form, die Regeln (Bedürfnis als Lücke, nichts erfinden, Beispielzahlen kennzeichnen) und das Musterprojekt als Beispiel | nein |
| `projekt_profil_pruefen` | nimmt einen Entwurf und sagt, welche Abschnitte erscheinen, was fehlt und was verworfen wird (unsichere Adressen, falsche Formen) | nein |
| `projekt_profil_link` | prüft, ergänzt auf Wunsch die Koordinaten zur Anschrift und gibt den Link zur App | nein |

#### Die eine Quelle

| Was | Wo |
|---|---|
| welche Felder ein Projektprofil hat, mit Frage und Form | `PROJEKT_PROFIL_FELDER` in `td-core/src/projekt-entwurf.ts` |
| was davon sicher und gültig ist | `projektProfil()` (dieselbe Schleuse wie beim Anzeigen) |
| Prüfbericht, Kodieren und Lesen des Entwurfs | `projektEntwurfPruefen`, `entwurfKodieren`, `entwurfLesen` in `td-core/src/projekt-entwurf.ts` |
| der MCP-Server | `packages/td-mcp`, ruft nur td-core; keine eigene Feldliste |
| die Vorschau und das Speichern | `apps/reference`, über `createItem(…, { group })`, den Weg des Stacks |

#### Regeln

1. **Eine Feldliste.** Vorgabe, Prüfung und Test leiten sich aus `PROJEKT_PROFIL_FELDER` ab. Ein Test hält fest, dass `projektProfil` jedes Feld der Liste liest.
2. **Der Entwurf geht durch dieselbe Schleuse** wie jeder andere Eintrag. Was dort wegfällt, fällt auch hier weg, und der Prüfbericht nennt es.
3. **Unbekannte Felder** im Entwurf bleiben erhalten und werden als „unbekannt, bleibt liegen“ gemeldet. Sie erscheinen nicht.
4. **Nichts wird gespeichert ohne den Menschen.** Die App zeigt die Vorschau und den Ziel-Space; erst ein Klick legt an.
5. **Größe:** Ein Entwurf über 48 KB wird abgelehnt (Bilder als Adressen, nicht eingebettet).
6. **Was die Werkzeuge nicht tragen:** kein Schreiben in einen Space, keine Schlüssel, keine Bewertung des Projekts, kein Hochladen von Bildern.

### 13.7 Ein MCP-Server je Netzwerk (02.10.2026, von Timo freigegeben)

**Frage:** Was folgt daraus, dass ein Netzwerk einen eigenen MCP-Server für alle seine Mitglieder anbietet?

Timo am 02.10.2026: *"Die Idee ist, dass wir den Begleitungs-MCP-Server pro Netzwerk bauen. trustdonation gibt zum Beispiel ein MCP raus, den dürfen alle benutzen, und die dürfen alle damit ihre Profile bauen."*

Heute (13.6) installiert jeder `td-mcp` bei sich. Künftig bietet ein Netzwerk denselben Server unter seiner eigenen Adresse an, etwa **`https://trustdonation.org/mcp`**. Wer ihn nutzen will, trägt nur diese Adresse in seinen Agenten ein: als eigener Connector in claude.ai oder Claude Desktop, mit `claude mcp add --transport http` in Claude Code, als `url` in Kimis `mcp.json`. Nichts zu installieren.

| | |
|---|---|
| **Adresse** | `https://<domain des netzwerks>/mcp`, Transport Streamable HTTP, über Traefik am vorhandenen Zertifikat |
| **Werkzeuge** | dieselben drei wie in 13.6, keins schreibt |
| **Je Netzwerk** | App-Adresse für den Link (`TD_APP_URL`), Name des Netzwerks in Ablauf und Beschreibungen; später die Vorgabe aus den Daten des Netzwerks |
| **Zustand** | keiner: jede Anfrage steht für sich (zustandslos), kein Speicher, keine Konten |
| **Ortssuche** | über OpenStreetMap, höchstens eine Anfrage je Sekunde für alle (deren Regel), mit Zwischenspeicher je Anschrift |
| **Schutz** | Begrenzung je Absender (Traefik), Entwürfe bis 48 KB, kein Mitschreiben der Inhalte, nur Zählung der Aufrufe |

Regeln:

1. **Ein Server, viele Netzwerke.** Der Code bleibt `packages/td-mcp`; ein Netzwerk unterscheidet sich nur in seiner Einstellung. Keine zweite Feldliste.
2. **Der Server hält nichts.** Er speichert keinen Entwurf und keine Anfrage. Der Entwurf lebt weiter nur im Link.
3. **Der Mensch speichert,** wie in 13.6, mit seiner eigenen Identität.
4. **Was er nicht trägt:** Anmeldung, Schlüssel, Bezahlung, Schreibrechte in einen Space.

### 13.8 Profile aus dem Gespräch (Stufe 1 freigegeben von Timo am 03.10.2026)

Timo am 03.10.2026: *"Ich kann den einfach vollquatschen und kann sagen, hey, bau das mal so, wir sind der und der Verein, so und so, das, dies, das, und bau das mal ein Profil auf, bitte. … der muss halt auf die Skill-Vorlagen zurückgreifen können."*

**Frage:** Was folgt daraus, dass ein Mensch frei erzählt, per Text oder Sprache, und daraus ein fertiges Profil wird?

**Stufe 1, über den eigenen Agenten (heute baubar):** Der Mensch spricht mit seinem Agenten (Claude oder Kimi, am Handy mit Spracheingabe) und verbindet ihn mit `https://trustdonation.org/mcp`. Der MCP-Server gibt die Vorlagen für **alle drei Profilarten**:

| Werkzeug | Was |
|---|---|
| `profil_art_klaeren` | aus dem Erzählten: Projekt, Stiftung oder Einrichtung (Space)? Mit Rückfrage, wenn unklar |
| `projekt_profil_*` | gibt es schon: Vorgabe, Prüfung, Link |
| `stiftung_profil_vorgabe`, `_pruefen`, `_link` | Feldliste `STIFTUNGS_PROFIL_FELDER`, Regeln, Musterstiftung |
| `einrichtung_profil_vorgabe`, `_pruefen`, `_link` | das Profil einer Einrichtung in `Group.data` (Teil 9), Fragen aus einer Feldliste, die dem Bauplan entspricht |

Der Agent fragt nach, was fehlt (gefragt, nicht erfunden), prüft den Entwurf und gibt einen Link. In der App öffnet der Link Vorschau und Prüfbericht; der Mensch wählt den Space und **speichert selbst**: Projekt und Stiftung als Eintrag, das Einrichtungsprofil in die Daten des Space (nur, wer ihn verwaltet).

**Stufe 2, das Gespräch im Begleiter selbst (später, eigene Entscheidung):** Eingabefeld und Sprachnachricht im Begleiter, Sprache über unsere Mitschrift (eigener Zugang für einzelne Nachrichten), das Modell auf eigenem Server oder über ein Abo. Das hängt an 13.4 (woher das Modell kommt).

Regeln: Der Agent entwirft, der Mensch speichert (13.6 bleibt). Eine Feldliste je Art ist die eine Quelle für Formular, Prüfung und Vorgabe. Der Skill td-profil wird aus diesen Feldlisten nachgezogen, damit Agent und App dasselbe meinen.

**Stufe 1 gebaut am 03.10.2026:** Kern `td-core/src/profil-entwurf.ts` (`EINRICHTUNGS_PROFIL_FELDER`, `PROFIL_ART_REGELN`, Prüfung je Art über `feldHinweise` und `bereinigt` wie beim Bearbeiten, Fragment `<art>-entwurf=`), zehn Werkzeuge in `td-mcp` (`profil_art_klaeren`, je Art Vorgabe, Prüfen, Link), Dialog `@trustdonation/ui/projekt-entwurf` für alle drei Arten, Bindung `projekt-entwurf-host.tsx` (Einrichtung nur für Verwaltende, geprüft mit `verwaltetSpace`). Skill td-profil aus den Feldlisten nachgezogen.

### 13.9 Reinsprechen wie im Chat (freigegeben von Timo am 03.10.2026)

Timo am 03.10.2026: *"Das Sprachmodell ist gar nicht so wichtig. Wichtig ist, dass ich wirklich rein sprechen kann, wie im normalen Chat. Dann wird meine Sprache verschlüsselt, transkribiert, und dann gibt die KI die MCP-Antwort."*

**Der Weg:**

1. Im Begleiter steht ein Chat: Eingabefeld, Verlauf, ein Mikrofon-Knopf.
2. Gedrückt halten oder antippen, sprechen. Die Sprache geht verschlüsselt (wss, TLS) an **unsere Mitschrift** auf dem eigenen Server (Nemotron, deutsch, live). Nichts wird gespeichert; der Text erscheint, während man spricht, und lässt sich vor dem Senden korrigieren.
3. Gesendet antwortet eine KI, die die Werkzeuge unseres MCP-Servers nutzt (13.8): Art klären, nachfragen, prüfen, am Ende der Link mit Vorschau. Der Mensch speichert selbst.

**Was dafür gebaut wird:** ein Zugang zur Mitschrift für einzelne Nachrichten (heute nur mit Konferenz-Token), der Chat im Begleiter, die Verbindung der KI zu `trustdonation.org/mcp`.

**Wie in Circeling, ohne neuen Dienst** (Timo: *"Vielleicht nutzen wir genau das Modell, genau mit der Konfiguration"*): dasselbe Sprachmodell (NVIDIA Nemotron, transcribe.cpp, CPU), dieselbe Mitschrift (seit 04.10.2026 unter der Domain der App, `wss://trustdonation.org/kreis/mitschrift`), derselbe Token-Dienst. Der Begleiter holt ein Raum-Token für einen eigenen, privaten Raum (`begleiter-<zufall>`), betritt keinen Raum und schickt seine Sprache mit dem Aufnahme-Code aus `kreis-ui` (`mitschrift-aufnahme.ts`). Am Server ändert sich nichts.

**Zum Testen:** Der Text erscheint im Chat und lässt sich korrigieren; ein Knopf gibt ihn an den eigenen Agenten weiter (kopieren, am Handy teilen), der über `trustdonation.org/mcp` das Profil baut.

**Später, Timos Wahl:** eine KI, die direkt im Begleiter antwortet (13.4).

**Gebaut am 03.10.2026:** `@trustdonation/ui/begleiter` (`BegleiterGespraech`, `auftragFuerAgent`), Platz `gespraech` in `CompanionFlaeche`, Bindung `apps/reference/src/views/diktat.ts` (`useDiktat`: Token für `begleiter-<zufall>` vom Token-Dienst, `MitschriftAufnahme` aus `@kreis/ui`, beides erst beim ersten Druck aufs Mikrofon geladen). Tests: `apps/reference/src/begleiter-gespraech.test.tsx`.
### 13.10 Das KI-Modul: ein Chat, der arbeitet (freigegeben von Timo am 03.10.2026, Claude Code)

Timo am 03.10.2026: *"So ähnlich aufgebaut wie GPT, nicht so mit so viel Schnickschnack, ganz normal in der Mitte ein Chat-Fenster, wo man reinsprechen kann, und dann arbeitet es. Man sieht, wie es arbeitet, und nachher steht das fertige ausgefüllte Profil. Es soll richtig das Gefühl vermitteln, als wenn eine AI integriert ist. Als Modul, wo man in den Einstellungen sein eigenes MCP eingeben kann."*

**Was man sieht:**

1. Ein eigener Reiter „KI“ im Space (ein Modul im Register, Beta). In der Mitte der Chat, unten das Eingabefeld mit Mikrofon (die Mitschrift aus 13.9).
2. Man erzählt. Die KI antwortet im Verlauf, fragt nach, was fehlt, und zeigt dabei als schmale Zeilen, was sie tut: „Kläre die Art des Profils“, „Prüfe den Entwurf: zwei Felder fehlen“. Antworten laufen Wort für Wort ein.
3. Ist der Entwurf fertig, steht im Chat eine Karte mit der Vorschau des Profils und dem Knopf „Speichern“ (derselbe Dialog wie 13.6/13.8). Der Mensch speichert, nie die KI.

**Einstellungen des Moduls** (im Space-Dialog unter „Mehr“, wer den Space verwaltet): die Adresse des MCP-Servers, mit dem die KI arbeitet. Vorgabe: der Server des Netzwerks (`trustdonation.org/mcp`); ein Space trägt seinen eigenen (`Group.data.ki.mcp`).

**Wie es arbeitet, wie in VS Code** (Timo: *"Ich möchte, dass es den MCP nutzt. Ähnlich wie in VS Code. Da arbeite ich ja auch nicht mit dem API-Modell, sondern mit einem MCP."*): Auf unserem Server läuft ein Agent wie Claude Code oder Kimi Code, angemeldet mit einem Abo, ohne API-Schlüssel. Er bekommt den MCP-Server aus den Einstellungen des Space und arbeitet mit dessen Werkzeugen. Der Browser spricht mit unserem Agent-Dienst (`trustdonation.org/ki`), der den Agenten startet, seine Arbeitsschritte und Antworten in den Chat streamt und nichts speichert. Kein Schlüssel im Browser (13.4).

**Grenze des Abos:** Ein Abo gilt für einen Menschen. Zum Testen mit Timo und dem Team trägt es; für viele fremde Menschen braucht es später einen eigenen Zugang beim Anbieter. Der Dienst bleibt austauschbar.

Regeln: Die KI entwirft, der Mensch speichert. Nur Werkzeuge des eingestellten MCP-Servers. Grenze je Gespräch (Länge, Zahl der Schritte), damit niemand den Dienst ausreizt.

**Gebaut am 03.10.2026:** Kern `td-core/src/ki.ts` (Ereignisse, Datenstrom, Entwurf erkennen, erlaubte MCP-Adresse, Verlauf kürzen), Dienst `packages/td-ki` (Claude Agent SDK: keine eigenen Werkzeuge, nur `mcp__profil__*`, keine Einstellungen von der Platte, keine Sitzung; Zugangswort, höchstens zwei Gespräche, vier Minuten), Chat `@trustdonation/ui/ki`, Modul `ki` (Beta, `frame: bare`), Einstellung „KI“ im Space-Dialog (MCP-Server je Space, Zugangswort je Browser), Deploy `deploy/ki/`. Lokal mit echtem Claude Code geprüft: vier Schritte, Profil in rund 20 Sekunden.

### 13.11 Die KI als Widget, das jedes Modul mitnimmt

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Space das KI-Widget führt, und was daraus, dass ein Modul der KI Werkzeuge anbietet?

Timo am 05.10.2026: *"Wenn der MCP-Server sowas hätte wie so ein Widget, dass man den mitnehmen kann in verschiedene Module … stell dir vor, das Widget wäre im Profil mit drin. Kann ich aufrufen und sage, so jetzt bauen wir mal dieses Profil … gar nicht so extern steht, sondern als Widget überall mit eingebunden werden kann. Könnte man ja hier mal ausprobieren."* Ausprobiert wird es an der Musik-Werkstatt.

Heute kennt die KI nur die Werkzeuge eines öffentlichen MCP-Servers, und der Agent ruft sie vom Server aus. Die Musik-Werkstatt läuft auf dem Rechner des Menschen (127.0.0.1); der Server erreicht sie nie, und das soll so bleiben. Darum führt **der Browser** die Werkzeuge eines Moduls aus: Der Agent sagt, welches Werkzeug er braucht, der Browser ruft es auf und schickt das Ergebnis zurück.

**Was man sieht:** Unten rechts ein runder Knopf (das HUD bleibt unten mittig). Ein Tipp öffnet den Chat aus 13.10 als Seitenfenster über dem offenen Modul, mit Mikrofon und den Schritt-Zeilen. Oben im Fenster steht, womit die KI gerade arbeitet: „Arbeitet mit: Musik-Werkstatt“. Die Beispiele kommen vom Modul („Räum mir Downtempo auf“, „Welche Tracks haben kein Cover?“). Das Fenster bleibt offen, wenn man das Modul wechselt; der Verlauf bleibt bis zum Neuladen.

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Widget `ki-widget`, Name „KI“, im Verzeichnis `art: "widget"`, Wahl in `Group.data.widgets` | td-core | `erweiterungen.ts` |
| **Das Angebot eines Moduls**: `{ modul, kontext, beispiele, werkzeuge[] }`, je Werkzeug `name`, `titel`, `beschreibung`, `parameter` (JSON-Schema), `schreibt`, `frage`, `ausfuehren(angaben)` | td-core, ohne React | `ki.ts` (was zum Dienst geht, `kiAngebot` prüft es), `ki-angebot.ts` (die Ablage je Modul-Id, ohne Provider, nach dem Muster von Antons `useRegisterDetail`) |
| Ein Modul bietet an, solange seine Fläche steht: `useKiAngebot(modulId, angebot)` | App | `views/ki-angebot.ts`; in der Musik-Werkstatt: `ordner`, `bestand`, `vorschau`, `pruefung`, `korrektur`, `lauf` |
| Welches Angebot gilt: das des offenen Moduls (`useParams().seg`) | App | `views/ki-widget-host.tsx` |
| Neue Ereignisse im Datenstrom: `aufruf { id, werkzeug, angaben }`; Antwort des Browsers `POST /ki/ergebnis { gespraech, id, ergebnis }` | td-core, td-ki | `ki.ts`, `td-ki/src/http.ts`, `agent.ts` (ein MCP-Server im Dienst selbst, dessen Werkzeuge auf den Browser warten) |

#### Regeln

1. **Die eine Quelle der Werkzeuge ist das Angebot des offenen Moduls.** Der Dienst kennt keine Werkzeug-Liste; er nimmt, was der Browser je Gespräch mitschickt (höchstens 20 Werkzeuge, Beschreibungen begrenzt), plus den MCP-Server des Space wie in 13.10.
2. **Ohne Angebot** arbeitet das Widget wie das KI-Modul mit dem MCP-Server des Space (heute: Profile bauen). So steht es im Profil schon heute bereit: „Jetzt bauen wir dieses Profil.“
3. **Schreibt ein Werkzeug, fragt das Widget den Menschen**, bevor der Browser es ausführt: „Die KI möchte ‚Downtempo‘ aufräumen. Erlauben?“ Lesen geht ohne Frage. Löschen bietet kein Modul der KI an; das Original löscht nur der Mensch in der Maske.
4. **Was die KI zu sehen bekommt, steht da:** Ordner- und Dateinamen, Tags, Zahlen gehen an den Agenten und damit an den Anbieter des Modells. Musikdateien gehen nie hinaus. Das Fenster sagt es beim ersten Öffnen in einem Satz.
5. **Ein Aufruf wartet höchstens zwei Minuten** auf den Browser; ein langer Lauf meldet sich sofort zurück („läuft, 55 Tracks“) und die KI fragt den Stand nach. Schließt der Mensch das Fenster, läuft das Gespräch weiter; wartet eine Frage auf ihn, trägt der Knopf einen roten Punkt. Mit dem Neuladen der Seite endet es.
6. **Unbekanntes bleibt erhalten:** Ein Ereignis im Datenstrom, das das Widget nicht kennt, erscheint als schmale Zeile, nie als Fehler.
7. **Was das Widget nicht trägt:** keine eigene Funktion (Teil 8: es zeigt den Chat aus 13.10, die Arbeit tun Dienst und Modul), keine Schlüssel, kein Speichern ohne den Menschen, keine Werkzeuge eines Moduls, das nicht offen ist.
8. **Grenze des Abos wie 13.10:** Mit Timos Zugang trägt es für Timo und das Team. Wer eigenen Agenten nutzt (Claude Code, Kimi), bindet die Werkstatt schon heute direkt an: `python forge.py --werkstatt-mcp`.

**Naht:** eine Zeile `<KiWidgetHost />` in `App.tsx` neben `<SpielHudHost />` (dieselbe Naht, in `NAEHTE.md` nachgetragen). Antons Toolkit bleibt unberührt.

**Freigegeben:** Timo, 2026-10-05

### 13.12 Die KI füllt das offene Profil aus, und ihr Lauf zeigt seinen Stand

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Profil zum Bearbeiten offen steht, während der Space das KI-Widget führt, und was daraus, dass die KI eine lange Arbeit startet?

Timo am 06.10.2026: *"Ich stelle mir halt so ein KI-Widget vor, was wir überall reinbauen können … in sämtliche Profile … dann kann man mit dem Widget direkt im Profil sein Profil ausfüllen. Schreib mal Text so, mach mal das so … Fortschrittsbalken ist auf jeden Fall wichtig, damit wir sehen, wo wir stehen … wirklich von der Usability her sauber aufbauen."*

Heute baut die KI ein Profil als Link (13.6, 13.8): Sie entwirft, der Mensch öffnet den Link und speichert. Künftig arbeitet sie **im offenen Profil selbst**. Was sie vorschlägt, erscheint sofort an seinem Platz, blau umrandet und mit „Vorschlag der KI“ beschriftet. Unten am Profil steht eine Leiste: „3 Angaben von der KI, noch nicht gespeichert“, daneben „Verwerfen“ und „Speichern“. Der Mensch sieht also das fertige Profil, bevor es gilt, ändert mit dem Stift, was ihm fehlt, und speichert mit einem Klick. Entwurf: Leinwand „KI im Profil“ (claude.ai/artifact/21NVPYbSBLYVUo28mhr6wG).

Die zweite Hälfte betrifft lange Arbeit. Startet die KI einen Lauf (TrackForge räumt 55 Tracks auf), zeigt die Maske denselben Balken wie bei einem Lauf von Hand, und die Zeilen füllen sich Track für Track. Das Widget trägt den Stand oben als schmalen Balken („Läuft · 23 von 55“), geschlossen als Ring um den runden Knopf.

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Das Angebot eines Profils: Modul-Id `profil`, Name „Profil ‚<Name>‘“, zwei Werkzeuge, Beispiele | td-ui, aus der Feldliste | `useProfilBearbeiten` in `profil-bearbeiten.tsx`, über `kiAngebotSetzen` aus td-core. Alle vier Profile nutzen diesen Haken (Person, Blind Date, Projekt, Stiftung); das Einrichtungsprofil folgt, sobald es den Abschnitts-Editor hat |
| `profil_lesen`: jedes Feld mit Name, Frage, Hinweis, Form, ob Kern, und dem heutigen Wert | td-core | `kiProfilLesen(felder, daten, sichtbar)` in `ki-profil.ts` |
| `profil_ausfuellen { felder: { <id>: wert } }`: setzt den Vorschlag, speichert nicht | td-core prüft, td-ui zeigt | `kiProfilVorschlag(felder, arbeit, eingabe)`: dieselbe Schleuse wie das Formular (`feldHinweise`, `bereinigt`, `schlagworte`); zurück gehen „übernommen“, „verworfen mit Grund“, „noch leer“ |
| Der Vorschlag: eine Arbeitskopie über alle Abschnitte, mit der Liste der vorgeschlagenen Felder | td-ui | `useProfilBearbeiten` hält `vorschlag`, die Seite zeigt ihn als Vorschau; `Bearbeitbar` umrandet vorgeschlagene Abschnitte; neue Leiste `VorschlagLeiste` |
| Speichern des Vorschlags | td-ui | derselbe Weg wie heute: `einreihen`, vom zuletzt Gespeicherten aus, je Abschnitt `abschnittSpeichern`, in einem Schreibvorgang |
| Knopf „Mit KI ausfüllen“ neben „Profil bearbeiten“ | td-ui zeigt, App öffnet | öffnet das Widget mit dem Profil als Gegenüber; erscheint nur, wenn das Widget im Space gewählt ist und die App das Recht zum Bearbeiten gibt |
| Welches Angebot gilt: das Profil vor dem Modul, solange es offen steht | App | `ki-widget-host.tsx`: `kiAngebotFuer("profil") ?? kiAngebotFuer(seg)` |
| Der Stand einer langen Arbeit: `{ text, nr, gesamt }` je Modul | td-core | `kiArbeitSetzen(modul, stand \| null)`, `kiArbeitFuer(modul)` in `ki-angebot.ts`, neben der Ablage der Angebote |
| Ein Lauf, den die KI startet, ist derselbe Lauf wie in der Maske | musik-core | ein geteilter Laufstand im Dienst-Client (`laufBeobachten`), aus dem die Maske, `lauf_stand` und `kiArbeitSetzen` lesen; die Maske zeigt ihn mit „Anhalten“ |

#### Regeln

1. **Die eine Quelle der Felder ist die Feldliste, die das Profil seinem Haken gibt** (`PROJEKT_PROFIL_FELDER`, `STIFTUNGS_PROFIL_FELDER`, `PERSON_PROFIL_FELDER`, `BLIND_DATE_FELDER`). Die KI bekommt keine eigene Liste. Ein Test hält fest, dass `profil_lesen` jedes Feld der Liste nennt.
2. **Die KI schlägt vor, der Mensch speichert.** `profil_ausfuellen` schreibt nichts in den Space, darum fragt das Widget nicht „Erlauben?“. Es fragt der Klick auf „Speichern“. Bis dahin ist nichts geschrieben.
3. **Was der Mensch selbst ändert, gilt vor dem Vorschlag.** Öffnet er einen Abschnitt mit dem Stift, arbeitet er im Vorschlag weiter. Schlägt die KI danach ein Feld vor, das der Mensch zuletzt angefasst hat, fragt sie im Chat nach, statt es zu überschreiben.
4. **Was nur der Mensch sieht, bleibt bei ihm.** Felder mit der Sichtbarkeit „nur ich“ gehen als „belegt, privat“ an die KI, ohne Wert. Die KI schlägt für neue Angaben eine Sichtbarkeit vor, Telefon nie öffentlich (13.8). Das Fenster sagt beim ersten Öffnen in einem Satz, was an die KI geht.
5. **Der Vorschlag lebt, solange das Profil offen steht.** Schließt der Mensch das Profil mit offenem Vorschlag, bleibt es beim ersten Mal offen, und die Leiste sagt: „Noch nicht gespeichert. Schließt du noch einmal, verwirfst du 3 Angaben.“ Das zweite Schließen verwirft. Mit dem Neuladen der Seite endet er.
6. **Unbekanntes bleibt erhalten:** Ein Feld, das die Liste nicht kennt, wird verworfen und im Bericht an die KI genannt, nie still. Felder des Eintrags, die das Profil nicht zeigt, bleiben beim Speichern unberührt.
7. **Ein Stand pro Arbeit, an einer Stelle.** Die Maske, das Widget und das Werkzeug `lauf_stand` lesen denselben Laufstand. Ein Lauf ohne Gesamtzahl zeigt einen laufenden Balken ohne Zahl. Endet der Lauf, verschwindet der Balken im Widget, und die Maske zeigt das Ergebnis wie nach einem Lauf von Hand.
8. **Was die Sache nicht trägt:** kein Speichern durch die KI, keine Bilder hochladen (Bilder als Adresse wie in 13.6), keine Rechte (die App gibt das Bearbeiten oder gibt es nicht), keine Bewertung des Profils, kein Profil eines anderen Menschen.

**Naht:** keine neue. `useProfilBearbeiten` gehört uns (td-ui), das Widget hängt an der Naht aus 13.11.

**Gebaut am 06.10.2026:** Kern `td-core/src/ki-profil.ts` (`kiProfilLesen`, `kiProfilVorschlag`, `vorschlagSpeichern`) und in `ki-angebot.ts` die Ablage für Arbeiten, Platz, Bereitschaft und Ruf. In td-ui hält `useProfilBearbeiten` den Vorschlag und bietet ihn als Angebot `profil` an; `MitKi` teilt die Seite in Profil, Leiste und Platz, `VorschlagMarke` zeichnet den Kopf. Die vier Profile nutzen beides. Ein Profil ist ein Dialog, der alles daneben sperrt; darum wandert das Widget in einem eigenen Element in den Platz des Profils und behält dabei Verlauf und laufende Antwort. Am Rechner steht es als Spalte rechts, am Handy als Blatt unter Seite und Leiste. Der Laufstand heißt `dienst.hintergrund` (musik-core `hintergrund.ts`); ein Lauf von Hand meldet sich dort mit `vonHand`, damit die KI keinen zweiten startet. Der Vorschlag hält nur die Werte und Stufen der KI (`KiVorschlagTeile`) und liegt beim Zeigen, Lesen und Speichern über dem zuletzt Gespeicherten (`vorschlagAuflegen`); eine ganze Momentaufnahme hätte Änderungen von außen überschrieben. Die Stufe für `profil_lesen` zählt aus dem Gespeicherten und dem Vorschlag, ist eine privat, bleibt der Wert bei uns; so öffnet kein Vorschlag der KI selbst ein privates Feld (Prüfung vom 06.10.2026, kritisch). Tests: `td-core/tests/ki-profil.test.ts`, `musik-core/tests/hintergrund.test.ts`, `apps/reference/src/ki-profil.test.tsx`, zwei neue Fälle in `musik-ui/tests/trackforge.test.tsx`, F7 im Durchgang.

**Freigegeben:** Timo, 2026-10-06

### 13.5 Regeln

1. Der Companion ist **eine** Fläche und trägt **eine** Werkzeug-Liste. Eine zweite Aufzählung von Werkzeugen ist ein Fehler (Muster 1).
2. Ein Werkzeug ohne Beschreibung erscheint nicht. Was ein Mensch nicht lesen kann, gibt er nicht frei.
3. Eine fehlende Anbindung **degradiert sichtbar**: Die Fläche steht, das Gespräch fehlt, und sie sagt warum. Nie eine leere Fläche, nie ein Fehler.
4. Der Schlüssel, wenn einer kommt, steht **nicht** im Quelltext und **nicht** in den Musterdaten.
5. Kein `did:key`, kein JWS, kein Yjs. Die Grenze gilt hier wie überall.

---

## Teil 14: Das Real Life Game (freigegeben von Timo am 03.10.2026)

Timo am 03.10.2026: *"Ich würde mich gerne um die Gamification kümmern: den HUD, den Skilltree, den Avatar und den Questdrop … Im Action Button unten fehlt noch der Punkt Quest: Man erstellt eine Quest, und vordefiniert ist, was man dadurch gewinnt, in der Realität. Wir brauchen eine Experience-Point-Logik, damit wir das auf Level münzen können … verschiedenste Bereiche oder Gewerke, etwa für Macher-Map oder Macher-Network. Der HUD nicht in die Kopfzeile, sondern unten mittig, wie im Onlinespiel: Erfahrungspunkte, Level, drei oder vier Punkte: Quest-Log, Charakter mit Avatar und Attributen, Skilltree, extra anwählbar, vielleicht in einem großen Modal, zwischen denen man wechselt."*

**Quelle und Abweichung:** Antons `real-life-game` (Konzept, keine Lizenz: Ideen ja, Code nein) und RLNP v0.1 (CC BY 4.0) geben Quest, QuestRun, Bestätigung und die Entwicklungskarte (Feld-Baum über `parent`). Anton schließt XP und Level in v0 aus; wir nehmen sie dazu, weil Quests sie tragen. Unser Grundsatz bleibt seiner: **XP werden nie gespeichert, sondern aus bestätigten Quests gerechnet**; die Seite behauptet nicht mehr, als die Bestätigungen tragen.

### 14.1 Das Modell

| Baustein | Was | Wo |
|---|---|---|
| **Bereich** (Gewerk) | ein Feld im Baum, etwa Holz → Möbelbau; Wurzeln je Netzwerk (Macher: Holz, Metall, Elektro, Garten, Textil, Digital, Gemeinschaft) | Spielpaket des Netzwerks in `Group.data.spiel` |
| **Quest** | Titel, was zu tun ist, Ort und Zeit, **Bereiche mit XP** (je Bereich ein Wert), **was man in der Realität gewinnt** (Lohn: Wissen, Werkzeug, Essen, Kontakt), wer bestätigt (Gastgeber, Mentor, wer dabei war), wie viele mitmachen | Eintrag `quest` im Space, angelegt über den Aktionsknopf unten (neuer Punkt „Quest“) |
| **Teilnahme** (QuestRun) | wer eine Quest angenommen hat, Stand (angenommen, gemeldet, bestätigt) | Eintrag `quest-run`, verbunden mit der Quest |
| **Bestätigung** | wer bezeugt, dass es geschehen ist; im Web of Trust signiert | Antons Bestätigungen (`issueConfirmation`, `attests` auf die Teilnahme) |

### 14.2 Die XP-Logik

1. Eine **bestätigte** Teilnahme bringt die XP der Quest, je Bereich. Gemeldet ohne Bestätigung zählt sichtbar als „wartet auf Bestätigung“, nie als XP.
2. XP eines Bereichs fließen auch in seine Eltern (Möbelbau → Holz) und in die **Gesamtstufe**.
3. **Stufe** aus XP über eine Kurve (Vorschlag aus unserem rln-Bestand: 100 · n^1,5 XP bis Stufe n), je Bereich und gesamt.
4. **Vertrauen zählt:** Nur Bestätigungen im Web of Trust (signiert) zählen voll; in der Beispielwelt zählt die Demo, deutlich gekennzeichnet.
5. **Weiße Mechanik** (Anton, Octalysis): keine Rangliste, keine Streaks, keine Lootboxen. Die Stufe gehört dem Menschen; öffentlich nur, wenn er sie im Real Life Profil freigibt.

### 14.3 Was man sieht

- **HUD unten mittig**, schwebend wie im Onlinespiel: Stufe, XP-Balken, drei Knöpfe **Quest-Log**, **Charakter**, **Skilltree**. Auf dem Handy über der unteren Leiste. Ein Widget des Moduls „Spiel“ (Teil 8: Modul trägt Funktion, Widgets zeigen sie).
- **Großes Fenster** mit drei Reitern, zwischen denen man wechselt:
  - **Quest-Log:** angenommene, laufende, bestätigte Quests, mit Lohn und XP.
  - **Charakter:** Avatar, Name, Stufe, Attribute (Rollenspiellogik, Vorschlag: aus den Bereichen abgeleitet, etwa Handwerk, Wissen, Gemeinschaft, Natur), zuletzt bestätigte Taten.
  - **Skilltree:** der Baum der Bereiche mit Stufe und Balken je Bereich.
- **Aktionsknopf unten:** neuer Punkt „Quest“; das Formular fragt Bereiche, XP und den Lohn in der Realität.

### 14.4 Reihenfolge

1. Modell und XP-Rechnung in td-core, mit Tests; Spielpaket Macher als Muster.
2. Quest über den Aktionsknopf anlegen, annehmen, melden, bestätigen.
3. HUD unten mittig.
4. Großes Fenster: Quest-Log, dann Skilltree, dann Charakter mit Avatar.

**Schritt 1 gebaut am 03.10.2026:** `td-core/src/spiel.ts` (`SPIELPAKET_MACHER` mit Bereichen als Baum und vier Attributen, `XP_GROESSEN` 10/25/50, Kurve `stufeAus` aus dem rln-Bestand, `questAus`, `teilnahmeAus`, `spielstand` nur aus bestätigten Teilnahmen, niemand bestätigt sich selbst, eine Quest zählt einmal), Tests `td-core/tests/spiel.test.ts`.

### 14.5 Die Rechenregel (freigegeben von Timo am 03.10.2026 abends)

Grundlage: `docs/REAL-LIFE-GAME-GRUNDMODELL.md` und die Recherche `08-ROLLENSPIEL-MATHEMATIK.md` im Workspace (`10-vision/Real-Life-Network/Visionen/Module/07-Gamification-Recherche/`). Timo: *"Wenn in Hamburg eine Quest ist, muss die genauso von Attributen her das hergeben wie in München."*

| Regel | Festlegung | Eine Quelle |
|---|---|---|
| **Kurve** | Stufe n beginnt bei `ceil(100 · (n−1)^1,6)` XP; Stufe 50 nach rund 1.010 aktiven Stunden | `xpFuerStufe` |
| **Stufe** | das größte n mit `xpFuerStufe(n) ≤ xp`, ganzzahlig bestimmt, für jede Achse dieselbe Funktion | `stufeVon`, `stufeAus` |
| **Wertung `regel_v1`** | `P = h × (K + G + S + I)`, `XP = 10 × P`; h aktive Stunden (je Tag höchstens 8, auf halbe Stunden abgerundet); K aus MET (unter 3 → 1, unter 6 → 2, sonst 3); G Niveau 1 bis 3; S allein 0, mit anderen 1, trägt die Gruppe 2; I Innen 0 bis 2 aus dem Katalog | `wertung`, `REGEL_V1` |
| **Lebens-Anteile** | Körper 10·h·K, Geist 10·h·G, Soziales 10·h·S bei S = 1, Gemeinschaft 10·h·S bei S = 2, Seele oder Bewusstsein 10·h·I nach Ziel; Summe = XP, ohne Rundung | `wertung(…).leben` |
| **Größe** | nur Anzeige: bis 120 XP klein, bis 360 mittel, bis 1.080 groß, darüber episch | `groesseAus` |
| **Namen** | die sechs Lebens-Attribute (Seele, Geist, Bewusstsein, Körper, Soziales, Gemeinschaft) gehören dem Lebens-Universum; kein Spielpaket trägt sie als Bereich oder Attribut. Im Macher-Paket heißt der Bereich „Zusammenarbeit“ | `LEBENS_ATTRIBUTE`, `paketPruefen` |
| **Nie in der Rechnung** | Ort, Datum, Gruppengröße, Stufe der Person, Zahl der Zeugen; keine Streaks, keine Ortsfaktoren, kein Abschlag für Erfahrene | Tests |

Die festen Größen 10/25/50 (`XP_GROESSEN`) entfallen.

**Schritt 1b (dieser Bau):** Kurve, ganzzahlige Stufe, `wertung` mit Lebens-Anteilen, `groesseAus`, Umbenennung „Zusammenarbeit“, Paket-Prüfung. Die Quest trägt weiter `belohnung` je Bereich.

**Schritt 1c (gebaut am 04.10.2026, siehe 14.6):** der gemeinsame Tätigkeits-Katalog (`taetigkeit@version` mit Compendium-Code, MET, Innen-Wert und Ziel, Bereichsanteilen); die Quest trägt dann Tätigkeit, Stunden und Niveau statt rohen XP, die Teilnahme ihre Rolle; das Lebens-Universum rechnet aus allen Abschlüssen; der Deckel von 500 XP je Bereich weicht der Grenze von 8 Stunden je Tag.

**Entschieden:** Bereiche des Macher-Pakets wie gebaut, „Gemeinschaft“ heißt dort „Zusammenarbeit“; XP aus der Wertung statt fester Größen; Bestätigung über QR, Gastgeber, Mentor, Peer, Gruppe, Bild als Beleg (Grundmodell Abschnitt V); Attribute des Macher-Pakets Handwerk, Natur, Wissen, Zusammenarbeit.

### 14.6 Der Tätigkeits-Katalog (Schritt 1c)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass eine Quest eine Tätigkeit aus dem Katalog trägt?

Heute trägt eine Quest rohe XP je Bereich, die ein Mensch eintippt. Dann bringt derselbe Bogenkurs in Hamburg 50 XP und in München 30. Künftig trägt die Quest nur, **was** getan wird (eine Tätigkeit mit Version), **wie lange** und **auf welchem Niveau**. Die Teilnahme trägt die **Rolle** des Menschen. Alles Weitere steht fest an der Tätigkeit: der Körperwert aus dem gemessenen MET, der Innen-Wert, die Bereichsanteile je Spielpaket. Daraus rechnet `wertung` (14.5) die XP, an jedem Ort gleich. Spiele und Netzwerke (Antons Spec 01, Schicht „Real Life Game“) liegen außerhalb des Stacks; der Katalog gehört darum nach `td-core` und berührt keinen Code von Anton.

#### Eintrag: eine Tätigkeit

| Feld | Schicht | Zweck |
|---|---|---|
| `id`, `version` | td-core | Kennung; eine Quest zeigt auf `id@version` |
| `name`, `aliase` | td-core | wie Menschen die Tätigkeit nennen; Aliase führen die KI und die Suche zum selben Eintrag |
| `compendium`, `met` | td-core | Code und MET-Wert aus dem Compendium of Physical Activities 2024; `stellvertreter: true`, wenn der Code eine verwandte Tätigkeit beschreibt |
| `geistZusatz` | td-core | +1 auf G, wenn schon der Einstieg Planen oder ein eigenes Werkstück verlangt |
| `innen`, `innenZiel` | td-core | 0 bis 2, Ziel Seele oder Bewusstsein |
| `bereiche` | td-core | je Spielpaket höchstens drei Bereiche mit Anteilen in Zehnteln, Summe 1, Hauptanteil mindestens 0,5 |
| `stundenRichtwert` | td-core | Hilfe beim Anlegen; die Quest nennt ihre echten Stunden selbst |
| Name, Symbol in der Oberfläche | td-ui | folgt mit Schritt 2 |

#### Eintrag: was Quest und Teilnahme neu tragen

| Wo | Feld | Zweck |
|---|---|---|
| Quest (`type: "quest"`, `data`) | `taetigkeit` (`id@version`), `stunden`, `tage`, `niveau` (einsteiger, fortgeschritten, meister) | Eingaben der Wertung |
| Teilnahme (`type: "quest-run"`, `data`) | `rolle` (`allein`, `mit-anderen`, `traegt`) | S der Wertung; der Gastgeber trägt, wer anleitet, trägt |

#### Regeln

1. **Die eine Quelle** ist `TAETIGKEITEN` in `td-core/src/taetigkeiten.ts`, gelesen über `taetigkeitAus(id@version)`. Eine zweite Liste von Tätigkeiten, Werten oder Anteilen ist ein Fehler, auch in einem Formular oder einem MCP-Werkzeug.
2. **Gleich an jedem Ort.** Die Werte stehen im Code des Kerns, weil sie sich zwischen Instanzen gerade **nicht** unterscheiden dürfen. Ort, Datum, Gruppengröße und Stufe der Person gehen nie ein.
3. **Versionen bleiben.** Wer einen Wert ändert, legt eine neue Version an. Die alte bleibt im Katalog, damit jede Quest ihre Zahl behält. Nur in großzügige Richtung, siehe Recherche.
4. **Ein Space ergänzt additiv.** Eigene Tätigkeiten stehen in `Group.data.taetigkeiten` mit eigener Kennung. Eine Kennung des Kerns zu überschreiben ist ein Konflikt und wird abgewiesen, kein Shadowing.
5. **Unbekanntes bleibt erhalten.** Eine Quest ohne oder mit unbekannter Tätigkeit bleibt sichtbar, bringt keine XP und zeigt „Tätigkeit fehlt“. Alte Felder wie `belohnung` bleiben in `data` stehen und zählen nicht mehr. Eine Teilnahme ohne Rolle zählt als „allein“ (S = 0) und zeigt „Rolle fehlt“. Ein Bereich, den das Paket nicht kennt, nimmt keinen Anteil, die Prüfung meldet ihn.
6. **Bereichs-XP** verteilt `wertung` nach den Anteilen der Tätigkeit für das Paket, ganzzahlig nach größtem Rest. Lebens-XP verteilt sie nach K, G, S, I, ohne Rundung.
7. **Das Lebens-Universum** rechnet `spielstand` aus allen bestätigten Teilnahmen des Menschen, in jedem Paket gleich, weil die Lebens-Anteile an der Tätigkeit hängen und nie am Paket.
8. **Der Katalog trägt nicht:** XP-Zahlen, Rechte, Freischaltungen, Ortsfaktoren, Bewertungen von Menschen. Er trägt auch keine Vorschläge der KI; neue Tätigkeiten kommen über einen eigenen Weg mit Bestätigung durch einen Menschen (Schritt 1d, eigene Definition).

#### Erste Fassung des Katalogs

Die fünf durchgerechneten Tätigkeiten aus der Recherche. Stellvertreter-Codes sind markiert und warten auf Timos Blick.

| id | Compendium, MET | geistZusatz | innen | Bereiche Macher |
|---|---|---|---|---|
| `bogenschiessen@1` | 15010, 4,3 | 0 | 1 Bewusstsein | keine |
| `hochbeet-bauen@1` | 06050 Stellvertreter, 6,0 | 1 | 0 | Holz 0,5, Garten 0,5 |
| `loeten@1` | 11038 Stellvertreter, 2,5 | 0 | 0 | Elektro 1,0 |
| `schmieden@1` | 11042 Stellvertreter, 7,0 | 1 | 0 | Metall 1,0 |
| `qigong@1` | 15670, 3,3 | 0 | 2 Bewusstsein | keine |

Ob Schaffen mit den Händen auch Seele nährt (Recherche Seele, offene Entscheidung 4), ändert später `innen` von Hochbeet und Schmieden als neue Version.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** `td-core/src/taetigkeiten.ts` (`TAETIGKEITEN`, `taetigkeitAus`, `taetigkeitenAusSpace`, `katalogPruefen`); in `spiel.ts` trägt die Quest `taetigkeit`, `stunden`, `tage`, `niveau`, die Teilnahme `rolle`; `wertungFuer`, `bereichsXp` (größter Rest), `spielstand` mit `leben` und den Hinweisen `taetigkeit-fehlt` und `rolle-fehlt`. Der Deckel von 500 XP ist mit `belohnung` entfallen. Tests `tests/taetigkeiten.test.ts` und `tests/spiel.test.ts`.

### 14.7 Eine Quest anlegen und spielen (Schritt 2)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Eintrag den Typ `quest` oder `quest-run` trägt?

Eine Quest entsteht über den Plus-Knopf unten, wie eine Veranstaltung: mit Titel, Beschreibung, Bild, Ort und Zeit, dazu Tätigkeit, Stunden, Tage, Niveau, Lohn und Material. Sie steht auf der Karte und im Kalender, weil sie `position` und `start` trägt. Ihre Ansicht ist gegliedert: Kopf, Ablauf, Material, Ort und Zeit, Gastgeber, was sie bringt (mit Rechenweg), Lohn in der Realität. Ein Mensch **nimmt an** oder **beobachtet**. Wer angenommen hat, **meldet** nach der Tat und nennt seine Rolle. Der Gastgeber **bestätigt**. Erst die Bestätigung zählt als XP (14.2).

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Typ `quest` mit der Kante `attends` (Person → Quest) | Manifest | eigene Schicht `trustdonation` in `apps/reference/src/type-register.tsx` über `composeTypeManifest`, ohne Naht |
| Formular, Plus-Knopf, Name, Symbol, Marker | Darstellung | `registerTypePresentation("trustdonation-spiel", { definitions })`; Felder aus Antons Feld-Register (title, text, media, location, date, select, number, chips) |
| Auswahl der Tätigkeit | td-core | Optionen aus `TAETIGKEITEN` (14.6), Wert `id@version` |
| Gegliederte Ansicht, Annehmen, Beobachten, Melden, Bestätigen | td-ui | Komponente `quest` mit eigenem Einstieg `@trustdonation/ui/quest`, als `detail` von `quest` |
| Regeln: wer melden, wer bestätigen darf, was angezeigt wird | td-core | reine Funktionen in `spiel.ts` (`darfMelden`, `darfBestaetigen`, `darfBeispielBestaetigen`, `questAus`, `rechenweg`) |

**Die Teilnahme ist ein Record `attends`** von der Person zur Quest (`global:<Person>` → `item:<Quest>`), wie Antons Zusage zu einer Veranstaltung (Spec 08). Seine Felder: `stand` (`beobachtet`, `angenommen`, `gemeldet`), `rolle`, `gemeldetAm`. Bestätigungen stehen nie in der Teilnahme, sondern im Web of Trust (`issueConfirmation` mit `attests` auf die Kennung des Records).

**Berichtigt am 04.10.2026 vor dem Bau:** Zuerst stand hier ein eigener Typ `quest-run` und für das Beobachten eine eigene Kante. Drei Gründe dagegen: Ein eigener Typ erscheint bei Anton entweder im Plus-Knopf (mit Darstellung) oder als nackte Karte im Feed (ohne), denn ausblenden lassen sich nur seine System-Typen; der signierte Kanten-Speicher im Web of Trust weist Prädikate außerhalb seines Katalogs ab; und Anton hat für genau diese Frage schon `attends`. Ein Record ist ein System-Eintrag, erscheint nie im Feed, und `attends` steht im Katalog. Spec 04 nennt `quest-run`; die Abweichung geht als Hinweis an Anton.

#### Regeln

1. **Eine Quelle je Frage.** Die Felder der Quest stehen einmal in der Darstellungs-Schicht; `questAus` (td-core) liest genau diese Felder. Wer darf melden, wer darf bestätigen: `darfMelden`, `darfBestaetigen`. Die Oberfläche fragt diese Funktionen, sie entscheidet nie selbst.
2. **Melden** darf nur, wer die Quest angenommen hat. **Bestätigen** darf der Gastgeber (wer die Quest angelegt hat), nie der Mensch selbst. Mentor, Peer, QR und Gruppe folgen in eigenen Schritten (Grundmodell Abschnitt V).
3. **Bestätigen im Web of Trust** über `issueConfirmation` (signiert). **Wo der Connector nicht bestätigen kann** (heute die Beispielwelt), trägt die Teilnahme `demoBestaetigung` (wann), gelesen als Bestätigung der Beispielwelt mit `trustLevel: "demo"`, sichtbar als „Beispiel“ gekennzeichnet und nur dort gezählt (`zaehlt`). Keine Naht.
4. **Beobachten** ist der Stand `beobachtet` derselben Teilnahme; Annehmen hebt ihn auf `angenommen`. Ein Mensch hat je Quest genau eine Teilnahme. Ablehnen gibt es keines.
5. **Unbekanntes bleibt erhalten.** Eine Quest ohne Tätigkeit zeigt „Tätigkeit fehlt“ und bringt keine XP; fremde Felder in `data` bleiben stehen.
6. **Kein Feld `status`** an der Quest: Es würde sie ins Kanban ziehen. Der Stand gehört der Teilnahme.
7. **Die Quest trägt nicht:** XP-Zahlen, Bestätigungen, eine Rangliste, Verfall, Fristen mit Verlust.
8. **Plus-Knopf in jedem Space.** Antons Register kennt keine Schicht je Space (rls#212). Die Quest erscheint darum überall; nur in bestimmten Spaces bräuchte eine neue Naht.
9. **Voraussetzungen und Reihen** (Folgequests) folgen als eigener Schritt; dieser Schritt baut die einzelne Quest.

**Musterdaten:** Beispiel-Quests kommen aus Timos echtem Leben (Regel „Musterdaten sind Timos eigene Daten“), nicht erfunden. Timo am 04.10.2026: erst ohne.

**Freigegeben:** Timo, 2026-10-04 (Quest im Plus-Knopf in jedem Space)

**Gebaut am 04.10.2026, ohne Naht:** Manifest-Schicht `trustdonation` und Darstellung `trustdonation-spiel` in `apps/reference/src/type-register.tsx` (`QuestDetail` liest die Records über `observeRelationRecords`, Bestätigungen über `observeConfirmations`, schreibt über `createRelationRecord`, `updateRelationRecord`, `issueConfirmation`); in td-core `teilnahmeAusRecord`, `beispielBestaetigungAus`, `darfMelden`, `darfBestaetigen`, `darfBeispielBestaetigen`, `rechenweg`, `TAETIGKEIT_AUSWAHL`, `Quest.gastgeber`, `Quest.material`, `Quest.bilder`; in td-ui die Komponente `@trustdonation/ui/quest`. Tests: `tests/spiel.test.ts`, `tests/taetigkeiten.test.ts`, Browser-Durchgang `e2e-td/quest.spec.ts` (TESTPLAN F2). axe-core in der Quest-Ansicht hell und dunkel: null Funde. Auf dem Handy als Blatt von unten angesehen.

**Hinweise an Anton** (keine Naht, Anwendungsfall Quest): (1) Spec 04 nennt `quest-run` als eigenen Typ; wir nehmen den Record `attends`, weil ein eigener Typ entweder im Plus-Knopf steht oder als nackte Karte im Feed. Ein Merkmal je Typ wie „nicht zum Anlegen“ oder „nicht in Sammelansichten“ würde beides lösen. (2) Eine Schicht je Space im Darstellungs-Register (rls#212), damit eine Quest nur dort im Plus-Knopf steht, wo das Spiel läuft. (3) Eine Kante mit `widget: "people"` erzeugt im Formular ein Feld „Personen“, auch wenn nur die Person selbst sich eintragen soll; ein Merkmal „nur Selbstaktion“ an der Kante.

### 14.8 Das HUD und das große Fenster (Schritt 3 und 4, erste Fassung)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Mensch im Real Life Game mitspielt?

Er sieht unten mittig, schwebend wie im Onlinespiel, seine Stufe und einen Balken bis zur nächsten. Timo: *"Du bist hier in deinem Spiel, wie levelst du dein Leben."* Ein Tipp öffnet das große Fenster mit drei Reitern, zwischen denen man wischt wie im Menü eines Rollenspiels: **Quest-Log**, **Skilltree**, **Charakter**.

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Spielstand des Menschen | td-core | `spielstand` (14.6) aus allen Quests, den eigenen Teilnahmen (`attends`) und den zählenden Bestätigungen |
| Teile des Quest-Logs | td-core | `questLog(stand)`: offen (beobachtet, angenommen, gemeldet), abgeschlossen (bestätigt), Erfolge (vorerst leer, Badges folgen) |
| HUD und Fenster | td-ui | das Widget `spiel-hud` mit eigenem Einstieg `@trustdonation/ui/spiel-hud`, bekommt den Spielstand und reine Handlungen |
| Ein und aus je Space | td-core | Verzeichnis-Eintrag `SPIEL_HUD` mit `art: "widget"`, Wahl in `Group.data.widgets`, `widgetAktiv` (Teil 8); in der Erweiterungs-Übersicht der Reiter „Widgets“ |
| Daten holen | App | `apps/reference/src/views/spiel-hud-host.tsx` (unsere Datei): Quests über `useItems({ type: "quest" })`, eigene Records über `observeRelationRecords`, Bestätigungen über `observeConfirmations` |
| Platz im Rahmen | **Naht** | eine Zeile `<SpielHudHost />` unter den Hosts in `apps/reference/src/App.tsx`, dieselbe eingetragene Stelle wie Stiftungs-Import und Profil-Panel |

#### Regeln

1. **Eine Quelle:** Stufe, Balken und Listen kommen aus `spielstand` und `questLog`; die Oberfläche rechnet nichts.
2. **Die Stufe im HUD ist die des Lebens** (alle Quests, `spielstand.leben.gesamt`). Das Fenster zeigt dazu die Bereiche des Spielpakets (Skilltree) und die sechs Lebens-Attribute (Charakter), je mit Stufe und Balken.
3. **Wischen** links und rechts wechselt die Reiter (Grundmodell VI, Ausnahme von der RLN-Regel für Pfeile), dazu Reiterknöpfe für Tastatur und Vorlesehilfe.
4. **Ein Eintrag im Quest-Log führt zur Quest** (Antons `goTo` über die Adresse des Eintrags).
5. **Kein Druck:** keine Rangliste, keine Streaks, keine roten Zahlen; „wartet auf Bestätigung“ steht sachlich da.
6. **Das HUD trägt nicht:** XP-Zahlen anderer Menschen, Vergleiche, Werbung, Hinweise zum Zurückkommen.
7. **Avatar, Items, Badges** folgen als eigener Schritt; der Reiter Charakter zeigt bis dahin die Lebens-Attribute.
8. **Sichtbar, wo der Space das Widget gewählt hat** (Timo, 04.10.2026): unter Erweiterungen, Reiter Widgets, ein- und ausschaltbar. Ohne Anmeldung und ohne eigene Teilnahme zeigt das HUD Stufe 1 und lädt ein, eine Quest zu finden.

**Freigegeben:** Timo, 2026-10-04 (das HUD als Widget im Erweiterungs-Baukasten)

**Gebaut am 04.10.2026:** in td-core `ErweiterungsArt` mit `widget`, `SPIEL_HUD`, `widgetsAus`, `widgetsImSpace`, `widgetAktiv`, `questLog`; in td-ui das Widget `@trustdonation/ui/spiel-hud` (`SpielHud`, `SpielFenster`) und der Reiter „Widgets“ in der Erweiterungs-Übersicht; in der App `views/spiel-hud-host.tsx`, `views/use-aktuell.ts` und die eine Zeile in `App.tsx` (NAEHTE.md). Abstände wie Antons Plus-Knopf, also auf dem Handy über der unteren Leiste; die Mitte rechnet ein offenes Panel heraus. Tests: `tests/erweiterungen.test.ts`, `tests/spiel.test.ts`, `src/erweiterungen.test.tsx`, Browser `e2e-td/spiel-hud.spec.ts` (TESTPLAN F3). axe am HUD und in allen drei Reitern hell und dunkel ohne Fund.

**Naht:** `apps/reference/src/App.tsx`, eine Zeile in der bestehenden Stelle der Hosts (NAEHTE.md, Komposition). Wunsch an Anton: ein Slot im Rahmen für eine schwebende Anzeige unten mittig, etwa `AppFrameProps.floating`, mit Rücksicht auf die untere Leiste auf dem Handy.

### 14.9 Erfolge und der Charakter (Schritt 5, Abschluss von Schritt 4)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Mensch im Spiel eine Schwelle erreicht?

Er bekommt einen **Erfolg**: ein Abzeichen mit Namen, Symbol und einem Satz, was es braucht. Timo am 03.10.2026: *"Badges für Erfolge … im Avatar-Menü, jeder Erfolg zusätzlich im Quest-Log."* Wie die XP wird ein Erfolg nie gespeichert, sondern aus den bestätigten Quests gerechnet; er hält, solange die Bestätigungen halten. Der Reiter **Charakter** zeigt dazu oben Bild und Name aus dem Profil des Menschen, darunter seine Abzeichen.

#### Eintrag: ein Erfolg

| Feld | Schicht | Zweck |
|---|---|---|
| `id@version` | td-core | Schlüssel wie bei den Tätigkeiten (14.6), etwa `erste-quest@1` |
| `name` | td-core | „Erster Schritt“ |
| `beschreibung` | td-core | ein Satz, was es braucht |
| `symbol` | td-core | Name eines Symbols aus Antons Symbol-Register; unbekannt fällt auf die Medaille zurück |
| `bedingung` | td-core | eine Bedingung aus der Liste unten, als Daten, nie als Code |

#### Die Bedingungen (eine Liste, `ERFOLGS_ARTEN`)

| `art` | Felder | erreicht, wenn |
|---|---|---|
| `quests` | `anzahl` | so viele bestätigte Quests |
| `taetigkeit` | `taetigkeit`, `anzahl` | so viele bestätigte Quests dieser Tätigkeit |
| `rolle` | `rolle`, `anzahl` | so oft in dieser Rolle bestätigt (mit anderen, trägt) |
| `lebens-stufe` | `stufe` | diese Stufe des Lebens |
| `lebens-attribut` | `attribut`, `stufe` | diese Stufe eines Lebens-Attributs |
| `bereich` | `bereich`, `stufe` | diese Stufe eines Bereichs im Spielpaket |

#### Erste Fassung des Katalogs `ERFOLGE`

| Schlüssel | Name | Bedingung |
|---|---|---|
| `erste-quest@1` | Erster Schritt | eine bestätigte Quest |
| `zehn-quests@1` | Zehn Taten | zehn bestätigte Quests |
| `gemeinsam@1` | Gemeinsam | fünf Quests mit anderen |
| `gastgeber@1` | Gastgeber | eine Quest getragen |
| `stufe-5@1` | Stufe 5 | Stufe 5 im Leben |
| `stufe-10@1` | Stufe 10 | Stufe 10 im Leben |
| `bogenschuetze@1` | Bogenschütze | zehn Quests Bogenschießen |

#### Regeln

1. **Eine Quelle:** `ERFOLGE` in td-core, dazu additiv die eigenen Erfolge eines Space in `Group.data.erfolge`, gelesen wie die eigenen Tätigkeiten. Ein vergebener Schlüssel bleibt beim Katalog; der Space ergänzt, er überschattet nie.
2. **Gerechnet, nie gespeichert:** `erfolge(stand, katalog)` liest den Spielstand (14.6) und gibt je Erfolg zurück, ob er erreicht ist, und den Weg dahin („3 von 10“). `questLog` füllt damit den dritten Teil.
3. **Unbekanntes bleibt sichtbar:** Eine unbekannte `art` oder ein unbekannter Bereich lässt den Erfolg im Katalog stehen, mit dem Satz „Bedingung unbekannt“, nie erreicht. Ein unbekanntes Symbol zeigt die Medaille.
4. **Quest-Log, Reiter Erfolge:** oben die erreichten, darunter die offenen, blasser, mit ihrem Weg.
5. **Charakter:** Bild und Name aus dem Profil (`User.avatarUrl`, `displayName`), ohne Bild die Anfangsbuchstaben; darunter die erreichten Abzeichen als Reihe, dann die Lebens-Attribute wie bisher.
6. **Erfolge tragen nicht:** XP oder Bonus (die XP kommen allein aus der Wertung, 14.5), Seltenheit, Ranglisten, Vergleiche mit anderen, Fristen, Streaks. Sie zeigen sich nur dem Menschen selbst; im Real Life Profil erst, wenn er sie freigibt (eigener Schritt).
7. **Später, eigene Schritte:** Items (Abschluss einer Quest-Reihe, Item-Generator), das Avatar-Menü in Antons Kopfzeile (Wunsch an Anton, keine Naht jetzt), ein Datum je Erfolg, sobald Bestätigungen ihr Datum mitbringen.

**Naht:** keine. Alles liegt in td-core, im Widget `@trustdonation/ui/spiel-hud` und in unserer Datei `views/spiel-hud-host.tsx`.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** in td-core `erfolge.ts` (`ERFOLGE`, `ERFOLGS_ARTEN`, `erfolgeAusSpace`, `erfolge`, `erfolgeKatalogPruefen`), `questLog(stand, eigene)` füllt die Erfolge; im Widget `spiel-hud` die Liste der Erfolge im Quest-Log und Bild, Name und Abzeichen im Charakter; `views/spiel-hud-host.tsx` liest `Group.data.erfolge` und reicht dazu die eigenen Tätigkeiten des Space an den Spielstand (14.6, Regel 1). Tests: `tests/erfolge.test.ts`, `tests/spiel.test.ts`, Browser `e2e-td/spiel-hud.spec.ts` (TESTPLAN F3).

### 14.10 Folgequests und Reihen (Schritt 6)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass eine Quest auf eine andere folgt?

Sie wird Teil einer **Reihe**. Timo am 03.10.2026: *"Einzelquest oder Reihe (Hochbeet: Rahmen, füllen, bepflanzen). Abschluss der Reihe gibt einen Bonus, meist ein Item."* Eine Quest nennt die Quest davor; aus diesen Verweisen ergibt sich die Reihe. Wer die vorige Quest abgeschlossen hat, kann die nächste annehmen. Wer alle Teile abgeschlossen hat, bekommt den Erfolg der Reihe (14.9). Der Bonus ist ein Abzeichen, keine XP: So hängt die XP einer Teilnahme an keiner Vorgeschichte (Recherche 08, Multiplikatoren). Das Item als Lohn folgt in einem eigenen Schritt.

#### Eintrag: was die Quest neu trägt

| Feld | Schicht | Zweck |
|---|---|---|
| `nach` | Darstellung `item-ref` auf `quest`, Formular „Kommt nach“ | die Quest davor (`item:<id>`); macht die Quest zur Folgequest |
| `abStufe` | Darstellung `number`, Formular „Ab Stufe“ | Stufe im Leben, ab der man die Quest annimmt |

Beide Felder stehen in `data`. Antons Register zeichnet sie im Formular; eine Naht braucht es nicht.

#### Regeln

1. **Die Reihe ergibt sich, sie wird nie gespeichert:** `reihen(quests)` in td-core folgt den Verweisen `nach`. Eine Reihe beginnt bei einer Quest ohne `nach`, der mindestens eine andere folgt; sie heißt wie ihre erste Quest. Jede Quest kennt ihren Platz („Teil 2 von 3“).
2. **Annehmen:** `darfAnnehmen(quest, stand)` sagt ja oder nennt den Grund: „Erst ‚Rahmen bauen‘ abschließen“, „Ab Stufe 3 im Leben“. Die vorige Quest zählt, wenn sie für diesen Menschen bestätigt ist. Wer die Quest angelegt hat, darf sie immer annehmen. **Beobachten geht immer.** Eine schon angenommene Teilnahme bleibt.
3. **Die XP zählen aus der Bestätigung**, wie bisher. Die Voraussetzung ist ein Wegweiser in der Oberfläche, kein Tor für die Wertung.
4. **Erfolg der Reihe:** `erfolge` (14.9) führt je Reihe einen Erfolg „Reihe: <erste Quest>“ mit dem Weg „2 von 3“. Er erscheint, sobald der Mensch einen Teil der Reihe angenommen oder beobachtet hat, und ist erreicht, wenn alle Teile für ihn bestätigt sind.
5. **Unbekanntes bleibt sichtbar:** Fehlt die Quest davor, steht „Quest davor nicht gefunden“ da, und die Quest bleibt annehmbar. Ein Kreis in den Verweisen (A nach B, B nach A) bildet keine Reihe; die Quests bleiben einzeln, mit dem Hinweis „Kreis in der Reihe“. Verzweigt eine Reihe (zwei Quests nach derselben), gehören beide Zweige dazu.
6. **In der Quest:** ein Abschnitt „Reihe“ mit allen Teilen, ihrem Stand für mich (abgeschlossen, offen, diese) und einem Tipp zur jeweiligen Quest. Wer die Quest angelegt hat, sieht den Knopf **„Folgequest anlegen“**. Er öffnet das Formular mit vorbelegtem „Kommt nach“ (Antons `startCreate`).
7. **Im Quest-Log** steht bei einem Teil einer Reihe „Teil 2 von 3“.
8. **Reihen tragen nicht:** XP-Bonus, Fristen, Zwang zur Reihenfolge beim Bestätigen, Strafen für Abbruch.

**Naht:** keine. td-core (`spiel.ts`), Darstellung der Quest in `type-register.tsx` (unsere Schicht), `QuestSeite` in td-ui, `spiel-hud`.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** in td-core `reihen.ts` (`reihen`, `darfAnnehmen`, `reiheFuer`), die Quest trägt `nach` und `abStufe`, der Spielstand `reihen`, die Erfolge die Art `reihe` und je begonnener Reihe einen Erfolg (`reihenErfolge`); in td-ui der Abschnitt Reihe und die Sperre in `QuestSeite`, „Teil 2 von 3“ im Quest-Log; in der App die Felder „Kommt nach“ (`item-ref`) und „Ab Stufe“ in der Darstellung der Quest und `views/use-spielstand.ts`, die eine Quelle des Spielstands für HUD und Quest. Antons Feed-Karte zeigt „Kommt nach“ von selbst. Tests: `tests/reihen.test.ts`, `tests/erfolge.test.ts`, `src/quest-reihe.test.tsx`, Browser `e2e-td/reihe.spec.ts` (TESTPLAN F4).

### 14.11 Items (Schritt 7, erste Fassung)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Erfolg ein Item trägt?

Wer den Erfolg erreicht, besitzt das Item. Timo am 03.10.2026: *"Abschluss der Reihe gibt einen Bonus, meist ein Item … Bogenschütze Stufe 10 gibt den goldenen Bogen."* Das Item ist die sichtbare Gestalt eines Erfolgs und verweist auf ihn; so bleibt eine Quelle der Wahrheit (Recherche 08, Items und Badges). Es wird verdient, nie gezogen, nie gekauft.

#### Eintrag: ein Item (Katalog `ITEMS` in td-core)

| Feld | Zweck |
|---|---|
| `id@version` | Schlüssel wie bei Tätigkeiten und Erfolgen |
| `name` | „Goldener Bogen“ |
| `platz` | einer von acht Plätzen am Avatar (`ITEM_PLAETZE`): Kopf, Haar, Gesicht, Oberteil, Beine, Schuhe, Hand, Begleiter |
| `symbol` | Name aus Antons Symbol-Register oder ein Emoji |
| `stufe` | eine von sechs (`ITEM_STUFEN`): gewöhnlich, ungewöhnlich, selten, episch, legendär, einmalig; jede mit ihrer Farbe aus der Farbleiter der Spiele |

**Wer ein Item trägt:** ein Erfolg über `item` (Schlüssel), und eine Reihe über das Feld **„Item für die Reihe“** (`reiheItem`, Auswahl aus dem Katalog) an ihrer ersten Quest; der Erfolg der Reihe trägt es dann.

#### Erste Fassung des Katalogs

| Schlüssel | Name | Platz | Stufe | getragen von |
|---|---|---|---|---|
| `goldener-bogen@1` | Goldener Bogen | Hand | episch | Erfolg Bogenschütze |
| `gaertnerhut@1` | Gärtnerhut | Kopf | ungewöhnlich | wählbar für Reihen |
| `schmiedehammer@1` | Schmiedehammer | Hand | selten | wählbar für Reihen |
| `saege@1` | Säge | Hand | ungewöhnlich | wählbar für Reihen |
| `teeschale@1` | Teeschale | Begleiter | ungewöhnlich | wählbar für Reihen |

#### Regeln

1. **Eine Quelle:** `ITEMS` in td-core, dazu additiv `Group.data.items` des Space; ein Schlüssel des Kerns bleibt beim Kern.
2. **Verdient, nie gespeichert:** `items(erfolge)` gibt die Items aller erreichten Erfolge. Ein Item hält, solange sein Erfolg hält.
3. **Kein Zufall, kein Kauf, kein Tausch;** ein Item ist an den Menschen gebunden.
4. **Sichtbar:** im Reiter Charakter ein Abschnitt **Items**, nach Platz geordnet, mit einem Rahmen in der Farbe der Stufe. Im Quest-Log zeigt ein Erfolg, welches Item er bringt, auch solange er offen ist. In der Quest zeigt die Reihe ihren Lohn.
5. **Unbekanntes bleibt sichtbar:** Ein unbekannter Schlüssel am Erfolg zeigt „Item unbekannt“ und gibt kein Item. Ein unbekannter Platz steht unter „Sonstiges“, eine unbekannte Stufe gilt als gewöhnlich.
6. **Items tragen nicht:** Werte oder Wirkung auf XP, einen Anteil im Netzwerk („3 % tragen dies“, braucht eine Zählung), das Anlegen am gezeichneten Avatar, die persönliche Gestalt aus dem Item-Generator. Das sind eigene Schritte.

**Naht:** keine. td-core (`items.ts`, `erfolge.ts`, `spiel.ts`), Darstellung der Quest in `type-register.tsx` (ein Feld), `spiel-hud` und `QuestSeite` in td-ui.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** in td-core `items.ts` (`ITEMS`, `ITEM_PLAETZE`, `ITEM_STUFEN`, `ITEM_AUSWAHL`, `itemAus`, `itemVon`, `items`, `itemsAusSpace`, `itemsKatalogPruefen`), bewusst ohne Import aus `erfolge.ts`, damit das Formular nur den Katalog in den Hauptteil zieht; der Erfolg trägt `item`, die Quest `reiheItem`, die Reihe ihr Item in `reiheFuer`. In td-ui `spiel-symbol.tsx` (`ItemZeichen`), der Abschnitt Items im Charakter, „bringt: …“ am Erfolg, „Lohn der Reihe“ in der Quest. Antons Register zeichnet „Item für die Reihe“ mit vier Einträgen als Pillen. Das Formular bietet die Items des Kerns; eigene Items des Space trägt in dieser Fassung ein eigener Erfolg. Tests: `tests/items.test.ts`, `src/quest-reihe.test.tsx`, Browser `e2e-td/reihe.spec.ts` und `e2e-td/spiel-hud.spec.ts` (TESTPLAN F3, F4).


### 14.12 Das Gamification Dashboard (Schritt 8, Modul)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Space das Modul Gamification Dashboard führt?

**Berichtigt am 04.10.2026:** Bis proto-94 hieß das Modul „Dashboard“ mit der Kennung `dashboard`. Timo: *"Das ist nicht einfach nur ein Dashboard, sondern das ist das Gamification Dashboard. Das darf man nicht verwechseln. Es gibt verschiedene Dashboards."* Name und Kennung heißen seitdem „Gamification Dashboard“ und `gamification-dashboard`; ein Space, der unter der alten Kennung gewählt hatte, behält sie in `Group.data.modules`, sie wird nicht mehr gezeigt (Spec 01, Regel 5), und er nimmt das Modul neu dazu.

Er bekommt einen Reiter, auf dem die Bausteine des Real Life Game ineinanderspielen. Timo am 01.10.2026: *"Komponenten wie ein Skilltree … Questlog … Avatar … die spielen ineinander, verbunden mit einem Dashboard, was wiederum ein Modul ist."* Am 04.10.2026: *"ein Dashboard als Modul, auf dem Bausteine wie Erfahrungspunkte, Level, Fähigkeitenbaum und Quest-Log stehen."* Am 03.10.2026 zum Quest-Dashboard: *"beste Quests … was man mal gemacht haben muss"*, eine Rangliste über Quests, nie über Menschen.

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Modul `gamification-dashboard`, Name „Gamification Dashboard“, nicht von selbst an | App | unsere Schicht `trustdonation` in `apps/reference/src/module-register.tsx`, die Fläche nachgeladen |
| Verzeichnis-Eintrag, Beta | td-core | `ERWEITERUNGEN` mit `art: "modul"`; die Wahl trifft der Space in `Group.data.modules` wie bei jedem Modul |
| Bausteine | td-ui | `spiel-bausteine.tsx`: Stufe, Charakter, Skilltree, Quest-Log, Erfolge; dieselben Bausteine zeigt das Fenster des HUD |
| Fläche | td-ui | Einstieg `@trustdonation/ui/gamification-dashboard`: die Bausteine als Karten, auf dem Handy untereinander, breit in zwei Spalten |
| Quests im Space | td-core | `questRangliste(quests, teilnahmen)`: je Quest die Zahl der Menschen, die sie angenommen, gemeldet oder abgeschlossen haben; die fünf mit den meisten oben |
| Als Nächstes für mich | td-core | die Quests, die ich jetzt annehmen kann (`darfAnnehmen`) und noch nicht angenommen habe, höchstens drei |

#### Regeln

1. **Eine Quelle:** Der Spielstand kommt aus `useMeinSpielstand`, die Teilnahmen aller aus den Records `attends`. Die Bausteine rechnen nichts.
2. **Dieselben Bausteine wie im HUD:** Was im Fenster des HUD steht, steht auch hier, aus einer Datei. Das HUD bleibt ein Widget für sich.
3. **Rangliste über Quests, nie über Menschen:** Die Zahl zählt Menschen je Quest. Kein Name, keine XP, keine Stufe eines anderen erscheint.
4. **Ein Tipp auf eine Quest öffnet sie.**
5. **Ohne Anmeldung:** Stufe 1, die Einladung mitzuspielen, die Quests im Space bleiben sichtbar.
6. **Fehlt dem Connector die Teilnahme (keine Records),** steht dort sachlich „Hier lassen sich keine Teilnahmen lesen“, die übrigen Bausteine bleiben.
7. **Das Gamification Dashboard trägt nicht:** eine eigene Wahl und Reihenfolge der Bausteine (Personalisierung, eigener Schritt), Bausteine anderer Module, Benachrichtigungen, Fristen.

**Naht:** keine neue. Eine Zeile in der eingetragenen Schicht `trustdonation` in `module-register.tsx` (NAEHTE.md), wie KI und Begleitung.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** in td-core `rangliste.ts` (`questRangliste`, `naechsteQuests`) und der Verzeichnis-Eintrag `gamification-dashboard` (Beta); in td-ui `spiel-bausteine.tsx` (`QuestLogBaustein`, `SkilltreeBaustein`, `CharakterBaustein`, `ErfolgsListe`, `Balken`, `Abschnitt`), aus dem Fenster des HUD herausgelöst, und der Einstieg `@trustdonation/ui/gamification-dashboard`; in der App `views/gamification-dashboard-view.tsx` und das Modul in der Schicht `trustdonation` von `module-register.tsx`, nachgeladen. Tests: `tests/rangliste.test.ts`, `src/module-register-td.test.ts`, Browser `e2e-td/gamification-dashboard.spec.ts` (TESTPLAN F5).


### 14.13 Das Gamification Dashboard nach eigener Wahl (Schritt 9)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Mensch sein Gamification Dashboard einrichtet?

Er sieht die Bausteine, die er gewählt hat, in seiner Reihenfolge. Timo am 01.10.2026: *"die einen wollen so, die anderen so."* Und am 06.05.2026 zur Personalisierung: kein Überladen, nur was für den Space zählt.

#### Eintrag

| Was | Schicht | Wo |
|---|---|---|
| Die Bausteine des Gamification Dashboards | td-core | `GAMIFICATION_BAUSTEINE`: Stufe, Als Nächstes für dich, Quests im Space, Quest-Log, Erfolge, Charakter, Skilltree |
| Die Wahl | App | `{ reihenfolge, aus }` im Speicher des Browsers auf diesem Gerät, je Space und Mensch (`td:gamification-dashboard:<space>:<mensch>`) |
| Was sichtbar ist | td-core | `gamificationAnordnung(wahl)`: die gewählte Reihenfolge, dann neue Bausteine am Ende, ohne die ausgeblendeten |
| Einrichten | td-ui | Knopf **„Anpassen“** oben im Gamification Dashboard: je Baustein ein Schalter, Sortieren durch Ziehen am Griff wie in Antons Space-Dialog, dazu „nach oben“ und „nach unten“ für Tastatur und Handy, „Zurücksetzen“ |

#### Regeln

1. **Eine Quelle:** `GAMIFICATION_BAUSTEINE`. Die Fläche zeigt, was `gamificationAnordnung` liefert.
2. **Ohne Wahl** stehen alle Bausteine in der Reihenfolge der Liste, wie bisher.
3. **Neue Bausteine** erscheinen am Ende, sichtbar. **Eine unbekannte Kennung** in der Wahl bleibt erhalten und wird nicht gezeigt.
4. **Alles ausgeblendet:** Der Hinweis „Alle Bausteine sind ausgeblendet“ führt zu „Anpassen“.
5. **Auf diesem Gerät:** Die Wahl gilt im Browser, in dem sie getroffen wurde; am Handy darf das Gamification Dashboard anders aussehen als am Rechner. Fehlt der Speicher (privates Fenster), gilt die Liste ohne Wahl.
6. **Die Wahl trägt nicht:** eine Synchronisation über Geräte (dafür fehlt bei Anton ein privater Ort für Einstellungen je Mensch; Wunsch an Anton), Bausteine anderer Module wie Kalender oder Karte (eigener Schritt), eine Vorgabe des Space für alle.

**Naht:** keine.

**Freigegeben:** Timo, 2026-10-04

**Gebaut am 04.10.2026:** in td-core `gamification-anordnung.ts` (`GAMIFICATION_BAUSTEINE`, `gamificationAnordnung`, `gamificationReihenfolge`, `gamificationWahlNeu`, `gamificationWahlAus`, `verschieben`, `einordnen`); in td-ui „Anpassen“ in `gamification-dashboard.tsx` mit `wahl` und `onWahl`; in der App `views/gamification-dashboard-view.tsx` mit dem Speicher des Browsers unter `td:gamification-dashboard:<space>:<mensch>`. Tests: `tests/gamification-anordnung.test.ts`, `src/gamification-dashboard.test.tsx`, Browser `e2e-td/gamification-dashboard.spec.ts` (TESTPLAN F5). **Wunsch an Anton:** ein privater Ort für Einstellungen je Mensch, der über Geräte synchronisiert, etwa eine Capability `PreferencesCapable` mit `get/observe/updatePreferences(namespace)`.

### 14.14 Die Spielwelt: Herbarium am Tag, Himmel in der Nacht

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Mensch sein Spiel öffnet: was sieht er, wie bewegt er sich darin, und was zeigt ihm eine bestätigte Tat?

Timo am 06.10.2026: *„Das, was wir haben, ist wirklich nur platt … Wir brauchen was, wo die Menschen so ein Aha-Effekt haben … boah, geil, das ist mein Leben. Yeah, da mache ich weiter.“* Grundlage: sechs Recherchen und der Bericht `10-vision/…/07-Gamification-Recherche/10-SPIEL-OBERFLAECHE.md`, drei gezeichnete Wege auf der Leinwand https://claude.ai/artifact/Bu2pGZW4QXpu8JHxy3rdqb. Timo wählte am 07.10.2026 die Mischung: **Herbarium im hellen Modus, Himmel im dunklen, dieselben sechs Formen.**

Heute zeigt das Spiel seine Rechnung als Listen mit Balken (HUD, großes Fenster, Dashboard). Die Rechnung bleibt, wie sie ist (14.5 bis 14.11). Neu ist, wie sie sich zeigt: **eine Welt mit zwei Gesichtern.** Am Tag ein Herbarium auf Papier: in der Mitte die Lebensblüte mit sechs Blättern, um sie wachsen die Bereiche als Zweige mit Blättern und Früchten. In der Nacht derselbe Aufbau als Himmel: sechs Sternbilder um das Ich, die Bereiche als Sternketten. Gleiche Plätze, gleiche Formen, gleiche Zahlen; nur die Haut wechselt mit dem Modus der App.

#### Eintrag: die Welt (eine Quelle, td-core `spiel-welt.ts`)

| Feld | Schicht | Zweck |
|---|---|---|
| je Lebens-Attribut `form` | td-core | ein Zeichen, das als Blütenblatt und als Stern lesbar ist: Seele **Spirale**, Bewusstsein **Ring**, Geist **Raute**, Körper **Dreieck**, Soziales **Paar** (zwei Kreise), Gemeinschaft **Gruppe** (drei Punkte) |
| je Lebens-Attribut `platz` | td-core | fester Winkel im Kreis, im Uhrzeigersinn ab oben: Seele, Bewusstsein, Geist, Körper, Soziales, Gemeinschaft. Die inneren oben, die äußeren unten |
| je Lebens-Attribut `farbe.tag`, `farbe.nacht` | td-core | aus der Recherche (Herbarium hell, Himmel dunkel), je mindestens 3 : 1 zum Grund; nie Farbe allein, immer mit Form, Name und Platz |
| je Lebens-Attribut `worte` | td-core | fünf Stufenwörter für die Stufen 1 bis 4, 5 bis 9, 10 bis 19, 20 bis 34, ab 35 (Liste unten); ab 35 bleibt das Wort, die Zahl wächst weiter |
| `ebenen` | td-core | wie viele Ebenen der Bereiche zugleich offen stehen: **zwei** |
| Anordnung der Bereiche | td-core | radial um die Mitte, aus dem Baum des Spielpakets (`bereichsKette`), Winkel und Abstand aus `d3-hierarchy`; jeder Bereich hält seinen Platz, solange das Paket gleich bleibt |
| Darstellung Tag und Nacht | td-ui | `@trustdonation/ui/spiel-welt`, eine Komponente, zwei Häute (`tag`, `nacht`), gezeichnet als SVG |

**Stufenwörter (Vorschlag, Timo entscheidet die Wörter):**

| Attribut | 1–4 | 5–9 | 10–19 | 20–34 | ab 35 |
|---|---|---|---|---|---|
| Seele | suchend | offen | warm | gütig | leuchtend |
| Bewusstsein | bemerkend | aufmerksam | achtsam | gegenwärtig | hellsichtig |
| Geist | neugierig | lernend | wach | klar | weise |
| Körper | regsam | kräftig | ausdauernd | stark | unermüdlich |
| Soziales | freundlich | nahbar | verbunden | vertraut | herzlich |
| Gemeinschaft | dabei | mitwirkend | tragend | verbindend | wegbereitend |

#### Was man sieht und tut

1. **Die Kapsel unten mittig** ersetzt das HUD: Stufenring der Lebensstufe, darin die eine verfolgte Quest. Antippen öffnet das Blatt **„Heute für dich“** (bis zu drei Quests aus „Als Nächstes“). Hochziehen öffnet die **fünf Räume** an festen Plätzen: **Weg** (Quests), **Tagebuch** (bestätigte Taten als Erinnerungen), **Ich** (Mitte), **Netz** (die Bereiche groß), **Gefährten**. Auf dem Rechner kommt das Spiel als eigener Raum, die Kopfzeile der App bleibt.
2. **Der Raum „Ich“:** in der Mitte das Licht des Menschen (Profilbild, darum ein Kranz aus den sechs Farben; die zwei stärksten Attribute prägen ihn; darunter ein Band mit einem Zeichen je Erfolg). Um ihn die sechs Attribute mit Stufenwort, kleiner Zahl und einem Satz, der **Stimme**, aus den letzten bestätigten Taten. Außen die Bereiche zwei Ebenen tief, Größe nach XP.
3. **Tiefer gehen:** Tippen auf einen Bereich rückt ihn in die Mitte und zeigt seine nächsten zwei Ebenen; die Mitte führt zurück. Vier bis zehn Ebenen bleiben so lesbar, ohne alles auf einmal.
4. **Der offene Rand:** Bereiche ohne XP neben gelebten stehen als **Silhouette mit Namen** (blasse Knospe, blasser Stern), dahinter Nebel. Was weiter weg liegt, zeigt der Nebel nicht. Ein neues Spielpaket wächst außen an.
5. **Jede Zahl erklärt sich:** Tippen auf eine Zahl zeigt ihren Weg, für eine Tat `10 × h × (K + G + S + I)` mit den Werten, für eine Stufe die Schwelle aus `xpFuerStufe`.
6. **Gefährten:** wer meine Taten bestätigt hat, mit der Zahl gemeinsamer Taten und der jüngsten Erinnerung („Mit Anna: das Hochbeet im Oktober“). Am Tag als Vögel an den Zweigen, in der Nacht als kleine Sterne, verbunden mit der Tat.
7. **Eine Tat fließt:** Wird eine Teilnahme bestätigt, zeigt die Welt beim nächsten Öffnen den Weg der XP von unten nach oben: neues Blatt oder neuer Stern am Bereich, das Licht wandert die Kette hinauf, dann in die Attribute, mit kleinen Marken (+168, +80 …). Steigt eine Stufe, schreibt sich das neue Wort. Taucht ein Nachbar aus dem Nebel auf, erscheint er zuletzt. Antippen springt ans Ende. Mit reduzierter Bewegung (Systemeinstellung oder eigener Schalter) steht statt des Flugs eine kurze Liste.

#### Regeln

1. **Eine Quelle je Frage:** Formen, Plätze, Farben und Wörter stehen allein in `spiel-welt.ts`; die Zahlen kommen allein aus `spielstand` (14.6). Die Welt rechnet nichts selbst; ein Test hält fest, dass die Anzeige dieselben Stufen zeigt wie `stufeAus`.
2. **Was eine Tat bewirkt hat, wird gerechnet, nie gespeichert:** der Spielstand mit und ohne die zuletzt bestätigte Teilnahme, der Unterschied ist die Kaskade. Gesehen merkt sich der Browser je Mensch (wie die Wahl im Dashboard).
3. **Zwei Ebenen, nie mehr:** Die Welt zeigt höchstens zwei Ebenen der Bereiche offen und die Silhouetten der direkten Nachbarn.
4. **Unbekanntes bleibt sichtbar:** Ein Bereich ohne Platz im Paket oder ein unbekanntes Attribut erscheint mit neutraler Form und seinem Namen, nie gar nicht.
5. **Weiße Mechanik bleibt:** Nichts welkt, nichts verfällt; ruht ein Bereich, ruht er still. Keine Ranglisten, keine Vergleiche, keine Serien, kein Zufallspreis, keine Zählung gegen die Zeit. Klang ist anfangs aus.
6. **Barrierefreiheit:** Jedes Attribut mit Form, Name, Platz und Helligkeit; Text 4,5 : 1, Formen 3 : 1; Knöpfe ab 44 px; die Welt ist auch als Liste bedienbar (Tastatur und Vorlesen), das Bild ist ihre Ergänzung.
7. **Budget:** Die Welt wird nachgeladen; Layout mit `d3-hierarchy`, Bewegung mit Motion über `LazyMotion`; kein three.js, kein PixiJS, kein Lottie, kein Rive in dieser Fassung.
8. **Was die Welt nicht trägt:** keine eigene Rechnung, keine Daten anderer Menschen außer Namen und Bild der Gefährten, die ihre Bestätigung ohnehin zeigen; keine Veröffentlichung (die Freigabe im Real Life Profil bleibt ein eigener Schritt, 14.9 Regel 6).

#### Reihenfolge

1. Die Welt in td-core (Formen, Plätze, Farben, Wörter, Anordnung, Kaskade aus dem Unterschied), mit Tests.
2. Der Raum „Ich“ in beiden Häuten, mit Tiefergehen, Rand und Rechenweg.
3. Die Kapsel mit „Heute für dich“ und den fünf Räumen; HUD und großes Fenster gehen darin auf. Das Dashboard bleibt als ruhiger Ort.
4. Die Kaskade nach einer Bestätigung.
5. Das Licht und das Band am Avatar, die Gefährten.

**Naht:** keine neue. Alles liegt in td-core, td-ui und unserer Bindung `views/spiel-hud-host.tsx`.

**Freigegeben:** Timo, 2026-10-07

**Schritte 1 und 2 gebaut am 07.10.2026:** td-core `spiel-welt.ts` (`WELT_ATTRIBUTE`, `WELT_GRUND`, `WELT_RADIUS` mit Kranz, `stufenwort`, `weltAnordnung`, `weltZurueck`, `kaskade`, `kaskadeSeit`, `gefaehrten`, `stimme`); td-ui `spiel-welt.tsx` (`SpielWelt` mit `FormZeichen`, Tafel, zwei Häuten nach der Klasse `dark`), im großen Fenster als erster Reiter „Ich“; Skilltree und Attribute gehen darin auf, Abzeichen und Items stehen unter „Erfolge“. Die Plätze: Seele oben links, Bewusstsein oben, Geist oben rechts, Körper unten rechts, Soziales unten, Gemeinschaft unten links. Tests: `td-core/tests/spiel-welt.test.ts`, `apps/reference/src/spiel-welt.test.tsx`, Durchgang F3.

**Schritt 3 gebaut am 07.10.2026:** Die Kapsel ersetzt das HUD (`SpielHud` in `spiel-hud.tsx`): Stufenring und verfolgte Quest (`verfolgteQuest`: die jüngste angenommene oder gemeldete, sonst die erste aus `naechsteQuests`); Antippen öffnet das Blatt „Heute für dich“, Hochziehen die Welt. Das Fenster trägt die fünf Räume (`RAEUME`) unten unter dem Daumen: Weg (Als Nächstes, Quest-Log, Erfolge), Tagebuch (Taten mit Rechenweg, Abzeichen und Items über `AbzeichenUndItems`), Ich, Netz (`SpielWelt netz`), Gefährten (`gefaehrten` aus `use-spielstand.ts`, Namen aus den Mitgliedern des Space). Das Gamification Dashboard bleibt der ruhige Ort.

**Schritt 4 gebaut am 07.10.2026:** Die Kaskade. Die Bindung `spiel-hud-daten.tsx` merkt sich je Space und Mensch, welche bestätigten Quests gesehen sind (`td:spiel-gesehen:<space>:<mensch>`; beim ersten Mal gilt alles schon Bestätigte als gesehen) und rechnet mit `kaskadeSeit` aus den Eingaben des Spielstands, was neu ist. Die Kapsel zeigt „Neu“ und führt in die Welt; `SpielWelt` legt eine Schicht mit Funken, Lichtlinien (Zweig zum Ast, Ast ins Bild, Bild in die Attribute) und Marken darüber, im Takt von 650 ms, CSS-Animationen ohne Bibliothek, mit `prefers-reduced-motion` sofort am Ende. Die Tafel „Neu bestätigt“ nennt Tat, Rechenweg, Gewachsenes und Stufen. Die Teilnahme trägt seit Schritt 3 ihre Zeit (`zeit`, `nachZeit`).

**Schritt 5 gebaut am 07.10.2026:** Das Band und die Gefährten in der Welt. `gefaehrten` nennt je Gefährten den Bereich, in dem ihr am meisten getan habt (Anteile der Tätigkeiten aller gemeinsamen Quests). `SpielWelt` zeigt ihn dort (am nächsten sichtbaren gelebten Oberbereich, höchstens drei je Bereich), am Tag als Vogel, in der Nacht als Stern; Antippen zeigt die gemeinsamen Taten. Das Band trägt je erreichtem Erfolg ein gesticktes Zeichen unten am Kranz (höchstens zwölf), die Tafel nennt sie. Damit ist die Reihenfolge aus 14.14 vollständig gebaut.

---

## Teil 15: Die Musik-Werkstatt (Track-Forge als Modul)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Space die Musik-Werkstatt führt?

Timo am 05.10.2026: *"Wir bauen es in den Real Life Stack als Modul, wir bauen ein richtig, richtig cooles Modul, dann können es alle nutzen, Anton, Emil, jeder, der Bock hat."* Vorlage ist Track-Forge (`lichtungooo/track-forge`, lokal `20-repos/track-forge`), ein Python-Werkzeug, das am 05.10.2026 vier Musikordner nach festen Regeln aufgeräumt hat: Klarnamen, 432 Hz, Tags, Cover, Stil und Jahr. Die Regeln stehen dort in `REGELN.md`.

Die Werkstatt hat zwei Teile, wie das KI-Modul (13.10): **die Fläche im Space** (für alle im Netzwerk, im Stil des Stacks) und **den Werkstatt-Dienst auf dem eigenen Rechner** (der Track-Forge-Kern mit allen Regeln). Der Grund ist hart: Ein Browser kann keine Musikdatei auf der Platte wandeln, kein ffmpeg starten, keinen Ordner wie `D:\Music` durchgehen, und Beatport, Discogs und iTunes nehmen Anfragen aus fremden Seiten nur teilweise an. Der Dienst kann das alles, und **die Musik verlässt dabei nie den Rechner**.

### 15.1 Der Registereintrag

Eine Zeile in der vorhandenen Schicht `trustdonation` in `apps/reference/src/module-register.tsx` (Naht schon eingetragen, `NAEHTE.md` Zeile 124).

| Feld | Wert | Grund |
|---|---|---|
| `id` | `musik-werkstatt` | ASCII, zugleich URL-Segment |
| `label` | Musik-Werkstatt | Anzeigename |
| `icon` | `Music` | |
| `enabledByDefault` | `false` | Ein Space wählt sie bewusst |
| `fill` / `frame` | `bleed` / `bare` | Ordnerbaum links, Arbeitsfläche rechts, volle Breite |
| `presents` | **leer** | Die Werkstatt ist keine Sicht auf Items |

### 15.2 Was man sieht: TrackForge, eine Maske

Berichtigt am 05.10.2026. Die erste Fassung (gebaut in `aaaf15d5`) hatte links einen Ordnerbaum und rechts fünf Reiter. Timo nach dem ersten Blick: *"Sämtliche Einstellungen, alles in einer Maske … sehr schnell zack, zack, zack, Ordner anwählen, ein paar Häkchen setzen. Und sodass man alles, was wir bisher gebaut haben im TrackForge, umsetzen kann. Und ich würde es auch gerne TrackForge nennen … orientieren an anderen User Interfaces, die sowas richtig gut können."* Vorbilder nach einer Recherche: Lexicon DJ (sichtbare Liste benannter Korrekturen, erst prüfen, dann bestätigen), ImageOptim und Mixed In Key (ein Fenster, Zeilen füllen sich live mit Zustand), A Better Finder Rename (alt und neu als Spalten), MusicBrainz Picard und Meta (Inspektor für die gewählte Zeile), HandBrake (Vorlagen). Vermieden wird, was Mp3tag und Yate schwer macht: Symbolleisten ohne Worte, Optionen in Menüs, Einstellungen, die einen Lauf still verändern.

**Der Name:** Das Modul heißt **TrackForge**, Id `trackforge` (noch in keinem Space gespeichert, darum jetzt umbenannt).

**Berichtigt am 06.10.2026 (dritte Fassung).** Die zweite Fassung (live in proto-98) hatte links eine Rezept-Spalte mit je einem Satz und die Werkstatt-Einstellungen darunter, dazu mehrere Scrollflächen nebeneinander. Timo: *"UX ist ja mittlere Katastrophe … mit diesen Scrollbalken darunter, du hast die ganze Seite Platz. Es ist überhaupt absolut null übersichtlich."* Nach einer zweiten Recherche (Lexicon DJ, MusicBrainz Picard, Linear Peek, Notion und Airtable Side Peek, Apple Split View, Material 3 List-Detail; Mp3tag als Gegenbeispiel) hat Timo aus drei gezeichneten Vorschlägen **A „Werkbank“ mit C „Vergleichspult“ als Schalter** gewählt (Leinwand: https://claude.ai/artifact/QtnSETc8dSAhmStgKtSEMP).

**Das Bild: Leisten oben, die Tabelle füllt den Rest, ein Knopf unten.**

| Bereich | Was |
|---|---|
| **Quellenleiste** (oben, fest) | großer Umschalter Ordner · Liste · Mix · Shazam · Wunschliste; beim Ordner die Adresszeile mit Unterordnern und „mit Unterordnern“, bei den anderen ihre Eingabe in derselben Leiste |
| **Rezeptleiste** (fest) | je Teil ein Schalter mit einem Wort, die Erklärung im Tooltip; „Klarnamen · Tags“ als fester Teil; Vorlage als Auswahl; rechts das Ziel und das Zahnrad (roter Punkt, wenn etwas fehlt). Am Handy ein Knopf „Rezept · n an“, der ein Blatt von unten öffnet |
| **Tabelle** (füllt den Rest, **die einzige Scrollfläche**) | darüber Filter Alle · Lücken · Doppel · Fehler und der Schalter „Inspektor anheften“; fester Kopf; Zeilen 40 px: Zustand, Cover klein, neuer Name, heutiger Name, Jahr, Stil, Cover-Größe; Lücken rot; leer: die Quellen als große Knöpfe |
| **Inspektor** (rechts, 420 px, als Side Peek) | öffnet mit einem Klick auf eine Zeile, die Tabelle bleibt bedienbar; ↑ ↓ blättert, Esc schließt; Feld · heute · neu, Cover zur Wahl, Name berichtigen. **Angeheftet** (Vorschlag C) bleibt er offen, „Setzen und weiter“ springt zum nächsten Track ohne Cover. Am Handy ein Vollbild |
| **Einstellungen** (Schublade rechts hinter dem Zahnrad) | Dienst, Discogs, Soulseek, ffmpeg, BPM, Musikordner, Korrekturliste, Werkzeuge nachladen |
| **Handeln** (unten, fest) | Zahlen und Hinweise, ein Hauptknopf: „n Tracks schreiben“ → Balken → „Ergebnis öffnen“; bei Listen „n Tracks laden und schreiben“ |

**Fehlt die Werkstatt,** zeigt die Fläche den Download für das eigene System (Windows, Linux) von trustdonation.org/downloads/ und zwei Schritte zum Start.

**Was der Dienst dafür neu braucht:** `lauf` und `vorschau` nehmen das Rezept als Angaben (bisher fest verdrahtet), ein Werkzeug `einstellungen` (Ziel, Korrekturliste, Discogs-Schlüssel nur als „hinterlegt“) und ein Werkzeug `zustand` (Dienst, Discogs, Soulseek). BPM kommt aus dem vorhandenen Kern (`improve`).

**Reihenfolge innerhalb von TrackForge:** erst die Maske mit der Quelle Ordner und dem ganzen Rezept, dann der Inspektor mit Cover-Kandidaten (Phase 3), dann die Quellen Liste, Mix-Link und Shazam mit Soulseek und Wunschliste, dann der Installer.

**15.2 in dieser Fassung freigegeben:** Timo, 2026-10-06 (Wahl „A + C“; zweite Fassung am 05.10.)

### 15.3 Der Werkstatt-Dienst

Track-Forge bekommt eine Schnittstelle auf dem eigenen Rechner: `http://127.0.0.1:8765`, nur von diesem Rechner erreichbar. Dieselben Werkzeuge stehen zugleich als **MCP-Server** bereit, damit ein Agent (Eli, Claude, Kimi) die Werkstatt im Auftrag führt, wie heute im Gespräch.

| Werkzeug | Was | Schreibt |
|---|---|---|
| `ordner` | Laufwerke und Unterordner | nein |
| `bestand` | Zählung und Lücken eines Ordners | nein |
| `vorschau` | Plan alt → neu mit Markierungen | nein |
| `lauf` | Klarnamen, 432 Hz, Tags, Cover, Stil, Jahr in einen **neuen** Ordner; Fortschritt als Datenstrom | ja, nur in den Zielordner |
| `cover_kandidaten`, `cover_setzen` | Kandidaten zeigen, eines wählen | ja, nur im Zielordner |
| `pruefung` | jede fertige Datei auslesen | nein |
| `korrektur` | eine Zeile in die Korrekturliste | ja, nur die Liste |
| `aufraeumen` | Original in den Papierkorb, nach Rückfrage | ja |

Der Dienst wird einmal eingerichtet (Installer wie bei app-scout, Symbol im Startmenü, ffmpeg über winget) und läuft im Hintergrund.

### 15.4 Die eine Quelle

| Was | Wo |
|---|---|
| alle Regeln (Namen, Tags, 432 Hz, Cover, Stil, Jahr, Doppel) | `track-forge/REGELN.md` und der Python-Kern; **die Fläche wiederholt keine Regel** |
| die Werkzeug-Liste | **ein** Register im Dienst; Schnittstelle und MCP leiten sich daraus ab |
| die Formen der Antworten (Plan, Bericht, Kandidat) | `packages/musik-core` (TypeScript, UI-frei): Typen und der Weg zum Dienst, keine eigene Regel |
| die Fläche | `packages/musik-ui` (Slots nach Antons Muster), ohne trustdonation-Abhängigkeit, damit sie 1:1 zu Anton kann (Vorbild `@kreis/core`, `@kreis/ui`) |
| die Adresse des Dienstes | im Browser (`localStorage`), denn er ist je Rechner; Vorgabe `127.0.0.1:8765` |

### 15.5 Regeln

1. **Die Musik bleibt beim Menschen.** Keine Musikdatei geht in den Space, ins Netz oder auf einen Server. Hochladen gibt es nicht.
2. **Das Original bleibt,** bis der Mensch es selbst löscht. Jeder Lauf schreibt in einen neuen Ordner.
3. **Eine fehlende Werkstatt degradiert sichtbar:** Ist der Dienst nicht erreichbar, steht die Fläche und erklärt in zwei Schritten, wie man ihn einrichtet und startet. Nie leer, nie ein Fehler.
4. **Unbekanntes bleibt erhalten:** Ein Feld in einer Antwort des Dienstes, das die Fläche nicht kennt, wird nicht verworfen und erscheint als „weitere Angabe“.
5. **Keine Bewertungen.** Kein Punkt, kein Stern, keine Rangliste für Tracks oder Sammlungen.
6. **Was die Werkstatt nicht trägt:** keine Musikdateien im Netz, keine Schlüssel im Browser (der Discogs-Schlüssel bleibt im Dienst), keine Soulseek-Downloads in der ersten Fassung, kein Item-Typ für Tracks in der ersten Fassung.
7. Kein `did:key`, kein JWS, kein Yjs. Die Grenze gilt hier wie überall.

### 15.6 Später, je mit eigener Freigabe

- **Gemeinsames Musikwissen im Space:** Eine Korrektur oder eine Cover-Wahl, die einer trifft, hilft allen (als Item mit eigener Definition).
- Soulseek-Download, Tracklisten aus Mixen, Shazam, wie Track-Forge sie im Kern schon kann.

### 15.7 Reihenfolge

1. Dienst-Schnittstelle und MCP aus dem einen Werkzeug-Register (im Track-Forge-Repo), mit Tests.
2. `musik-core` und `musik-ui`: Ordnerbaum, Bestand, Vorschau, Lauf, Prüfung.
3. Cover-Raster mit Kandidaten.
4. Installer für den Dienst.

### 15.8 Die Quellen: Liste, Mix, Shazam, Wunschliste

Timo am 06.10.2026: *"Dann mach erstmal alle Funktionen, die es braucht."* Gemeint ist alles, was Track-Forge heute nur auf der Kommandozeile oder in der alten Weboberfläche kann.

**Das Bild bleibt Quelle → Rezept → Ziel.** Oben wählt der Mensch die Quelle: **Ordner** (wie bisher), **Liste** (hineinkopiert oder als TXT, CSV, M3U), **Mix** (Link zu YouTube, SoundCloud oder Mixcloud; die Trackliste kommt aus Kapiteln, Beschreibung und Kommentaren, auf Wunsch aus dem Klang über Shazam), **Shazam** (die eigene Bibliothek, über die Anmeldung im Browser dieses Rechners) und **Wunschliste** (was Soulseek nicht fand). Jede dieser Quellen ergibt eine Liste „Interpret - Titel“ in derselben Liste der Maske. Der Hauptknopf heißt dann „n Tracks laden und schreiben“: Soulseek lädt in den Ordner `<Musikordner>/<Name>`, danach läuft derselbe Lauf mit demselben Rezept wie bei einem Ordner, das Ergebnis liegt in `<Name> (432 Hz)`. Was nicht gefunden wird, landet in der Wunschliste.

| Werkzeug | Was | Schreibt |
|---|---|---|
| `liste_lesen` | Text oder Datei (TXT, CSV, M3U) → Tracks „Interpret - Titel“, Doppelte einmal | nein |
| `mix_tracklist` | Link → Trackliste; mit `klang` über Shazam, Fortschritt als Datenstrom | nein |
| `shazam_bibliothek` | die eigene Shazam-Bibliothek über die Anmeldung im Browser | nein |
| `laden` | Tracks über Soulseek laden, dann der Lauf nach Rezept; Fortschritt als Datenstrom | ja, nur `<Musikordner>/<Name>` und das Ziel |
| `wunschliste`, `wunschliste_entfernen` | was fehlt, und einen Eintrag streichen | nur die Wunschliste |
| `soulseek_einstellungen` | Zugang (geht hinein, nie heraus), Bitrate, Format, Länge, gleichzeitige Downloads | nur die Einstellung |
| `stil_jahr`, `cover_nachzug` | in einem fertigen Ordner nur Stil und Jahr neu, oder nur die Cover neu prüfen | ja, nur im fertigen Ordner |

Regeln: Die Musik bleibt beim Menschen (15.5.1); Soulseek lädt auf seinen Rechner. Zugangsdaten bleiben im Dienst. Die KI im Widget bekommt `liste_lesen`, `mix_tracklist` und `wunschliste`; `laden` nur mit Rückfrage. Die alten Wege `--improve` und `--manual-fix` gehen in Rezept und Inspektor auf und bekommen keine eigene Fläche.

**Im Auftrag vom 2026-10-06 enthalten** (Timo: *"Dann mach erstmal alle Funktionen, die es braucht."*)

**Naht:** keine neue (Registerzeile in der vorhandenen Schicht).

**Freigegeben:** Timo, 2026-10-05

## Teil 16: TaxForge, die Steuer-Werkstatt (Steuer als Modul)

**Frage, die dieser Abschnitt beantwortet:** Was folgt daraus, dass ein Space TaxForge führt?

Timo am 07.10.2026: *"Lass uns sowas bauen wie Taxfix … Da ist mein Ordner, da sind meine ganzen Sachen drin, oder überprüfe noch meine E-Mails. Hol die ganzen Anhänge raus … und dann machen wir mit einem Klick sozusagen die Steuer."* Und: *"Ist natürlich super für NGOs, für Organisationen, die unsere Plattform nutzen."* Und: *"Es ist wichtig, dass es sehr, sehr usability-freundlich ist."*

Vorlage ist der Lauf vom selben Tag: die Rechnung 2025 und 2026 für Kollektiv Lichtung e.V. Eli hat vier Postfächer durchsucht, Rechnungen geholt, Spenden über die offene Schnittstelle von Open Collective gezogen, 19 Kontoauszüge ausgelesen, jeden Auszug auf den Cent mit seinem Kontostand abgeglichen und die Einnahmen-Überschuss-Rechnung in der Form des Vorjahrs aufgestellt. Die Werkzeuge dazu liegen heute als Skripte in `D:\Documents\60-69 System\61 Prozess\` (`email_suche.py`, `euer_lichtung.py`).

Die Werkstatt hat zwei Teile, wie TrackForge (Teil 15): **die Fläche im Space** und **den Werkstatt-Dienst auf dem eigenen Rechner**. Der Grund ist derselbe und hier noch härter: Belege, Kontoauszüge, Postfach-Zugänge und das ELSTER-Zertifikat gehören dem Menschen oder dem Verein. Ein Browser liest kein Postfach über IMAP und kein PDF auf der Platte, und ELSTERs Schnittstelle ERiC ist eine Programmbibliothek, die nur auf dem Rechner läuft. **Die Unterlagen verlassen dabei nie den Rechner.**

Der Lauf hat fünf Schritte, jeder ist ein Werkzeug: **Sammeln → Sichten → Fragen → Rechnen → Erklären.** Der eine Klick, von dem Timo spricht, ist die Freigabe am Ende: Der Mensch sieht das Ganze und gibt es frei.

### 16.1 Der Registereintrag

Eine Zeile in der vorhandenen Schicht `trustdonation` in `apps/reference/src/module-register.tsx` (Naht schon eingetragen).

| Feld | Wert | Grund |
|---|---|---|
| `id` | `taxforge` | ASCII, zugleich URL-Segment |
| `label` | TaxForge | Timos Wahl am 07.10.2026, passend zu TrackForge und Real Life Forge |
| `icon` | `Receipt` | |
| `enabledByDefault` | `false` | Ein Space wählt sie bewusst |
| `fill` / `frame` | `bleed` / `bare` | volle Breite wie TrackForge |
| `presents` | **leer** | In der ersten Fassung keine Sicht auf Items |

### 16.2 Woher die Felder kommen

**Die eine Quelle für Formulare, Felder, Kennzahlen und Prüfregeln ist ELSTER selbst.** Mit dem kostenlosen Entwickler-Zugang (Hersteller-ID) liefert ELSTER zu ERiC für jede Erklärungsart die Schemata mit allen Feldern, Kennzahlen und Plausibilitätsprüfungen, jedes Jahr neu gepflegt. Der Dienst liest sie ein; daraus entstehen Fragen, Ausfüllzettel und später das Senden.

Masken anderer Programme (Taxfix, WISO, Steuerbot) nehmen wir als **Vorbild für die Bedienung**, nie als Quelle für Felder: Ihre Oberflächen sind geschützt, sie liefern keine lesbare Felddefinition, und sie veralten mit jedem Steuerjahr.

Bis der Zugang steht (die Registrierung prüft einige Tage), tragen die amtlichen Vordrucke des Bundesfinanzministeriums (öffentlich, mit Zeilen und Kennzahlen) die Stufe 1. Der Code des eingestellten Steuerlotsen (`digitalservicebund/erica`, offen, archiviert) zeigt, wie andere die Schemata gelesen haben.

### 16.3 Wie es sich bedient: fragen statt Formular

Nach dem Vorbild von Taxfix: **Der Mensch sieht nie ein ELSTER-Formular.** Er beantwortet Fragen in klarer Sprache, eine nach der anderen, und sieht nur, was ihn betrifft. Die Kennzahlen stehen dahinter.

- Was die Werkstatt aus den Unterlagen schon weiß, fragt sie nicht. Sie zeigt es zur Bestätigung („Hetzner, 309,79 €, Hosting. Stimmt das?“).
- Jede Frage trägt ihren Grund und ein Beispiel („Wir fragen, weil die Zahlung an die Gerichtskasse über das Vereinskonto lief.“).
- Fortschritt ist sichtbar: „Noch 3 Fragen bis zur EÜR 2025.“
- Jede Antwort lässt sich zurücknehmen, bis der Mensch freigibt.
- Am Handy dieselbe Folge, eine Frage je Blatt.

### 16.4 Wer steuert: der Mandant

Ein **Mandant** ist, wofür die Erklärung entsteht: ein Verein, ein Mensch, eine Firma. Er lebt im Dienst auf dem Rechner, nie im Space.

| Angabe | Beispiel | Wofür |
|---|---|---|
| Name, Art | Kollektiv Lichtung e.V., Verein | Erklärungsart |
| Steuernummer, Finanzamt | 26 227 15871, Kassel | Zuordnung, Erklärung |
| Konten | IBAN des Vereinskontos | Zuordnung der Auszüge |
| Ablageordner | `30-39 Verein\31 Kollektiv Lichtung eV` | Sammeln, Ablegen |
| Postfächer | Namen aus der Zugangsdatei | Sammeln |
| offene Quellen | Open Collective `lichtung-kassel-geilebach` | Sammeln |
| Zuordnungsregeln | „Hetzner → Hosting“ | Sichten |
| Vorjahr | Übertrag 126,52 € | Anschluss |
| ELSTER-Zertifikat | Pfad zur `.pfx`, nie die Datei im Space | Stufe 2 |

**Zugehörigkeit entscheidet die Nummer, nie der Dateiname.** Ein Kontoauszug gehört zu dem Mandanten, dessen Kontonummer in seinem Kopf steht; ein Bescheid zu dem, dessen Steuernummer er trägt. Am 07.10.2026 lagen 16 Auszüge eines Privatkontos im Vereinsordner, weil ihr Name „Lichtung“ trug.

### 16.5 Der Werkstatt-Dienst

Ein eigener Dienst auf dem Rechner, `http://127.0.0.1:8766`, nur von diesem Rechner erreichbar (Python, aus den Skripten vom 07.10. herausgelöst). Er liegt **im Stack selbst**, unter `werkstatt/taxforge/`: TaxForge ist ein Modul des Stacks und bekommt kein eigenes Repo (Timo am 07.10.2026: *"Hier ist es ja einfach wirklich nur ein Modul im Stack."*). Dieselben Werkzeuge stehen als **MCP-Server** bereit, damit ein Agent die Werkstatt führt.

| Werkzeug | Schritt | Was | Schreibt |
|---|---|---|---|
| `mandanten`, `mandant_einstellen` | | Mandanten lesen und anlegen | nur die Einstellung |
| `bestand` | Sammeln | was für ein Jahr da ist und was fehlt | nein |
| `sammeln` | Sammeln | Ablageordner, Postfächer, offene Quellen; legt ab nach `JJJJ-MM-TT_Absender_Thema` | nur in den Ablageordner |
| `auszuege_lesen` | Sichten | Kontoauszüge → Buchungen; **jede Kette von Kontoständen geht auf den Cent auf**, sonst steht der Auszug als Fehler da | nein |
| `zuordnen` | Sichten | je Buchung Kategorie und Beleg, mit Grund | nein |
| `fragen` | Fragen | die nächste Frage, die nur der Mensch beantworten kann | nein |
| `antworten` | Fragen | Antwort festhalten, auf Wunsch als Regel | nur die Regeln |
| `rechnen` | Rechnen | EÜR je Jahr: Einnahmen, Ausgaben, neutral, Übertrag | nur die EÜR-Datei |
| `ausfuellzettel` | Erklären | Werte je Formular, Zeile und Kennzahl zum Übertragen | nur der Zettel |

### 16.6 Was man sieht

Zwei Flächen, beide nach dem Bild von TrackForge (Leisten oben, eine Scrollfläche, ein Knopf unten):

| Fläche | Was |
|---|---|
| **Der Weg** (Start) | Mandant und Jahr, die fünf Schritte als Pfad mit Stand, darunter die nächste Frage groß. Ein Hauptknopf je nach Stand: „Unterlagen sammeln“, „3 Fragen beantworten“, „EÜR 2025 aufstellen“, „Ausfüllzettel öffnen“ |
| **Die Buchungen** (für den Überblick) | Tabelle des Jahres: Datum, Betrag, Gegenüber, Kategorie, Beleg, Grund; Filter Alle · ohne Beleg · offen · neutral; Inspektor als Side Peek mit dem Beleg als Vorschau |

**Fehlt der Dienst,** zeigt die Fläche den Download und zwei Schritte zum Start (wie 15.2).

### 16.7 Die KI im Widget

Die Werkstatt bietet der KI ihre Werkzeuge an (13.11): `bestand`, `zuordnen`, `fragen`, `rechnen`, `ausfuellzettel` ohne Rückfrage; `sammeln` und `antworten` nur nach Erlaubnis. Beispiele: „Was fehlt mir für 2025?“, „Hol die Rechnungen aus den Postfächern“, „Warum ist Hetzner im Oktober so hoch?“

**Die KI erklärt und schlägt vor, der Mensch entscheidet.** Software, die erklärt und ausfüllt, darf jeder anbieten; persönliche Steuerberatung für andere ist Steuerberatern vorbehalten. Darum nennt die KI zu jedem Vorschlag den Grund, und jede Zuordnung, die eine Frage war, trägt die Antwort des Menschen.

### 16.8 Die eine Quelle

| Was | Wo |
|---|---|
| Formulare, Felder, Kennzahlen, Prüfregeln | ELSTER-Schemata, eingelesen im Dienst (bis dahin die amtlichen Vordrucke) |
| Kategorien und Rechenregeln der EÜR, die Fragen | **ein** Register im Dienst; die Fläche wiederholt keine Regel |
| Zuordnungsregeln eines Mandanten | seine Einstellung im Dienst |
| die Werkzeug-Liste | ein Register im Dienst; Schnittstelle und MCP leiten sich daraus ab |
| Formen der Antworten (Buchung, Frage, EÜR) | `packages/steuer-core` (TypeScript, UI-frei) |
| die Fläche | `packages/steuer-ui`, ohne trustdonation-Abhängigkeit |
| die Adresse des Dienstes | im Browser (`localStorage`), Vorgabe `127.0.0.1:8766` |

### 16.9 Regeln

1. **Die Unterlagen bleiben beim Menschen.** Kein Beleg, kein Auszug, kein Zugang geht in den Space oder auf einen Server.
2. **Das Original bleibt.** Sammeln legt Kopien ab, Löschen nie.
3. **Das Konto ist die Wahrheit.** Jede Kette von Kontoständen geht auf den Cent auf, sonst rechnet die Werkstatt nicht weiter.
4. **Neutral ist eine eigene Spalte.** Darlehen und Durchläufe stehen sichtbar neben Einnahmen und Ausgaben.
5. **Eine fehlende Werkstatt degradiert sichtbar** (wie 15.5.3).
6. **Unbekanntes bleibt erhalten:** eine Buchungsart, ein Feld, eine Kategorie, die die Fläche nicht kennt, erscheint als „weitere Angabe“.
7. **Keine Bewertungen.** Keine „Steuer-Note“, keine Punkte.
8. **Was die Werkstatt nicht trägt:** keine Belege im Netz, keine Passwörter oder Zertifikate im Browser, kein Senden an ELSTER in Stufe 1, keine Beratung im Namen eines Steuerberaters, keine Felder aus fremden Programmen, kein Item-Typ in der ersten Fassung.
9. Kein `did:key`, kein JWS, kein Yjs.

### 16.10 Stufen, je mit eigener Freigabe

1. **Stufe 1, der Lotse (diese Freigabe):** Dienst mit Sammeln, Sichten, Fragen, Rechnen, Ausfüllzettel; beide Flächen; KI-Angebot. Erster echter Fall: Kollektiv Lichtung 2025.
2. **Stufe 2, Senden:** ERiC im Dienst. Timo stößt die Entwickler-Registrierung bei ELSTER an.
3. **Stufe 3, der Verein:** Zuwendungsbestätigungen aus den Spenden, Kassenbericht für die Mitgliederversammlung als Item, Anschluss an das CRM.

### 16.11 Reihenfolge

1. `werkstatt/taxforge/` im Stack: Werkzeug-Register, Schnittstelle, MCP, Tests mit den echten Zahlen vom 07.10. (2025: Einnahmen 534,22 €, Ausgaben 643,38 €, Ergebnis −109,16 €; 2026 bis Juni: neutral 26,28 €).
2. `steuer-core` und `steuer-ui`: der Weg, die Buchungen, KI-Angebot, Registerzeile, Durchgang.
3. Installer und Download wie TrackForge.

**Naht:** keine neue (Registerzeile in der vorhandenen Schicht).

**Freigegeben:** Timo, 2026-10-07 (Stufe 1; Name TaxForge)
