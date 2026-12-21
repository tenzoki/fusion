# Fusion in Kürze — eine kompakte Einführung

Fusion ist ein Claude-Code-Plugin, das eine Arbeitssitzung als Team von elf spezialisierten Agenten fährt: ein Orchestrator verteilt, Implementierer, Reviewer, Planer und Analysten arbeiten, und der Mensch entscheidet an den Stellen, die zählen. Koordination läuft über Dateien im Projekt (`fusion-workbench/`), nicht über gemeinsamen Speicher. Diese Seite ist der Schnelleinstieg. Die Tiefe steht in `docs/philosophy.md` (warum), `docs/working-model.md` (wie eine Sitzung abläuft) und `README.md` (Installation, Konfiguration).

## 1. Installation, Start, Setup

**Installieren** (empfohlener Weg, kein git, kein Marketplace-Cache):

```bash
curl -fsSL https://raw.githubusercontent.com/tenzoki/fusion/main/install.sh | bash
```

Das legt Fusion nach `~/.fusion` und einen Launcher `fusion` nach `~/.local/bin`. Voraussetzungen: Claude Code v2.1.63+, Node.js 20.12.0+ (für Hooks und Record-Codec), Python 3 (für den Monitor).

**Starten:**

```bash
fusion                   # Orchestrator-Sitzung (Standard)
fusion code-implementer  # einen bestimmten Agenten direkt starten
fusion --yolo            # ohne Freigabe-Prompts; nur für Wegwerf-Schleifen
```

**Setup, einmal pro Projekt, in der gerade gestarteten Sitzung:**

```
/fusion:setup
```

Setup ist die einzige Stelle, die eine Workbench anlegt. Es erzeugt `fusion-workbench/`, kopiert den Monitor und die vier Stilprofile hinein, legt `fusion.json` im Projekt-Root an (git-getrackt, bitte committen) und schreibt den Marker `fusion-workbench/.fusion-setup`. Jeder Agent und jeder Hook sucht diesen Marker von seinem Arbeitsverzeichnis aufwärts. Ohne Marker halten Agenten mit „no fusion workbench found“ an; die Hooks tun nichts.

Setup läuft bei jedem Sitzungsstart erneut (der Orchestrator führt es als seine Setup-Prozedur aus) und erledigt dabei mehr als das erste Anlegen: es prüft auf eine parallel laufende Sitzung (Schritt 0c), vergleicht die kopierten Stilprofile mit den ausgelieferten (0e), bietet einmalig an, eine Berechtigungsdatei `.claude/settings.local.json` zu schreiben (0g; „ja“ ist die bessere Wahl als `--yolo`), trägt den Merge-Treiber für das Event-Log in `.gitattributes` ein (0h) und liest die Identität dieses Checkouts (0i). Auf einem normalen Lauf stellt Setup genau eine Frage (0g).

**Wichtig: immer im Projekt-Root starten.** Startet die Sitzung in einem Unterverzeichnis, warnt der SessionStart-Hook („restart this session at the project root“). Die Warnung ändert nichts am Verhalten; einfach neu starten.

## 2. Monitor

In einem zweiten Terminal im Projekt-Root:

```bash
./fusion-workbench/monitor "Meine Sitzung" 8099
```

Das serviert ein Live-Dashboard unter `http://localhost:8099`. Es liest `orchestrator-events.jsonl` und zeigt Dispatches, Commits, Freigaben und die Schreibspur der Hooks. Optionen: `-n <N>` maximale Event-Zeilen (Standard 100), `-i <sec>` Refresh-Intervall (Standard 2). Bei mehreren Checkouts zeigt der Monitor nur die Sitzungen des eigenen Checkouts (siehe Abschnitt 8).

## 3. Hilfe und Selbstauskunft

```
/fusion:help                 # Übersicht plus der tägliche Ablauf
/fusion:help <topic>         # topic: philosophy | daily | install | update | configure
```

Der Help-Workflow liest die ausgelieferten Docs und zitiert sie mit Pfad, statt aus dem Gedächtnis zu antworten. Für Fragen zum eigenen Projekt (Architektur, zweite Meinung, Projektgesundheit) gibt es den `consultant`: `fusion consultant`.

## 4. Fusion beim Coden: die Begriffe

