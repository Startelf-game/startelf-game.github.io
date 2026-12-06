# STARTELF 3.3.0 – Fußballsimulation und Schlüsselszenen

[STARTELF öffnen](https://startelf-game.github.io/) · [Pages-Workflow](https://github.com/Startelf-game/startelf-game.github.io/actions)

## Ursache und Korrektur

In 3.2.1 legte die Simulation das Ergebnis zuerst fest und verteilte die Tore und Vorlagen anschließend auf Kaderspieler. Zufällige Zuschreibungen, schwache Positionsgewichtung und eine separate Tickerberechnung drückten die Spitzenwerte und führten zu unterschiedlichen Datenquellen für dieselbe Partie.

3.3.0 erzeugt Torchancen für die tatsächlich eingesetzten Spieler. Jede Chance enthält Minute, Abschluss, mögliche Vorbereitung, Chancenqualität und Ausgang. Aus diesen Ereignissen entstehen Resultat, Tabellenwerte, Torschützen, Vorlagen und Spielbericht. Eigentore zählen für die begünstigte Mannschaft und werden beim verursachenden Spieler angezeigt. Elfmeterschießen bleiben getrennt von den regulären Toren.

Aufstellungen berücksichtigen Formation, Besetzung, Fitness, Verletzungen, Sperren, Form und Wechsel. Abschluss, Tempo, Übersicht und die Qualität des Zuspiels verändern die Chancenverteilung. Bei Freistößen, Eckbällen und Elfmetern zählt die Eignung der eingesetzten Spieler. Torhüter und Verteidiger erhalten Bewertungen für Paraden, Blocks und Zu-null-Spiele.

## Interaktive Schlüsselszenen

- Mittelstürmer beginnen überwiegend zwischen 5 und 25 Metern. Offensives, zentrales und defensives Mittelfeld erhalten unterschiedliche Mischungen aus Spielaufbau, Pässen, Ballgewinnen und Abschlüssen.
- Flügelspieler und Außenverteidiger erhalten Szenen auf ihrer bevorzugten Seite. Bei Innenverteidigern stehen Ballgewinn, Drucksituationen und der anschließende Aufbau im Vordergrund. Aufstellung, Form, Spielstand und Minute verschieben die Gewichtung.
- Die Mitspieler suchen Räume, vermeiden nach Möglichkeit Abseits, bieten Laufwege an, kombinieren und schließen selbst ab. Gezielte Empfängerauswahl, Durchlassen, Balltreffpunkt, drei Ticker-Geschwindigkeiten und HD-Wetterdarstellung bleiben verfügbar.
- Ein Tor nach einem regelkonformen letzten Zuspiel zählt als Vorlage. Ein Schuss, der gehalten, geblockt oder verfehlt wird, bleibt eine kreierte Chance. Die Bewertung gewichtet Pässe, Chancen und defensive Beiträge nach Rolle.

## Daten und Karriere

- Spielerprofile zeigen Form, die letzten fünf und zehn Einsätze, Saison- und Karrieredaten, Minuten, Torbeteiligungen, Werte pro 90 Minuten, xG, xA, Torserien, persönliche Bestwerte und Marktwertverläufe.
- Spielerleistungen werden nach Wettbewerb, Ausgabe, Verein beziehungsweise Auswahl geführt. Liga, Pokal, internationale Vereinswettbewerbe und Nachwuchs- oder A-Länderspiele haben getrennte Werte. Transfers behalten die bisherigen Einträge.
- Auszeichnungen nutzen die tatsächlichen Spielerleistungen. Die Fußballwelt zeigt Monatsauszeichnungen und weltweite Tor- und Vorlagenlisten. Der Social Feed meldet Serien, Formkrisen, Talente und Rekorde aus der Simulation.
- Erfahrene und junge Spieler reagieren über Zeit auf Spielpraxis, Trainer, Form und Verletzungen. Leistungsentwicklung wirkt auf Marktwert und Transfers. Neue Karrieren erzeugen ihre eigene Ausgangsverteilung.
- Der Spielstand ergänzt vorhandene Spielereinträge um kompakte Detailfelder mit Wettbewerbs-, Form- und Marktverlauf. Saisonsummen und Spielstände aus früheren Versionen bleiben erhalten. xG, xA und Einzelspielverläufe werden ab erfassten Partien geführt.

## Langzeittest

Der veröffentlichte Stand wurde mit Seed 73091 über 25 Saisonen von 2025 bis 2049 simuliert. Ein zweiter Kalibrierungslauf mit Seed 273992 lief ebenfalls über 25 Saisonen. Beide Läufe prüften jeweils 227.431 Ligaspiele, Vereins- und Länderspiele. Die Prüfung verglich die Summe der individuellen Tore plus Eigentore mit dem Ergebnis und kontrollierte die Zahl der Vorlagen.

| Kennzahl | Release 3.3.0 |
|---|---:|
| Vereine in den Ligen | 396 |
| Aktive Kaderspieler am Ende | 7.128 |
| Geprüfte Spiele | 227.431 |
| Tore | 643.924 |
| Tore pro Spiel | 2,83 |
| Eigentore | 13.515 |
| Spiele mit mindestens einem Doppelpack (genau zwei Tore desselben Spielers) | 58.213 |
| Spiele mit mindestens einem Spieler mit drei oder mehr Toren | 10.620 |
| Spiele mit mindestens einem Spieler mit vier oder mehr Toren | 1.446 |
| Spiele mit mindestens einem Spieler mit fünf oder mehr Toren | 182 |
| 0:0 / 1:1 | 14.202 / 25.274 |
| Abgeschlossene Wettbewerbsausgaben | 1.184 |
| Widersprüche bei Toren oder Vorlagen | 0 |

Der zweite Lauf lag bei 2,84 Toren pro Spiel und 0 Widersprüchen. Im veröffentlichten Modell überschritten über 25 Saisonen 4.309 Spieler-Saisonen die Marke von 20 Vereinstoren, 782 die Marke von 30, 117 die Marke von 40 und 16 die Marke von 50. Bei den Vorlagen waren es 818 über 15, 95 über 20 und 7 über 25. Die Wettbewerbssummen des Auswertungsskripts verwenden eine gemeinsame Juli-bis-Juni-Saison und enthalten keine Länderspieltore. Die länderspezifischen Ligawerte unten folgen dem jeweiligen Spielkalender.

Beispiele aus der Simulation

- Thiago Vieira erzielte 64 Tore in 57 Pflichtspielen seines Vereins in der Saison 2035 und kam auf 5 Vorlagen.
- Tomi Galli spielte 33 Vorlagen in 38 Vereins-Pflichtspielen in der Saison 2045 und erzielte 14 Tore.

| Spielklasse | Tore pro Spiel | Ø Tore des Torschützenkönigs | Höchster Torwert | Höchster Vorlagenwert | Meiste Mannschaftstore |
|---|---:|---:|---:|---:|---:|
| Brasilien 1 | 2,92 | 31,80 | 42 | 19 | 107 |
| Brasilien 2 | 2,79 | 31,12 | 45 | 27 | 112 |
| Argentinien | 2,89 | 25,92 | 36 | 20 | 95 |
| England 1 | 2,90 | 29,48 | 38 | 18 | 87 |
| England 2 | 2,80 | 35,76 | 54 | 26 | 121 |
| England 3 | 2,76 | 35,56 | 43 | 28 | 108 |
| England 4 | 2,70 | 34,96 | 46 | 24 | 99 |
| Deutschland 1 | 2,85 | 26,04 | 36 | 16 | 84 |
| Deutschland 2 | 2,85 | 26,32 | 33 | 20 | 85 |
| Spanien 1 | 2,87 | 30,24 | 43 | 17 | 94 |
| Spanien 2 | 2,80 | 33,12 | 40 | 24 | 115 |
| Italien 1 | 2,88 | 29,08 | 39 | 20 | 97 |
| Italien 2 | 2,80 | 32,36 | 53 | 33 | 114 |
| Frankreich 1 | 2,92 | 28,32 | 36 | 19 | 95 |
| Frankreich 2 | 2,75 | 25,84 | 40 | 21 | 91 |
| Belgien | 2,89 | 25,40 | 33 | 17 | 84 |
| Portugal | 2,84 | 29,16 | 42 | 17 | 102 |
| Niederlande | 2,82 | 27,16 | 38 | 21 | 100 |
| Österreich 1 | 2,86 | 18,76 | 28 | 13 | 64 |
| Österreich 2 | 2,65 | 22,80 | 31 | 16 | 73 |

## Vergleich mit 3.2.1 und historischen Werten

| Spielklasse | Tore pro Spiel 3.2.1 → 3.3.0 | Ø Tore des Torschützenkönigs 3.2.1 → 3.3.0 |
|---|---:|---:|
| Österreich 1 | 2,63 → 2,86 | 11,00 → 18,76 |
| Deutschland 1 | 2,58 → 2,85 | 16,40 → 26,04 |
| England 1 | 2,59 → 2,90 | 18,20 → 29,48 |
| Spanien 1 | 2,58 → 2,87 | 19,00 → 30,24 |
| Italien 1 | 2,60 → 2,88 | 16,20 → 29,08 |

Der Vergleich für 3.2.1 umfasst fünf Saisonen. Die Premier League erreichte 2023/24 einen damaligen Rekord von 3,28 Toren pro Spiel. Ihr bisheriger Höchstwert in der 20er-Liga lag bei 2,85. Erling Haaland schoss 2022/23 36 Tore. Die Bundesliga 2023/24 kam auf 3,22 Tore pro Spiel, Harry Kane auf 36 Tore und der beste Vorlagengeber laut DFB-Datencenter auf 13 Assists. Die Simulation liegt im Ligadurchschnitt unter diesen offensiven Rekordsaisonen und erreicht vergleichbare individuelle Spitzen. [Premier League 2023/24](https://www.premierleague.com/en/news/4031506) · [Haaland 2022/23](https://www.premierleague.com/en/news/3486228) · [DFB-Datencenter 2023/24](https://datencenter.dfb.de/en/rankings/bundesliga/2023-24)

## Weitere Tests und Grenzen

- Automatisierte Tests prüfen 22.500 Szenen aller neun spielbaren Positionen, Startentfernungen, Eignung, Einsatzminuten, den Einfluss von Form und Abschluss sowie die korrekte Zuschreibung von Toren, Vorlagen und Eigentoren.
- Der mobile Chromium-Test durchlief ein komplettes Pokalspiel für fünf Positionen. Ein zusätzlicher Touch-Test prüfte den gewählten Passempfänger hinter zwei eigenen Spielern, dessen anschließenden KI-Abschluss und den HD-Ball.
- Der PWA-Test aktualisierte eine lokal installierte 3.2.1 auf 3.3.0, übernahm den Spielstand und öffnete die HD-Szene offline.
- Die Fremdkader sind generiert, die Turniere folgen den vorhandenen vereinfachten Spielformaten. Die simulierten Einzelwerte können in langen Spielzeiten und bei Ausnahmeleistungen von den historischen Vergleichswerten abweichen. Ältere Partien ohne Einzelereignisse behalten ihre ursprünglichen Summen.
- Defensive Schlüsselszenen setzen mit Ballgewinn oder Abfangen ein. Die folgenden Aktionen nutzen die vorhandene Steuerung für Pässe, Dribblings und Schüsse.
- Der Welt- und Wettbewerbsstand im 25-Jahres-Test umfasst rund 51,63 MB als unkomprimiertes JSON. Große Spielstände werden in IndexedDB abgelegt. Das Offline-Update wurde in Chromium geprüft.

`node --test tests/*.test.cjs` führt die Tests aus. Der Langzeittest lässt sich mit `node scripts/validate-football.cjs . 25 73091` wiederholen.
