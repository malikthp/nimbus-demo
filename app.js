/* Nimbus OS – eigenständige Web-Demo mit echten Browser-Funktionen.
   Keine externen Abhängigkeiten. Daten bleiben im Browser bzw. auf dem Gerät. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* privater Modus */ }
}

const notes = loadJSON("nimbus.notes", {
  Notizen: "Willkommen auf Nimbus OS.\n\nDiese Version kann wirklich arbeiten: echte Dateien öffnen, Bilder und Videos anzeigen, Notizen exportieren, Terminal-Befehle, mehrere Arbeitsflächen und eigene Web-Apps.",
  Projekt: "Ideen hier notieren – gespeichert wird lokal in diesem Browser.",
});
let activeNote = Object.keys(notes)[0] || "Notizen";
const bookmarks = loadJSON("nimbus.bookmarks", [
  ["GitHub", "https://github.com"],
  ["Wikipedia", "https://de.wikipedia.org"],
  ["OpenRouter", "https://openrouter.ai"],
]);
const customApps = loadJSON("nimbus.apps", []);
const pinnedApps = loadJSON("nimbus.pinned", ["files", "notes", "web", "docs", "sheets", "settings", "terminal", "tasks"]);
let notifications = loadJSON("nimbus.notifications", []);

function downloadText(filename, text, type = "text/plain;charset=utf-8") {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const ICONS = window.NimbusIcons || {};
const appIcon = (name) => ICONS[name] || esc(name);
const renderIcon = (value, fallback = "app") => !value ? appIcon(fallback)
  : String(value).trim().startsWith("<svg") ? value : esc(value);

function pickFiles(accept = "", multiple = false) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve([...(input.files || [])]);
    input.click();
  });
}

const humanSize = (n) => n < 1024 ? `${n} B`
  : n < 1048576 ? `${(n / 1024).toFixed(1)} KB`
    : `${(n / 1048576).toFixed(1)} MB`;

const iconFor = (name) => {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(ext)) return appIcon("image");
  if (["mp3", "wav", "ogg", "m4a"].includes(ext)) return appIcon("music");
  if (["mp4", "webm", "mov", "mkv"].includes(ext)) return appIcon("video");
  if (["pdf"].includes(ext)) return appIcon("pdf");
  if (["csv", "xlsx", "xls"].includes(ext)) return appIcon("sheets");
  if (["md", "txt", "json", "js", "css", "html"].includes(ext)) return appIcon("file");
  if (["ics"].includes(ext)) return appIcon("calendar");
  return appIcon("file");
};

/* ---------------------------------------------------------------- Apps --- */

