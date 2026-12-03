/* Calisthenics Campaign: app logic, views and three.js scenes. Plain script, no build step. */
(function () {
  "use strict";

  var D = window.CAMPAIGN_DATA;
  var S = window.Store;
  var state = S.load();
  var storageOK = true;
  var main = document.getElementById("main");
  var sheetRoot = document.getElementById("sheet-root");
  var draft = null;
  var intro = { slide: 0 };
  var ob = { step: 1 };

  var THEMES = [
    { id: "claude-dark", name: "Claude dark", color: "#e3724d" },
    { id: "espresso", name: "Espresso", color: "#e9a673" },
    { id: "aurora", name: "Aurora", color: "#6ee7c0" },
    { id: "mint", name: "Mint", color: "#8fd4b0" },
    { id: "lavender", name: "Lavender", color: "#b8a6ec" },
    { id: "peach", name: "Peach", color: "#f4b08e" },
    { id: "sky", name: "Sky", color: "#8cc4ea" },
    { id: "cotton-candy", name: "Cotton candy", color: "#f5a3c7" },
    { id: "butter", name: "Butter", color: "#f7d674" },
    { id: "ocean", name: "Ocean", color: "#8fdcd0" }
  ];

  /* ------------------------------------------------------------ helpers */
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function fromISO(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dayDiff(a, b) { return Math.round((fromISO(b) - fromISO(a)) / 86400000); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function mondayOf(d) { return addDays(d, -((d.getDay() + 6) % 7)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function persist() { storageOK = S.save(state); }
  function level(id) { return D.LEVELS[id - 1]; }
  function shortDate(s) { return fromISO(s).toLocaleDateString("en-IN", { day: "numeric", month: "short" }); }
  function worldOf(id) { return D.WORLDS[level(id).world - 1]; }
  /* Session entries adapt to the baseline: targets are about 60% of the last
     measured effort, so the working sets stay submaximal. */
  function cloneEntries() {
    var b = state.baseline || {};
    var eq = state.profile.equipment || {};
    var pu = +b.pushups || 0, pl = +b.pullups || 0, plank = +b.plankSec || 0, hang = +b.hangSec || 0;
    var hasBar = eq.pullupBar !== false;
    var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
    var rows = [
      { exercise: "Push-up (your current variation)", sets: pu >= 15 ? "3" : "2", target: pu ? Math.max(2, Math.floor(pu * 0.6)) + " clean" : "3 clean (no baseline yet)", reps: "", rir: "2–3", form: "clean" },
      { exercise: "Bodyweight squat", sets: "2", target: "10–15", reps: "", rir: "2–3", form: "clean" }
    ];
    if (hasBar) {
      rows.push(pl > 0
        ? { exercise: "Pull-up (strict)", sets: pl >= 6 ? "3" : "2", target: Math.max(1, Math.floor(pl * 0.6)) + " clean", reps: "", rir: "2–3", form: "clean" }
        : { exercise: "Scapular pull-up", sets: "2", target: "5–8", reps: "", rir: "2–3", form: "clean" });
      rows.push({ exercise: "Dead hang", sets: "2", target: (hang ? clamp(Math.floor(hang * 0.6), 5, 60) : 10) + " s", reps: "", rir: "", form: "clean" });
    }
    rows.push({ exercise: "Glute bridge", sets: "2", target: "12–15", reps: "", rir: "2–3", form: "clean" });
    rows.push({ exercise: "Dead bug (each side)", sets: "2", target: "8", reps: "", rir: "", form: "clean" });
    rows.push({ exercise: "Plank", sets: "2", target: (plank ? clamp(Math.floor(plank * 0.6), 10, 60) : 15) + " s", reps: "", rir: "", form: "clean" });
    return rows;
  }

  /* Trend metrics for the progress chart. */
  var chartMetric = "push";
  var METRICS = {
    push: { label: "Push-ups", re: /push-up/i, base: function (b) { return b.pushups; } },
    pull: { label: "Pull-ups", re: /pull-up/i, base: function (b) { return b.pullups; } },
    plank: { label: "Plank", re: /plank/i, base: function (b) { return b.plankSec; } },
    hang: { label: "Dead hang", re: /hang/i, base: function (b) { return b.hangSec; } }
  };
  function metricSeries(key) {
    var m = METRICS[key], b = state.baseline || {}, pts = [];
    if (+m.base(b) > 0) pts.push({ date: b.date, v: +m.base(b) });
    state.sessions.forEach(function (s) {
      if (s.type === "walk") return;
      var best = null;
      (s.entries || []).forEach(function (e) {
        if (e.form !== "clean" || !m.re.test(e.exercise || "")) return;
        var n = String(e.reps || "").match(/\d+/);
        if (n && (best === null || +n[0] > best)) best = +n[0];
      });
      if (best !== null) pts.push({ date: s.date, v: best });
    });
    return pts.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
  }
  function chartCard() {
    var tabs = Object.keys(METRICS).map(function (k) {
      return '<button role="tab" class="' + (k === chartMetric ? "on" : "") + '" data-action="chart-metric" data-v="' + k + '">' + METRICS[k].label + "</button>";
    }).join("");
    var pts = metricSeries(chartMetric), body;
    if (pts.length < 2) {
      body = '<p class="muted small" style="margin-top:12px">Log this movement on two or more days to see your trend. Your baseline counts as the first point.</p>';
    } else {
      var W = 320, H = 170, pl = 34, pr = 14, pt = 14, pb = 26;
      var top = Math.max(Math.max.apply(null, pts.map(function (p) { return p.v; })) * 1.15, 4);
      var t0 = fromISO(pts[0].date).getTime(), t1 = fromISO(pts[pts.length - 1].date).getTime();
      var span = Math.max(t1 - t0, 86400000);
      var X = function (p) { return pl + ((fromISO(p.date).getTime() - t0) / span) * (W - pl - pr); };
      var Y = function (v) { return pt + (1 - v / top) * (H - pt - pb); };
      var grid = [0, top / 2, top].map(function (v) {
        return '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="0" y="' + (Y(v) + 3) + '">' + Math.round(v) + "</text>";
      }).join("");
      var coords = pts.map(function (p) { return [X(p), Y(p.v)]; });
      var line = coords.map(function (c, i) { return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join(" ");
      var area = line + " L" + coords[coords.length - 1][0].toFixed(1) + " " + (H - pb) + " L" + coords[0][0].toFixed(1) + " " + (H - pb) + " Z";
      var dots = pts.map(function (p, i) {
        return '<circle class="dot' + (i === 0 && p.date === (state.baseline || {}).date ? " base" : "") + '" cx="' + coords[i][0].toFixed(1) + '" cy="' + coords[i][1].toFixed(1) + '" r="4"><title>' + esc(shortDate(p.date)) + ": " + p.v + "</title></circle>";
      }).join("");
      body = '<svg class="trend-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(METRICS[chartMetric].label) + ' trend">' + grid +
        '<path class="area" d="' + area + '"/><path class="line" d="' + line + '"/>' + dots +
        '<text x="' + pl + '" y="' + (H - 6) + '">' + esc(shortDate(pts[0].date)) + "</text>" +
        '<text x="' + (W - pr) + '" y="' + (H - 6) + '" text-anchor="end">' + esc(shortDate(pts[pts.length - 1].date)) + "</text></svg>";
    }
    return '<section class="card"><p class="eyebrow">Trend</p><div class="segmented seg4" role="tablist">' + tabs + "</div>" + body + "</section>";
  }

  function icon(name) {
    var p = {
      today: "M3 4h18v18H3z M16 2v4 M8 2v4 M3 10h18",
      campaign: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7",
      train: "M22 12h-4l-3 9L9 3l-3 9H2",
      progress: "M18 20V10 M12 20V4 M6 20v-6",
      settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
    }[name];
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }

  /* -------------------------------------------------------- progression */
  function passDates(id) {
    var seen = {};
    state.sessions.forEach(function (s) {
      if (s.passes && s.passes.indexOf(id) > -1) seen[s.date] = true;
    });
    return Object.keys(seen).sort();
  }
  // Default gate: two separate, nonconsecutive days (at least one calendar day apart).
  function confirmedTwice(id) {
    var dates = passDates(id);
    for (var i = 1; i < dates.length; i++) if (dayDiff(dates[i - 1], dates[i]) >= 2) return true;
    return false;
  }
  function isDone(id) {
    var L = state.levels[id];
    if (L && L.placed) return true;
    return confirmedTwice(id);
  }
  function currentId() {
    for (var i = 1; i <= 100; i++) if (!isDone(i)) return i;
    return 100;
  }
  function statusOf(id) {
    if (isDone(id)) return "done";
    return id === currentId() ? "current" : "locked";
  }
  function doneCount() {
    var n = 0;
    for (var i = 1; i <= 100; i++) if (isDone(i)) n++;
    return n;
  }
  function confirmationsFor(id) { return Math.min(passDates(id).length, 2); }
  function suggestPlacement(b) {
    var hints = [];
    if (b.pushups >= 12) hints.push("Level 6 may be a quick clean check");
    else if (b.pushups >= 6) hints.push("Level 2 is a sensible first check");
    if (b.plankSec >= 30) hints.push("Level 3 may already be close");
    if (b.hangSec >= 20) hints.push("Level 5 is within reach");
    if (b.pullups >= 1) hints.push("Level 7 is a reasonable start");
    if (!hints.length) return "Start at Level 1.";
    return "Possible checks: " + hints.join("; ") + ". Nothing is skipped automatically.";
  }

  /* ---------------------------------------------------------- theme */
  /* With no palette chosen, the app follows the time of day. */
  function timeTheme() {
    var h = new Date().getHours();
    if (h >= 5 && h < 11) return "sky";
    if (h >= 11 && h < 17) return "butter";
    if (h >= 17 && h < 21) return "peach";
    return "claude-dark";
  }
  var sessionOpen = false;
  function setSession(on) {
    sessionOpen = !!on;
    document.body.classList.toggle("in-session", sessionOpen);
  }
  function applyTheme() {
    var root = document.documentElement;
    var known = THEMES.some(function (t) { return t.id === state.profile.palette; });
    var theme = known ? state.profile.palette : timeTheme();
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#262624");
    updateSceneColors();
  }

  /* --------------------------------------------------- shared pieces */
  function banner() {
    if (storageOK) return "";
    return '<div class="banner" role="status">Storage is unavailable in this browser, so progress may not be saved. Export a backup from Settings.</div>';
  }
  function pageHead(title, sub) {
    return '<header class="page-head"><h1>' + esc(title) + "</h1>" + (sub ? '<p class="sub">' + esc(sub) + "</p>" : "") + "</header>";
  }

  /* ---------------------------------------------------- intro + setup */
  var SLIDES = [
    { title: "Start where you are", body: "Your current level is on Today. Begin there and nothing else." },
    { title: "Log honestly", body: "Tick a standard only when you did it cleanly, stopping with a couple of reps left." },
    { title: "Levels open on two good days", body: "Pass a level's standards on two separate days. No streaks, no penalties, no timers." }
  ];

  function renderIntro() {
    var s = SLIDES[intro.slide];
    var last = intro.slide === SLIDES.length - 1;
    var dots = SLIDES.map(function (_, i) { return '<i class="' + (i === intro.slide ? "on" : "") + '"></i>'; }).join("");
    return '<section class="intro">' +
      '<div class="slide"><p class="eyebrow">' + (intro.slide + 1) + " of " + SLIDES.length + "</p>" +
      "<h1>" + esc(s.title) + '</h1><p class="lede">' + esc(s.body) + "</p></div>" +
      '<div class="dots-row">' + dots + "</div>" +
      '<div class="btn-row-split">' +
      '<button class="btn btn-tinted" data-action="skip-intro">Skip</button>' +
      '<button class="btn btn-filled" data-action="' + (last ? "finish-intro" : "next-slide") + '">' + (last ? "Set up my start" : "Next") + "</button>" +
      "</div></section>";
  }

  function renderOnboarding() {
    var p = state.profile;
    var b = state.baseline || {};
    var step1 = ob.step === 1;
    return banner() + '<section class="onboard">' +
      '<p class="step-pill">Step ' + (step1 ? "1" : "2") + " of 2</p>" +
      '<h1>' + (step1 ? "Your starting point" : "How you train") + "</h1>" +
      '<p class="lede">' + (step1
        ? "Rough numbers from one easy set each. Not sure? Start at Level 1."
        : "Everything stays on this device. Body measurements are optional and never used to label you.") + "</p>" +
      '<form class="card form" id="onboard-form" onsubmit="return false">' +
      '<div' + (step1 ? "" : " hidden") + ">" + baselineFields("ob-", b) + "</div>" +
      '<div' + (step1 ? " hidden" : "") + ">" + setupFields("ob-", p) + "</div>" +
      (step1
        ? '<button class="btn btn-filled btn-block" type="button" data-action="ob-next">Continue</button>' +
          '<button class="btn btn-plain btn-block" type="button" data-action="ob-skip">Not sure, start at Level 1</button>'
        : '<div class="btn-row-split"><button class="btn btn-tinted" type="button" data-action="ob-back">Back</button>' +
          '<button class="btn btn-filled" type="button" data-action="onboard">Start</button></div>') +
      "</form>" +
      '<p class="fine">Educational training framework, not medical advice. Involve a parent or guardian, and a qualified coach for advanced skills.</p>' +
      "</section>";
  }

  function numField(id, label, value) {
    return '<label class="field"><span>' + esc(label) + '</span><input id="' + id + '" type="number" min="0" inputmode="numeric" value="' + (value == null || value === "" || value === 0 ? "" : esc(value)) + '"></label>';
  }
  function baselineFields(prefix, b) {
    return '<div class="grid2">' +
      numField(prefix + "pushups", "Clean push-ups", b.pushups) +
      numField(prefix + "pullups", "Strict pull-ups", b.pullups) +
      numField(prefix + "plank", "Plank (seconds)", b.plankSec) +
      numField(prefix + "hang", "Dead hang (seconds)", b.hangSec) +
      "</div>" +
      '<p class="hint">Stop each test with reps left in reserve. Do not max-test.</p>';
  }
  function setupFields(prefix, p) {
    var eq = p.equipment || {};
    var mins = [15, 20, 22, 25, 30].map(function (m) {
      return '<option value="' + m + '"' + (+p.minutes === m ? " selected" : "") + ">" + m + " min</option>";
    }).join("");
    return '<div class="grid2">' +
      '<label class="field"><span>Age</span><input id="' + prefix + 'age" type="number" min="10" max="99" value="' + esc(p.age || 17) + '"></label>' +
      '<label class="field"><span>Session length</span><select id="' + prefix + 'minutes">' + mins + "</select></label>" +
      "</div>" +
      '<label class="check"><input id="' + prefix + 'eq-bar" type="checkbox"' + (eq.pullupBar !== false ? " checked" : "") + "> I have a pull-up bar</label>" +
      '<label class="check"><input id="' + prefix + 'eq-db" type="checkbox"' + (eq.dumbbells ? " checked" : "") + "> I have dumbbells (optional)</label>" +
      '<details class="soft"><summary>Optional details</summary><div class="inner">' +
      '<div class="grid2">' +
      '<label class="field"><span>Height (cm)</span><input id="' + prefix + 'height" type="number" value="' + esc(p.heightCm || "") + '"></label>' +
      '<label class="field"><span>Weight (kg)</span><input id="' + prefix + 'weight" type="number" value="' + esc(p.weightKg || "") + '"></label>' +
      "</div>" +
      '<label class="field"><span>Injuries or pain to keep in mind (stored only here)</span><textarea id="' + prefix + 'notes" rows="3">' + esc(p.notes || "") + "</textarea></label>" +
      "</div></details>";
  }
  function readFields(prefix) {
    function v(id) { var el = document.getElementById(prefix + id); return el ? el.value : ""; }
    function c(id) { var el = document.getElementById(prefix + id); return !!(el && el.checked); }
    return {
      profile: {
        age: +v("age") || 17,
        heightCm: v("height"),
        weightKg: v("weight"),
        equipment: { pullupBar: c("eq-bar"), dumbbells: c("eq-db") },
        minutes: +v("minutes") || 22,
        notes: v("notes")
      },
      baseline: {
        date: today(),
        pushups: +v("pushups") || 0,
        pullups: +v("pullups") || 0,
        plankSec: +v("plank") || 0,
        hangSec: +v("hang") || 0,
        jogMin: 0
      }
    };
  }

  /* ----------------------------------------------------------- today */
  /* A short form cue for today, from the library item matching this level's focus. */
  function cueHint(L) {
    var pick = null;
    D.LIBRARY.forEach(function (it) { if (!pick && it.focus === L.focus) pick = it; });
    pick = pick || D.LIBRARY[0];
    var doy = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    return { name: pick.name, cue: pick.cues[doy % pick.cues.length] };
  }

  function renderToday() {
    var now = new Date();
    var t = today();
    var cur = currentId();
    var L = level(cur);
    var plan = D.WEEK[now.getDay()];
    var loggedToday = state.sessions.some(function (s) { return s.date === t; });
    var hour = now.getHours();
    var greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    var monday = mondayOf(now);
    var dots = "";
    var letters = ["M", "T", "W", "T", "F", "S", "S"];
    for (var i = 0; i < 7; i++) {
      var ds = iso(addDays(monday, i));
      var did = state.sessions.some(function (s) { return s.date === ds; });
      var cls = did ? "done" : (ds === t ? "today" : "");
      dots += '<div class="dot ' + cls + '"><b>' + (did ? "✓" : letters[i]) + "</b></div>";
    }

    var planLine = plan.type === "rest"
      ? "Rest day. A gentle walk is welcome if you feel like it."
      : plan.title + " · " + plan.minutes + " minutes";
    var action = loggedToday
      ? '<p class="pill pill-ok">Logged for today. Well done.</p>'
      : (plan.type === "rest"
        ? ""
        : '<button class="btn btn-tinted btn-block" data-action="set-type" data-type="' + plan.type + '">Log ' + (plan.type === "walk" ? "a walk" : "today's session") + "</button>");

    var hint = cueHint(L);
    return banner() +
      '<div class="today-head"><div><p class="eyebrow">' + esc(greet) + " · " + esc(now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })) + "</p></div>" +
      '<button class="icon-link" data-action="go-settings" aria-label="Settings">' + icon("settings") + "</button></div>" +

      '<section class="card hint-card"><p class="eyebrow">Next session · ' + esc(hint.name) + "</p><p>" + esc(hint.cue) + "</p></section>" +
      '<section class="hero"><p class="eyebrow">Current level</p>' +
      "<h1>Level " + cur + "</h1><p class=\"stat-sub\"><strong>" + esc(L.title) + "</strong></p>" +
      '<p class="lede">' + esc(L.objective) + "</p>" +
      '<div class="hero-cta"><button class="btn btn-filled" data-action="train-level" data-id="' + cur + '">Start practice</button></div>' +
      '<button class="hero-link" data-action="open-level" data-id="' + cur + '">See what this level asks</button></section>' +

      '<section class="card"><p class="eyebrow">Today</p><h2>' + esc(planLine) + "</h2>" +
      (plan.type === "rest" ? "" : '<p class="muted small" style="margin-top:6px">' + esc(plan.note) + "</p>") +
      '<div style="margin-top:14px">' + action + "</div></section>" +

      '<section class="card"><p class="eyebrow">This week</p><div class="dots">' + dots + "</div>" +
      '<p class="muted small">Missed a day? Just continue with the next one.</p></section>';
  }

  /* ------------------------------------------------------------ levels */
  function renderLevels() {
    var cur = currentId();
    var html = pageHead("Levels", "Level " + cur + " of 100 · " + doneCount() + " completed") + skyCard();
    D.WORLDS.forEach(function (w) {
      var open = cur >= (w.id - 1) * 10 + 1 && cur <= w.id * 10;
      var nodes = "";
      for (var i = (w.id - 1) * 10 + 1; i <= w.id * 10; i++) {
        var st = statusOf(i);
        var placed = state.levels[i] && state.levels[i].placed ? '<i class="mini">placed</i>' : "";
        nodes += '<button class="node ' + st + '" data-action="open-level" data-id="' + i + '" aria-label="Level ' + i + ", " + esc(level(i).title) + ", " + st + '">' +
          '<span class="num">' + (st === "done" ? "✓" : i) + '</span><span class="nt">' + esc(level(i).title) + "</span>" + placed + "</button>";
      }
      html += '<details class="world-open"' + (open ? " open" : "") + "><summary><h2>World " + w.id + " · " + esc(w.name) + '</h2><span class="muted small">' + esc(w.range) + '</span></summary><div class="nodes">' + nodes + "</div></details>";
    });
    html += '<p class="fine">Time ranges are rough planning aids. Only demonstrated standards unlock a level.</p>';
    return banner() + html;
  }

  function openLevel(id) {
    var L = level(id);
    var st = statusOf(id);
    var prevDone = id === 1 || isDone(id - 1);
    var cues = D.CUES[L.focus] || D.CUES.general;
    var flags = L.flags.map(function (f) { return D.FLAG_TEXT[f]; }).filter(Boolean);

    var action;
    if (st === "current") {
      action = '<button class="btn btn-filled btn-block" data-action="train-level" data-id="' + id + '">Practise this level</button>';
      if (prevDone) action += '<button class="btn btn-plain btn-block" data-action="place" data-id="' + id + '">I can already do this</button>';
    } else if (st === "done") {
      action = '<button class="btn btn-tinted btn-block" data-action="train-level" data-id="' + id + '">Practise again</button>';
    } else {
      action = '<button class="btn btn-tinted btn-block" disabled>Opens after Level ' + (id - 1) + "</button>";
    }

    sheetRoot.innerHTML = '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">' +
      '<div class="grab"></div>' +
      '<button class="close" data-action="close-sheet" aria-label="Close">×</button>' +
      '<p class="eyebrow">Level ' + id + " · " + esc(worldOf(id).name) + "</p>" +
      '<h2 id="sheet-title">' + esc(L.title) + "</h2>" +
      '<p class="lede">' + esc(L.objective) + "</p>" +
      '<p class="status-line"><span class="pill ' + (st === "done" ? "pill-ok" : st === "current" ? "pill-accent" : "") + '">' +
      (st === "done" ? "Done" : st === "current" ? "Current" : "Locked") + "</span>" +
      (st === "current" ? '<span class="muted small">' + confirmationsFor(id) + " of 2 days confirmed</span>" : "") + "</p>" +

      '<section class="sheet-sec"><h3>Pass it when</h3><ul class="list-plain">' +
      L.mastery.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul></section>" +

      (flags.length ? '<section class="sheet-sec safety">' + flags.map(function (f) { return "<p>" + esc(f) + "</p>"; }).join("") + "</section>" : "") +

      '<details class="soft sheet-sec"><summary>If it feels too hard</summary><div class="inner"><p>' + esc(L.regression) + "</p></div></details>" +
      '<details class="soft"><summary>Technique cues</summary><div class="inner"><ul class="list-plain">' +
      cues.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></div></details>" +

      '<div class="sheet-actions">' + action + "</div></div>";
    sheetRoot.classList.add("open");
    var closeBtn = sheetRoot.querySelector(".close");
    if (closeBtn) closeBtn.focus();
  }
  function closeSheet() {
    sheetRoot.classList.remove("open");
    sheetRoot.innerHTML = "";
  }

  /* ------------------------------------------------------------- train */
  function ensureDraft() {
    if (!draft) {
      draft = { type: "strength", levelId: currentId(), date: today(), checks: {}, pain: false, entries: cloneEntries(), notes: "", minutes: state.profile.minutes || 22, message: null };
    }
    if (draft.levelId > currentId()) draft.levelId = currentId();
    if (!draft.date) draft.date = today();
  }

  /* ---------------------------------------------------- rest timer */
  var rest = null; /* { total, end } while a rest is running */
  var RING_C = 2 * Math.PI * 52;
  function fmtSec(n) { var m = Math.floor(n / 60), r = n % 60; return m + ":" + (r < 10 ? "0" : "") + r; }
  function restCard() {
    var left = rest ? Math.max(0, Math.ceil((rest.end - Date.now()) / 1000)) : 0;
    var pct = rest ? left / rest.total : 1;
    return '<section class="card rest-card"><p class="eyebrow">Rest between sets</p>' +
      '<div class="rest-body"><svg class="rest-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"/>' +
      '<circle class="arc" cx="60" cy="60" r="52" stroke-dasharray="' + RING_C.toFixed(1) + '" stroke-dashoffset="' + (RING_C * (1 - pct)).toFixed(1) + '"/></svg>' +
      '<div class="rest-time" id="rest-time" aria-live="polite">' + (rest ? fmtSec(left) : "Ready") + "</div></div>" +
      '<div class="rest-actions">' + [60, 90, 120].map(function (v) {
        return '<button class="btn btn-tinted" data-action="rest-start" data-v="' + v + '">' + v + " s</button>";
      }).join("") + (rest ? '<button class="btn" data-action="rest-stop">Stop</button>' : "") + "</div></section>";
  }
  function tickRest() {
    if (!rest) return;
    var left = Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
    if (left <= 0) {
      rest = null;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if ((location.hash || "#today") === "#train") route();
      return;
    }
    var el = document.getElementById("rest-time"), arc = document.querySelector(".rest-ring .arc");
    if (el) el.textContent = fmtSec(left);
    if (arc) arc.setAttribute("stroke-dashoffset", (RING_C * (1 - left / rest.total)).toFixed(1));
  }

  /* ---------------------------------------------------- weekly recap */
  function weekSessions() {
    var t = today(), mon = iso(mondayOf(new Date()));
    return state.sessions.filter(function (s) { return dayDiff(mon, s.date) >= 0 && dayDiff(s.date, t) >= 0; });
  }
  function recapText() {
    var list = weekSessions(), strength = list.filter(function (s) { return s.type !== "walk"; });
    var counted = strength.filter(function (s) { return s.passes && s.passes.length; }).length;
    var best = null;
    strength.forEach(function (s) {
      (s.entries || []).forEach(function (e) {
        var m = String(e.reps || "").match(/\d+/);
        if (e.form === "clean" && /push-up/i.test(e.exercise || "") && m && (best === null || +m[0] > best)) best = +m[0];
      });
    });
    var focus = !list.length ? "Start with one session this week."
      : strength.length < 2 ? "Aim for two strength sessions next week."
      : "Keep the rhythm and add one clean rep to your best set.";
    return "This week: " + list.length + " session" + (list.length === 1 ? "" : "s") + ", " + counted + " counted" +
      (best !== null ? ", best clean push-ups " + best : "") + ". Next week: " + focus;
  }
  function recapCard() {
    return '<section class="card recap"><div class="recap-head"><p class="eyebrow">This week</p>' +
      '<button class="btn btn-tinted" data-action="share-recap">Share</button></div>' +
      '<div class="recap-stats"><div><span class="stat">' + weekSessions().length + '</span><p class="muted small">Sessions</p></div>' +
      '<div><span class="stat">' + weekSessions().filter(function (s) { return s.passes && s.passes.length; }).length + '</span><p class="muted small">Counted</p></div></div>' +
      '<p class="recap-focus">' + esc(recapText().split("Next week: ")[1]) + "</p></section>";
  }

  function minLogDate() { var d = new Date(); return iso(addDays(d, -14)); }

  function renderTrain() {
    ensureDraft();
    var cur = currentId();
    var seg = '<div class="segmented" role="tablist">' +
      '<button role="tab" class="' + (draft.type === "strength" ? "on" : "") + '" data-action="set-type" data-type="strength">Strength</button>' +
      '<button role="tab" class="' + (draft.type === "walk" ? "on" : "") + '" data-action="set-type" data-type="walk">Easy walk</button></div>';
    var msg = draft.message ? '<div class="card result ' + (draft.message.ok ? "ok" : "") + '">' + esc(draft.message.text) + "</div>" : "";

    if (draft.type === "walk") {
      return banner() + pageHead("Train", "Easy movement counts.") + seg + msg +
        '<section class="card"><label class="field"><span>Day</span><input type="date" data-bind="date" min="' + minLogDate() + '" max="' + today() + '" value="' + esc(draft.date) + '"></label>' +
        '<p class="muted small">Missed a day? Pick it here, up to 14 days back.</p></section>' +
        '<section class="card"><label class="field"><span>Minutes walked</span><input type="number" min="0" data-bind="minutes" value="' + esc(draft.minutes) + '"></label>' +
        '<button class="btn btn-filled btn-block" data-action="save-session">Save walk</button></section>';
    }

    var L = level(draft.levelId);
    var opts = "";
    for (var i = 1; i <= cur; i++) {
      opts += '<option value="' + i + '"' + (i === draft.levelId ? " selected" : "") + ">Level " + i + " · " + esc(level(i).title) + "</option>";
    }
    var standards = L.mastery.map(function (m, k) {
      return '<label class="check"><input type="checkbox" data-bind="check" data-k="' + k + '"' + (draft.checks[k] ? " checked" : "") + "><span>" + esc(m) + "</span></label>";
    }).join("");
    var rows = draft.entries.map(function (e, k) {
      return '<div class="row-entry"><div><strong>' + esc(e.exercise) + '</strong><div class="muted small">' + esc(e.sets) + " sets · target " + esc(e.target || "–") + "</div></div>" +
        '<input type="text" aria-label="Reps or hold" placeholder="' + esc(e.target || "Reps / hold") + '" data-bind="entry" data-i="' + k + '" data-f="reps" value="' + esc(e.reps) + '">' +
        '<label class="check"><input type="checkbox" data-bind="clean" data-i="' + k + '"' + (e.form === "clean" ? " checked" : "") + "> Clean</label></div>";
    }).join("");

    return banner() + pageHead("Train", "Log what you did, honestly.") + seg + msg +
      '<section class="card"><label class="field"><span>Day</span><input type="date" data-bind="date" min="' + minLogDate() + '" max="' + today() + '" value="' + esc(draft.date) + '"></label>' +
        '<p class="muted small">Missed a day? Pick it here, up to 14 days back.</p></section>' +
        '<section class="card"><label class="field"><span>Level</span><select data-bind="level">' + opts + "</select></label></section>" +
      (sessionOpen ? '<p class="pill pill-ok session-pill">Session in progress · the scene is calmer while you train</p>' : '<button class="btn btn-tinted btn-block" data-action="begin-session">Begin session</button>') +
      restCard() +
      '<section class="card"><p class="eyebrow">Exercises</p>' + rows + "</section>" +
      '<section class="card"><p class="eyebrow">Pass standards</p><p class="muted small" style="margin-bottom:8px">Tick only what you achieved cleanly.</p>' +
      '<div class="std-list">' + standards + "</div></section>" +
      '<section class="card"><p class="eyebrow">Any pain today?</p><div class="pain-toggle">' +
      '<button class="' + (!draft.pain ? "on" : "") + '" data-action="set-pain" data-v="no">No</button>' +
      '<button class="bad ' + (draft.pain ? "on" : "") + '" data-action="set-pain" data-v="yes">Yes</button></div>' +
      (draft.pain ? '<p class="warn">Pain means this session will not count toward a level. Rest, and see a doctor or qualified coach if it continues.</p>' : "") +
      '<details class="soft"><summary>Add a note</summary><div class="inner"><textarea rows="2" data-bind="note" aria-label="Note">' + esc(draft.notes) + "</textarea></div></details></section>" +
      '<button class="btn btn-filled btn-block" data-action="save-session">Save session</button>';
  }

  function saveSession() {
    var t = draft.date || today();
    if (draft.type === "walk") {
      state.sessions.push({ id: uid(), date: t, type: "walk", minutes: +draft.minutes || 0, notes: draft.notes, passes: [] });
      persist();
      draft.message = { ok: true, text: "Walk saved. Easy movement is part of the plan." };
      draft.date = today();
      draft.notes = "";
      return;
    }
    var L = level(draft.levelId);
    var status = statusOf(draft.levelId);
    var allChecked = L.mastery.every(function (_, k) { return !!draft.checks[k]; });
    var entries = draft.entries.filter(function (e) { return e.exercise && e.exercise.trim(); });
    var cleanForm = entries.every(function (e) { return e.form === "clean"; });
    var counts = status === "current" && allChecked && !draft.pain && cleanForm;

    setSession(false);
    state.sessions.push({
      id: uid(), date: t, type: "strength", levelId: draft.levelId,
      entries: entries, checks: draft.checks, pain: draft.pain, notes: draft.notes,
      passes: counts ? [draft.levelId] : []
    });
    persist();

    var text;
    if (counts) {
      var n = confirmationsFor(draft.levelId);
      text = isDone(draft.levelId)
        ? "Level " + draft.levelId + " is complete. The next level is open."
        : "Counts toward Level " + draft.levelId + ": " + n + " of 2 days confirmed. Repeat on another day.";
    } else {
      var reasons = [];
      if (status !== "current") reasons.push("this level is already done");
      if (!allChecked) reasons.push("not every standard was ticked");
      if (!cleanForm) reasons.push("some reps were not clean");
      if (draft.pain) reasons.push("pain was logged");
      text = "Saved as practice" + (reasons.length ? ", not counted because " + reasons.join(", ") : "") + ". No penalty.";
    }
    draft.message = { ok: counts, text: text };
    draft.checks = {};
    draft.pain = false;
    draft.notes = "";
    draft.entries = cloneEntries();
    draft.date = today();
  }

  /* ---------------------------------------------------------- progress */
  function bestClean(pattern) {
    var best = null;
    state.sessions.forEach(function (s) {
      (s.entries || []).forEach(function (e) {
        if (e.form !== "clean" || !pattern.test(e.exercise || "")) return;
        var m = String(e.reps || "").match(/\d+/);
        if (!m) return;
        if (best === null || +m[0] > best) best = +m[0];
      });
    });
    return best;
  }

  function historyCard() {
    var list = state.sessions.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    if (!list.length) {
      return '<section class="card"><p class="eyebrow">History</p><p class="muted small">Sessions you log will appear here, newest first.</p></section>';
    }
    var rows = list.slice(0, 40).map(function (s) {
      var title, detail, tag = "";
      if (s.type === "walk") {
        title = "Easy walk";
        detail = (s.minutes || 0) + " minutes";
      } else {
        title = "Level " + s.levelId + " · " + esc(level(s.levelId).title);
        var names = (s.entries || []).map(function (e) { return esc(e.exercise) + (e.reps ? " " + esc(e.reps) : ""); });
        detail = names.join(" · ") || "No exercises recorded";
        tag = s.passes && s.passes.length
          ? '<span class="pill pill-ok">Counted</span>'
          : (s.pain ? '<span class="pill">Pain logged</span>' : '<span class="pill">Practice</span>');
      }
      return '<div class="hist-row"><div class="hist-main"><div class="hist-top"><strong>' + esc(title) + "</strong>" + tag + "</div>" +
        '<p class="muted small">' + esc(shortDate(s.date)) + " · " + detail + "</p>" +
        (s.notes ? '<p class="muted small">Note: ' + esc(s.notes) + "</p>" : "") + "</div>" +
        '<button class="icon-btn" data-action="delete-session" data-sid="' + esc(s.id) + '" aria-label="Delete this session">×</button></div>';
    }).join("");
    return '<section class="card"><p class="eyebrow">History</p>' + rows +
      (list.length > 40 ? '<p class="muted small">Showing the latest 40 of ' + list.length + ".</p>" : "") + "</section>";
  }

  /* ------------------------------------------------- night-sky map */
  function starPos(i) {
    var row = Math.floor((i - 1) / 10), col = (i - 1) % 10;
    if (row % 2) col = 9 - col;
    var j1 = (Math.sin(i * 12.9898) * 43758.5453) % 1, j2 = (Math.sin(i * 78.233) * 43758.5453) % 1;
    return { x: 22 + col * 30 + Math.abs(j1) * 8 - 4, y: 26 + row * 30 + Math.abs(j2) * 8 - 4 };
  }
  function skyCard() {
    var cur = currentId(), pts = [], lines = "", stars = "";
    for (var i = 1; i <= 100; i++) {
      var p = starPos(i), done = isDone(i);
      pts[i] = p;
      if (i > 1 && done && isDone(i - 1)) lines += "M" + pts[i - 1].x.toFixed(1) + " " + pts[i - 1].y.toFixed(1) + " L" + p.x.toFixed(1) + " " + p.y.toFixed(1) + " ";
      var cls = done ? "star lit" : (i === cur ? "star now" : "star");
      stars += '<circle class="' + cls + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (done ? 3.4 : (i === cur ? 3.8 : 1.8)) + '"><title>Level ' + i + "</title></circle>";
    }
    return '<section class="card sky-card"><p class="eyebrow">Your sky</p>' +
      '<svg class="sky" viewBox="0 0 330 330" role="img" aria-label="Constellation map: ' + doneCount() + ' of 100 levels lit">' +
      '<path class="sky-line" d="' + lines + '"/>' + stars + "</svg>" +
      '<p class="muted small">Each star is a level. Pass it and it lights up, joined to the last one you passed.</p></section>';
  }

  /* ------------------------------------------------- milestone badges */
  function longestStreak() {
    var dates = [];
    state.sessions.forEach(function (s) { if (dates.indexOf(s.date) < 0) dates.push(s.date); });
    dates.sort();
    var best = 0, run = 0, prev = null;
    dates.forEach(function (d) {
      run = prev && dayDiff(prev, d) === 1 ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    });
    return best;
  }
  function badgeList() {
    var push = bestClean(/push-up/i), pull = bestClean(/pull-up/i);
    var worldDone = D.WORLDS.some(function (w) {
      for (var i = (w.id - 1) * 10 + 1; i <= w.id * 10; i++) if (!isDone(i)) return false;
      return true;
    });
    return [
      { name: "First session", desc: "Logged your first session", ok: state.sessions.length >= 1 },
      { name: "10 sessions", desc: "Logged ten sessions", ok: state.sessions.length >= 10 },
      { name: "First clean pull-up", desc: "One strict pull-up, cleanly", ok: pull !== null && pull >= 1 },
      { name: "10 clean push-ups", desc: "Ten clean push-ups in one set", ok: push !== null && push >= 10 },
      { name: "First level", desc: "Completed a level", ok: doneCount() >= 1 },
      { name: "Ten levels", desc: "Completed ten levels", ok: doneCount() >= 10 },
      { name: "Two-week streak", desc: "Trained on 14 days in a row", ok: longestStreak() >= 14 },
      { name: "First world", desc: "Finished a whole world", ok: worldDone }
    ];
  }
  function badgesCard() {
    var list = badgeList(), got = list.filter(function (b) { return b.ok; }).length;
    var pins = list.map(function (b) {
      return '<div class="pin ' + (b.ok ? "won" : "") + '" title="' + esc(b.desc) + '"><span class="pin-disc">' +
        (b.ok ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>') +
        "</span><strong>" + esc(b.name) + '</strong><span class="muted small">' + esc(b.ok ? "Earned" : b.desc) + "</span></div>";
    }).join("");
    return '<section class="card"><div class="recap-head"><p class="eyebrow">Milestones</p><span class="muted small">' + got + " of " + list.length + "</span></div>" +
      '<div class="pins">' + pins + "</div></section>";
  }

  function renderProgress() {
    var t = today();
    var recent = state.sessions.filter(function (s) { var dd = dayDiff(s.date, t); return dd >= 0 && dd < 28; });
    var weeks = [0, 0, 0, 0];
    recent.forEach(function (s) { weeks[3 - Math.floor(dayDiff(s.date, t) / 7)] += 1; });
    var maxW = Math.max.apply(null, weeks.concat([1]));
    var bars = weeks.map(function (n, i) {
      var h = Math.round((n / maxW) * 100);
      return '<div class="bar-col"><div class="bar" style="height:' + Math.max(h, n ? 8 : 2) + '%"></div><span>' + n + "</span><small>" + (i === 3 ? "This week" : (3 - i) + " wk ago") + "</small></div>";
    }).join("");

    var pushBest = bestClean(/push-up/i), pullBest = bestClean(/pull-up/i), plankBest = bestClean(/plank/i);
    var worlds = D.WORLDS.map(function (w) {
      var n = 0;
      for (var i = (w.id - 1) * 10 + 1; i <= w.id * 10; i++) if (isDone(i)) n++;
      return '<div class="world-row"><div><strong>' + esc(w.name) + '</strong><span class="muted small"> ' + n + " / 10</span></div>" +
        '<div class="meter"><i style="width:' + n * 10 + '%"></i></div></div>';
    }).join("");

    var recKeys = Object.keys(state.recovery).sort().slice(-7);
    var sleepVals = recKeys.map(function (k) { return state.recovery[k].sleep; }).filter(function (v) { return v != null; });
    var avgSleep = sleepVals.length ? (sleepVals.reduce(function (a, b) { return a + b; }, 0) / sleepVals.length).toFixed(1) : null;
    var rec = state.recovery[t] || {};

    return banner() + pageHead("Progress", "Skills and consistency. No body weight, no appearance.") +
      recapCard() +
      badgesCard() +
      '<section class="card ring-card"><div class="ring-wrap"><canvas id="ring-canvas" aria-hidden="true"></canvas>' +
      '<div class="ring-label"><span class="stat">' + doneCount() + '</span><span class="muted small">of 100 levels</span></div></div></section>' +

      '<section class="card summary"><div><span class="stat">' + recent.length + '</span><p class="muted">Sessions in 4 weeks</p></div>' +
      '<div><span class="stat">' + (pushBest == null ? "–" : pushBest) + '</span><p class="muted">Best clean push-ups</p></div></section>' +

      '<section class="card"><p class="eyebrow">Last four weeks</p><div class="bars">' + bars + "</div></section>" +
      chartCard() +

      historyCard() +
      '<section class="card"><details class="soft"><summary>Best clean efforts</summary><div class="inner records">' +
      '<div><strong>' + (pullBest == null ? "–" : pullBest) + '</strong><span class="muted small">Pull-up reps</span></div>' +
      '<div><strong>' + (plankBest == null ? "–" : plankBest + "s") + '</strong><span class="muted small">Plank hold</span></div>' +
      '<div><strong>' + (pushBest == null ? "–" : pushBest) + '</strong><span class="muted small">Push-up reps</span></div>' +
      '</div><p class="muted small">Clean and submaximal only.</p></details>' +
      '<details class="soft"><summary>Sleep and recovery</summary><div class="inner">' +
      '<label class="field"><span>Sleep last night (hours)</span><input id="rec-sleep" type="number" step="0.5" min="0" max="14" value="' + esc(rec.sleep == null ? "" : rec.sleep) + '"></label>' +
      '<button class="btn btn-tinted btn-block" data-action="save-recovery">Save</button>' +
      '<p class="muted small" style="margin-top:8px">' + (avgSleep ? "Last " + sleepVals.length + " check-ins average " + avgSleep + " hours. Teens need 8–10." : "Teens need 8–10 hours. Log it when it helps.") + "</p></div></details></section>" +

      '<section class="card"><details class="soft"><summary>Progress by world</summary><div class="inner">' + worlds + "</div></details></section>";
  }

  /* ----------------------------------------------------------- settings */
  function renderSettings() {
    var p = state.profile;
    var palette = THEMES.some(function (t) { return t.id === p.palette; }) ? p.palette : timeTheme();
    var swatches = THEMES.map(function (t) {
      return '<button class="swatch ' + (palette === t.id ? "on" : "") + '" data-action="set-palette" data-v="' + t.id + '"><i style="background:' + t.color + '"></i>' + esc(t.name) + "</button>";
    }).join("");

    var lib = ["official", "creator", "community"].map(function (k) {
      var g = D.RESOURCES[k];
      return '<p class="eyebrow" style="margin-top:14px">' + esc(g.label) + "</p>" +
        g.items.map(function (it) {
          return '<a class="res" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(it.title) + "</strong><span class=\"muted small\">" + esc(it.desc) + "</span></a>";
        }).join("");
    }).join("");
    var techs = D.LIBRARY.map(function (x) {
      return '<details class="soft"><summary>' + esc(x.name) + '</summary><div class="inner"><ul class="list-plain">' + x.cues.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") +
        '</ul><p class="muted small" style="margin-top:6px">Common errors: ' + esc(x.errors) + "</p></div></details>";
    }).join("");

    return banner() + pageHead("Settings", "Everything stays on this device unless you export it.") +
      '<section class="card"><p class="eyebrow">Look</p><div class="swatches">' + swatches + "</div>" +
      '<div class="btn-row" style="margin:12px 0 0"><button class="btn btn-tinted" data-action="change-backdrop">Change backdrop</button></div>' +
      '<p class="muted small" style="margin:8px 0 0">Backdrops play in a random order, and each one shows once before any repeats.</p></section>' +

      '<section class="card"><details class="soft"><summary>Your profile and starting numbers</summary><div class="inner">' +
      '<form id="settings-form" onsubmit="return false">' + baselineFields("st-", state.baseline || {}) + setupFields("st-", p) + "</form>" +
      '<button class="btn btn-filled btn-block" data-action="save-profile">Save changes</button>' +
      (state.baseline && state.baseline.suggestion ? '<p class="muted small" style="margin-top:8px">' + esc(state.baseline.suggestion) + "</p>" : "") +
      "</div></details></section>" +

      '<section class="card"><details class="soft"><summary>Technique and sources</summary><div class="inner">' + techs +
      '<p class="eyebrow" style="margin-top:16px">Sources by evidence</p><p class="muted small">Evidence is never merged. Creator and community content is not clinical guidance.</p>' + lib + "</div></details></section>" +

      '<section class="card"><p class="eyebrow">Your data</p>' +
      '<p class="muted small">Sessions, profile and check-ins live in this browser only (' + state.sessions.length + " sessions).</p>" +
      '<div class="btn-row" style="margin-top:12px"><button class="btn btn-tinted" data-action="export">Export backup</button>' +
      '<button class="btn btn-tinted" data-action="import-open">Import backup</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" data-bind="import" hidden></div>' +
      '<button class="btn btn-destructive btn-block" data-action="reset">Erase all data</button></section>' +

      '<p class="fine">An educational training framework, not medical advice. Stop for pain. Advanced skills, especially planche work, need a qualified coach. Involve a parent or guardian and a pediatric clinician for any intentional weight change.</p>';
  }

  /* ---------------------------------------------------- three.js scenes */
  // Each palette gets its own backdrop world, coloured by its accent.
  var STYLES = ["knot", "rings", "orbs", "helix", "stars", "cubes", "icos", "warp", "aurora"];
  var bg = null;
  var pointer = { x: 0, y: 0 };

  function themeColor(varName, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    try { return new THREE.Color().setStyle(v || fallback); } catch (e) { return new THREE.Color(fallback); }
  }
  function rnd(a) { return (Math.random() - 0.5) * a; }
  var view = { halfW: 9, halfH: 19.6 };
  var glowCache = null;
  function glowTexture() {
    if (glowCache) return glowCache;
    var cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    var cx = cv.getContext("2d");
    var g = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.85)");
    g.addColorStop(0.45, "rgba(255,255,255,0.25)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 256, 256);
    glowCache = new THREE.CanvasTexture(cv);
    return glowCache;
  }


  function buildWorld(style, c) {
    var group = new THREE.Group();
    var update = function () {};
    function wire(geo, opacity) {
      return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: opacity }));
    }
    function solid(geo, opts) {
      return new THREE.Mesh(geo, new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.8 }, opts || {})));
    }
    function cloud(n, size, spread) {
      var pos = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) { pos[i * 3] = rnd(spread[0]); pos[i * 3 + 1] = rnd(spread[1]); pos[i * 3 + 2] = rnd(spread[2]); }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(g, new THREE.PointsMaterial({ color: c, size: size, transparent: true, opacity: 0.6, depthWrite: false }));
    }

    if (style === "knot") {
      var knot = wire(new THREE.TorusKnotGeometry(9, 2.4, 160, 18), 0.2);
      knot.position.set(14, -2, -6);
      var dust = cloud(300, 0.4, [120, 80, 80]);
      group.add(knot, dust);
      update = function (t) { knot.rotation.x = t * 1.2; knot.rotation.y = t * 0.8; dust.rotation.y = t * 0.4; };
    } else if (style === "rings") {
      var rings = [];
      for (var r = 0; r < 6; r++) {
        var m = wire(new THREE.TorusGeometry(6 + r * 4, 0.07, 8, 160), 0.22);
        m.position.set(r % 2 ? 10 : -6, 0, -r * 2);
        rings.push(m); group.add(m);
      }
      update = function (t) { rings.forEach(function (m, i) { m.rotation.x = t * (0.4 + i * 0.05); m.rotation.y = t * (0.3 + i * 0.04); }); };
    } else if (style === "orbs") {
      // Lava-lamp blobs: smooth, soft masses that rise, sink and slowly change shape.
      var blobs = [];
      var halfWb = Math.max(view.halfW, 10), halfHb = view.halfH;
      for (var bl = 0; bl < 8; bl++) {
        var br = 2.6 + Math.random() * 2.2;
        var bGeo = new THREE.SphereGeometry(1, 64, 48);
        var bMat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.9 });
        var blob = new THREE.Mesh(bGeo, bMat);
        blob.scale.set(br, br, br);
        blob.position.set(rnd(halfWb * 2), rnd(halfHb * 2), -Math.random() * 8);
        var dirs = Float32Array.from(bGeo.attributes.position.array); // unit directions
        var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
        halo.scale.set(br * 4.2, br * 4.2, 1);
        group.add(halo);
        blob.userData = {
          halo: halo, dirs: dirs, baseX: blob.position.x,
          speed: 0.15 + Math.random() * 0.15, amp: halfHb * (0.45 + Math.random() * 0.35),
          ph: Math.random() * 6
        };
        blobs.push(blob); group.add(blob);
      }
      update = function (t) {
        blobs.forEach(function (m) {
          var u = m.userData, pos = m.geometry.attributes.position, d = u.dirs;
          m.position.y = Math.sin(t * u.speed + u.ph) * u.amp * 0.7;
          m.position.x = u.baseX + Math.sin(t * 0.3 + u.ph) * 1.2;
          u.halo.position.copy(m.position);
          // Smooth, low-frequency bulging only: the surface stays round and soft.
          for (var i = 0; i < pos.count; i++) {
            var x = d[i * 3], y = d[i * 3 + 1], z = d[i * 3 + 2];
            var k = 1 + 0.1 * Math.sin(1.6 * x + t * 0.9 + u.ph) * Math.cos(1.4 * y - t * 0.7)
                      + 0.06 * Math.sin(1.8 * z + t * 1.1);
            pos.setXYZ(i, x * k, y * k, z * k);
          }
          pos.needsUpdate = true;
          m.geometry.computeVertexNormals();
        });
      };
    } else if (style === "helix") {
      var hp = new Float32Array(700 * 3);
      for (var h = 0; h < 700; h++) {
        var a = h * 0.18, rr = 10 + (h % 2) * 3;
        hp[h * 3] = Math.cos(a) * rr; hp[h * 3 + 1] = (h - 350) * 0.12; hp[h * 3 + 2] = Math.sin(a) * rr - 8;
      }
      var hg = new THREE.BufferGeometry();
      hg.setAttribute("position", new THREE.BufferAttribute(hp, 3));
      var helix = new THREE.Points(hg, new THREE.PointsMaterial({ color: c, size: 0.35, transparent: true, opacity: 0.7, depthWrite: false }));
      helix.position.x = 16;
      group.add(helix, cloud(160, 0.3, [120, 80, 60]));
      update = function (t) { helix.rotation.y = t * 0.6; };
    } else if (style === "stars") {
      var stars = cloud(520, 0.32, [130, 90, 70]);
      var moon = wire(new THREE.TorusGeometry(16, 0.05, 6, 180), 0.35);
      moon.rotation.x = Math.PI / 2.6;
      group.add(stars, moon);
      update = function (t) { stars.rotation.y = t * 0.05; moon.rotation.z = t * 0.2; stars.material.opacity = 0.45 + Math.sin(t * 3) * 0.2; };
    } else if (style === "cubes") {
      var cubes = [];
      for (var q = 0; q < 26; q++) {
        var cube = solid(new THREE.BoxGeometry(1.6, 1.6, 1.6), { opacity: 0.6 });
        cube.position.set(rnd(80), rnd(46), rnd(30) - 8);
        cubes.push(cube); group.add(cube);
      }
      update = function (t) { cubes.forEach(function (cb, i) { cb.rotation.x = t * (0.5 + i * 0.02); cb.rotation.y = t * 0.7; }); };
    } else if (style === "warp") {
      // Zooming past stars: points stream toward the viewer.
      var WN = 900, wp = new Float32Array(WN * 3), wv = new Float32Array(WN);
      for (var w = 0; w < WN; w++) {
        wp[w * 3] = rnd(120); wp[w * 3 + 1] = rnd(80); wp[w * 3 + 2] = -Math.random() * 260;
        wv[w] = 0.4 + Math.random() * 1.2;
      }
      var wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.BufferAttribute(wp, 3));
      var warp = new THREE.Points(wg, new THREE.PointsMaterial({ color: c, size: 0.5, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      group.add(warp);
      update = function () {
        var arr = warp.geometry.attributes.position.array;
        for (var q = 0; q < WN; q++) {
          arr[q * 3 + 2] += wv[q];
          if (arr[q * 3 + 2] > 12) { arr[q * 3] = rnd(120); arr[q * 3 + 1] = rnd(80); arr[q * 3 + 2] = -260; }
        }
        warp.geometry.attributes.position.needsUpdate = true;
      };
    } else if (style === "aurora") {
      // Shimmering curtains of light above a horizon.
      var uniforms = { t: { value: 0 }, c1: { value: c.clone() }, c2: { value: new THREE.Color(0x7fe8d0).lerp(c, 0.35) } };
      var aMat = new THREE.ShaderMaterial({
        uniforms: uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform float t; uniform vec3 c1; uniform vec3 c2; varying vec2 vUv;" +
          "void main(){ float x = vUv.x * 7.0;" +
          " float a = sin(x + t * 0.6 + sin(vUv.x * 4.0 + t * 0.3) * 1.5) * 0.5 + 0.5;" +
          " float b = sin(x * 2.3 - t * 0.9) * 0.5 + 0.5;" +
          " float band = smoothstep(0.25, 0.95, a * b + 0.1);" +
          " float fade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.45, vUv.y);" +
          " vec3 col = mix(c1, c2, b);" +
          " gl_FragColor = vec4(col * band * fade * 1.3, band * fade * 0.75); }"
      });
      var curtain = new THREE.Mesh(new THREE.PlaneGeometry(320, 90, 1, 1), aMat);
      curtain.position.set(0, 26, -60);
      group.add(curtain);
      update = function (t) { uniforms.t.value = t * 6; };
    } else { // icos
      var icos = [];
      for (var k = 0; k < 7; k++) {
        var ico = wire(new THREE.IcosahedronGeometry(2 + (k % 3) * 2.2, 1), 0.3);
        ico.position.set(rnd(70), rnd(40), -k * 1.5);
        icos.push(ico); group.add(ico);
      }
      update = function (t) { icos.forEach(function (ic, i) { ic.rotation.x = t * (0.3 + i * 0.05); ic.rotation.z = t * 0.2; }); };
    }
    return { group: group, update: update };
  }

  function initBackdrop() {
    var canvas = document.getElementById("bg-canvas");
    if (!canvas || !window.THREE || bg) return;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); }
    catch (e) { canvas.style.display = "none"; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    var key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(20, 30, 40);
    scene.add(key);
    var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
    camera.position.z = 42;

    function size() {
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      view.halfH = 42 * Math.tan(25 * Math.PI / 180);
      view.halfW = view.halfH * camera.aspect;
      camera.updateProjectionMatrix();
    }
    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", function (e) {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bg = { renderer: renderer, scene: scene, camera: camera, world: null, key: "", reduced: reduced, t: 0, styleIdx: STYLES.indexOf(nextBackdrop()), canvas: canvas };
    if (!reduced) setInterval(changeBackdrop, 45000);
    var loop = function () {
      bg.speed = (bg.speed == null ? 1 : bg.speed) + ((sessionOpen ? 0.3 : 1) - (bg.speed == null ? 1 : bg.speed)) * 0.03;
      bg.t += reduced ? 0 : 0.003 * bg.speed;
      if (bg.world) {
        bg.world.update(bg.t);
        bg.world.group.rotation.x = -pointer.y * 0.15;
        bg.world.group.rotation.y = pointer.x * 0.2;
      }
      camera.position.x += (pointer.x * 4 - camera.position.x) * 0.04;
      camera.position.y += (-pointer.y * 3 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      if (!reduced) window.requestAnimationFrame(loop);
    };
    loop();
    updateSceneColors();
  }

  function updateSceneColors() {
    if (!bg || !window.THREE) return;
    var c = themeColor("--accent", "#0a84ff");
    var key = bg.styleIdx + ":" + c.getHexString();
    if (key === bg.key) return;
    bg.key = key;
    if (bg.world) {
      bg.scene.remove(bg.world.group);
      bg.world.group.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    bg.world = buildWorld(STYLES[bg.styleIdx], c);
    // The blob world is softened with a blur so its masses read as glowing blobs.
    bg.canvas.style.filter = STYLES[bg.styleIdx] === "orbs" ? "blur(14px)" : "";
    bg.scene.add(bg.world.group);
  }

  // Backdrops play as a playlist: every world is shown once, in random order, before any repeats.
  var playlist = [];
  var playPos = 0;
  function nextBackdrop() {
    if (playPos >= playlist.length) {
      var last = playlist[playlist.length - 1];
      var order = STYLES.slice();
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      if (order[0] === last) order.push(order.shift());
      playlist = order;
      playPos = 0;
    }
    return playlist[playPos++];
  }

  function changeBackdrop() {
    if (!bg) return;
    bg.canvas.style.opacity = "0";
    setTimeout(function () {
      bg.styleIdx = STYLES.indexOf(nextBackdrop());
      updateSceneColors();
      bg.canvas.style.opacity = "";
    }, 500);
  }


  function initRing() {
    var canvas = document.getElementById("ring-canvas");
    if (!canvas || !window.THREE) return;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); }
    catch (e) { canvas.style.display = "none"; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 9);
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    var key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(3, 4, 6);
    scene.add(key);

    var R = 2.4, TUBE = 0.22;
    var track = new THREE.Mesh(new THREE.TorusGeometry(R, TUBE, 20, 120),
      new THREE.MeshStandardMaterial({ color: themeColor("--surface-2", "#d1d1d6"), roughness: 0.6 }));
    var fraction = Math.max(doneCount(), 0) / 100;
    var arcMat = new THREE.MeshStandardMaterial({ color: themeColor("--accent", "#0a84ff"), roughness: 0.35, metalness: 0.1 });
    var arc = new THREE.Mesh(new THREE.TorusGeometry(R, TUBE * 1.08, 20, Math.max(8, Math.round(120 * fraction)), Math.PI * 2 * Math.max(fraction, 0.001)), arcMat);
    arc.rotation.z = Math.PI / 2;
    var group = new THREE.Group();
    group.add(track);
    group.add(arc);
    group.rotation.x = -0.35;
    scene.add(group);

    function size() {
      var w = canvas.clientWidth || 220, h = canvas.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    size();
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var t = 0;
    function frame() {
      if (!document.body.contains(canvas)) {
        renderer.dispose();
        track.geometry.dispose(); arc.geometry.dispose();
        return;
      }
      if (!reduced) t += 0.01;
      group.rotation.y = Math.sin(t) * 0.5;
      renderer.render(scene, camera);
      window.requestAnimationFrame(frame);
    }
    frame();
  }

  /* ----------------------------------------------------------- router */
  var VIEWS = { today: renderToday, campaign: renderLevels, train: renderTrain, progress: renderProgress, settings: renderSettings };

  function setActive(name) {
    document.querySelectorAll("[data-route]").forEach(function (a) {
      var on = a.getAttribute("data-route") === name;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function route() {
    closeSheet();
    applyTheme();
    var r = (window.location.hash || "#today").slice(1);
    var name = VIEWS[r] ? r : "today";
    if (!state.seenIntro && !state.profile.onboarded) { main.innerHTML = renderIntro(); setActive(null); return; }
    if (!state.profile.onboarded) { main.innerHTML = renderOnboarding(); setActive(null); return; }
    main.innerHTML = VIEWS[name]();
    setActive(name);
    if (name === "progress") initRing();
    window.scrollTo(0, 0);
  }

  function go(r) {
    if (window.location.hash === "#" + r) route(); else window.location.hash = r;
  }

  /* ------------------------------------------------ drop-down motion */
  // Content drops down from under its header; the header stays put.
  function toggleDrop(d) {
    if (d._busy) return;
    var body = d.querySelector(":scope > .inner, :scope > .nodes");
    if (!body) { d.open = !d.open; return; }
    d._busy = true;
    var dur = 260, ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    if (!d.open) {
      d.open = true;
      var h = body.scrollHeight;
      body.style.overflow = "hidden";
      var a = body.animate([
        { height: "0px", opacity: 0, transform: "translateY(-10px)" },
        { height: h + "px", opacity: 1, transform: "translateY(0)" }
      ], { duration: dur, easing: ease });
      a.onfinish = function () { body.style.overflow = ""; d._busy = false; };
    } else {
      var hc = body.scrollHeight;
      body.style.overflow = "hidden";
      var b = body.animate([
        { height: hc + "px", opacity: 1, transform: "translateY(0)" },
        { height: "0px", opacity: 0, transform: "translateY(-10px)" }
      ], { duration: dur, easing: ease });
      b.onfinish = function () { d.open = false; body.style.overflow = ""; d._busy = false; };
    }
  }

  /* ---------------------------------------------------------- actions */
  function placeLevel(id) {
    if (statusOf(id) !== "current") return;
    state.levels[id] = { placed: true, placedOn: today() };
    persist();
  }

  document.addEventListener("click", function (e) {
    var sum = e.target.closest("details.soft > summary, details.world-open > summary");
    if (sum) { e.preventDefault(); toggleDrop(sum.parentElement); return; }
    var el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    var a = el.getAttribute("data-action");
    var id = +el.getAttribute("data-id");

    if (a === "close-sheet") return closeSheet();
    if (a === "open-level") return openLevel(id);
    if (a === "go-settings") return go("settings");
    if (a === "skip-intro" || a === "finish-intro") { state.seenIntro = true; persist(); return route(); }
    if (a === "next-slide") { intro.slide = Math.min(intro.slide + 1, SLIDES.length - 1); return route(); }
    if (a === "ob-next") { var f = readFields("ob-"); state.profile = Object.assign({}, state.profile, f.profile); state.baseline = f.baseline; ob.step = 2; return route(); }
    if (a === "ob-back") { ob.step = 1; return route(); }
    if (a === "ob-skip") {
      state.profile = Object.assign({}, state.profile, readFields("ob-").profile);
      state.baseline = { date: today(), pushups: 0, pullups: 0, plankSec: 0, hangSec: 0, jogMin: 0, suggestion: "Start at Level 1." };
      ob.step = 2;
      return route();
    }
    if (a === "onboard") {
      var r = readFields("ob-");
      r.baseline.suggestion = suggestPlacement(r.baseline);
      state.profile = Object.assign({}, state.profile, r.profile, { onboarded: true });
      state.baseline = r.baseline;
      state.seenIntro = true;
      persist();
      window.location.hash = "#today";
      return route();
    }
    if (a === "place") {
      if (window.confirm("Mark this level as already done? Only if you can perform every standard cleanly and without pain. Earlier levels are never skipped.")) {
        placeLevel(id); closeSheet(); route();
      }
      return;
    }
    if (a === "train-level") {
      ensureDraft();
      draft.type = "strength"; draft.levelId = id || currentId(); draft.checks = {}; draft.message = null;
      closeSheet();
      return go("train");
    }
    if (a === "chart-metric") { chartMetric = el.getAttribute("data-v"); return route(); }
    if (a === "rest-start") { var secs = +el.getAttribute("data-v") || 60; rest = { total: secs, end: Date.now() + secs * 1000 }; return route(); }
    if (a === "rest-stop") { rest = null; return route(); }
    if (a === "begin-session") { setSession(true); return route(); }
    if (a === "share-recap") {
      var txt = recapText();
      if (navigator.share) { navigator.share({ title: "My week", text: txt }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(txt).catch(function () {}); }
      return;
    }
    if (a === "set-type") {
      ensureDraft();
      draft.type = el.getAttribute("data-type"); draft.message = null;
      closeSheet();
      return go("train");
    }
    if (a === "set-pain") { ensureDraft(); draft.pain = el.getAttribute("data-v") === "yes"; return route(); }
    if (a === "save-session") { ensureDraft(); saveSession(); return route(); }
    if (a === "save-recovery") {
      var sl = document.getElementById("rec-sleep").value;
      state.recovery[today()] = { sleep: sl === "" ? null : +sl };
      persist();
      return route();
    }
    if (a === "delete-session") {
      var sid = el.getAttribute("data-sid");
      if (window.confirm("Delete this session? Level progress recalculates from the remaining sessions.")) {
        state.sessions = state.sessions.filter(function (x) { return x.id !== sid; });
        persist();
        route();
      }
      return;
    }
    if (a === "set-palette") { state.profile.palette = el.getAttribute("data-v"); persist(); return route(); }
    if (a === "change-backdrop") { changeBackdrop(); return; }
    if (a === "save-profile") {
      var fr = readFields("st-");
      fr.baseline.suggestion = suggestPlacement(fr.baseline);
      state.profile = Object.assign({}, state.profile, fr.profile);
      state.baseline = fr.baseline;
      persist();
      return route();
    }
    if (a === "export") {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url; link.download = "calisthenics-campaign-" + today() + ".json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return;
    }
    if (a === "import-open") return document.getElementById("import-file").click();
    if (a === "reset") {
      if (window.confirm("Erase all campaign data on this device? Export a backup first if you want to keep it.")) {
        state = S.clone(S.DEFAULT);
        persist(); draft = null; intro.slide = 0; ob.step = 1;
        window.location.hash = "#today";
        route();
      }
    }
  });

  document.addEventListener("change", function (e) {
    var b = e.target.getAttribute && e.target.getAttribute("data-bind");
    if (!b) return;
    var v = e.target.value;
    ensureDraft();
    if (b === "level") { draft.levelId = +v; draft.checks = {}; draft.message = null; return route(); }
    if (b === "check") { draft.checks[+e.target.getAttribute("data-k")] = e.target.checked; return; }
    if (b === "clean") { var row = draft.entries[+e.target.getAttribute("data-i")]; if (row) row.form = e.target.checked ? "clean" : "needs work"; return; }
    if (b === "entry") { var r2 = draft.entries[+e.target.getAttribute("data-i")]; if (r2) r2[e.target.getAttribute("data-f")] = v; return; }
    if (b === "minutes") { draft.minutes = +v || 0; return; }
    if (b === "date") { if (v && v <= today() && v >= minLogDate()) draft.date = v; return route(); }
    if (b === "note") { draft.notes = v; return; }
    if (b === "import") {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var obj = JSON.parse(reader.result);
          if (!obj || obj.version !== 1 || !obj.profile) throw new Error("bad");
          if (!window.confirm("Replace the data on this device with this backup?")) return;
          state = Object.assign(S.clone(S.DEFAULT), obj);
          persist(); draft = null; route();
        } catch (err) {
          window.alert("That file could not be imported. Choose a backup exported from this app.");
        }
      };
      reader.readAsText(file);
    }
  });

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  /* icons in the navigation */
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    el.innerHTML = icon(el.getAttribute("data-icon"));
    el.style.display = "inline-flex";
  });

  window.addEventListener("hashchange", route);
  setInterval(tickRest, 250);
  setInterval(applyTheme, 600000);
  initBackdrop();
  route();
})();
