# Wissenschaftliche Belege für das Agent-Setup

Stand: Dezember 2026. Alle Quellen sind geprüft (arXiv bzw. Konferenzseite erreichbar, Inhalt gegengelesen).

**Wichtig vorab:**
- Kein Paper testet dieses Setup als Ganzes. Die Belege stützen einzelne Bausteine.
- Die Effekte stammen aus unterschiedlichen Benchmarks (meist Python, SWE-bench) und lassen sich weder addieren noch auf „bis zu 80 % Ersparnis“ hochrechnen.
- Evidenzstärke: **A** = kontrolliertes Experiment, mehrere Modelle oder Agenten · **B** = Experiment mit engem Setting · **C** = Fallstudie oder Erfahrungsbericht.

---

## 1. AGENTS.md: kurz, nur Befehle und harte Regeln

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Gloaguen et al. 2026, *Evaluating AGENTS.md* (ETH Zürich, ICLR-2026-Workshop, Oral). arXiv:2602.11988 | 300 SWE-bench-Lite-Aufgaben (11 Repos) + 138 CTXbench-Aufgaben (12 Repos); Claude Code, Codex, Qwen Code. **LLM-generierte** Dateien: Erfolg −0,5 % bzw. −2 % (nicht signifikant), +2,45 bzw. +3,92 Schritte pro Aufgabe, Kosten +20 % bzw. +23 %. **Von Entwicklern geschriebene** Dateien: Erfolg +2,4 % (nicht signifikant), signifikant besser als LLM-generierte, Kosten bis +19 %. Empfehlung: nur minimale Anforderungen, z. B. repo-spezifische Tools. | A |
| Lulla et al. 2026, *On the Impact of AGENTS.md Files on the Efficiency of AI Coding Agents* (ICSE JAWs). arXiv:2601.20404 | 10 Repos, 124 PRs: mit AGENTS.md −28,64 % mediane Laufzeit, −16,58 % Output-Tokens, vergleichbarer Erfolg. | B |

**Abgeleitete Designregel:** Die AGENTS.md wird von Hand geschrieben, nicht mit `/init` generiert. Sie enthält Befehle und Grenzen, aber keine Architektur-Übersicht und keinen Pflicht-Leseschritt. Beide Studien sind damit vereinbar: Kurze, operative Dateien sparen Zeit; Übersichtstexte weiten die Suche aus.

## 2. Statischer Präfix (Prompt-Caching)

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Lumer et al. 2026, *Don't Break the Cache*. arXiv:2601.06007 | Prompt-Caching senkt die API-Kosten im besten Modus um 79,6 % (GPT-5.2), 78,5 % (Claude Sonnet 4.5), 47,8 % (GPT-4o) und 41,4 % (Gemini 2.5 Pro); 500 Agent-Sessions, Web-Recherche. Am stabilsten: nur den statischen Systemprompt cachen, dynamische Inhalte ans Ende. | B |
| Yang et al. 2026, *Context Has a Price*. arXiv:2611.22238 | Bei billigem Cache-Preis (10 % des Normalpreises) verteuert „rollendes“ Ausblenden alter Tool-Ausgaben den Lauf um +87 % bzw. +116 %, weil jede Kürzung den Cache bricht. Entfernen von Kontext führt oft zu mehr Schritten. | B |

**Abgeleitete Designregeln:** AGENTS.md ohne Datumsangaben oder wechselnde Inhalte halten. Eine Aufgabe pro Sitzung; den Kontext nicht ständig mitten in der Aufgabe kürzen.
**Einschränkung:** Gemessen wurde Prompt-Caching an sich, nicht AGENTS.md; das Caching und das Ausblenden übernimmt dein Tool. *Context Has a Price* nutzt lokal betriebene Qwen-Modelle; die Autoren schreiben selbst, dass sich das nicht sicher auf kommerzielle API-Agenten übertragen lässt.