const APPS = [
  {
    id: "web", title: "Web", icon: appIcon("web"), w: 600, h: 430,
    html: () => `<div class="app-head"><h2>Web</h2><span class="badge">Echte Links</span></div>
      <div class="browser-bar">
        <input class="field" id="web-url" placeholder="https://beispiel.de" aria-label="Adresse">
        <button class="btn primary" id="web-open">Im Tab öffnen</button>
      </div>
      <div class="toolbar"><button class="btn" id="web-bookmark">+ Lesezeichen</button>
        <span class="hint">Seiten, die das Einbetten verbieten, öffnen immer in einem echten Tab.</span></div>
      <div class="rows" id="web-bookmarks"></div>`,
    bind(body) {
      const list = $("#web-bookmarks", body);
      const render = () => {
        list.innerHTML = bookmarks.map(([title, url], i) =>
          `<div class="row"><span class="icon-tile">${appIcon("link")}</span><span class="grow">${esc(title)}<br><small>${esc(url)}</small></span>
           <button class="btn" data-open="${i}">Öffnen</button><button class="btn" data-del="${i}">×</button></div>`).join("") || `<p class="hint">Noch keine Lesezeichen.</p>`;
        $$("[data-open]", list).forEach((b) => { b.onclick = () => window.open(bookmarks[b.dataset.open][1], "_blank", "noopener"); });
        $$("[data-del]", list).forEach((b) => {
          b.onclick = () => { bookmarks.splice(Number(b.dataset.del), 1); saveJSON("nimbus.bookmarks", bookmarks); render(); };
        });
      };
      $("#web-open", body).onclick = () => {
        let url = $("#web-url", body).value.trim();
        if (!url) return;
        if (!/^https?:\/\//i.test(url)) url = "https://" + url;
        window.open(url, "_blank", "noopener");
      };
      $("#web-bookmark", body).onclick = () => {
        const url = $("#web-url", body).value.trim();
        if (!url) return;
        bookmarks.push([url.replace(/^https?:\/\//, "").split("/")[0], /^https?:\/\//i.test(url) ? url : "https://" + url]);
        saveJSON("nimbus.bookmarks", bookmarks); render();
      };
      render();
    },
  },
  {
    id: "files", title: "Datei-Explorer", icon: appIcon("files"), w: 620, h: 440,
    html: () => `<div class="app-head"><h2>Dateien</h2><span class="badge">Echtes Dateisystem</span></div>
      <div class="toolbar"><button class="btn primary" id="files-dir">${appIcon("folderOpen")} Ordner öffnen</button>
        <button class="btn" id="files-pick">Dateien auswählen</button><span class="hint" id="files-status"></span></div>
      <div class="rows" id="files-list"></div>
      <div class="card" id="files-preview" hidden style="margin-top:12px"></div>`,
    bind(body) {
      const list = $("#files-list", body);
      const preview = $("#files-preview", body);
      const urls = [];
      let entries = [];
      const status = (t) => { $("#files-status", body).textContent = t; };

      const render = () => {
        list.innerHTML = entries.map((e, i) =>
          `<div class="row" data-i="${i}"><span class="icon-tile">${iconFor(e.name)}</span>
           <span class="grow">${esc(e.name)}</span><small>${humanSize(e.size)}</small></div>`).join("")
          || `<p class="hint">Noch keine Dateien geladen. Ordner oder Dateien auswählen.</p>`;
        $$("[data-i]", list).forEach((row) => { row.onclick = () => show(entries[Number(row.dataset.i)]); });
      };

      const show = async (entry) => {
        preview.hidden = false;
        preview.innerHTML = `<strong>${esc(entry.name)}</strong><div class="hint">Wird geladen …</div>`;
        const file = entry.file || await entry.handle.getFile();
        const type = file.type;
        if (type.startsWith("image/")) {
          const url = URL.createObjectURL(file); urls.push(url);
          preview.innerHTML = `<strong>${esc(file.name)}</strong><br><img src="${url}" alt="" style="max-width:100%;max-height:260px;border-radius:10px">
            <p class="hint">${humanSize(file.size)} · Bild</p>`;
        } else if (type.startsWith("video/")) {
          const url = URL.createObjectURL(file); urls.push(url);
          preview.innerHTML = `<strong>${esc(file.name)}</strong><br><video src="${url}" controls style="max-width:100%;max-height:260px"></video>`;
        } else if (type.startsWith("audio/")) {
          const url = URL.createObjectURL(file); urls.push(url);
          preview.innerHTML = `<strong>${esc(file.name)}</strong><br><audio src="${url}" controls style="width:100%"></audio>`;
        } else if (type.startsWith("text/") || /\.(txt|md|json|js|css|html|csv|ics)$/i.test(file.name)) {
          const text = await file.text();
          preview.innerHTML = `<strong>${esc(file.name)}</strong>
            <textarea class="field" id="file-edit" style="min-height:150px">${esc(text)}</textarea>
            <div class="toolbar"><button class="btn primary" id="file-save">Speichern</button>
            <button class="btn" id="file-download">Herunterladen</button></div>`;
          $("#file-save", preview).onclick = async () => {
            const value = $("#file-edit", preview).value;
            if (entry.handle?.createWritable) {
              try {
                const writable = await entry.handle.createWritable();
                await writable.write(value); await writable.close();
                status("Gespeichert: " + entry.name);
              } catch { status("Schreiben verweigert – bitte Herunterladen nutzen."); }
            } else downloadText(file.name, value, file.type || "text/plain");
          };
          $("#file-download", preview).onclick = () => downloadText(file.name, $("#file-edit", preview).value, file.type || "text/plain");
        } else {
          preview.innerHTML = `<strong>${esc(file.name)}</strong><p class="hint">${humanSize(file.size)} · ${esc(type || "Datei")}</p>
            <button class="btn" id="file-raw">Herunterladen</button>`;
          $("#file-raw", preview).onclick = () => {
            const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          };
        }
      };

      $("#files-pick", body).onclick = async () => {
        const files = await pickFiles("", true);
        entries = files.map((file) => ({ name: file.name, size: file.size, file }));
        status(`${files.length} Dateien geladen`); render();
      };
      $("#files-dir", body).onclick = async () => {
        if (!window.showDirectoryPicker) { status("Dein Browser unterstützt keine Ordner-Auswahl – bitte Dateien auswählen."); return; }
        try {
          const dir = await window.showDirectoryPicker();
          entries = [];
          const walk = async (handle, prefix = "", depth = 0) => {
            if (depth > 2) return;
            for await (const [name, h] of handle.entries()) {
              if (h.kind === "directory") await walk(h, `${prefix}${name}/`, depth + 1);
              else { const file = await h.getFile(); entries.push({ name: prefix + name, size: file.size, file, handle: h }); }
            }
          };
          await walk(dir);
          status(`${entries.length} Dateien aus „${dir.name}“`); render();
        } catch { status("Ordner-Auswahl abgebrochen."); }
      };
      body.closest(".window").addEventListener("nimbus-close", () => urls.forEach(URL.revokeObjectURL));
      render();
    },
  },
  {
    id: "notes", title: "Notizen", icon: appIcon("notes"), w: 580, h: 420,
    html: () => {
      const folders = Object.keys(notes).map((n) => `<button class="btn" data-note="${esc(n)}" style="width:100%;text-align:left;margin-bottom:6px">${esc(n)}</button>`).join("");
      return `<div class="editor-layout">
        <aside class="editor-side"><strong class="hint">Ordner</strong><div style="margin-top:8px">${folders}</div>
          <input class="field" id="note-new" placeholder="Neue Notiz" style="margin-top:8px">
          <button class="btn" id="note-add" style="width:100%;margin-top:6px">+ Hinzufügen</button>
          <div class="toolbar" style="margin-top:10px"><button class="btn" id="note-del" title="Löschen">${appIcon("trash")}</button><button class="btn" id="note-export" title="Export">${appIcon("download")}</button><button class="btn" id="note-import" title="Import">${appIcon("upload")}</button></div></aside>
        <div class="editor-main"><input class="field" id="note-title" aria-label="Titel">
          <textarea class="field" id="note-text" spellcheck="false"></textarea>
          <span class="hint" id="note-status">Lokal gespeichert</span></div></div>`;
    },
    bind(body) {
      const title = $("#note-title", body);
      const text = $("#note-text", body);
      const status = $("#note-status", body);
      const render = () => { title.value = activeNote; text.value = notes[activeNote] ?? ""; };
      const persist = () => {
        if (!title.value.trim()) return;
        const old = activeNote;
        if (old !== title.value.trim()) { delete notes[old]; activeNote = title.value.trim(); }
        notes[activeNote] = text.value;
        saveJSON("nimbus.notes", notes);
        status.textContent = "Lokal gespeichert · " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
      };
      text.oninput = persist; title.onchange = persist;
      $$("[data-note]", body).forEach((b) => { b.onclick = () => { activeNote = b.dataset.note; render(); }; });
      $("#note-add", body).onclick = () => {
        const name = $("#note-new", body).value.trim();
        if (!name || notes[name] !== undefined) return;
        notes[name] = ""; activeNote = name; saveJSON("nimbus.notes", notes);
        closeWindow(body.closest(".window")); openApp("notes");
      };
      $("#note-del", body).onclick = () => {
        if (!confirm(`„${activeNote}" löschen?`)) return;
        delete notes[activeNote];
        activeNote = Object.keys(notes)[0] || "Notizen";
        if (!notes[activeNote]) notes[activeNote] = "";
        saveJSON("nimbus.notes", notes);
        closeWindow(body.closest(".window")); openApp("notes");
      };
      $("#note-export", body).onclick = () => downloadText("nimbus-notizen.json", JSON.stringify(notes, null, 2), "application/json");
      $("#note-import", body).onclick = async () => {
        const files = await pickFiles("application/json,.json");
        if (!files[0]) return;
        try {
          const data = JSON.parse(await files[0].text());
          Object.assign(notes, data); saveJSON("nimbus.notes", notes);
          closeWindow(body.closest(".window")); openApp("notes");
        } catch { status("Import fehlgeschlagen – keine gültige JSON-Datei."); }
      };
      render();
    },
  },
  {
    id: "docs", title: "Dokumente", icon: appIcon("docs"), w: 560, h: 420,
    html: () => `<div class="app-head"><h2>Dokument</h2><span class="badge">Lokal bearbeiten</span></div>
      <div class="toolbar"><button class="btn" id="doc-open">Öffnen</button><button class="btn" id="doc-bold">B</button>
      <button class="btn" id="doc-h">Überschrift</button><button class="btn" id="doc-save">Als .txt</button>
      <button class="btn" id="doc-html">Als .html</button><button class="btn" id="doc-print">Drucken</button></div>
      <div class="card" id="doc-area" contenteditable="true" style="min-height:210px;line-height:1.6">Hier schreiben …</div>`,
    bind(body) {
      const area = $("#doc-area", body);
      $("#doc-bold", body).onclick = () => document.execCommand("bold");
      $("#doc-h", body).onclick = () => document.execCommand("formatBlock", false, "h2");
      $("#doc-save", body).onclick = () => downloadText("nimbus-dokument.txt", area.innerText);
      $("#doc-html", body).onclick = () => downloadText("nimbus-dokument.html",
        `<!doctype html><meta charset="utf-8"><title>Dokument</title>${area.innerHTML}`, "text/html;charset=utf-8");
      $("#doc-print", body).onclick = () => window.print();
      $("#doc-open", body).onclick = async () => {
        const files = await pickFiles(".txt,.md,.html,.json,.csv,text/*");
        if (!files[0]) return;
        const file = files[0];
        const content = await file.text();
        if (/\.html?$/i.test(file.name)) area.innerHTML = content;
        else area.textContent = content;
      };
    },
  },
  {
    id: "sheets", title: "Tabellen", icon: appIcon("sheets"), w: 620, h: 420,
    html: () => `<div class="app-head"><h2>Tabelle</h2><span class="badge">CSV Import/Export</span></div>
      <div class="toolbar"><button class="btn" id="sheet-add">+ Zeile</button><button class="btn" id="sheet-import">CSV öffnen</button>
      <button class="btn" id="sheet-export">CSV speichern</button></div>
      <table class="sheet"><thead><tr><th>Posten</th><th>Betrag</th><th>Notiz</th></tr></thead><tbody id="sheet-body"></tbody></table>
      <p class="hint" id="sheet-sum" style="margin-top:10px"></p>`,
    bind(body) {
      let rows = [["Miete", "820", "monatlich"], ["Strom", "65", ""],
        ["Internet", "40", ""], ["", "", ""]];
      const tbody = $("#sheet-body", body);
      const render = () => {
        tbody.innerHTML = rows.map((r, i) => `<tr>${r.map((v, c) =>
          `<td><input value="${esc(v)}" data-r="${i}" data-c="${c}"></td>`).join("")}</tr>`).join("");
        $$("input", tbody).forEach((el) => {
          el.oninput = () => { rows[el.dataset.r][el.dataset.c] = el.value; sum(); };
        });
        sum();
      };
      const sum = () => {
        const total = rows.reduce((acc, r) => acc + (Number(String(r[1]).replace(",", ".")) || 0), 0);
        $("#sheet-sum", body).textContent = `Summe Spalte Betrag: ${total.toLocaleString("de-DE", { style: "currency", currency: "EUR" })} · ${rows.length} Zeilen`;
      };
      $("#sheet-add", body).onclick = () => { rows.push(["", "", ""]); render(); };
      $("#sheet-import", body).onclick = async () => {
        const files = await pickFiles(".csv,text/csv,text/*");
        if (!files[0]) return;
        const text = await files[0].text();
        rows = text.trim().split(/\r?\n/).slice(0, 200).map((line) => {
          const out = []; let cur = "", quoted = false;
          for (const ch of line) {
            if (ch === '"') quoted = !quoted;
            else if (ch === ";" && !quoted) { out.push(cur); cur = ""; }
            else cur += ch;
          }
          out.push(cur);
          return [out[0] || "", out[1] || "", out.slice(2).join(" ")];
        });
        render();
      };
      $("#sheet-export", body).onclick = () => {
        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
        downloadText("nimbus-tabelle.csv", "\ufeff" + csv, "text/csv;charset=utf-8");
      };
      render();
    },
  },
  {
    id: "slides", title: "Präsentation", icon: appIcon("slides"), w: 560, h: 400,
    html: () => `<div class="app-head"><h2>Präsentation</h2><span class="badge">Vollbild</span></div>
      <div class="toolbar"><button class="btn" id="slide-prev">← Zurück</button><button class="btn" id="slide-next">Weiter →</button>
      <button class="btn" id="slide-full">Vollbild</button><button class="btn" id="slide-import">Folien laden</button></div>
      <div class="card" id="slide" style="min-height:210px;display:grid;place-items:center;text-align:center"></div>`,
    bind(body) {
      let slides = ["<h1>Eine Idee</h1><p class='hint'>Folie 1</p>", "<h1>Zwei Ideen</h1><p class='hint'>Folie 2</p>", "<h1>Fertig.</h1><p class='hint'>Folie 3</p>"];
      let i = 0;
      const draw = () => { $("#slide", body).innerHTML = slides[i]; };
      $("#slide-prev", body).onclick = () => { i = (i - 1 + slides.length) % slides.length; draw(); };
      $("#slide-next", body).onclick = () => { i = (i + 1) % slides.length; draw(); };
      $("#slide-full", body).onclick = () => $("#slide", body).requestFullscreen?.();
      $("#slide-import", body).onclick = async () => {
        const files = await pickFiles(".txt,.md,text/*");
        if (!files[0]) return;
        slides = (await files[0].text()).split(/\n\s*\n/).filter(Boolean).map((s) => `<div>${esc(s).replace(/\n/g, "<br>")}</div>`);
        i = 0; draw();
      };
      draw();
    },
  },
  {
    id: "photos", title: "Fotos", icon: appIcon("photos"), w: 560, h: 420,
    html: () => `<div class="app-head"><h2>Fotos</h2><span class="badge">Eigene Bilder</span></div>
      <div class="toolbar"><button class="btn primary" id="photo-add">+ Bilder hinzufügen</button><span class="hint" id="photo-status"></span></div>
      <div class="photos" id="photo-grid"></div><div id="photo-view" hidden style="margin-top:12px"></div>`,
    bind(body) {
      const grid = $("#photo-grid", body);
      const view = $("#photo-view", body);
      let urls = [];
      const draw = (files) => {
        urls.forEach(URL.revokeObjectURL); urls = [];
        grid.innerHTML = files.map((file, i) => {
          const url = URL.createObjectURL(file); urls.push(url);
          return `<div data-i="${i}" style="background-image:url('${url}');background-size:cover;background-position:center;cursor:zoom-in"></div>`;
        }).join("") || `<p class="hint">Keine Bilder. Oben eigene Bilder auswählen.</p>`;
        $$("[data-i]", grid).forEach((el) => {
          el.onclick = () => {
            const i = Number(el.dataset.i);
            view.hidden = false;
            view.innerHTML = `<div class="card"><img src="${urls[i]}" alt="" style="max-width:100%;max-height:260px;border-radius:10px">
              <div class="toolbar"><button class="btn" id="photo-close">Schließen</button></div></div>`;
            $("#photo-close", view).onclick = () => { view.hidden = true; view.innerHTML = ""; };
          };
        });
      };
      $("#photo-add", body).onclick = async () => {
        const files = (await pickFiles("image/*", true)).filter((f) => f.type.startsWith("image/"));
        $("#photo-status", body).textContent = `${files.length} Bilder geladen`;
        draw(files);
      };
      body.closest(".window").addEventListener("nimbus-close", () => urls.forEach(URL.revokeObjectURL));
      draw([]);
    },
  },
  {
    id: "media", title: "Medien", icon: appIcon("media"), w: 560, h: 450,
    html: () => `<div class="app-head"><h2>Medienplayer</h2><span class="badge">Lokale Dateien</span></div>
      <div class="toolbar"><button class="btn primary" id="media-add">Audio/Video auswählen</button></div>
      <video id="media-player" controls style="width:100%;max-height:300px;background:#000;border-radius:10px"></video>
      <div class="rows" id="media-list" style="margin-top:10px"></div>`,
    bind(body) {
      const player = $("#media-player", body);
      const list = $("#media-list", body);
      const urls = [];
      $("#media-add", body).onclick = async () => {
        const files = (await pickFiles("audio/*,video/*", true)).filter((f) => f.type.startsWith("audio/") || f.type.startsWith("video/"));
        urls.forEach(URL.revokeObjectURL); urls.length = 0;
        list.innerHTML = files.map((f, i) => `<div class="row" data-i="${i}"><span class="icon-tile">${f.type.startsWith("video/") ? appIcon("video") : appIcon("music")}</span>
          <span class="grow">${esc(f.name)}</span><small>${humanSize(f.size)}</small></div>`).join("");
        files.forEach((f) => urls.push(URL.createObjectURL(f)));
        $$("[data-i]", list).forEach((el) => { el.onclick = () => { player.src = urls[Number(el.dataset.i)]; player.play().catch(() => {}); }; });
        if (files[0]) player.src = urls[0];
      };
      body.closest(".window").addEventListener("nimbus-close", () => urls.forEach(URL.revokeObjectURL));
    },
  },
  {
    id: "capture", title: "Aufnahme", icon: appIcon("capture"), w: 520, h: 420,
    html: () => `<div class="app-head"><h2>Aufnahme</h2><span class="badge">Browser-Permission</span></div>
      <div class="toolbar"><button class="btn primary" id="cap-screen">Bildschirm</button><button class="btn" id="cap-cam">Kamera</button>
        <button class="btn" id="cap-shot">Foto</button><button class="btn" id="cap-save">Speichern</button></div>
      <video id="cap-video" autoplay muted playsinline style="width:100%;max-height:230px;background:#000;border-radius:10px"></video>
      <canvas id="cap-canvas" hidden></canvas><p class="hint" id="cap-status">Bildschirm oder Kamera starten, dann „Foto" klicken. Funktioniert auf HTTPS-Seiten (wie GitHub Pages).</p>`,
    bind(body) {
      const video = $("#cap-video", body);
      const canvas = $("#cap-canvas", body);
      const status = (t) => { $("#cap-status", body).textContent = t; };
      let stream;
      const start = async (kind) => {
        try {
          stream?.getTracks().forEach((t) => t.stop());
          stream = kind === "screen" ? await navigator.mediaDevices.getDisplayMedia({ video: true })
            : await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          video.srcObject = stream;
          status(kind === "screen" ? 'Bildschirm aktiv – jetzt „Foto" klicken.' : 'Kamera aktiv – jetzt „Foto" klicken.');
        } catch { status("Zugriff verweigert oder nicht verfügbar."); }
      };
      $("#cap-screen", body).onclick = () => start("screen");
      $("#cap-cam", body).onclick = () => start("cam");
      $("#cap-shot", body).onclick = () => {
        if (!stream) { status("Erst Bildschirm oder Kamera starten."); return; }
        canvas.width = video.videoWidth || 640; canvas.height = video.videoHeight || 360;
        canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.hidden = false;
        status(`Foto aufgenommen (${canvas.width}×${canvas.height}).`);
      };
      $("#cap-save", body).onclick = () => {
        if (canvas.hidden) { status("Noch kein Foto aufgenommen."); return; }
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png"); a.download = "nimbus-aufnahme.png"; a.click();
      };
      body.closest(".window").addEventListener("nimbus-close", () => stream?.getTracks().forEach((t) => t.stop()));
    },
  },
  {
    id: "calendar", title: "Kalender", icon: appIcon("calendar"), w: 400, h: 410,
    html: () => {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const cells = [...Array(first).fill(""), ...Array.from({ length: days }, (_, i) => i + 1)];
      const grid = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"].map((d) => `<div class="dow">${d}</div>`).join("")
        + cells.map((d) => !d ? "<div></div>" : `<div data-day="${d}" class="${d === now.getDate() ? "today" : ""} ${[3, 17].includes(d) ? "event" : ""}">${d}</div>`).join("");
      return `<div class="app-head"><h2>${now.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</h2></div>
        <div class="toolbar"><button class="btn" id="cal-import">ICS importieren</button><button class="btn" id="cal-export">Beispiel-ICS</button></div>
        <div class="cal-grid">${grid}</div><p class="hint" id="cal-status" style="margin-top:10px">Punkte = Termine.</p>`;
    },
    bind(body) {
      const events = [];
      const mark = (line) => {
        const m = line.match(/DTSTART(?:;[^:]*)?:(\d{8})/);
        if (!m) return;
        const day = Number(m[1].slice(6, 8));
        const month = Number(m[1].slice(4, 6));
        const now = new Date();
        if (month === now.getMonth() + 1) {
          events.push(day);
          const cell = $(`[data-day="${day}"]`, body);
          if (cell) cell.classList.add("event");
        }
      };
      $("#cal-import", body).onclick = async () => {
        const files = await pickFiles(".ics,text/calendar,text/*");
        if (!files[0]) return;
        let summary = "";
        for (const raw of (await files[0].text()).split(/\r?\n/)) {
          const line = raw.startsWith(" ") ? summary + raw.slice(1) : raw;
          if (line.startsWith("SUMMARY")) summary = line.slice(8);
          if (line.startsWith("DTSTART")) mark(line);
        }
        $("#cal-status", body).textContent = `${events.length} Termine aus ${files[0].name} geladen.`;
      };
      $("#cal-export", body).onclick = () => downloadText("nimbus-termine.ics",
        ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "DTSTART:20261210T090000Z", "SUMMARY:Nimbus OS Demo-Termin", "END:VEVENT", "END:VCALENDAR"].join("\r\n"),
        "text/calendar;charset=utf-8");
    },
  },
  {
    id: "clock", title: "Uhr", icon: appIcon("clock"), w: 320, h: 330,
    html: () => `<div class="app-head"><h2>Uhr</h2></div>
      <div style="text-align:center"><div id="bigclock" style="font-size:38px;font-variant-numeric:tabular-nums"></div>
      <div class="hint" id="bigdate"></div></div>
      <div class="toolbar" style="justify-content:center;margin-top:18px">
        <button class="btn primary" id="sw-start">Start</button><button class="btn" id="sw-stop">Stopp</button><button class="btn" id="sw-reset">Reset</button></div>
      <div style="text-align:center;font-size:22px;font-variant-numeric:tabular-nums" id="sw">00:00.0</div>`,
    bind(body) {
      const tick = () => {
        const d = new Date();
        $("#bigclock", body).textContent = d.toLocaleTimeString("de-DE");
        $("#bigdate", body).textContent = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
      };
      tick(); const timers = [setInterval(tick, 1000)];
      let started = 0, elapsed = 0, running = false;
      const draw = () => {
        const t = elapsed + (running ? Date.now() - started : 0);
        $("#sw", body).textContent = `${String(Math.floor(t / 60000)).padStart(2, "0")}:${String(Math.floor(t / 1000) % 60).padStart(2, "0")}.${Math.floor(t / 100) % 10}`;
      };
      $("#sw-start", body).onclick = () => { if (!running) { running = true; started = Date.now(); } };
      $("#sw-stop", body).onclick = () => { if (running) { elapsed += Date.now() - started; running = false; } draw(); };
      $("#sw-reset", body).onclick = () => { running = false; elapsed = 0; draw(); };
      timers.push(setInterval(draw, 100));
      body.closest(".window").addEventListener("nimbus-close", () => timers.forEach(clearInterval));
    },
  },
  {
    id: "calc", title: "Rechner", icon: appIcon("calc"), w: 300, h: 390,
    html: () => `<div class="app-head"><h2>Rechner</h2></div>
      <div class="calc-display" id="calc-out">0</div>
      <div class="calc-keys">${["C", "(", ")", "/", "7", "8", "9", "*", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "⌫", "="]
        .map((k) => `<button class="${"+-*/".includes(k) ? "op" : ""} ${k === "=" ? "eq" : ""}" data-k="${k}">${k}</button>`).join("")}</div>`,
    bind(body) {
      let expr = "";
      const out = $("#calc-out", body);
      $$("[data-k]", body).forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.k;
          if (k === "C") expr = "";
          else if (k === "⌫") expr = expr.slice(0, -1);
          else if (k === "=") {
            if (!/^[0-9+\-*/().\s]+$/.test(expr)) { out.textContent = "Fehler"; expr = ""; return; }
            try { expr = String(Math.round(Function(`return ${expr}`)() * 1e10) / 1e10); }
            catch { out.textContent = "Fehler"; expr = ""; return; }
          } else expr += k;
          out.textContent = expr || "0";
        };
      });
    },
  },
  {
    id: "terminal", title: "Terminal", icon: appIcon("terminal"), w: 540, h: 400,
    html: () => `<div class="app-head"><h2>Terminal</h2><span class="badge">hilfe eingeben</span></div>
      <pre id="term-out" style="background:#0d1326;color:#d4e0ff;padding:12px;border-radius:10px;height:230px;overflow:auto;font-size:12px;margin:0">Nimbus OS Shell 1.0\nTippe „hilfe" für Befehle.\n\n</pre>
      <div class="browser-bar" style="margin-top:10px"><input class="field" id="term-in" placeholder="Befehl …" autocomplete="off"><button class="btn primary" id="term-go">↵</button></div>`,
    bind(body) {
      const out = $("#term-out", body);
      const input = $("#term-in", body);
      const write = (s) => { out.textContent += s + "\n"; out.scrollTop = out.scrollHeight; };
      const run = () => {
        const cmd = input.value.trim();
        if (!cmd) return;
        write(`gast@nimbus:~$ ${cmd}`);
        const [name, ...args] = cmd.split(/\s+/);
        const arg = args.join(" ");
        switch (name.toLowerCase()) {
          case "hilfe": case "help":
            write("hilfe, apps, open <id>, date, calc <ausdruck>, echo <text>, clear,\n      theme <farbe>, notizen, ws <1-3>, backup, about"); break;
          case "apps": write(APPS.map((a) => a.id).join(", ")); break;
          case "open": if (appById[arg]) { openApp(arg); write(`Öffne ${arg}`); } else write(`Unbekannt: ${arg}`); break;
          case "date": write(new Date().toLocaleString("de-DE")); break;
          case "calc":
            if (/^[0-9+\-*/().\s]+$/.test(arg)) { try { write(String(Function(`return ${arg}`)())); } catch { write("Fehler"); } }
            else write("Nur Zahlen und + - * / ( ) erlaubt.");
            break;
          case "echo": write(arg); break;
          case "clear": out.textContent = ""; break;
          case "theme": document.documentElement.style.setProperty("--accent", arg || "#7c8cff"); write("Farbe gesetzt."); break;
          case "notizen": write(Object.keys(notes).join(", ")); break;
          case "ws": if ([1, 2, 3].includes(Number(arg))) { switchWorkspace(Number(arg) - 1); write(`Arbeitsfläche ${arg}`); } else write("ws 1, ws 2 oder ws 3"); break;
          case "backup": backupData(); write("Backup heruntergeladen."); break;
          case "about": write("Nimbus OS – eigenständige Browser-Demo. Kein Server, keine Konten."); break;
          default: write(`Befehl nicht gefunden: ${name}`);
        }
        input.value = "";
      };
      $("#term-go", body).onclick = run;
      input.onkeydown = (e) => { if (e.key === "Enter") run(); };
      input.focus();
    },
  },
  {
    id: "tasks", title: "Task-Manager", icon: appIcon("tasks"), w: 480, h: 380,
    html: () => `<div class="app-head"><h2>Task-Manager</h2><span class="badge" id="task-count"></span></div>
      <div class="toolbar"><button class="btn" id="task-refresh">Aktualisieren</button></div>
      <div class="rows" id="task-list"></div>`,
    bind(body) {
      const list = $("#task-list", body);
      const render = () => {
        const items = [...openWindows.entries()];
        $("#task-count", body).textContent = `${items.length} Fenster`;
        list.innerHTML = items.map(([id, win]) =>
          `<div class="row"><span class="icon-tile">${appById[id]?.icon || appIcon("app")}</span>
           <span class="grow">${esc(appById[id]?.title || id)}<br><small>Arbeitsfläche ${Number(win.dataset.ws) + 1}</small></span>
           <button class="btn" data-focus="${id}">Fokus</button><button class="btn" data-close="${id}">×</button></div>`).join("")
          || `<p class="hint">Keine Fenster offen.</p>`;
        $$("[data-focus]", list).forEach((b) => { b.onclick = () => { switchWorkspace(Number(openWindows.get(b.dataset.focus).dataset.ws)); openApp(b.dataset.focus); }; });
        $$("[data-close]", list).forEach((b) => { b.onclick = () => { closeWindow(openWindows.get(b.dataset.close)); render(); }; });
      };
      $("#task-refresh", body).onclick = render;
      render();
    },
  },
  {
    id: "settings", title: "Einstellungen", icon: appIcon("settings"), w: 480, h: 470,
    html: () => `<div class="app-head"><h2>Einstellungen</h2></div>
      <p class="hint">Akzentfarbe:</p>
      <div class="toolbar" id="themes">
        ${[["#7c8cff", "Blau"], ["#f0814f", "Orange"], ["#37b98a", "Grün"], ["#d66ad4", "Pink"]]
          .map(([c, n]) => `<button class="btn" data-color="${c}" style="border-bottom:3px solid ${c}">${n}</button>`).join("")}
      </div>
      <div class="card"><strong>Eigene Web-App</strong>
        <div class="toolbar" style="margin-top:8px"><input class="field" id="app-name" placeholder="Name" style="width:35%">
          <input class="field" id="app-icon" placeholder="Icon" style="width:18%"><input class="field" id="app-url" placeholder="https://…" style="flex:1"></div>
        <button class="btn primary" id="app-add" style="margin-top:6px">Zum Dock hinzufügen</button><div id="custom-list" class="rows" style="margin-top:8px"></div></div>
      <div class="card" style="margin-top:10px"><strong>Daten & Backup</strong>
        <p class="hint">Notizen, Lesezeichen und Apps liegen lokal im Browser. Backup als JSON speichern und wieder laden.</p>
        <div class="toolbar"><button class="btn" id="backup">${appIcon("download")} Backup</button><button class="btn" id="restore">${appIcon("upload")} Laden</button>
          <button class="btn" id="reset-all">Zurücksetzen</button></div></div>`,
    bind(body) {
      $$("[data-color]", body).forEach((b) => {
        b.onclick = () => { document.documentElement.style.setProperty("--accent", b.dataset.color); saveJSON("nimbus.accent", b.dataset.color); };
      });
      const renderCustom = () => {
        $("#custom-list", body).innerHTML = customApps.map((a, i) =>
          `<div class="row"><span class="icon-tile">${renderIcon(a.icon, "web")}</span><span class="grow">${esc(a.title)}<br><small>${esc(a.url)}</small></span>
           <button class="btn" data-delapp="${i}">×</button></div>`).join("") || `<p class="hint">Noch keine eigenen Apps.</p>`;
        $$("[data-delapp]", body).forEach((b) => {
          b.onclick = () => { customApps.splice(Number(b.dataset.delapp), 1); saveJSON("nimbus.apps", customApps); location.reload(); };
        });
      };
      $("#app-add", body).onclick = () => {
        const title = $("#app-name", body).value.trim();
        let url = $("#app-url", body).value.trim();
        const icon = $("#app-icon", body).value.trim() || appIcon("web");
        if (!title || !url) return;
        if (!/^https?:\/\//i.test(url)) url = "https://" + url;
        customApps.push({ id: Date.now().toString(36), title, url, icon });
        saveJSON("nimbus.apps", customApps);
        notify("Eigene App hinzugefügt", title, "Einstellungen");
        location.reload();
      };
      $("#backup", body).onclick = backupData;
      $("#restore", body).onclick = async () => {
        const files = await pickFiles("application/json,.json");
        if (!files[0]) return;
        try {
          const data = JSON.parse(await files[0].text());
          if (data.notes) saveJSON("nimbus.notes", data.notes);
          if (data.bookmarks) saveJSON("nimbus.bookmarks", data.bookmarks);
          if (data.apps) saveJSON("nimbus.apps", data.apps);
          if (data.pinned) saveJSON("nimbus.pinned", data.pinned);
          if (data.notifications) saveJSON("nimbus.notifications", data.notifications);
          if (data.accent) saveJSON("nimbus.accent", data.accent);
          location.reload();
        } catch { alert("Keine gültige Backup-Datei."); }
      };
      $("#reset-all", body).onclick = () => {
        if (!confirm("Notizen, Lesezeichen, Apps, Taskleiste, Benachrichtigungen und Farbe zurücksetzen?")) return;
        ["nimbus.notes", "nimbus.bookmarks", "nimbus.apps", "nimbus.accent", "nimbus.pinned", "nimbus.notifications", "nimbus.session"].forEach((k) => localStorage.removeItem(k));
        location.reload();
      };
      renderCustom();
    },
  },
];

function backupData() {
  notify("Backup erstellt", "nimbus-backup.json", "Einstellungen");
  downloadText("nimbus-backup.json", JSON.stringify({
    notes, bookmarks, apps: customApps, pinned: [...pinnedApps], notifications: [...notifications],
    accent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
  }, null, 2), "application/json");
}

/* Eigene Web-Apps registrieren */
customApps.forEach((a) => {
  APPS.push({
    id: `custom-${a.id}`, title: a.title, icon: a.icon || appIcon("web"), w: 640, h: 460,
    html: () => `<div class="app-head"><h2>${esc(a.title)}</h2>
        <a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">Im Tab öffnen ↗</a></div>
      <iframe class="app-frame" src="${esc(a.url)}" title="${esc(a.title)}" referrerpolicy="no-referrer"></iframe>
      <p class="hint">Falls die Seite das Einbetten verbietet: „Im Tab öffnen" nutzen.</p>`,
    bind() {},
  });
});

const appById = Object.fromEntries(APPS.map((a) => [a.id, a]));
const externalMode = new URLSearchParams(location.search).get("screen") === "external";
if (externalMode) document.documentElement.classList.add("external-screen");

/* --------------------------------------------------------- Kontextmenü -- */

function closeContextMenu() { $("#context-menu").hidden = true; }

function openContextMenu(event, items) {
  event.preventDefault(); event.stopPropagation();
  const menu = $("#context-menu");
  menu.innerHTML = items.map((item, i) => item.sep
    ? `<div class="cm-sep" role="separator"></div>`
    : `<button type="button" data-cm="${i}" ${item.disabled ? "disabled" : ""}>${item.icon ? appIcon(item.icon) : ""}<span>${esc(item.label)}</span>${item.shortcut ? `<small>${esc(item.shortcut)}</small>` : ""}</button>`).join("");
  $$("[data-cm]", menu).forEach((btn) => {
    btn.onclick = () => { const action = items[Number(btn.dataset.cm)].action; closeContextMenu(); action?.(); };
  });
  menu.hidden = false;
  menu.style.left = `${Math.min(event.clientX, window.innerWidth - 240)}px`;
  menu.style.top = `${Math.min(event.clientY, window.innerHeight - Math.min(420, menu.offsetHeight + 12))}px`;
}

/* ----------------------------------------------------- Benachrichtigungen -- */

function renderNotifications() {
  const center = $("#notification-center");
  const tray = $("#tray-notifications");
  if (tray) tray.classList.toggle("has-notifications", notifications.length > 0);
  if (!center) return;
  const head = `<div class="notify-head"><strong>Benachrichtigungen</strong><button id="notify-clear" title="Alle löschen">Löschen</button></div>`;
  const items = notifications.length
    ? notifications.map((n) => `<div class="notify-item"><strong>${esc(n.title)}</strong><div>${esc(n.message || "")}</div>
      <small>${esc(n.app)} · ${new Date(n.time).toLocaleString("de-DE", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</small></div>`).join("")
    : `<p class="notify-empty">Keine Benachrichtigungen.</p>`;
  if (center) {
    center.innerHTML = head + items;
    $("#notify-clear").onclick = () => { notifications = []; saveJSON("nimbus.notifications", notifications); renderNotifications(); };
  }
}

function showToast(title, message = "") {
  const toast = $("#toast");
  toast.innerHTML = `<strong>${esc(title)}</strong>${message ? `<div style="margin-top:4px;opacity:.78">${esc(message)}</div>` : ""}`;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function notify(title, message = "", app = "Nimbus OS") {
  notifications = [{ id: Date.now(), title, message, app, time: new Date().toISOString() }, ...notifications].slice(0, 50);
  saveJSON("nimbus.notifications", notifications);
  renderNotifications();
  showToast(title, message);
}

/* ------------------------------------------------------------- Fenster --- */

const windowsLayer = $("#windows");
const dock = $("#dock");
const openWindows = new Map();
let zTop = 20;
let cascade = 0;
let currentWs = 0;

function focusWindow(win) {
  win.style.zIndex = String(++zTop);
  $$(".window").forEach((w) => w.classList.toggle("active", w === win && !w.classList.contains("hidden")));
  $("#menu-app").textContent = appById[win.dataset.app]?.title ?? "Nimbus OS";
}

function persistSession() {
  if (externalMode) return;
  const session = [0, 1, 2].map((ws) =>
    [...openWindows.entries()].filter(([, w]) => Number(w.dataset.ws) === ws).map(([id]) => id));
  saveJSON("nimbus.session", session);
}

function closeWindow(win) {
  if (!win) return;
  win.dispatchEvent(new Event("nimbus-close"));
  win.remove();
  for (const [id, w] of openWindows) if (w === win) openWindows.delete(id);
  persistSession(); buildDock(); updateDock();
  $("#menu-app").textContent = "Nimbus OS";
}

function openApp(id) {
  const app = appById[id];
  if (!app) return;
  const existing = openWindows.get(id);
  if (existing) {
    if (Number(existing.dataset.ws) !== currentWs) switchWorkspace(Number(existing.dataset.ws));
    existing.classList.remove("hidden", "minimized");
    delete existing.dataset.minimized;
    focusWindow(existing);
    buildDock(); updateDock();
    return;
  }
  const win = document.createElement("section");
  win.className = "window";
  win.dataset.app = id;
  win.dataset.ws = String(currentWs);
  const offset = (cascade++ % 6) * 26;
  const maxW = windowsLayer.clientWidth;
  const maxH = windowsLayer.clientHeight;
  win.style.left = `${Math.max(8, Math.min(40 + offset, maxW - 320))}px`;
  win.style.top = `${Math.max(8, Math.min(30 + offset, maxH - 220))}px`;
  win.style.width = `${Math.min(app.w, Math.max(280, maxW - 24))}px`;
  win.style.height = `${Math.min(app.h, Math.max(180, maxH - 24))}px`;
  win.innerHTML = `
    <header class="window-bar">
      <span class="window-icon">${app.icon}</span>
      <span class="window-title">${esc(app.title)}</span>
      <div class="window-controls">
        <button class="min" aria-label="Minimieren">–</button>
        <button class="max" aria-label="Maximieren">□</button>
        <button class="close" aria-label="Schließen">×</button>
      </div>
    </header><div class="window-body"></div>`;
  windowsLayer.append(win);
  const body = $(".window-body", win);
  body.innerHTML = app.html();
  try { app.bind?.(body); } catch (err) { body.innerHTML += `<p class="hint">Fehler: ${esc(err.message)}</p>`; }
  openWindows.set(id, win);
  persistSession();

  $(".close", win).onclick = () => closeWindow(win);
  $(".min", win).onclick = () => { win.classList.add("hidden"); win.dataset.minimized = "1"; updateDock(); };
  $(".max", win).onclick = () => toggleMax(win);
  win.addEventListener("pointerdown", () => focusWindow(win));
  win.addEventListener("contextmenu", (e) => {
    if (e.target.closest("input, textarea, select, [contenteditable], a")) return;
    const maximized = win.classList.contains("maximized");
    openContextMenu(e, [
      { label: maximized ? "Wiederherstellen" : "Maximieren", icon: "app", shortcut: "Doppelklick", action: () => toggleMax(win) },
      { label: "Minimieren", icon: "chevron", shortcut: "–", action: () => { win.classList.add("hidden"); win.dataset.minimized = "1"; updateDock(); } },
      { sep: true },
      { label: "Links andocken", icon: "app", shortcut: "Ctrl+Alt+←", action: () => { win.classList.remove("maximized", "snapped-right"); win.classList.add("snapped-left"); } },
      { label: "Rechts andocken", icon: "app", shortcut: "Ctrl+Alt+→", action: () => { win.classList.remove("maximized", "snapped-left"); win.classList.add("snapped-right"); } },
      { label: "Ganzer Bildschirm", icon: "app", action: () => { if (!maximized) toggleMax(win); } },
      { sep: true },
      { label: "Schließen", icon: "trash", shortcut: "Alt+F4", action: () => closeWindow(win) },
    ]);
  });
  makeDraggable(win);
  focusWindow(win);
  buildDock(); updateDock();
}

function toggleMax(win) {
  win.classList.toggle("maximized");
  win.classList.remove("snapped-left", "snapped-right");
}

function makeDraggable(win) {
  const bar = $(".window-bar", win);
  let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
  bar.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (win.classList.contains("maximized") || win.classList.contains("snapped-left") || win.classList.contains("snapped-right")) return;
    dragging = true; sx = e.clientX; sy = e.clientY;
    ox = parseFloat(win.style.left) || 0; oy = parseFloat(win.style.top) || 0;
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    win.style.left = `${ox + e.clientX - sx}px`;
    win.style.top = `${Math.max(0, oy + e.clientY - sy)}px`;
    const left = e.clientX <= 14;
    const right = e.clientX >= window.innerWidth - 14;
    win.classList.toggle("snapped-left", left);
    win.classList.toggle("snapped-right", right);
    windowsLayer.classList.toggle("snapping-left", left);
    windowsLayer.classList.toggle("snapping-right", right);
  });
  bar.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    windowsLayer.classList.remove("snapping-left", "snapping-right");
    try { bar.releasePointerCapture(e.pointerId); } catch { /* ok */ }
  });
  bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toggleMax(win); });
}