**Der tägliche Ablauf, in der Reihenfolge, in der er tatsächlich passiert:**

1. Im Projekt-Root `fusion` eingeben. Das öffnet eine Claude-Code-Sitzung mit dem Orchestrator. Alle `/fusion:`-Kommandos werden in dieser Sitzung getippt.
2. Beim allerersten Mal im Projekt `/fusion:setup` ausführen. Danach nicht mehr nötig: der Orchestrator führt Setup selbst aus, sobald er die erste Aufgabe bekommt.
3. `/fusion:cadence`: was habe ich zuletzt getan. Braucht keinen laufenden Orchestrator, nur die Sitzung und die Workbench.
4. Arbeiten: dem Orchestrator sagen, was man will.
5. Ideen unterwegs mit `/fusion:wp` ablegen, ohne die laufende Arbeit zu stören.
6. Fertig: `/fusion:cleanup` — committen und pushen, sonst nichts. Aufräumen, Reconcile, `CLAUDE.md` und die Nachricht an das nächste Checkout sind je ein eigenes Kommando; das Aktivitätslog ist in `/fusion:cadence` aufgegangen.

### Direktmodus: einfach sagen, was man will

Dem laufenden Orchestrator die Aufgabe nennen („implementiere den Plan und reviewe ihn“, „fix den fehlschlagenden Test im Parser“). Der Orchestrator klärt den Umfang und arbeitet eine Aufgabe nach der anderen ab. Ist die Anfrage vage, geht sie erst durch den `requirements-designer` (ergibt eine Spec, mit **Spec-Freigabe**), dann durch den `implementation-planner` (ergibt einen Plan, mit **Plan-Freigabe**). Ist sie klar, wird der `requirements-designer` übersprungen.

### Die Dispatch-Schleife

Fünf Schritte, je Aufgabe wiederholt: Aufgabe lesen, dispatchen (`code-implementer` für Code, `data-implementer` für Daten/Ontologie), die Rückgabe lesen, committen (unter dem Commit-Lock), berichten und fragen, was als Nächstes kommt. **Es gibt keine Warteschlange und keinen Zähler:** genau eine Aufgabe ist unterwegs, und die nächste kommt von dir, aus dem Plan oder Issue, an dem die Sitzung arbeitet, oder aus dem, was die letzte Rückgabe aufgedeckt hat. Begrenzt wird die Schleife von dem Menschen, der nach jedem Commit antwortet, und von sonst nichts. Bis v11 lief die Arbeit stattdessen in **Turns** — Batches von Tasks, mit einem automatischen Kohärenz-Check am Ende jedes Turns und einem Turn-Budget in `fusion.json`; beides ist am 2026-09-10 entfallen.

### Kohärenz-Check und Rebalance-Freigabe

Von selbst prüft nichts mehr die Kohärenz. Was bleibt, ist die **Reconciliation, um die du bittest** (`/fusion:reconcile`): der `state-auditor` gleicht die Tracking-Dateien mit dem Code ab und liefert ein Auditergebnis aus drei Fragen — passt die Arbeit noch zu den Annahmen (Evidenzbasis), führt sie zum Ziel (Auftrag), ist das Ziel noch erreichbar? Ist das Auditergebnis nicht `coherent`, öffnet die **Rebalance-Freigabe** mit vier Optionen (Arbeit nachbessern, Ziel ändern, Annahmen ändern, begrenzt abschließen). Das ist ihr einziger Auslöser: wer keine Reconciliation anstößt, sieht diese Freigabe nie.

In `fusion.json` steht genau ein aktives Setting: `citations.extraPaths`, die Nicht-Markdown-Dateien, in denen dieses Projekt Record-Zitate führt. `orchestrator.maxTurns` und `orchestrator.dispatchMinutes` sind zurückgezogen; ein Projekt, das eines davon noch deklariert, bekommt je eine Advisory pro Tool-Call.

### Freigaben

Fusion ist absichtlich nicht autonom. Es hält an und fragt vor: Spec-Freigabe, Plan-Freigabe, jeder Ontologie- oder Strukturdaten-Änderung, destruktiven Operationen (löschen, Features entfernen) und bei mehrdeutigen Aufgaben. Die Antworten an diesen Freigaben sind die Steuerung.

### Arbeitspaket