## 3. architecture-map.json: Struktur-Karte, bei Bedarf gelesen

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Ouyang et al. 2025, *RepoGraph* (ICLR 2025). arXiv:2410.14684 | Ein Graph der Repo-Struktur als Navigationshilfe steigert die Leistung aller vier getesteten Systeme auf SWE-bench, darunter SWE-agent und Agentless. | A |
| Cherny-Shahar & Yehudai 2026, *Repository Intelligence Graph*. arXiv:2601.10112 | Claude Code, Cursor und Codex auf 8 Repos, je 30 Strukturfragen: Mit der Karte steigt die Genauigkeit im Mittel um 12,2 %, die Bearbeitungszeit sinkt um 53,9 %. In mehrsprachigen Repos +17,7 % Genauigkeit, in einsprachigen nur +6,6 %. | B |
| Zhang et al. 2024, *Hierarchical Context Pruning* (AAAI 2025). arXiv:2406.18294 | Die Implementierungen in abhängigen Dateien zu entfernen und nur Struktur und Abhängigkeiten zu behalten, senkt die Genauigkeit kaum, verkürzt den Kontext aber deutlich. | B |
| Yang et al. 2026, *Context Has a Price*. arXiv:2611.22238 | Vorab eingefügter relevanter Code spart 18–34 % Such- und Lesebefehle, macht den Lauf aber 25–42 % teurer. Ein kurzer Index mit Fundstellen ist günstiger als ganze Codeblöcke. | B |
| Gloaguen et al. 2026 (s. o.) | Übersichten, die *jedes Mal* mitgeladen werden, erhöhen die Kosten. | A |

**Abgeleitete Designregeln:** Die Karte wird maschinell erzeugt, also deterministisch und nie veraltet (`rig:check`). Sie enthält nur Pfade, Contract-Exporte und Modellfelder, keinen Code (HCP, *Context Has a Price*), dazu Testbefehle pro Feature (wie bei RIG). Gelesen wird sie nur bei Feature-übergreifenden Fragen.
**Einschränkung:** RIG wurde mit Strukturfragen getestet, nicht mit Code-Änderungen. Für ein einsprachiges TypeScript-Projekt ist eher der kleinere Effekt (+6,6 %) zu erwarten. RepoGraph und RIG arbeiten auf Funktions- bzw. Build-Ebene. Eine Karte auf Feature- und Contract-Ebene ist eine plausible Übertragung, aber nicht direkt getestet.

## 4. Vertical Slices + contract.ts + erzwungene Grenzen

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Yang et al. 2024, *SWE-agent* (NeurIPS 2024). arXiv:2405.15793 | Ein Linter, der syntaktisch falsche Edits sofort zurückweist, ist Teil der Schnittstelle, die die Agentenleistung deutlich steigert. Leitprinzip: Schutzgeländer verhindern, dass sich Fehler fortpflanzen. | A |
| Blyth et al. 2025, *Static Analysis as a Feedback Loop*. arXiv:2508.14419 | Iteratives Feedback aus statischer Analyse (Pylint, Bandit) verbessert LLM-Code deutlich über die funktionale Korrektheit hinaus. | B |
| *When Are Parallel Subagents Effective for Coding?* 2026. arXiv:2611.33893 | Die meisten zuordenbaren Brüche sind „Kopplungsbrüche“: Ein Agent ändert gemeinsam genutzten Code und bricht andere Features. Die eigenen Tests des Agenten fanden 14 von 15 davon nicht. | B |
| Kang et al. 2024, *Revisiting the Impact of Pursuing Modularity for Code Generation*. arXiv:2407.11406 | **Gegenbeleg:** Modularer Beispielcode verbessert die Codegenerierung nicht. | B |

**Abgeleitete Designregeln:** ESLint und `rig:check` erzwingen die Grenzen, statt dass ein Text sie nur beschreibt. `usedBy` in der Karte zeigt, wer betroffen ist, wenn sich ein Contract ändert. „Fertig“ heißt: alle Tests laufen, nicht nur die des eigenen Features.
**Einschränkung:** Dass Vertical Slices *an sich* LLMs helfen, ist nicht belegt (Kang et al.). Belegt ist der Nutzen von maschinellen Schutzgeländern und von Wissen über Kopplung.

## 5. Dateilänge: Zielkorridor 100–400 Zeilen, Warnung ab 400, Fehler ab 800

Die Dateilänge wirkt in **zwei Richtungen**. Zu lange Dateien kosten Tokens und Genauigkeit. Zu fein zerlegte Dateien zwingen den Agenten zu Änderungen über mehrere Dateien, und genau dort brechen die Erfolgsquoten am stärksten ein.

### 5a. Warum lange Dateien teurer und fehleranfälliger sind

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Du et al. 2025, *Context Length Alone Hurts LLM Performance* (EMNLP Findings). arXiv:2510.05381 | Selbst bei perfekter Auffindung sinkt die Leistung mit wachsender Eingabelänge um 13,9–85 %. | A |
| Li et al. 2025, *LongCodeU* (ACL 2025). arXiv:2503.04359 | Längerer Code korreliert negativ mit der Leistung; über 32K Tokens bricht sie stark ein. | A |
| *LLMs Corrupt Your Documents When You Delegate*. arXiv:2604.15597 | Beim Bearbeiten wird die Verschlechterung mit der Dokumentlänge größer; Tool-Nutzung des Agenten hilft nicht dagegen. Getestet über 52 Domänen, darunter Code. | A |
| Yang et al. 2024, *SWE-agent* (NeurIPS 2024). arXiv:2405.15793 | Ein Fenster von 100 Zeilen pro Schritt funktionierte besser als die Ausgabe ganzer Dateien. | A |
| Aider-Dokumentation (Praxis, kein Paper) | Komplette Dateien neu zu schreiben ist teuer und begrenzt die bearbeitbare Dateigröße; Diff-Formate sparen viele Tokens. | C |