/* ------------------------------------------------------- Arbeitsflächen -- */

function switchWorkspace(n) {
  currentWs = n;
  $$(".window").forEach((w) => {
    const belongs = Number(w.dataset.ws) === n && !w.dataset.minimized;
    w.classList.toggle("hidden", !belongs);
  });
  $$("[data-ws]").forEach((b) => b.classList.toggle("on", Number(b.dataset.ws) === n));
  $("#menu-app").textContent = "Nimbus OS";
  updateDock();
}

/* ---------------------------------------------------------------- Dock --- */

function pinnedOrRunningApps() {
  const ids = new Set(pinnedApps);
  for (const id of openWindows.keys()) ids.add(id);
  return [...ids];
}

function togglePinned(id) {
  const at = pinnedApps.indexOf(id);
  if (at >= 0) pinnedApps.splice(at, 1); else pinnedApps.push(id);
  saveJSON("nimbus.pinned", pinnedApps); buildDock(); updateDock();
}

function updateDock() {
  $$(".dock-icon[data-app]").forEach((btn) => {
    const win = openWindows.get(btn.dataset.app);
    btn.classList.toggle("running", Boolean(win) && !win.classList.contains("hidden"));
  });
}

function buildDock() {
  const taskApps = $("#task-apps");
  taskApps.innerHTML = "";
  pinnedOrRunningApps().forEach((id) => {
    const app = appById[id]; if (!app) return;
    const btn = document.createElement("button");
    btn.className = "dock-icon"; btn.dataset.app = app.id;
    btn.title = app.title; btn.innerHTML = app.icon;
    btn.onclick = () => openApp(app.id);
    btn.oncontextmenu = (e) => openContextMenu(e, [
      { label: "Öffnen", icon: "app", action: () => openApp(app.id) },
      { label: pinnedApps.includes(app.id) ? "Aus Taskleiste lösen" : "An Taskleiste anheften", icon: "pin", action: () => togglePinned(app.id) },
      { sep: true },
      { label: "Schließen", icon: "trash", disabled: !openWindows.has(app.id), action: () => { const win = openWindows.get(app.id); if (win) closeWindow(win); } },
    ]);
    taskApps.append(btn);
  });
  $("#task-launcher").innerHTML = appIcon("grid");
  $("#task-launcher").onclick = toggleLauncher;
}

