# Nimbus OS – Web-Desktop

Eine **eigenständige** Browser-Demo im Stil eines Desktop-Betriebssystems: Fenster, Dock, Launcher und echte Werkzeuge. Kein Code, Text oder Bild von expanseos.app – nur die Idee nachgebaut.

## Starten

`index.html` im Browser öffnen. Kein Server, kein Build, keine Abhängigkeiten.

## Bedienung

- **Taskleiste:** Start-Button öffnet das Startmenü; App-Symbole starten oder fokussieren Apps.
- **Startmenü:** angeheftete Apps, Suche und zuletzt bearbeitete Notizen.
- **Launcher:** Symbol rechts in der Taskleiste, Menüleiste „Alle Apps" oder `Strg/⌘ + Leertaste`.
- **Rechtsklick:** Kontextmenüs auf Desktop, Fenster und Taskleisten-Apps.
- **Anheften:** eigene Taskleiste mit angehefteten + laufenden Apps; App per Rechtsklick anheften/lösen.
- **Benachrichtigungen:** Benachrichtigungszentrale in der Tray; Meldungen speichern und löschen.
- **Sitzung:** offene Fenster je Arbeitsfläche werden beim Neuladen wieder geöffnet.
- **Fenster:** an der Titelleiste ziehen; Doppelklick maximiert; Klick auf grünen Punkt maximiert; gelber Punkt minimiert; roter Punkt schließt.
- **Snappen:** Fenster ganz nach links/rechts zum Bildschirmrand ziehen.
- **Vollbild:** Menüleiste „Vollbild" oder in der Präsentation „Vollbild".
- **Zweiter Bildschirm:** Menüleiste „Zweiter Bildschirm". Nutzt `getScreenDetails`, wenn Browser und Rechte es erlauben, und öffnet Nimbus OS auf einem anderen Screen. USB-C/HDMI/AirPlay wird sonst im Betriebssystem verbunden.
- **Arbeitsflächen:** Zahlen 1–3 in der Menüleiste oder `Strg/⌘ + 1/2/3`. Jede Fläche behält ihre Fenster.
- **Launcher-Suche:** findet auch Notizen.
- **Daten:** Notizen, Lesezeichen, eigene Apps und Farbe liegen in `localStorage` dieses Browsers. Backup/Restore als JSON in den Einstellungen.

## Echte Funktionen

- **Web:** echte Links in neuen Tabs, Lesezeichen.
- **Dateien:** Ordner oder Dateien vom Gerät öffnen (File System Access), Text bearbeiten und speichern, Bilder/Audio/Video anzeigen.
- **Notizen:** umbenennen, löschen, als JSON exportieren/importieren.
- **Dokumente:** lokale `.txt`/`.md`/`.html` öffnen, bearbeiten, als `.txt`/`.html` speichern oder drucken.
- **Tabellen:** CSV importieren/exportieren, Zeilen hinzufügen, Summenberechnung.
- **Präsentation:** Folien aus einer Textdatei laden, Vollbild.
- **Fotos:** eigene Bilder auswählen und vergrößert ansehen.
- **Medien:** lokale Audio-/Videodateien abspielen.
- **Aufnahme:** Bildschirm oder Kamera freigeben und ein Foto als PNG speichern (HTTPS nötig).
- **Kalender:** `.ics`-Termine importieren, Beispiel-ICS exportieren.
- **Terminal:** `hilfe`, `apps`, `open <id>`, `calc`, `theme`, `ws`, `backup`, `notizen`, …
- **Task-Manager:** alle offenen Fenster sehen, fokussieren oder schließen.
- **Einstellungen:** eigene Web-Apps zum Dock hinzufügen, Farbe wählen, Backup laden/speichern.

## Was diese Demo nicht ist

Sie ist keine iPhone-App und kann kein natives externes Display ansteuern. Dafür braucht es eine iOS-App mit Apple-Schnittstellen und ein Entwicklerkonto. Auf dem iPhone läuft diese Demo im Safari; für ein größeres Bild kannst du Safari-Vollbild oder AirPlay nutzen.