**Größenordnung (Faustwert ~10 Tokens/Zeile TS):**

| Dateilänge | Tokens pro vollständigem Lesen | Einordnung |
|---|---|---|
| 100 Zeilen | ~1k | entspricht dem SWE-agent-Fenster |
| 300 Zeilen | ~3k | unkritisch |
| 1.000 Zeilen | ~10k | **3,3× teurer pro Lesen als 300 Zeilen**; jede Wiederholung im Agenten-Loop zahlt das erneut |
| ~3.000 Zeilen | ~32k | Bereich, ab dem LongCodeU einen starken Einbruch misst |

**Antwort auf „Ist 1.000 schlechter als 300?“:** Ja, aber vor allem bei den Kosten. Eine 1.000-Zeilen-Datei kostet pro Lesen etwa das 3,3-Fache und erhöht das Risiko von Fehlern beim Bearbeiten. Sie liegt aber noch deutlich unter der Schwelle, ab der die Genauigkeit einbricht. Der Nutzen des Aufteilens entsteht nur, wenn der Agent danach **weniger** lesen muss, also wenn die Teile wirklich unabhängig sind.

### 5b. Warum zu fein zerlegte Dateien schaden (Untergrenze)

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| *SWE-bench Goes Live!* 2025. arXiv:2505.23419 | Sobald ein Patch 3+ Dateien oder > 100 Zeilen umfasst, sinkt die Erfolgsquote unter 10 %; Patches über 7+ Dateien wurden nie gelöst. | A |
| *MobileDev-Bench* 2026. arXiv:2603.24946 | Die Erfolgsquote fällt steil mit der Zahl der zu ändernden Dateien und liegt ab 4 Dateien nahe null. | B |
| *RepoMirage* 2026. arXiv:2605.26177 | Erfolgreich gelöste Aufgaben sind stark lokalisiert: Bei GPT-5 lesen 88 % höchstens 3 Dateien. | B |
| Rando et al. 2025, *LongCodeBench*. arXiv:2505.07897 | Bei gleicher Gesamtlänge waren längere Dateien in 5 von 6 Größenklassen mit **höherer** Genauigkeit verbunden, also weniger, aber dafür längere Dateien. | B |
| Kang et al. 2024, *Revisiting Modularity*. arXiv:2407.11406 | Feinere Modularisierung allein verbessert die Codegenerierung nicht. | B |

**Abgeleitete Untergrenze:** Es gibt keine belegte Mindestzeilenzahl. Die Untergrenze ist funktional: **Was fast immer zusammen geändert wird, gehört in eine Datei.** `npm run sizes` meldet Dateien unter 40 Zeilen, die in ≥ 80 % ihrer Commits zusammen mit einer Nachbardatei geändert wurden. Ausnahmen sind kleine Dateien mit eigener Rolle (`contract.ts`, `types.ts`, `index.ts`).

### 5c. Entscheidungsregel

| Situation | Handlung |
|---|---|
| < 40 Zeilen und ändert sich fast immer mit einer Nachbardatei | zusammenlegen |
| 40–400 Zeilen, eine Verantwortung | so lassen (Zielkorridor) |
| > 400 Zeilen | aufteilen, **wenn** sich klar getrennte Verantwortungen finden (Query / Logik / Darstellung) |
| > 800 Zeilen | aufteilen (Commit-Check schlägt fehl) |
| Agent scheitert wiederholt an derselben großen Datei | vorziehen, auch unter 400 |
| Generierter Code, Tests, Fixtures | ausgenommen |

**Einschränkung:** Die Grenzen 400 und 800 sind abgeleitete Faustwerte, keine in Studien gemessenen Optima. Gemessen sind die Richtungen: Länge kostet, Zerstückelung über mehrere Dateien kostet mehr. Ein Praxisbericht (dev.to, 2026; kein Paper) fand nach dem Aufteilen von über 50 großen Dateien keine schnellere Bearbeitung kleiner Fixes. Aufteilen ist also kein Selbstzweck.

