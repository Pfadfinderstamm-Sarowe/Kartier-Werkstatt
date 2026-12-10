# Kartier-Werkstatt

Ein Werkzeug für Gruppenstunden: Die Gruppe misst draußen mit Kompass und Doppelschritten Richtungen und Entfernungen. Aus den eingetragenen Werten zeichnet die Seite eine Karte, ohne dass jemand rechnen muss.

Gemacht für Handy und Tablet, ohne Anmeldung, ohne Server-Logik.

![Screenshot der Anwendung im Browser](/Assets/Screenshot.png)

## Funktionen

- Richtung in Grad oder Strich, Entfernung in Metern oder Doppelschritten (Schrittlänge einstellbar)
- Polygonzug (von Punkt zu Punkt) und Polaraufnahme (alles von einem Standpunkt aus)
- Kontrollmessung zurück zu einem bekannten Punkt, mit Anzeige der Abweichung
- Kartenzeichen (Baum, Gebäude, Wasser, Feuerstelle …) und Linien (Weg, Zaun, Bach)
- Punkte nachträglich ändern, umbenennen und löschen, mit Rückgängig
- Export als PDF (Seite 1: Karte, Seite 2: Messprotokoll), als PNG-Bild oder als Datei mit den Messwerten

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Die komplette Anwendung (HTML, CSS, JavaScript) |
| `logo.png` | Logo des Stamms für Kopfzeile und Browser-Tab |
| `jspdf.umd.min.js` | [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 für den PDF-Export, lokal eingebunden |

## Veröffentlichen

Alle drei Dateien in denselben Ordner auf einen beliebigen Webspace hochladen, z. B. nach `/karte/`. Es wird kein Build-Schritt und keine Datenbank gebraucht. Auch GitHub Pages funktioniert: unter *Settings → Pages* den Branch `main` und den Ordner `/ (root)` wählen.

Zum Ausprobieren auf dem eigenen Rechner reicht es, `index.html` im Browser zu öffnen.

## Datenschutz

Die Seite lädt nichts von fremden Servern. Die Messwerte werden nur im Browser des jeweiligen Geräts gespeichert (`localStorage`) und nirgendwohin übertragen. Zum Übertragen auf ein anderes Gerät gibt es in den Einstellungen „Messwerte kopieren“ und „Messwerte laden“.

## Lizenzen

jsPDF steht unter der MIT-Lizenz; der Lizenzkopf in `jspdf.umd.min.js` muss erhalten bleiben. Das Logo gehört dem Stamm Sarowe und darf nur mit dessen Einverständnis weiterverwendet werden.