Ein Arbeitspaket (Work Package) ist eine abgegrenzte Arbeitseinheit, definiert durch **Auftrag** (Ziel), **Evidenzbasis** (Annahmen) und **Artefakt** (Ergebnis). Es ist *ein Verzeichnis*, `fusion-workbench/work-packages/<stamp>-<slug>/`, mit einem Paar darin: der Erzählung gleichen Namens, `<stamp>-<slug>.md` (Markdown, der Auftrag), und der Steuerdatei `package.json` daneben, **ohne Marker an einem der Namen**. Alles, was das Paket hervorbringt, liegt im selben Verzeichnis. Der Zustand steht seit 13.0.0 im Feld `status` von `package.json`, das nur der Codec schreibt, über `bin/fusion-write`, nie von Hand:

- `open` — niemand arbeitet daran
- `claimed` — ein Checkout arbeitet gerade daran; `claim` nennt welcher
- `paused` — bewusst zurückgestellt, nicht aufgegeben, soll wiederkommen; der Claim wird geräumt, und der Text sagt, worauf gewartet wird
- `done` — die Arbeit ist gelandet; der Claim darf stehen bleiben und nennt, wer sie getan hat
- `dropped` — nicht mehr aktuell; der Text sagt warum

`done` und `dropped` sind terminal; ein abgeschlossenes Paket wird nie wieder geöffnet, sondern durch ein neues ersetzt, das es zitiert. `paused` ist der einzige lebende Wert, aus dem ein Paket zurückkehrt: Fortsetzen ist ein gewöhnlicher Claim. Zwei Entwurfsentscheidungen tragen den Rest: ein Verzeichnis je Paket statt einer Listendatei, damit zwei Checkouts konfliktfrei mergen; und der Zustand in der Steuerdatei statt im Namen, damit ein Zustandswechsel `package.json` neu schreibt statt etwas umzubenennen und jede Zitierung ein Leben lang gültig bleibt.

Kleine Projekte brauchen kaum Arbeitspakete: eine Anfrage an den Orchestrator ohne Paket läuft einfach ohne, und die Artefakte landen in ihrem jeweiligen Store.

Bis v11 hieß die Arbeitseinheit *Circle*: ein Verzeichnis unter `circles/` mit eigenem Record, sechs Zustandsmarkern, einer eigenen Kopie jedes Stores und einer Rangfolge darüber. Entfallen sind die sechs Zustände und die Rangfolge, nicht das Verzeichnis: der Container bleibt und trägt jetzt das Arbeitspaket, seit v12 unter `work-packages/`. Eine Workbench mit lebendem Circle-Record wird am Tag `v11.11.1` umgewandelt; seit v12 benennt `/fusion:migrate` die Stores um und überführt seit 13.0.0 den Zustand jedes Records in seine Steuerdatei.

### Arbeitspakete, Memo und der Weg zur Arbeit

```
/fusion:wp <eine Zeile>                      Idee als Arbeitspaket ablegen (status open)
Store lesen, eines auswählen                 nichts rankt sie; die Reihenfolge ist deine
Orchestrator claimed es                      status open → claimed, claim nennt dein Checkout
Paket-Pfad an den requirements-designer      er liest es als Anfrage und schreibt kein Byte hinein
```

`/fusion:memo` kennt zwei Ziele je Person, benannt nach deiner git-E-Mail: eine Notiz (`shared/memos/notes-<person>.md`) oder eine Aufgabe (`task:`/`todo:` nach `tasks-<person>.md`). Eine Idee legt `/fusion:wp` als eigenes Verzeichnis unter `work-packages/` an. Ein Agent legt ein Arbeitspaket nur innerhalb der Arbeit an, für die er beauftragt wurde, mit dem zerlegten Paket als Ursprung; laufen darf es dadurch noch nicht. Der Orchestrator pflegt den Store — claimen, freigeben, pausieren, abschließen, verwerfen, teilen, zusammenlegen — über `bin/fusion-write`, und zwar je Operation und je Paket nur auf dein Wort hin. Gerankt wird nichts: der Agent, der das tat, ist mit v11 entfallen.

### Issues und Decisions