## 6. Leise Tests + Sperren für Lockfiles, Migrations, Build-Ordner

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Lindenbauer et al. 2025, *The Complexity Trap* (NeurIPS-2025-Workshop). arXiv:2508.21433 | Beobachtungen der Tools machen rund 84 % eines Agenten-Schritts aus. Einfaches Ausblenden alter Beobachtungen halbiert die Kosten bei gleicher oder leicht besserer Lösungsrate. | A |
| Yang et al. 2024, *SWE-agent* | Rückmeldungen der Umgebung sollten informativ, aber knapp sein. Eine Suche, die nur Dateinamen mit Treffern listet, half. | A |

**Abgeleitete Designregel:** Tests standardmäßig leise ausführen; bei Fehlern einen einzelnen Test ausführlich. Große, irrelevante Dateien gar nicht erst lesbar machen.

## 7. .agent/memory.md: dauerhafte Stolperfallen

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Deng et al. 2026, *Your Code Agent Can Grow Alongside You with Structured Memory* (MemCoder). arXiv:2603.13258 | Strukturiertes Repo-Gedächtnis hebt die Lösungsrate mit DeepSeek-V3.2 von 68,4 % auf 77,8 %. | B |
| Shen et al. 2026, *Structurally Aligned Subtask-Level Memory for SWE Agents*. arXiv:2602.21611 | Feingranulares Gedächtnis verbessert Pass@1 auf SWE-bench Verified im Mittel um +4,7 Prozentpunkte. | B |
| Sehgal et al. 2026, *STRATUM: Repository Memory for Coding Agents*. arXiv:2610.36153 | (1) Bei 752 Bugfix-Commits (Django, Flask, scikit-learn) betraf der Median-Fix 2 Dateien. (2) 47,3 % der gemeinsam geänderten Dateipaare haben keine direkte oder transitive Import-Beziehung. (3) Ein Agent (Haiku), der Notizen eines früheren Agenten (Sonnet) zu Ursachen erbte, fand die Fehlerursache in 21 von 24 Fällen statt 6 von 24, bei 4,5-fach weniger Input-Tokens (43,3k statt 196,6k). | B |
| Vasilopoulos 2026, *Codified Context*. arXiv:2602.20478 | Hot/Cold-Memory über 283 Sessions an einem C#-System mit 108.000 Zeilen. | C |
| *ProofDebt* (Preprint, Okt. 2026), preprints.org 202610.0373 | **Gegenbelege:** Gedächtnis kostet Prompt-Tokens und kann veraltete Informationen enthalten. | B |

**Abgeleitete Designregeln:** `memory.md` hat drei Bereiche: Regeln, Ursachen & gescheiterte Versuche (STRATUM, Ergebnis 3) und versteckte Kopplungen. `npm run cochange -- <datei>` findet Partner ohne Import-Beziehung aus der Git-Historie (STRATUM, Ergebnis 2). Jeder Eintrag hat Datum, Grund und Prüfbefehl. Maximal etwa 30 Einträge. Was ein Test oder eine Lint-Regel abdeckt, wird gelöscht.
**Einschränkung:** MemCoder und Shen et al. nutzen automatisch gepflegte Gedächtnissysteme, keine handgeschriebene Markdown-Datei. Das STRATUM-Experiment zum vererbten Gedächtnis ist klein (8 Bugs, 2 Repos) und testet das Wiederfinden bekannter Fehler, nicht neue Aufgaben. Die Co-Change-Analyse betraf nur Python.

## 8. Neue Features in Phasen + unabhängige Prüfung (`/neues-feature`)

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Zhao et al. 2025, *Towards Realistic Project-Level Code Generation via Multi-Agent Collaboration and Semantic Architecture Modeling* (ProjectGen). arXiv:2511.03404 | Drei Phasen (Architektur → Skelett → Code), jede mit einem Generierungs- und einem Prüf-Agenten, um frühe Fehler nicht weiterzutragen. Ergebnis: rund zehnmal mehr bestandene Tests als die Baselines auf CodeProjectEval und +57 % auf DevBench. | B |
| Du et al. 2025 (s. Abschnitt 5) | Gegenmittel gegen Leistungsverlust bei langem Kontext: erst die relevanten Belege wiedergeben, dann lösen. | A |
| Van Clief & McDermott 2026, *Interpretable Context Methodology*. arXiv:2603.16021 | Arbeitsabläufe als Ordner und Markdown-Dateien statt eines Agenten-Frameworks; ein Agent liest pro Schritt die richtigen Dateien. | C |