/* ------------------------------------------------------------ Launcher --- */

const launcher = $("#launcher");
const grid = $("#launcher-grid");
const search = $("#launcher-search");

function buildLauncher(filter = "") {
  const q = filter.trim().toLowerCase();
  const apps = APPS.filter((a) => `${a.title} ${a.id}`.toLowerCase().includes(q))
    .map((a) => `<button class="launch-app" data-app="${a.id}"><span>${a.icon}</span><small>${esc(a.title)}</small></button>`);
  const foundNotes = q ? Object.keys(notes).filter((n) => n.toLowerCase().includes(q))
    .map((n) => `<button class="launch-app" data-noteopen="${esc(n)}"><span>${appIcon("notes")}</span><small>${esc(n)}</small></button>`) : [];
  grid.innerHTML = [...apps, ...foundNotes].join("")
    || `<p class="hint" style="color:#fff">Keine Treffer.</p>`;
  $$("[data-app]", grid).forEach((b) => { b.onclick = () => { toggleLauncher(false); openApp(b.dataset.app); }; });
  $$("[data-noteopen]", grid).forEach((b) => {
    b.onclick = () => {
      activeNote = b.dataset.noteopen;
      const win = openWindows.get("notes"); if (win) closeWindow(win);
      toggleLauncher(false); openApp("notes");
    };
  });
}

