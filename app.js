/* Nimbus Desktop – eigenständige Web-Demo.
   Keine externen Abhängigkeiten, alle Daten bleiben im Browser (localStorage). */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

const notes = loadJSON("nimbus.notes", {
  Notizen: "Willkommen auf Nimbus Desktop.\n\nDies ist eine eigenständige Web-Demo: Fenster verschieben, Dock benutzen, Apps öffnen. Notizen werden lokal in diesem Browser gespeichert.",
  Projekt: "Ideen hier notieren – der Speicher bleibt auf deinem Gerät.",
});
let activeNote = Object.keys(notes)[0];

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* privater Modus */ }
}

/* ---------------------------------------------------------------- Apps --- */

const APPS = [
  {
    id: "web", title: "Web", icon: "🌐", w: 580, h: 410,
    html: () => `
      <div class="app-head"><h2>Web</h2><span class="badge">Offline-Demo</span></div>
      <div class="browser-bar">
        <input class="field" id="web-url" value="start://nimbus" aria-label="Adresse">
        <button class="btn primary" id="web-go">Los</button>
      </div>
      <div class="toolbar">
        <button class="btn" data-page="start">Start</button>
        <button class="btn" data-page="news">Nachrichten</button>
        <button class="btn" data-page="docs">Dokumentation</button>
      </div>
      <div class="browser-page" id="web-page"></div>`,
    bind(body) {
      const page = $("#web-page", body);
      const show = (name) => {
        const content = {
          start: `<h1>Nimbus Start</h1><p class="hint">Eine kleine, eigenständige Desktop-Demo im Browser.</p>
            <div class="grid-2"><div class="card"><strong>Fenster</strong><br><span class="hint">Ziehen, maximieren, snappen.</span></div>
            <div class="card"><strong>Dock</strong><br><span class="hint">Apps per Klick öffnen.</span></div>
            <div class="card"><strong>Launcher</strong><br><span class="hint">Mit Apps oder Strg/⌘ + Leertaste.</span></div></div>`,
          news: `<h1>Nachrichten</h1><p class="hint">Beispielseite – dies ist keine echte Internetverbindung.</p>
            <div class="rows"><div class="row"><span class="grow">Lokale Demos sind ein guter Weg, UI-Ideen auszuprobieren.</span><small>Heute</small></div>
            <div class="row"><span class="grow">Alles hier läuft ohne Server und ohne Konten.</span><small>Gestern</small></div></div>`,
          docs: `<h1>Dokumentation</h1><p class="hint">Tastenkürzel und Bedienung:</p>
            <div class="rows"><div class="row"><span class="grow">Launcher öffnen</span><small>Strg/⌘ + Leertaste</small></div>
            <div class="row"><span class="grow">Launcher schließen</span><small>Esc</small></div>
            <div class="row"><span class="grow">Fenster maximieren</span><small>Doppelklick auf Titelleiste</small></div></div>`,
        }[name] || `<h1>Nicht gefunden</h1><p class="hint"> Verfügbar: start, news, docs.</p>`;
        page.innerHTML = content;
        $("#web-url", body).value = `start://${name}`;
      };
      $("#web-go", body).onclick = () => show($("#web-url", body).value.replace(/^start:\/\//, "").trim().toLowerCase() || "start");
      $$('[data-page]', body).forEach((b) => { b.onclick = () => show(b.dataset.page); });
      show("start");
    },
  },
  {
    id: "files", title: "Dateien", icon: "📁", w: 520, h: 380,
    html: () => `
      <div class="app-head"><h2>Dateien</h2><span class="badge">Beispielordner</span></div>
      <div class="grid-2" style="margin-bottom:12px">
        <div class="card"><strong>Dokumente</strong><div class="hint">12 Elemente</div></div>
        <div class="card"><strong>Bilder</strong><div class="hint">48 Elemente</div></div>
        <div class="card"><strong>Downloads</strong><div class="hint">3 Elemente</div></div>
      </div>
      <div class="rows" id="file-list"></div>
      <p class="hint" id="file-info" style="margin-top:12px">Datei auswählen für Details.</p>`,
    bind(body) {
      const items = [
        ["📄", "Notizen.txt", "Heute", "Textdatei"],
        ["📊", "Budget.xlsx", "Gestern", "Tabelle"],
        ["📽", "Präsentation.key", "Mo", "Präsentation"],
        ["🖼", "Strand.png", "So", "Bild"],
        ["📕", "Vertrag.pdf", "Letzte Woche", "PDF"],
      ];
      const list = $("#file-list", body);
      list.innerHTML = items.map(([icon, name, when], i) =>
        `<div class="row" data-i="${i}"><span class="icon-tile">${icon}</span><span class="grow">${esc(name)}</span><small>${esc(when)}</small></div>`).join("");
      $$(".row", list).forEach((row) => {
        row.onclick = () => { $("#file-info", body).textContent = `${items[row.dataset.i][1]} · ${items[row.dataset.i][3]} · Demo-Eintrag`; };
      });
    },
  },
  {
    id: "notes", title: "Notizen", icon: "📝", w: 560, h: 400,
    html: () => {
      const folders = Object.keys(notes).map((n) => `<button class="btn" data-note="${esc(n)}" style="width:100%;text-align:left;margin-bottom:6px">${esc(n)}</button>`).join("");
      return `<div class="editor-layout">
        <aside class="editor-side"><strong class="hint">Ordner</strong><div style="margin-top:8px">${folders}</div>
          <input class="field" id="note-new" placeholder="Neue Notiz" style="margin-top:8px">
          <button class="btn" id="note-add" style="width:100%;margin-top:6px">+ Hinzufügen</button></aside>
        <div class="editor-main"><input class="field" id="note-title" aria-label="Titel">
          <textarea class="field" id="note-text" spellcheck="false"></textarea>
          <span class="hint" id="note-status">Lokal gespeichert</span></div>
      </div>`;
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
      render();
    },
  },
  {
    id: "docs", title: "Dokumente", icon: "📄", w: 540, h: 390,
    html: () => `<div class="app-head"><h2>Dokument</h2><span class="badge">Lokal</span></div>
      <div class="toolbar"><button class="btn" id="doc-bold">B</button><button class="btn" id="doc-h">Überschrift</button>
      <button class="btn primary" id="doc-save">Als .txt speichern</button></div>
      <div class="card" id="doc-area" contenteditable="true" style="min-height:190px;line-height:1.6">Hier schreiben …</div>`,
    bind(body) {
      $("#doc-bold", body).onclick = () => document.execCommand("bold");
      $("#doc-h", body).onclick = () => document.execCommand("formatBlock", false, "h2");
      $("#doc-save", body).onclick = () => {
        const blob = new Blob([$("#doc-area", body).innerText], { type: "text/plain;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "nimbus-dokument.txt"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
    },
  },
  {
    id: "sheets", title: "Tabellen", icon: "📊", w: 560, h: 380,
    html: () => `<div class="app-head"><h2>Tabelle</h2><span class="badge">Beispiel</span></div>
      <table class="sheet"><thead><tr><th>Posten</th><th>Betrag</th></tr></thead><tbody id="sheet-body"></tbody></table>
      <p class="hint" id="sheet-sum" style="margin-top:10px"></p>`,
    bind(body) {
      const rows = [["Miete", 820], [" Strom", 65], ["Internet", 40]];
      const tbody = $("#sheet-body", body);
      tbody.innerHTML = rows.map(([name, value], i) =>
        `<tr><td><input value="${esc(name)}" data-r="${i}" data-c="0"></td><td><input value="${value}" data-r="${i}" data-c="1" inputmode="decimal"></td></tr>`).join("");
      const sum = () => {
        let total = 0;
        $$("input[data-c='1']", tbody).forEach((el) => { total += Number(el.value.replace(",", ".")) || 0; });
        $("#sheet-sum", body).textContent = `Summe: ${total.toLocaleString("de-DE", { style: "currency", currency: "EUR" })}`;
      };
      $$("input", tbody).forEach((el) => { el.oninput = sum; });
      sum();
    },
  },
  {
    id: "slides", title: "Präsentation", icon: "📽", w: 560, h: 400,
    html: () => `<div class="app-head"><h2>Präsentation</h2><span class="badge">Vollbild möglich</span></div>
      <div class="toolbar"><button class="btn" id="slide-prev">← Zurück</button><button class="btn" id="slide-next">Weiter →</button>
      <button class="btn" id="slide-full">Vollbild</button></div>
      <div class="card" id="slide" style="min-height:210px;display:grid;place-items:center;text-align:center"></div>`,
    bind(body) {
      const slides = ["<h1>Eine Idee</h1><p class='hint'>Folie 1 von 3</p>", "<h1>Zwei Ideen</h1><p class='hint'>Folie 2 von 3</p>", "<h1>Fertig.</h1><p class='hint'>Folie 3 von 3 · danke fürs Anschauen</p>"];
      let i = 0;
      const draw = () => { $("#slide", body).innerHTML = slides[i]; };
      $("#slide-prev", body).onclick = () => { i = (i - 1 + slides.length) % slides.length; draw(); };
      $("#slide-next", body).onclick = () => { i = (i + 1) % slides.length; draw(); };
      $("#slide-full", body).onclick = () => $("#slide", body).requestFullscreen?.();
      draw();
    },
  },
  {
    id: "photos", title: "Fotos", icon: "🖼", w: 520, h: 380,
    html: () => `<div class="app-head"><h2>Fotos</h2><span class="badge">Beispielgalerie</span></div>
      <div class="photos">${["#5b7cfa,#a45bfa", "#f9a761,#f3688e", "#22c1a6,#0b7285", "#ffd166,#ef476f", "#7b2ff7,#f107a3", "#00b4d8,#48cae4", "#f77f00,#fcbf49"]
        .map((g) => `<div style="background:linear-gradient(135deg,${g.split(",").join(",")})"></div>`).join("")}</div>
      <p class="hint" style="margin-top:12px">Platzhalter – keine echten Bilder, keine Uploads.</p>`,
    bind() {},
  },
  {
    id: "calendar", title: "Kalender", icon: "📅", w: 400, h: 400,
    html: () => {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const cells = [...Array(first).fill(""), ...Array.from({ length: days }, (_, i) => i + 1)];
      const grid = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"].map((d) => `<div class="dow">${d}</div>`).join("")
        + cells.map((d) => !d ? "<div></div>" : `<div class="${d === now.getDate() ? "today" : ""} ${[3, 17].includes(d) ? "event" : ""}">${d}</div>`).join("");
      return `<div class="app-head"><h2>${now.toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</h2></div>
        <div class="cal-grid">${grid}</div><p class="hint" style="margin-top:12px">Punkte = Beispieltermine.</p>`;
    },
    bind() {},
  },
  {
    id: "clock", title: "Uhr", icon: "⏱", w: 320, h: 330,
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
      tick(); const timer = setInterval(tick, 1000);
      body.closest(".window").addEventListener("nimbus-close", () => clearInterval(timer));
      let started = 0, elapsed = 0, running = false;
      const draw = () => {
        const t = elapsed + (running ? Date.now() - started : 0);
        $("#sw", body).textContent = `${String(Math.floor(t / 60000)).padStart(2, "0")}:${String(Math.floor(t / 1000) % 60).padStart(2, "0")}.${Math.floor(t / 100) % 10}`;
      };
      $("#sw-start", body).onclick = () => { if (!running) { running = true; started = Date.now(); } };
      $("#sw-stop", body).onclick = () => { if (running) { elapsed += Date.now() - started; running = false; } draw(); };
      $("#sw-reset", body).onclick = () => { running = false; elapsed = 0; draw(); };
      const sw = setInterval(draw, 100);
      body.closest(".window").addEventListener("nimbus-close", () => clearInterval(sw));
    },
  },
  {
    id: "calc", title: "Rechner", icon: "🧮", w: 300, h: 390,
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
            if (!/^[0-9+\-*/().\s]+$/.test(expr)) { out.textContent = "Fehler"; return; }
            try { expr = String(Math.round(Function(`return ${expr}`)() * 1e10) / 1e10); }
            catch { out.textContent = "Fehler"; expr = ""; return; }
          } else expr += k;
          out.textContent = expr || "0";
        };
      });
    },
  },
  {
    id: "settings", title: "Einstellungen", icon: "⚙️", w: 420, h: 340,
    html: () => `<div class="app-head"><h2>Einstellungen</h2></div>
      <p class="hint">Akzentfarbe:</p>
      <div class="toolbar" id="themes">
        ${[["#7c8cff", "Blau"], ["#f0814f", "Orange"], ["#37b98a", "Grün"], ["#d66ad4", "Pink"]]
          .map(([c, n]) => `<button class="btn" data-color="${c}" style="border-bottom:3px solid ${c}">${n}</button>`).join("")}
      </div>
      <div class="card"><strong>Daten</strong><p class="hint">Notizen werden nur im lokalen Browser-Speicher abgelegt. Kein Server, kein Konto, keine Übertragung.</p>
      <button class="btn" id="reset-all">Demo zurücksetzen</button></div>`,
    bind(body) {
      $$("[data-color]", body).forEach((b) => {
        b.onclick = () => {
          document.documentElement.style.setProperty("--accent", b.dataset.color);
          saveJSON("nimbus.accent", b.dataset.color);
        };
      });
      $("#reset-all", body).onclick = () => {
        if (!confirm("Notizen und Farbe zurücksetzen?")) return;
        localStorage.removeItem("nimbus.notes"); localStorage.removeItem("nimbus.accent");
        location.reload();
      };
    },
  },
];