**Abgeleitete Designregeln:** Phase 1 schreibt nur `contract.ts` (Architektur), Phase 2 Skelett + fehlschlagende Tests, Phase 3 die Umsetzung, Phase 4 eine Prüfung durch einen Subagenten mit frischem Kontext. Als Slash-Command wird der Ablauf nur bei Aufruf geladen und bläht AGENTS.md nicht auf.
**Einschränkung:** ProjectGen erzeugt ganze Projekte von Grund auf; die Übertragung auf einzelne Features ist plausibel, aber nicht direkt getestet.

## 9. Bewusst nicht übernommen

| Vorschlag | Warum nicht |
|---|---|
| SQLite-/Graph-Gedächtnis mit MCP-Server (STRATUM) | Belegt nur in einem kleinen Experiment (8 Bugs). Für ein einzelnes Projekt reicht `memory.md` + `cochange`; ein eigener Server ist erst bei mehreren Agenten oder sehr großen Repos sinnvoll. |
| RIG als statischer Präfix in jedem Prompt | Widerspricht Gloaguen 2026 (Übersichten bei jeder Aufgabe erhöhen die Kosten). Die Karte ändert sich außerdem mit jedem Commit und würde den Cache brechen. |
| Batched Observation Masking, Cache-Breakpoints, CacheLint | Betrifft das Agenten-Programm selbst (Claude Code, Cursor), nicht dein Repository. Nur relevant, wenn du einen eigenen Agenten baust. In der Hauptstudie von *Context Has a Price* kostete Batched Masking bei billigem Cache sogar 5–12 % mehr als gar kein Ausblenden. |
| AST-Indexierung mit eigenem Retriever (Hydra) | Wird von den Agenten-Tools selbst gelöst (Suche, LSP). Für ein Repo ohne eigenen Agenten kein Hebel. |

## 10. Korrekturen am hochgeladenen Analyse-Dokument

Das Dokument *coding-agent-setup-analyse.md* ist inhaltlich überwiegend richtig. Folgende Angaben stimmen aber nicht mit den Originalen überein:

| Angabe im Dokument | Richtig laut Original |
|---|---|
| Gloaguen et al. evaluierten „über 60.000 Repositories“ | 60.000 ist die Zahl der GitHub-Repos mit Kontextdatei. Evaluiert wurden 438 Aufgaben aus 23 Repos. |
| Ohne Projektdokumentation +2,7 % durch LLM-generierte Dateien | Im Paper nicht auffindbar. |
| Lumer et al.: Gemini 2.5 Pro −52,2 % | −41,4 % im besten Modus. GPT-4o: −47,8 % (−45,9 % ist nicht der beste Modus). |
| Lumer et al.: Systemprompt + Tools = 74,7 % der Gesamtkosten | Im Paper nicht enthalten. |
| Titel „Evaluating Prompt Caching Strategies …“ | Richtig: *Don't Break the Cache: An Evaluation of Prompt Caching for Long-Horizon Agentic Tasks*. |
| „Xu et al. 2025“: Einbruch um 13,9–85 % | Stammt von **Du et al. 2025**, *Context Length Alone Hurts LLM Performance Despite Perfect Retrieval*. |
| Batched Masking senkt Kosten um 12–35 % | Nur in einem Pilotversuch (80 Aufgaben). In der Hauptstudie (201 Aufgaben) bei billigem Cache +5 % bzw. +12 %, bei teurem −22 % bzw. −4 %. |
| Cache-Hit-Rate fällt von 82 % auf 38 % | Ebenfalls nur aus dem Pilotversuch. |
| Lindenbauer et al. **2026** | 2025 (NeurIPS-2025-Workshop). |
| ProjectGen von „Zhang et al.“ | Zhao et al. 2025. |
| ICM von „Mason et al.“ | Van Clief & McDermott 2026. |
| Hydra-Tabelle (Recall/Precision-Werte) | Nicht überprüft, daher nicht übernommen. |