function toggleLauncher(force) {
  const show = force ?? launcher.hidden;
  launcher.hidden = !show;
  if (show) { buildLauncher(); search.value = ""; search.focus(); }
}

/* ------------------------------------------------------------ Startmenü -- */

const startMenu = $("#start-menu");
const startGrid = $("#start-grid");
const startSearch = $("#start-search");

function buildStart(filter = "") {
  const q = filter.trim().toLowerCase();
  startGrid.innerHTML = APPS.filter((a) => `${a.title} ${a.id}`.toLowerCase().includes(q))
    .map((a) => `<button class="start-app" data-openapp="${a.id}"><span>${a.icon}</span><small>${esc(a.title)}</small></button>`).join("")
    || `<p class="hint" style="color:#fff">Keine Treffer.</p>`;
  $$("[data-openapp]", startGrid).forEach((b) => {
    b.onclick = () => { toggleStart(false); openApp(b.dataset.openapp); };
  });
  $("#start-recommended").innerHTML = Object.keys(notes).slice(-3).map((n) =>
    `<button class="start-rec" data-startnote="${esc(n)}">${appIcon("notes")} ${esc(n)}</button>`).join("");
  $$("[data-startnote]").forEach((b) => {
    b.onclick = () => {
      activeNote = b.dataset.startnote;
      const win = openWindows.get("notes"); if (win) closeWindow(win);
      toggleStart(false); openApp("notes");
    };
  });
}

