# STARTELF 3.4.0 – Leistung, Form und automatische Erholung

[STARTELF öffnen](https://startelf-game.github.io/) · [GitHub-Pages-Workflow](https://github.com/Startelf-game/startelf-game.github.io/actions)

## Spielstärke und Entwicklung

Die Grundattribute bilden die langfristigen Fähigkeiten. Sie wachsen durch Erfahrung, regelmäßige Einsätze, gezieltes Training, Anlagen und Personal Trainer. Die dynamischen Leistungsattribute bestimmen die aktuelle Spielstärke. Die letzten fünf Spiele wirken am stärksten, die letzten zehn liefern den zusätzlichen Trend. Einsatzdauer, Gegner, Bedeutung der Partie, Selbstvertrauen, Belastung, Verletzungen und Comeback beeinflussen die Bewertung.

Die Gesamtstärke ergibt sich aus den dynamischen Einzelwerten und der Positionsgewichtung. Außergewöhnliche Noten können alle Attribute heben. Tore, Vorlagen, Pässe, Dribblings und defensive Beiträge verstärken die entsprechenden Fähigkeiten. Die dynamischen Werte werden bei Aufstellungen und im Spiel verwendet. In Schlüsselszenen beeinflussen sie unter anderem Beschleunigung, Reaktion, Ballkontrolle, Schusskraft und Passpräzision.

Die zehn Formzustände reichen von katastrophaler Form bis zur Form seines Lebens. Schwere Verletzungen senken vor allem körperliche und reaktionsbezogene Werte. Nach der Genesung bauen Einsatzzeit, gute Noten und Training den Comeback-Abzug ab. Die Berechnung verwendet in jeder Phase einen gemeinsamen Verletzungs- oder Comeback-Abzug.

KI-Kader erhalten laufende dynamische Werte aus ihren tatsächlichen Einsatzdaten. Das Modell stabilisiert normale Schwankungen über die individuelle Grundstärke. Langfristige Werte und Karriereleistung dämpfen Marktwertschwankungen. In **Fußballwelt → Weltweit** stehen die aktuellen Stärken neben den Tor- und Vorlagenlisten.

## Oberfläche, Posteingang und Archiv

Nach Abpfiff zeigt die Spielbilanz den vorherigen und den neuen Gesamtwert sowie alle Attributsänderungen. Das Entwicklungsmenü enthält Grundwerte, dynamische Werte, Form, die letzten fünf und zehn Noten, die Ratingkurve und auswählbare Saison- und Attributsverläufe. Das Saisonarchiv speichert die Kurven und Rekorde über Vereins- und Saisonwechsel. Besondere Serien, Ratinganstiege, Einbrüche und Comebacks erscheinen mit zeitlichem Abstand auch im Social Feed und Posteingang.

Energie und Ermüdung erholen sich automatisch, sobald Spieltage vergehen. Bereits bezahlte Physio-Einheiten werden bei größerem Bedarf automatisch verwendet. Reguläre Erholung und gebuchte Physio erzeugen keine Aufgaben im Posteingang. Verletzungsmeldungen und freiwillige Reha bleiben verfügbar.

Sponsorengelder, Erfolgsprämien, Angebote und Verlängerungen bleiben Teil der Karriere. Die Werbeanzeigen und ihre Nachrichten, Pflichtbeiträge und Abzüge wurden entfernt. Beim Öffnen eines bestehenden Spielstands werden alte Aufgaben gelöscht und Verwarnungen aus zuvor werbepflichtigen laufenden Verträgen zurückgesetzt. Bereits gebuchte Zahlungen und beendete Verträge bleiben als Verlauf erhalten.

## Tests und Kompatibilität

- Fünf Vollzeiteinsätze mit Note 9,0 bringen ein Rating um 60 bei allen neun Positionen in die Nähe von 90. Getestet wurden außerdem Rating 99, fünf schwache Spiele, Kurzeinsätze, schwere Verletzung, Comeback, Tor- und Vorlagenschwerpunkte, Training und Entwicklung ohne Training.
- Automatisierte Tests prüfen Formschwankungen bei KI-Spielern, gespeicherte Spielabrechnung, automatische Erholung, vorhandene Physio-Pakete, die Bereinigung des Posteingangs und reguläre Sponsorenzahlungen.
- Im mobilen Chromium-Test ließ sich der nächste Spieltag auch bei 4 % Energie starten. Der Spieler erreichte durch die verstrichenen Spieltage 100 % Energie. Bei vergleichbarem Ausgangspunkt lief und schoss der Spieler mit den hohen dynamischen Werten messbar schneller. Die Auswertung wurde beim Neuladen genau einmal gespeichert.
- Das Update einer lokal installierten PWA von 3.3.0 auf 3.4.0 übernahm den vorhandenen Spielstand und lud eine HD-Partie offline.
- Ein 25-Saisonen-Kalibrierungslauf prüfte 227.431 Spiele mit durchschnittlich 2,81 Toren und ohne Abweichung zwischen Ergebnis, Torschützen und Eigentoren.

Der abschließende Lauf mit Seed 963610 umfasste 30 Saisonen und 272 739 Partien. Er ergab 2,80 Tore pro Spiel, 1 419 abgeschlossene Wettbewerbsausgaben und keine Abweichungen zwischen Ergebnissen, individuellen Toren und Eigentoren.

Am Ende standen 7 128 aktive Spieler in 396 Ligakadern. 121 Spieler lagen weltweit bei mindestens 98,5 GES. Wiederholbar mit `node scripts/validate-football.cjs . 30 963610`.

Im kontrollierten Beispiel entwickelte sich der Spieler von 60 über 68, 74, 80 und 85 auf 90 GES. Die anschließende schwache Serie führte über 83, 76, 69 und 62 auf 54 GES. Eine schwere Verletzung senkte 90 unmittelbar auf 67 GES.

Bestehende Attributwerte werden als Grundwerte übernommen. Die zusätzliche Historie beginnt mit den in dieser Version abgerechneten Einsätzen. Das Modell bildet Leistungen aus einer simulierten Fußballwelt ab. Installation und Offline-Verhalten wurden in Chromium geprüft.