## 11. Output reduzieren

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Bai et al. 2026, *How Do AI Agents Spend Your Money?* (NeurIPS 2026). arXiv:2604.22750 | SWE-bench Verified, 12 Modelle, über 34.000 Läufe. Input übersteigt Output um mehr als 100 : 1, aber Output ist nur 1–5 % der Tokens und trotzdem 26 % (OpenHands) bzw. 40–53 % (andere Settings) der Kosten. Mehr Tokens bringen nicht mehr Erfolg; teure Läufe sehen sich dieselben Dateien erneut an und bearbeiten sie erneut. Empfehlung: Kontext verwalten statt Denken zu begrenzen; keine harten Token-Grenzen, weil sie auch erfolgreiche Läufe abbrechen. | A |
| Lulla et al. 2026 (s. Abschnitt 1) | Mit AGENTS.md −16,58 % Output-Tokens. Das Setup wirkt also auch auf den Output, indirekt über weniger Schritte. | B |
| *Chain of Draft for Software Engineering* 2025. arXiv:2506.10987 | Knappes Zwischendenken auf SWE-bench: 55,4 % der Tokens von ausführlichem Denken bei 94,3 % der Codequalität. Schwächer bei komplexen Architekturen, großen Refactorings und sicherheitskritischen Fixes. Nur ein Modell, Einzelschritt, ~50 bewertete Beispiele. | C |
| Claude-Code-Doku: *Manage costs*, *Output styles* | Denk-Tokens werden als Output abgerechnet; für einfache Aufgaben das Effort-Level senken (`/effort`). Der Stil „Concise“ weist Claude an, kurz zu antworten. Output-Stile sind Teil des Systemprompts und gelten ab der nächsten Sitzung bzw. nach `/clear`. | Hersteller |

**Umgesetzt:** `"outputStyle": "Concise"` in `.claude/settings.json`. Effort bewusst nicht fest eingestellt, sondern pro Aufgabe wählen: niedrig für Routine, hoch für Architektur. Keine Output-Obergrenze (`CLAUDE_CODE_MAX_OUTPUT_TOKENS`), wegen Bai et al.
**Messbar mit:** `npm run agent-ab -- --concise` (Spalte `output`, Kostenanteil „Output“).

## 12. Nachrichten und Gesprächsverlauf

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| Laban et al. 2026, *LLMs Get Lost In Multi-Turn Conversation* (ICLR 2026, Oral). arXiv:2505.06120 | 15 Modelle, 6 Aufgabentypen, über 200.000 simulierte Gespräche: Wird ein Auftrag über mehrere Nachrichten verteilt, sinkt die Leistung im Schnitt um 39 %, vor allem durch stark schwankende Zuverlässigkeit. Modelle treffen früh Annahmen und finden nach einem falschen Abzweig nicht zurück. | A |
| Claude-Code-Doku: *Manage costs* | Der gesamte Verlauf wird bei jeder Anfrage mitgeschickt (zum Cache-Preis). `/clear` kostet nichts; `/compact` ist selbst eine große Anfrage. Konkrete Aufträge vermeiden breites Durchsuchen; Plan-Modus und frühes Abbrechen (Esc, `/rewind`) verhindern teure Irrwege. | Hersteller |
| Yang et al. 2026, *Context Has a Price* (s. Abschnitt 2) | Ständiges Kürzen mitten in der Aufgabe bricht den Cache und kann teurer sein, als es spart. | B |

**Umgesetzt:** `AUFTRAG-VORLAGE.md` (Ziel, Ort, Regeln, prüfbare Kriterien in **einer** Nachricht), Regeln „eine Aufgabe pro Sitzung“, „neu starten statt lange reparieren“, „auf Dateien verweisen statt einzufügen“. Compact-Anweisungen in `CLAUDE.md`, damit beim Zusammenfassen nur Ziel, geänderte Dateien, Testergebnis und offene Fehler bleiben.

## 13. Werkzeuge, Skills, Plugins

| Werkzeug | Wirkung | Beleg | Im Setup |
|---|---|---|---|
| **Hook `kuerze-testausgabe.mjs`** | Kürzt Testausgaben auf 80 Zeilen, Exit-Code bleibt | Offizielles Doku-Muster; Lindenbauer et al. 2025 (Tool-Ausgaben ≈ 84 % eines Schritts) | ✓ eingebaut, getestet |
| **Subagent `test-laeufer` (Haiku)** | Lange Testläufe laufen im Subagenten; zurück kommt eine Zusammenfassung von höchstens 15 Zeilen | Doku: ausführliche Vorgänge an Subagenten mit kleinerem Modell abgeben. Der Subagent verbraucht trotzdem Kontingent. | ✓ eingebaut |
| **Skills / Slash-Commands statt CLAUDE.md** | Nur Name und Beschreibung sind dauerhaft geladen, der Inhalt erst bei Aufruf | Doku (CLAUDE.md unter 200 Zeilen; Spezialwissen in Skills) | ✓ `/neues-feature` |
| **Code-Intelligence-Plugin (TypeScript-LSP)** | Springen zur Definition statt grep + Lesen; meldet Typfehler nach Edits | Doku: weniger Datei-Lesevorgänge. **Aber:** eine vorläufige Studie (arXiv:2608.13568) fand keine generelle Ersparnis: Opus +6 %, Sonnet +118 %, Haiku −26 % Tokens bei der Lokalisierung. Gewinn bei Referenzsuche (Präzision 0,76 → 1,00) und in Repos mit vielen gleichnamigen Symbolen. | optional, selbst messen |
| **MCP-Server sparsam** | CLI-Werkzeuge (`gh` usw.) statt MCP; ungenutzte Server mit `/mcp` abschalten | Doku | Hinweis |
| **Messen:** `/usage`, `/context`, Statuszeile, `/insights` | `/usage` zeigt Cache-Quote, Cache-Fehlschläge und konkrete Empfehlungen (mit `f` anwendbar) | Doku | Hinweis |
| **Community-Werkzeuge** | token-savior −43 %, claude-token-efficient −40 %, caveman −38 %, token-optimizer-mcp −23 %, rtk 0 % | Ein Praxistest (computingforgeeks): **ein** Lauf pro Werkzeug, **eine** reine Leseaufgabe ohne Edits. Manche Werkzeuge bringen 4–11k Tokens eigenen Overhead mit; bei echten Agentenläufen mit viel Tool-Ausgabe war die Ersparnis teils nahe null. | nicht übernommen; nur mit eigener A/B-Messung |