Faustregel: „geh es fixen“ ist ein **Issue** (`issues/`, Zustände `open`, `in_progress`, `closed`, `deferred`). „Entscheiden und festhalten“ ist eine **Decision** (`decisions/`, Zustände `open`, `answered`, `implemented`, `deferred`, `superseded`). Der Zustand steht in der Steuerdatei `<name>.record.json` neben dem Text und wechselt nur über `bin/fusion-write transition`; ein Marker im Namen eines Records von vor `/fusion:migrate` ist Geschichte und wird nie als Zustand gelesen. Der Reviewer legt seine Befunde als Issues ab; bei Sitzungsende legt niemand welche an. Was eine Sitzung offen lässt, gehört in die Commit-Nachricht oder in einen Record, den du selbst schreibst.

## 5. Abschluss von Arbeitseinheit und Sitzung

**Paket-Ende:** Ein Arbeitspaket kann mehrere Sitzungen dauern; Sitzungsende und Paket-Ende sind zwei verschiedene Dinge. Der `state-auditor` gleicht die Tracking-Dateien mit dem Code ab, wenn du ihn darum bittest. Der Reviewer läuft **einmal je Paket, beim Abschluss**, über alle Commits, die noch kein Review abgedeckt hat (`bin/fusion-review-coverage`). Der Orchestrator liest die Abbruchklauseln des Plans vor und fragt, ob jede hält. Dann wird eine Abschlussnotiz mit dem Commit-Bereich angehängt, und `bin/fusion-write transition` setzt `status` auf `done` oder `dropped`; der Claim bleibt stehen und nennt, wer die Arbeit getan hat.

**Sitzungsende:**

```
/fusion:cleanup
```

**Committen und pushen, sonst nichts** — in sinnvollen Splits, unter dem Commit-Lock. Es dispatcht keinen Agenten, legt keine Issues an, archiviert nichts, schreibt kein Aktivitätslog und fasst keine normative Fläche an. Optionen: `--dry-run`, `--no-push`.

Bis v11 war das eine Pipeline aus acht Schritten mit einem Gate. Die übrigen Schritte sind jetzt je ein eigenes Kommando, das man tippt, wenn man es will: `/fusion:reconcile`, `/fusion:archive`, `/fusion:curate`, `/fusion:post` (Abschnitt 10). Das Aktivitätslog gehört seit v11.4 zu `/fusion:cadence`.

## 6. Zeitkosten und Aufräumarbeiten

**Was Zeit kostet:**

- **Erster Setup-Lauf in einem Projekt:** legt die Workbench an, kopiert Assets, erzeugt Identität und Marker. Spätere Setups sind idempotent (bestehende Profile werden nicht überschrieben; der Marker wird nur bei Versionswechsel neu geschrieben).
- **Erstes `/fusion:reconcile` in einem Checkout:** ohne Anker in `fusion-workbench/.cadence-anchors` läuft der `state-auditor` über die ganze Workbench. Ab dem zweiten Lauf liest er nur die Delta seit seiner letzten Marke; `--force` erzwingt den vollen Lauf. `/fusion:cleanup` selbst dispatcht niemanden mehr und kostet nur, was Commit und Push kosten.
- **Die Regel-Last pro Dispatch:** jeder Agent lädt bei seinem Setup den immer geladenen Regelsatz plus das Chat-Stilprofil des Projekts (`bin/fusion-rules <agent>`), aktuell rund 66 KB für einen `code-implementer`-Dispatch. Das ist der Preis, den man bei jedem Kind-Lauf zahlt; darum sind Regeln bewusst knapp und teils nur an die Agenten emittiert, die sie brauchen.
- **Review beim Paket-Abschluss:** ein Durchlauf über alle nicht abgedeckten Commits; bei einem Paket über mehrere Sitzungen entsprechend länger.
- **Freigabe in `/fusion:curate`:** wartet auf eine Antwort; der Survey-Lauf davor läuft ohne Aufsicht durch.

**Aufräumarbeiten, die dazugehören:**

- **Archivierung:** `/fusion:archive` verschiebt terminale Arbeitspakete und terminale Records aus `shared/`, je mit ihrer Steuerdatei, nach `fusion-workbench/archive/` und rollt das Guard-Event-Log unter datiertem Namen dorthin. Tier 2 nimmt gealterte Reviews dazu, Tier 3 gealterte History (Standardalter 14 Tage, z. B. `tier-3 21d`). Archivieren verschiebt, löscht nie.
- **`/fusion:cadence`:** schreibt zuerst das Aktivitätslog dieses Checkouts aus git und dem ganzen Workbench-Baum, liest es dann zurück und schreibt eine Übersicht (gestern, letzte 7 Tage, wiederkehrende Themen nach Anzahl der Tage) nach `shared/memos/cadence-<checkout>.md`. Das Log ist damit immer frisch; ein Vorlauf entfällt.

