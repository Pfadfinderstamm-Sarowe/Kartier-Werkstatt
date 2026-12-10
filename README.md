# Kartier-Werkstatt

Ein Werkzeug für Gruppenstunden: Die Gruppe misst draußen mit Kompass und Doppelschritten Richtungen und Entfernungen. Aus den eingetragenen Werten zeichnet die Seite eine Karte, ohne dass jemand rechnen muss.

Gemacht für Handy und Tablet, ohne Anmeldung, ohne Server-Logik.

![Screenshot der Anwendung im Browser](/Assets/Screenshot.png)

## Funktionen

- Richtung in Grad oder Strich, Entfernung in Metern oder Doppelschritten (Schrittlänge einstellbar)
- Polygonzug (von Punkt zu Punkt) und Polaraufnahme (alles von einem Standpunkt aus)
- Kontrollmessung zurück zu einem bekannten Punkt, mit Anzeige der Abweichung
- Kartenzeichen (Baum, Gebäude, Wasser, Feuerstelle …) und Linien (Weg, Straße, Zaun, Mauer, Grenze, Bach)
- Zwei vorhandene Punkte nachträglich verbinden, z. B. die angepeilten Ecken einer Wand zu einer Mauer, mit Anzeige der Länge
- Punkte nachträglich ändern, umbenennen und löschen, mit Rückgängig
- Export als PDF (Seite 1: Karte, Seite 2: Messprotokoll), als PNG-Bild oder als Datei mit den Messwerten

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Aufbau und Gestaltung der Seite (HTML, CSS) |
| `app.js` | Die Logik der Anwendung (JavaScript) |
| `logo.png` | Logo des Stamms für Kopfzeile und Browser-Tab |
| `jspdf.umd.min.js` | [jsPDF](https://github.com/parallax/jsPDF) 4.2.1 für den PDF-Export, lokal eingebunden |
| `.htaccess` | HTTPS-Weiterleitung und Sicherheits-Header für Apache-Webspace (z. B. Strato) |

## Veröffentlichen

Diese fünf Dateien in einen eigenen Ordner auf dem Webspace hochladen, z. B. nach `/karte/`: `index.html`, `app.js`, `logo.png`, `jspdf.umd.min.js` und `.htaccess`. Es wird kein Build-Schritt und keine Datenbank gebraucht.

Nicht hochladen: den Ordner `.git`, `README.md` und `Assets/`.

Die `.htaccess` wirkt nur auf Apache-Servern (z. B. Strato) und nur für den Ordner, in dem sie liegt. Sie leitet auf HTTPS um und erlaubt dem Browser nur Inhalte vom eigenen Server. HTTPS muss dafür im Kundenbereich des Anbieters aktiviert sein. Zeigt die Seite nach dem Hochladen einen Serverfehler (500), unterstützt der Webspace eine der Einstellungen nicht: dann die `.htaccess` vorübergehend entfernen und Bescheid geben.

Auch GitHub Pages funktioniert (unter *Settings → Pages* den Branch `main` und den Ordner `/ (root)` wählen), dort wird die `.htaccess` allerdings ignoriert.

Zum Ausprobieren auf dem eigenen Rechner reicht es, `index.html` im Browser zu öffnen.

## Datenschutz

Die Seite lädt nichts von fremden Servern. Geladene Messwerte-Dateien werden vor der Übernahme geprüft: nur bekannte Felder, gültige Zahlen und gekürzte Texte werden übernommen, alles andere wird übersprungen. Die Messwerte werden nur im Browser des jeweiligen Geräts gespeichert (`localStorage`) und nirgendwohin übertragen. Zum Übertragen auf ein anderes Gerät gibt es in den Einstellungen „Messwerte kopieren“ und „Messwerte laden“.

## Lizenzen

jsPDF steht unter der MIT-Lizenz; der Lizenzkopf in `jspdf.umd.min.js` muss erhalten bleiben. Das Logo gehört dem Stamm Sarowe und darf nur mit dessen Einverständnis weiterverwendet werden.
