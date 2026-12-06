# STARTELF 3.2

## Grafikupdate 3.2.1

Der Treffpunkt verwendet zwei transparente Ballbilder in 960 × 960 Pixeln mit Lederstruktur und sichtbaren Nähten. Normale und orange Winterbälle haben denselben Mittelpunkt und dieselbe anklickbare Fläche. Die Spielerbilder werden mit zweifacher Kantenglättung gerendert und als einzelne, passgenau zugeschnittene Animationsbilder geladen. Der Renderer verwendet auf geeigneten Geräten bis zu drei Bildpunkte pro CSS-Pixel in der automatischen Grafikstufe. Rasen und Stadionkulisse werden in dieser Auflösung gezeichnet.

## Spielfeld und Präsentation

Die interaktiven Szenen verwenden ein Canvas mit leicht geneigter Hochformatperspektive. Stadion, Rasen, Linien, Tor, animiertes Tornetz, Spieler, Ball, Schatten, Tribünen und Wetter werden als eigene Ebenen gerendert. Die Zuschauerzahl und die Atmosphäre hängen vom Stadion, vom Spiel und von der Karriere ab. Das Ergebnis, die Spielminute und die aktuelle Note stehen direkt am Feld.

Die Fußballer werden aus individuell eingefärbten Bildern gerenderter Modelle zusammengesetzt. Die Animation verwendet die Bewegungen und Ereignisse der Spielsimulation, etwa Ballannahme, Schuss, Dribbling, Zweikampf, Parade oder Jubel. Das Tor reagiert auf die Position und die Geschwindigkeit des Balls. Der drehende Fußball hat für Szenen im Schnee eine orange Variante, die auch für den Balltreffpunkt verwendet wird.

## Wetter, Jahreszeiten und Ton

Das Spiel berechnet das Wetter aus dem Datum der Partie, dem Austragungsort und dem simulierten Anstoßzeitpunkt. Die geografischen Profile berücksichtigen unter anderem die Hemisphäre und ausgewählte Höhenlagen. Wolken, Regen, Wind, Schnee, Nebel, Gewitter und Beleuchtung gehen entlang eines gespeicherten Wetterverlaufs ineinander über. Verschneite Flächen, Spuren, nasser Rasen, Spritzer und kalte Atemluft werden abhängig von Wetter und Grafikstufe dargestellt. Die Bedingungen dienen der visuellen und akustischen Atmosphäre.

Unter **Mehr → Spieleinstellungen** lassen sich Grafikqualität sowie die Lautstärke für Spielszenen, Publikum und Wetter einstellen. Die automatische Qualität berücksichtigt das Gerät und reduziert den Aufwand bei dauerhaft niedriger Bildrate. Geräusche und Stadionatmosphäre werden lokal erzeugt.

## Gezielte Pässe

1. **Pass** wählen und auf den gewünschten Mitspieler tippen. Er wird hellblau markiert. Ein Tipp auf einen anderen Mitspieler ändert die Auswahl.
2. Wie bisher durch Ziehen den Zielpfeil und die Passkraft einstellen. Der Pfeil orientiert sich am gewählten Spieler.
3. Auf den Fußball tippen, um den Balltreffpunkt festzulegen. Kraft, Technik, Flugbahn, Abseits und Gegenspieler entscheiden weiterhin über den Ausgang.

Eigene Spieler in der Passlinie reagieren auf die vorhergesagte Flugbahn. Sie können einen Schritt zur Seite machen, die Beine öffnen oder einen flachen Ball überspringen. Ist die Bewegung zu spät oder passt der Ball nicht durch, kann es weiterhin zu einem Kontakt kommen. Ohne Auswahl bleibt die freie Passsteuerung verfügbar.

## Technische Prüfung

- Spielablauf und Rendering in Chromium bei Breiten von 320, 393 und 1.280 CSS-Pixeln.
- Offenes Spiel, Freistoß, Elfmeter, Eckball, Dribbling, Schuss und Pass.
- Nahes und entferntes Passziel, zwei Mitspieler in einer Passlinie, normale Ballannahme, gegnerisches Abfangen.
- Tor mit Netzreaktion, Pfostentreffer, Torwartparade und Winterball.
- Alle Jahreszeiten und Wetterzustände, Übergänge, Grafikstufen und Stadionklassen.
- Browser-Neuladen einer Partie und Offline-Start einer Schlüsselszene nach dem PWA-Update von 3.1.1.
- Bestehende Karrieretests einschließlich einer Simulation über 25 Saisonen.

Die Modelle, Stadien und Töne sind für diese 2.5D-Ansicht erstellt. Die Stadien verwenden wiederverwendbare Kulissen. Die Bildratenmessung erfolgte mit Chromium im Touch-Viewport auf dem Testrechner.

## Bilddaten aktualisieren

Mit Pillow und NumPy lassen sich die Modelle mit `python scripts/render-match-athletes.py` und der rollende Spielball für das Feld mit `python scripts/render-match-ball.py` neu erzeugen. Das Spiel lädt die fertigen WebP-Dateien und die Bildzuordnung aus `match-art/`. Der Service Worker hält sie für Offline-Partien vor.