**Regel:** Erst die eingebauten Hebel, dann messen (`agent-ab`), erst dann Zusatzwerkzeuge.

## 14. Code-Sauberkeit, Kommentare und Datenbank-Schemas

| Quelle | Ergebnis | Evidenz |
|---|---|---|
| *Does Code Cleanliness Affect Coding Agents? A Controlled Minimal-Pair Study* 2026. arXiv:2605.20049 | 6 Repository-Paare (sauber/unsauber), Claude Code mit Sonnet 4.6, 33 Aufgaben × 10 Läufe. Erfolgsquote unverändert (0,913 vs. 0,921). Saubere Seite: −7,1 % Input, −8,5 % Output, −33,8 % erneutes Öffnen von Dateien; bei Aufgaben über mehrere Module −10,7 % Input und −50,8 % Wiederöffnen. Kommentare trieben den Effekt nicht. Ein Modell, Aufgaben von den Autoren gewählt. | B |
| Vitale et al. 2026, *On the Impact of Code Comments for Automated Bug-Fixing* (ICPC 2026). arXiv:2601.23059 | Kommentare verbessern die Fehlerbehebung durch LLMs; entscheidend ist, dass sie vollständig und korrekt sind. | B |
| Radmanesh et al. 2024, *Investigating the Impact of Code Comment Inconsistency on Bug Introducing*. arXiv:2409.10781 | Inkonsistenzen zwischen Code und Kommentar hängen mit eingeführten Fehlern zusammen, am stärksten direkt nach der Inkonsistenz (Analyse mit GPT-3.5). | C |
| Wretblad et al. 2024, *Synthetic SQL Column Descriptions and Their Impact on Text-to-SQL Performance* (NeurIPS-Workshop TRL). arXiv:2408.04691 | Spaltenbeschreibungen verbessern die Text-to-SQL-Genauigkeit deutlich, besonders bei wenig aussagekräftigen Spalten. | B |
| Prisma-Doku | Multi-File-Schema GA seit v6.7; Empfehlung: Modelle nach Domäne gruppieren. Nur `///`-Kommentare stehen im Schema-Modell (AST). | Hersteller |

**Folgerungen:** Struktur und Sauberkeit sparen vor allem Tokens und Irrwege, nicht Fehlschläge. Kommentare lohnen sich nur, wenn sie stimmen; ein falscher Kommentar ist schlechter als keiner. Datenbankfelder mit unklarem Inhalt beschreiben.

---

## Fazit

| Baustein | Belegstärke | Wichtigster Beleg |
|---|---|---|
| Kurze, operative AGENTS.md | stark | Gloaguen 2026, Lulla 2026 |
| Leise Tests / gesperrte große Dateien | stark | Lindenbauer 2025, SWE-agent 2024 |
| Generierte Struktur-Karte (ohne Code) | mittel bis stark | RepoGraph 2025, RIG 2026, HCP 2024 |
| Lint-/Check-Schutzgeländer | mittel bis stark | SWE-agent 2024, Blyth 2025 |
| Repo-Gedächtnis inkl. Ursachen | mittel | MemCoder 2026, Shen 2026, STRATUM 2026 |
| Versteckte Kopplungen per Git (`cochange`) | mittel | STRATUM 2026 |
| Feature in Phasen + unabhängige Prüfung | mittel (übertragen) | ProjectGen 2025 |
| Vertical Slices an sich | schwach / umstritten | Kang 2024 (dagegen) |
| Output-Stil Concise, Effort pro Aufgabe | mittel (Hersteller + Bai 2026) | Bai 2026, Claude-Code-Doku |
| Ein vollständiger Auftrag pro Nachricht, eine Aufgabe pro Sitzung | stark | Laban 2026 |
| Hook + Subagent für Testausgaben | mittel | Lindenbauer 2025, Claude-Code-Doku |
| LSP-Plugin | unklar, modellabhängig | arXiv:2608.13568 (vorläufig) |
| Dateilänge 100–400, max. 800 | Richtung stark, genaue Grenzen abgeleitet | Du 2025, LongCodeU 2025, SWE-bench-Live 2025 |
| Nicht zu fein zerlegen | stark | SWE-bench-Live 2025, MobileDev-Bench 2026 |