function toggleStart(force) {
  const show = force ?? startMenu.hidden;
  startMenu.hidden = !show;
  if (show) { buildStart(); startSearch.value = ""; startSearch.focus(); }
}

/* ------------------------------------------------------- Zweiter Bildschirm -- */

async function connectScreen() {
  let details;
  try { if (window.getScreenDetails) details = await window.getScreenDetails(); }
  catch { details = null; }
  const screens = details?.screens || [];
  const current = details?.currentScreen;
  const other = screens.find((s) => s !== current && !s.isInternal && !s.isPrimary)
    || screens.find((s) => s !== current)
    || screens.find((s) => current && s.left !== current.left);
  if (!other) {
    notify(
      "Kein zweiter Bildschirm erkannt",
      "USB-C/HDMI/AirPlay erfolgt im Betriebssystem. Zum Verteilen im Browser auch Vollbild oder Browser-Spiegelung nutzen.",
      "System",
    );
    $("#desktop").requestFullscreen?.().catch?.(() => {});
    return;
  }
  const left = other.availLeft ?? other.left ?? 0;
  const top = other.availTop ?? other.top ?? 0;
  const width = other.availWidth ?? other.width ?? 1280;
  const height = other.availHeight ?? other.height ?? 720;
  const url = `${location.href}${location.href.includes("?") ? "&" : "?"}screen=external`;
  const win = window.open(url, "nimbus-external", `popup=true,left=${left},top=${top},width=${width},height=${height}`);
  if (!win) {
    notify("Pop-up blockiert", "Browser-Popups erlauben oder Bildschirmspiegelung im Betriebssystem nutzen.", "System");
    return;
  }
  win.focus();
  setTimeout(() => { try { win.moveTo(left, top); win.resizeTo(width, height); } catch { /* ok */ } }, 500);
  notify("Bildschirm verbunden", other.label || other.name || "Zweiter Bildschirm", "System");
}