Ein Hinweis zur Einordnung, als Beobachtung und nicht als Messung dieses Dokuments: die Buchhaltung (Setup, Reconcile, Reviews, Cleanup) macht einen großen Teil der Sitzungszeit aus. Die inkrementellen Mechanismen seit v10.8.1 sind die Antwort darauf.

## 7. Die Workbench: eine Art, zwei mögliche Stores

```
fusion-workbench/
├── work-packages/                # ein Verzeichnis je Arbeitspaket
│   └── <stamp>-<slug>/           # das Paar des Pakets, dazu was das Paket erzeugt hat
│       ├── <stamp>-<slug>.md     # die Erzählung
│       ├── package.json          # die Steuerdatei, vom Codec geschrieben
│       └── plans/ issues/ decisions/ reviews/ analyses/ history/
├── shared/                       # dieselben Arten, für Arbeit ohne Paket
│   ├── plans/ issues/ decisions/ reviews/ analyses/
│   ├── history/ investigations/ consultations/ memos/ forum/ checkouts/
├── archive/  stilwerk/  monitor
└── (am Wurzelverzeichnis: workbench.json, .json-state/, orchestrator-events.jsonl,
     .guard-state/, .commit-lock/, .session-marker, .checkout-id,
     .cadence-anchors, .check-stamps)
```

**Die Herkunftsregel trifft die Ablageentscheidung:** ein Artefakt gehört zu dem Arbeitspaket, aus dessen Auftrag es entstanden ist, und nach `shared/`, wenn kein Paket im Zugriff ist. Querbezüge werden zitiert, nicht durch Ablage abgebildet. Agenten schreiben keine Pfade fest; sie lösen sie zur Laufzeit über `bin/fusion-paths <agent>` auf — das nennt den Container des Pakets, das dieser Checkout geclaimt hat, sonst den gemeinsamen Store. Mit v11 entfallen sind der sechszustandsbehaftete Circle-Record und die Rangfolge darüber, nicht der Container; eine Workbench mit lebendem Circle-Record wird am Tag `v11.11.1` umgewandelt; seit v12 benennt `/fusion:migrate` die Stores um und überführt seit 13.0.0 den Zustand jedes Records in seine Steuerdatei.

## 8. Mehrere Personen, gemeinsame Workbench, und die Rolle von git

**Git ist der einzige Transport.** Zwei Personen arbeiten in zwei Clones, und zwei Clones teilen genau das, was git zwischen ihnen trägt: kein gemeinsames Dateisystem, kein Server. Deshalb gilt: **wer zu mehreren arbeitet, trackt die Workbench in git.** Eine ungetrackte Workbench ist eine private Notizsammlung je Rechner; die Arbeitspakete, Decisions, Issues und Pläne wären dann keine gemeinsame Fläche mehr. Ob die Workbench getrackt wird, entscheidet das Projekt; Setup schreibt nur die Ignore-Zeilen für Klasse L. Ein Einzelner darf ignorieren, ein Team muss tracken.

**Nicht alles wird getrackt.** `rules/workbench-tracking.md` teilt jeden Eintrag der Workbench in vier Klassen:

| Klasse | Einträge | git |
|---|---|---|
| R1 viele Dateien, je ein Schreiber | `work-packages/`, `shared/`, `archive/`, `stilwerk/` | tracken |
| R2 eine Datei, viele Anhänger | `orchestrator-events.jsonl` | tracken, mit `merge=union` |
| R3 einmal geschrieben | `.fusion-setup`, `.asset-provenance`, `workbench.json` | tracken |
| L bleibt im Checkout | `.session-marker`, `.checkout-id`, `.cadence-anchors`, `.check-stamps`, `.commit-lock/`, `.json-state/`, `.guard-state/`, `monitor` | ignorieren |

