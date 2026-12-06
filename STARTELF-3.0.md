# STARTELF 3.0

## Karriere und Verträge

- 18 Spielerberater in sechs Stufen mit eigenen Profilen, unterschiedlichen Kontakten, Verhandlungsgeschick und Provisionen.
- Zwölf Vertragsbestandteile mit Gegenangeboten, Teilablehnungen, Vertragslaufzeiten und Wochenabrechnung.
- 16 fiktive Sponsoren mit Leistungsanforderungen, monatlichen Pflichten, Exklusivität, Prämien und Verlängerungen.
- Persönliche Interviews mit sechs Antwortstilen und 21 Arten von Karriereereignissen mit insgesamt 336 Textvarianten.
- Neun Mannschaftsrollen, sechs Beziehungsstufen, Kapitänsaufgaben, Kaderchemie, Rivalenprofile und Vereinsstatus.

## Entwicklung und Privatleben

- 23 Immobilien, Fahrzeuge und Luxusangebote. Kauf, Verkauf und Unterhalt werden im selben Konto gebucht wie Gehälter, Prämien und Sponsoring.
- Bereits gebuchte Personal Trainer und Physio-Pakete bleiben verfügbar. Dazu kommen vier medizinische Angebote, neun Verletzungsarten, Reha, Prävention und vorzeitige Comebacks.
- Elf Einrichtungen mit je drei Ausbaustufen im Trainingszentrum. Die Anlagen unterstützen vorhandene Trainings- und Regenerationsfunktionen.
- Geld und laufende Kosten begrenzen Anschaffungen. Sponsoren und Berater brauchen passende sportliche Referenzen. Besitztümer verändern Komfort, Zufriedenheit oder Bekanntheit.

## Fußballwelt und Karriereende

- Die simulierten Ligavereine führen vollständige Kader mit Entwicklung, Formationen, Verletzungen, Trainer- und Spielerwechseln sowie neuen Nachwuchsspielern.
- 13 persönliche und mannschaftsbezogene Jahres- und Turnierauszeichnungen mit Nominierungen, Preisverleihungen und Archiv. Die PWA enthält zehn lizenzierte Trophäenfotos für konkrete Preise und Preisvarianten. Die jeweilige Herkunft steht in den Bildnachweisen.
- Derbys, Ausscheidungsspiele, Nationalmannschaftsdebüts und Abschiedsspiele bekommen passende Ankündigungen, Tickertexte und visuelle Effekte.
- Abgeschlossene Karrieren bleiben in der Hall of Fame vergleichbar. Die Abschlussfeier zeigt Vereine, Erfolge, Statistiken, Rekorde und Verdienst.
- Der Social Feed übernimmt unter anderem Vertragsabschlüsse, Personalwechsel, Verletzungen, Rivalitäten, Auszeichnungen und Karriereenden.

## Daten und Tests

- Vorhandene Spielstände werden beim Öffnen erweitert. Hauptdaten, Spieltagsarchiv und Fortschrittswerte bleiben erhalten. Große Spielstände und gesicherte Karrieren verwenden IndexedDB. Laufende Ticker halten ihren Stand in einem kleinen Zwischenspeicher.
- Für Buchungen, Vertragszahlungen und Auszeichnungen wird jeweils ein eindeutiger Schlüssel gespeichert. Ein zweiter Aufruf derselben Buchung erzeugt dadurch keine zweite Auszahlung.
- Die PWA lädt die Medien und Skripte der passenden Version offline. Der Wechsel auf eine neue Version setzt einen gespeicherten Stand voraus.
- `node --test tests/career-life.test.cjs` prüft Finanzbuchungen, Vertragsbalance, Berater und Sponsoren, Besitz, Reha, Entscheidungen, Preisverleihungen und 25 simulierte Saisonen.