const appById = Object.fromEntries(APPS.map((a) => [a.id, a]));

/* ------------------------------------------------------------- Fenster --- */

const windowsLayer = $("#windows");
const dock = $("#dock");
const openWindows = new Map();
let zTop = 20;
let cascade = 0;

function focusWindow(win) {
  win.style.zIndex = String(++zTop);
  $$(".window").forEach((w) => w.classList.toggle("active", w === win));
  $("#menu-app").textContent = appById[win.dataset.app]?.title ?? "Nimbus";
}

function closeWindow(win) {
  win.dispatchEvent(new Event("nimbus-close"));
  win.remove();
  openWindows.delete(win.dataset.app);
  updateDock();
  $("#menu-app").textContent = "Nimbus";
}

function openApp(id) {
  const app = appById[id];
  if (!app) return;
  const existing = openWindows.get(id);
  if (existing) {
    existing.classList.remove("hidden");
    focusWindow(existing);
    return;
  }
  const win = document.createElement("section");
  win.className = "window";
  win.dataset.app = id;
  const offset = (cascade++ % 6) * 26;
  const maxW = windowsLayer.clientWidth;
  const maxH = windowsLayer.clientHeight;
  win.style.left = `${Math.max(8, Math.min(40 + offset, maxW - 320))}px`;
  win.style.top = `${Math.max(8, Math.min(30 + offset, maxH - 220))}px`;
  win.style.width = `${Math.min(app.w, Math.max(280, maxW - 24))}px`;
  win.style.height = `${Math.min(app.h, Math.max(180, maxH - 24))}px`;
  win.innerHTML = `
    <header class="window-bar">
      <div class="window-dots">
        <button class="close" aria-label="Schließen"></button>
        <button class="min" aria-label="Minimieren"></button>
        <button class="max" aria-label="Maximieren"></button>
      </div>
      <span class="window-title">${esc(app.title)}</span>
    </header>
    <div class="window-body"></div>`;
  windowsLayer.append(win);
  const body = $(".window-body", win);
  body.innerHTML = app.html();
  app.bind?.(body);
  openWindows.set(id, win);

  $(".close", win).onclick = () => closeWindow(win);
  $(".min", win).onclick = () => { win.classList.add("hidden"); updateDock(); };
  $(".max", win).onclick = () => toggleMax(win);
  win.addEventListener("pointerdown", () => focusWindow(win));
  makeDraggable(win);
  focusWindow(win);
  updateDock();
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
    dragging = true;
    sx = e.clientX; sy = e.clientY;
    ox = parseFloat(win.style.left) || 0; oy = parseFloat(win.style.top) || 0;
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const nx = ox + e.clientX - sx;
    const ny = Math.max(0, oy + e.clientY - sy);
    win.style.left = `${nx}px`;
    win.style.top = `${ny}px`;
    const edge = 14;
    win.classList.toggle("snapped-left", e.clientX <= edge);
    win.classList.toggle("snapped-right", e.clientX >= window.innerWidth - edge);
  });
  bar.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    try { bar.releasePointerCapture(e.pointerId); } catch { /* ok */ }
  });
  bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toggleMax(win); });
}