/* ------------------------------------------------------------ Startcode -- */

function tickClock() {
  const d = new Date();
  $("#clock").textContent = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const wd = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d.getDay()];
  $("#tray-date").textContent = `${wd} ${d.getDate()}`;
}

function snapActive(dir) {
  const win = $(".window.active:not(.hidden)");
  if (!win) return;
  win.classList.remove("maximized");
  win.classList.toggle("snapped-left", dir === "left");
  win.classList.toggle("snapped-right", dir === "right");
}

function toggleDesktop() {
  const wins = [...openWindows.values()].filter((w) => Number(w.dataset.ws) === currentWs);
  const anyVisible = wins.some((w) => !w.classList.contains("hidden"));
  wins.forEach((w) => {
    if (anyVisible) { w.classList.add("hidden"); w.dataset.minimized = "1"; }
    else if (w.dataset.minimized) { w.classList.remove("hidden"); delete w.dataset.minimized; }
  });
  updateDock();
}

$("#start-btn").innerHTML = appIcon("app");
$("#start-btn").onclick = toggleStart;
$("#task-search").innerHTML = `${appIcon("search")}<span>Suchen</span>`;
$("#task-search").onclick = () => { toggleStart(true); startSearch.focus(); };
startSearch.oninput = () => buildStart(startSearch.value);
$$("[data-startapp]").forEach((b) => {
  const iconSpan = $(".start-side-icon", b);
  if (iconSpan) iconSpan.innerHTML = appIcon(b.dataset.startapp);
  b.onclick = () => { toggleStart(false); openApp(b.dataset.startapp); };
});
$$("#desktop-icons [data-open]").forEach((b) => {
  const glyph = $("span", b);
  if (glyph) glyph.innerHTML = appIcon(b.dataset.open === "files" ? "desktop" : b.dataset.open);
  b.onclick = () => openApp(b.dataset.open);
});
const desktopMenu = (e) => openContextMenu(e, [
  { label: "Neue Notiz", icon: "notes", action: () => {
    let name = "Neue Notiz", i = 2; while (notes[name]) name = `Neue Notiz ${i++}`;
    notes[name] = ""; activeNote = name; saveJSON("nimbus.notes", notes); openApp("notes");
  } },
  { label: "Eigene Web-App hinzufügen", icon: "custom", action: () => openApp("settings") },
  { label: "Terminal hier", icon: "terminal", action: () => openApp("terminal") },
  { sep: true },
  { label: "Arbeitsfläche wechseln", icon: "grid", action: () => switchWorkspace((currentWs + 1) % 3) },
  { label: "Personalisieren", icon: "settings", action: () => openApp("settings") },
  { label: "Eigenschaften", icon: "home", action: () => notify("Nimbus OS", `Web-Edition · 15 Apps · Arbeitsfläche ${currentWs + 1}`) },
]);
$("#wallpaper").oncontextmenu = desktopMenu;
$("#desktop-icons").oncontextmenu = desktopMenu;
document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#context-menu")) closeContextMenu(); });
document.addEventListener("scroll", closeContextMenu, true);
$("#show-desktop").innerHTML = appIcon("chevron");
$("#show-desktop").onclick = toggleDesktop;
$("#tray-wifi").innerHTML = appIcon("wifi");
$("#tray-wifi").onclick = () => { $("#tray-wifi").style.opacity = "0.45"; setTimeout(() => { $("#tray-wifi").style.opacity = "1"; }, 300); };
$("#tray-sound").innerHTML = appIcon("sound");
let traySoundOn = true;
$("#tray-sound").onclick = () => { traySoundOn = !traySoundOn; $("#tray-sound").style.opacity = traySoundOn ? "1" : "0.4"; };
$("#tray-battery").innerHTML = `${appIcon("battery")}<span>100%</span>`;
$("#tray-notifications").innerHTML = appIcon("notifications");
$("#tray-notifications").onclick = () => {
  const center = $("#notification-center");
  center.hidden = !center.hidden;
  renderNotifications();
  if (!center.hidden) toggleStart(false);
};
$$("[data-launcher]").forEach((b) => { b.onclick = toggleLauncher; });
$$("[data-ws]").forEach((b) => { b.onclick = () => switchWorkspace(Number(b.dataset.ws)); });
search.oninput = () => buildLauncher(search.value);
$("#btn-present").onclick = () => $("#desktop").requestFullscreen?.();
$("#btn-connect-screen").onclick = () => connectScreen();
document.addEventListener("pointerdown", (e) => {
  if (!startMenu.hidden && !e.target.closest("#start-menu, #start-btn, #task-search")) toggleStart(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!launcher.hidden) toggleLauncher(false); if (!startMenu.hidden) toggleStart(false); closeContextMenu(); }
  if (e.code === "Space" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); toggleLauncher(); }
  if ((e.ctrlKey || e.metaKey) && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); switchWorkspace(Number(e.key) - 1); }
  if (e.ctrlKey && e.altKey && e.key === "ArrowLeft") { e.preventDefault(); snapActive("left"); }
  if (e.ctrlKey && e.altKey && e.key === "ArrowRight") { e.preventDefault(); snapActive("right"); }
});

const savedColor = loadJSON("nimbus.accent", null);
if (savedColor) document.documentElement.style.setProperty("--accent", savedColor);

const statusIcon = $("#menu-status span");
if (statusIcon) statusIcon.innerHTML = appIcon("wifi");

buildDock();
buildLauncher();
buildStart();
tickClock();
setInterval(tickClock, 15000);

renderNotifications();
const savedSession = loadJSON("nimbus.session", []);
let restored = false;
if (!externalMode && Array.isArray(savedSession)) {
  savedSession.forEach((ids, ws) => {
    if (!Array.isArray(ids)) return;
    currentWs = Math.max(0, Math.min(2, ws));
    ids.forEach((id) => { if (appById[id]) { openApp(id); restored = true; } });
  });
}
currentWs = 0;
if (!restored) openApp("notes");
switchWorkspace(0);
