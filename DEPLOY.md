# Nimbus OS auf GitHub Pages veröffentlichen

Die Demo ist rein statisch (HTML/CSS/JS) – GitHub Pages reicht völlig. Es gibt keine Secrets und keinen Server.

## 1. Repository anlegen

1. https://github.com/new öffnen und anmelden.
2. **Repository name:** `nimbus-demo` (oder einen anderen Namen – er wird Teil der URL).
3. **Public** auswählen (GitHub Pages braucht bei kostenlosen Konten ein öffentliches Repo).
4. **Create repository** klicken.

## 2. Dateien hochladen

Im leeren Repo auf **Add file → Upload files** klicken und diese Dateien aus `expanse-demo` auswählen:

- `index.html`
- `styles.css`
- `app.js`
- `icons.js`
- `README.md` (optional)

Dann **Commit changes** klicken.

Alternativ mit Git (wenn du willst):

```bash
cd "C:\Users\surfa\Documente\Standardprojekt\expanse-demo"
git init
git add index.html styles.css app.js icons.js README.md
git -c user.name="Nimbus OS" -c user.email="noreply@users.noreply.github.com" commit -m "Nimbus OS demo"
git branch -M main
git remote add origin https://github.com/DEIN-USERNAME/nimbus-demo.git
git push -u origin main
```

## 3. Pages aktivieren

1. Im Repo auf **Settings** → **Pages** gehen.
2. Bei **Build and deployment** → **Source:** `Deploy from a branch`.
3. **Branch:** `main`, **Folder:** `/ (root)` → **Save**.
4. 1–2 Minuten warten.

## 4. URL

```
https://DEIN-USERNAME.github.io/nimbus-demo/
```

Diese URL funktioniert von überall, auch auf dem iPhone. Notizen werden weiterhin nur im Browser des Besuchers gespeichert.

## Aktualisieren

Neue Version der Dateien erneut hochladen bzw. committen – GitHub Pages baut automatisch neu.