Klasse L beschreibt *jetzt* (Sitzungszustand) oder *dieses Checkout* (`.checkout-id`, `.cadence-anchors`, `.check-stamps`) und würde im Diff nur rauschen oder, aus einem fremden Checkout gezogen, lügen. Dieses Repository wendet genau diese Partition an; seine `.gitignore` ist die Vorlage für eine eigene.

**Das Event-Log braucht einen Merge-Treiber.** `orchestrator-events.jsonl` ist die eine Datei, an die jedes Checkout anhängt. Git's Standard-Textmerge macht daraus einen Konflikt. Die Lösung ist eine Zeile in `.gitattributes` im Projekt-Root:

```
fusion-workbench/orchestrator-events.jsonl merge=union
```

`/fusion:setup` Schritt 0h fragt git (`git check-attr`), ob ein Treiber gilt, und schreibt die Zeile nur, wenn keiner gilt. Der Preis: nach einem Merge steht die Datei nicht mehr chronologisch. Jede Zeile trägt seit v10.8 `person`, `checkout` und `session_id`, und jeder Leser filtert erst nach Checkout und sortiert dann nach `ts`.

**Identität.** `bin/fusion-identity` liest die Person aus `git config user.name/user.email` (nie geschrieben) und prägt beim ersten Aufruf eine Checkout-Kennung in `fusion-workbench/.checkout-id`. Fehlen `user.name` oder `user.email` in einem git-Arbeitsbaum, hält der Agent an: ohne Identität wird nichts abgelegt. Außerhalb eines git-Arbeitsbaums ist keine Identität geschuldet; der Record trägt dann nur den Agenten.

**Wer arbeitet gerade woran.** Setup Schritt 0c warnt vor einer zweiten Orchestrator-Sitzung auf demselben Checkout (`.session-marker`, Heartbeat vom PostToolUse-Hook, `running` bis 10 Minuten, danach `stale`). Für andere Checkouts meldet `bin/fusion-events presence` bei Setup, welche anderen Personen und weiteren eigenen Checkouts im Fenster (Standard 7 Tage) eine Sitzung gestartet haben. Der Blick reicht nur so weit wie der letzte Pull (`scope=pulled`): eine Sitzung, die seit dem letzten Fetch anderswo begann, ist unsichtbar, nicht abwesend.

**Ein Arbeitspaket sagt, wer es fährt.** Seine Steuerdatei trägt das Feld `claim` mit den acht Hex-Zeichen des Checkouts, der Person und dem Zeitstempel; ist es `null`, ist niemand dran. Verglichen wird auf den acht Zeichen und nie auf der Person: zwei Checkouts einer Person tragen eine git-Identität, also kann die Person allein die Frage nicht beantworten. Das Feld reist mit der Datei, also sieht jedes Checkout dasselbe. Einen fremden Claim übernimmt nichts: `bin/fusion-write` verweigert ihn. Claimen zwei Personen dasselbe Paket, bevor die jeweils andere Änderung gepullt wurde, kollidiert `package.json` beim Merge; wer den Merge verliert, sieht den fremden Claim und wählt ein anderes Paket. Die Kollision wird erkannt und nicht verhindert — reserviert wird nichts im Voraus.

**Der Commit-Lock** (`bin/fusion-commit-lock`) ist ein Mutex um `git add` + `git commit` *innerhalb eines Checkouts*: er schützt den git-Index vor parallelen Agenten derselben Sitzung. Zwischen Checkouts gibt es keinen Lock, und das ist Absicht: dort gilt die normale Git-Disziplin, pullen, mergen, pushen.

**Praktisch heißt das für ein Team:**

1. Workbench tracken, `.gitignore` nach der Vier-Klassen-Partition, `.gitattributes` mit `merge=union` (Setup schreibt die Klasse-L-Zeilen der `.gitignore` und die `.gitattributes`-Zeile).
2. `git config user.name` und `user.email` in jedem Checkout gesetzt.
3. Vor Sitzungsbeginn pullen, damit Presence und Claims aktuell sind; `/fusion:cleanup` pusht am Ende.
4. Ein Paket gehört dem Checkout, dessen Kennung im Claim steht. Wer es in einem zweiten Checkout aufnimmt, überschreibt bewusst den Claim; wer es vorher hielt, steht im Commit, der ihn genommen hat.
5. Sauberer Arbeitsbaum beim Start; Hand-Edits nicht in eine laufende Sitzung mischen.