Der belastbarste Beleg für *dein* Projekt bleibt die eigene A/B-Messung aus `SETUP.md`.

## Quellen
- Gloaguen et al. 2026 — https://arxiv.org/abs/2602.11988
- Lulla et al. 2026 — https://arxiv.org/abs/2601.20404
- Lumer et al. 2026 — https://arxiv.org/abs/2601.06007
- Ouyang et al. 2025 (RepoGraph) — https://arxiv.org/abs/2410.14684
- Cherny-Shahar & Yehudai 2026 (RIG) — https://arxiv.org/abs/2601.10112
- Yang et al. 2024 (SWE-agent) — https://arxiv.org/abs/2405.15793
- Blyth et al. 2025 — https://arxiv.org/abs/2508.14419
- Parallel Subagents 2026 — https://arxiv.org/abs/2611.33893
- Kang et al. 2024 — https://arxiv.org/abs/2407.11406
- Du et al. 2025 — https://arxiv.org/abs/2510.05381
- Liu et al. 2024 (Lost in the Middle) — https://aclanthology.org/2024.tacl-1.9
- Lindenbauer et al. 2025 — https://arxiv.org/abs/2508.21433
- Li et al. 2025 (LongCodeU) — https://arxiv.org/abs/2503.04359
- DELEGATE-52 2026 — https://arxiv.org/abs/2604.15597
- SWE-bench-Live 2025 — https://arxiv.org/abs/2505.23419
- MobileDev-Bench 2026 — https://arxiv.org/abs/2603.24946
- RepoMirage 2026 — https://arxiv.org/abs/2605.26177
- Rando et al. 2025 (LongCodeBench) — https://arxiv.org/abs/2505.07897
- Aider Edit-Formate — https://aider.chat/docs/more/edit-formats.html
- Deng et al. 2026 (MemCoder) — https://arxiv.org/abs/2603.13258
- Shen et al. 2026 — https://arxiv.org/abs/2602.21611
- Vasilopoulos 2026 — https://arxiv.org/abs/2602.20478
- Sehgal et al. 2026 (STRATUM) — https://arxiv.org/abs/2610.36153
- Yang et al. 2026 (Context Has a Price) — https://arxiv.org/abs/2611.22238
- Zhang et al. 2024 (Hierarchical Context Pruning) — https://arxiv.org/abs/2406.18294
- Zhao et al. 2025 (ProjectGen) — https://arxiv.org/abs/2511.03404
- Van Clief & McDermott 2026 (ICM) — https://arxiv.org/abs/2603.16021
- ProofDebt 2026 — https://www.preprints.org/manuscript/202610.0373
- Bai et al. 2026 (How Do AI Agents Spend Your Money?) — https://arxiv.org/abs/2604.22750
- Chain of Draft for Software Engineering 2025 — https://arxiv.org/abs/2506.10987
- Laban et al. 2026 (LLMs Get Lost In Multi-Turn Conversation) — https://arxiv.org/abs/2505.06120
- Does a Language Server Save Tokens for Coding Agents? 2026 — https://arxiv.org/abs/2608.13568
- Claude-Code-Doku: Manage costs — https://code.claude.com/docs/en/costs
- Claude-Code-Doku: Output styles — https://code.claude.com/docs/en/output-styles
- Praxistest Community-Werkzeuge — https://computingforgeeks.com/reduce-claude-code-token-usage-tools/
- Does Code Cleanliness Affect Coding Agents? 2026 — https://arxiv.org/abs/2605.20049
- Vitale et al. 2026 (Code Comments for Bug-Fixing) — https://arxiv.org/abs/2601.23059
- Radmanesh et al. 2024 (Comment Inconsistency) — https://arxiv.org/abs/2409.10781
- Wretblad et al. 2024 (Column Descriptions) — https://arxiv.org/abs/2408.04691
- Prisma-Doku: Multi-File-Schema — https://www.prisma.io/docs/orm/prisma-schema/overview/location