/* ---------------------------------------------------------------- Dock --- */

function updateDock() {
  $$(".dock-icon[data-app]").forEach((btn) => {
    const win = openWindows.get(btn.dataset.app);
    btn.classList.toggle("running", Boolean(win) && !win.classList.contains("hidden"));
  });
}

function buildDock() {
  dock.innerHTML = "";
  APPS.forEach((app) => {
    const btn = document.createElement("button");
    btn.className = "dock-icon";
    btn.dataset.app = app.id;
    btn.title = app.title;
    btn.textContent = app.icon;
    btn.onclick = () => openApp(app.id);
    dock.append(btn);
  });
  const sep = document.createElement("span");
  sep.className = "dock-sep";
  dock.append(sep);
  const launcher = document.createElement("button");
  launcher.className = "dock-icon";
  launcher.title = "Launcher";
  launcher.textContent = "▦";
  launcher.onclick = toggleLauncher;
  dock.append(launcher);
}

/* ------------------------------------------------------------ Launcher --- */

const launcher = $("#launcher");
const grid = $("#launcher-grid");
const search = $("#launcher-search");

function buildLauncher(filter = "") {
  const q = filter.trim().toLowerCase();
  grid.innerHTML = APPS.filter((a) => `${a.title} ${a.id}`.toLowerCase().includes(q))
    .map((a) => `<button class="launch-app" data-app="${a.id}"><span>${a.icon}</span><small>${esc(a.title)}</small></button>`).join("")
    || `<p class="hint" style="color:#fff">Keine Treffer.</p>`;
  $$("[data-app]", grid).forEach((b) => { b.onclick = () => { toggleLauncher(false); openApp(b.dataset.app); }; });
}

function toggleLauncher(force) {
  const show = force ?? launcher.hidden;
  launcher.hidden = !show;
  if (show) { buildLauncher(); search.value = ""; search.focus(); }
}

/* ------------------------------------------------------------ Startcode -- */

function tickClock() {
  $("#clock").textContent = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

$("#menu-logo").onclick = toggleLauncher;
$$("[data-launcher]").forEach((b) => { b.onclick = toggleLauncher; });
search.oninput = () => buildLauncher(search.value);
$("#btn-present").onclick = () => $("#desktop").requestFullscreen?.();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !launcher.hidden) toggleLauncher(false);
  if (e.code === "Space" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); toggleLauncher(); }
});

const savedColor = loadJSON("nimbus.accent", null);
if (savedColor) document.documentElement.style.setProperty("--accent", savedColor);

buildDock();
buildLauncher();
tickClock();
setInterval(tickClock, 15000);
openApp("notes");