## 9. Update und Stilprofile

```bash
fusion --update     # installiert den Stand von main nach ~/.fusion, dann Sitzung neu starten
```

Die Hooks laufen aus der installierten Kopie und sind für die ganze Sitzung festgepinnt; ein Update wirkt erst nach Neustart. Die Release-Notes je Version liegen in `docs/upgrading-to-v*.md`; `/fusion:help update` nennt die letzten drei. Ein Release ist erst auf dem Rechner, wenn `fusion --update` gelaufen und die Sitzung neu gestartet ist; nichts aktualisiert `~/.fusion` von selbst, und nichts meldet, dass es ein neueres Release gibt. Welche Kopie läuft, zeigt `grep '"version"' "$(fusion --where)/.claude-plugin/plugin.json"`. Beim Marketplace-Pfad gibt es keinen `fusion`-Launcher: dort erst den Marketplace-Clone pullen, dann `claude plugin update fusion@tenzoki-plugins` und Claude Code neu starten.

**Nur einen Pfad nutzen.** Eine Marketplace-Installation ist von `~/.fusion` getrennt: `fusion --update` frischt sie nie auf, `fusion --uninstall` entfernt sie nie, und eine einfache `claude`-Sitzung in einem Projekt, in dem sie aktiviert ist, lädt diese Kopie. `claude plugin list` zeigt jede Marketplace-Installation mit Scope und Projekt; entfernt wird sie mit `claude plugin uninstall fusion@tenzoki-plugins --scope <user|project|local>`, für `project` und `local` aus dem Projekt heraus aufgerufen.

**Stilprofile.** Setup kopiert vier Profile nach `fusion-workbench/stilwerk/`: `default-voice-{en,de}.yaml` (Langform, für Berichte und Specs) und `chat-voice-{en,de}.yaml` (Kurzform, für jede Chat-Zeile jedes Agenten). Die Sprache wählt `CLAUDE.md`: `**Language:** de` für den Chat, optional `**Artifact language:** en` für die geschriebenen Artefakte. Die Kopien sind projektlokal editierbar und werden bei späteren Setups nicht überschrieben. Ändert sich ein ausgeliefertes Profil, vergleicht Setup Schritt 0e die Prüfsumme und fragt einmal: **„Replace them“** oder **„Keep mine“**. Bei einer Kopie, die vor der Prüfsummen-Aufzeichnung existierte, kann Fusion Anpassung und veraltete Kopie nicht unterscheiden und sagt das.

## 10. Die Kommandos auf einen Blick

| Kommando | Zweck |
|---|---|
| `/fusion:setup` | Einmal pro Projekt die Workbench anlegen; danach führt der Orchestrator Setup selbst aus |
| `/fusion:cleanup` | Sitzungsende: committen und pushen, sonst nichts |
| `/fusion:reconcile` | Tracking-Dateien gegen den Code abgleichen; liefert das Coherence-Auditergebnis |
| `/fusion:archive` | Terminale Artefakte nach `archive/` verschieben |
| `/fusion:curate` | `CLAUDE.md` und die Regeldateien abgleichen — die eine Freigabe |
| `/fusion:post` | Eine Nachricht für das nächste Checkout hinterlassen |
| `/fusion:cadence` | Aktivitätslog schreiben und daraus: was ist passiert (gestern, 7 Tage, wiederkehrend) |
| `/fusion:news` | Was ein anderes Checkout hinterlassen hat, gelesen vor dem Pull |
| `/fusion:memo` | Notiz oder Aufgabe ablegen |
| `/fusion:wp` | Neues Arbeitspaket anlegen |
| `/fusion:help [topic]` | Selbstauskunft |
| `/fusion:commit` | Commit mit generierter Nachricht, unter dem Lock |
| `/fusion:migrate` | Alte Workbench-Layouts auf das aktuelle Format bringen |

Quellen: `README.md`, `docs/working-model.md`, `skills/*/SKILL.md`, `rules/workbench-tracking.md`, `rules/commit-lock.md`, `rules/fusion-workbench-conventions.md` `## Work packages`, `bin/fusion-events`, `bin/fusion-identity`, `bin/fusion-cadence-anchor`, `docs/upgrading-to-v10-8.md`, `docs/upgrading-to-v10-14.md`.
