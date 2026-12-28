/* Tamyiz — core.
   State, storage, routing, settings and the small helpers every screen uses.
   Plain JavaScript, no framework, no build step. Read this file first.
   --------------------------------------------------------------------- */
(function () {
  'use strict';

  var D = window.TAMYIZ_DATA;
  var KEY = 'tamyiz.v3';

  /* ------------------------------------------------------------------ */
  /* state                                                              */
  /* ------------------------------------------------------------------ */
  var S = {
    theme: 'light',      /* 'light' | 'dark' */
    size: '2',           /* text size 1..4 */
    contrast: 'normal',  /* 'normal' | 'high' */
    focus: false,        /* one sentence at a time, on the explain screen */
    level: 'simple',     /* reading level for explanations */
    records: [],         /* every diagnosis, newest last */
    reviews: {},         /* record id -> when it comes back: {stage, due, tries, typeId} */
    view: { screen: 'entry', id: null }
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        theme: S.theme, size: S.size, contrast: S.contrast, focus: S.focus,
        level: S.level, records: S.records, reviews: S.reviews
      }));
    } catch (e) { /* private mode: the app still works, it just forgets */ }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          S.theme = o.theme === 'dark' ? 'dark' : 'light';
          S.size = o.size || '2';
          S.contrast = o.contrast === 'high' ? 'high' : 'normal';
          S.focus = !!o.focus;
          S.level = o.level || 'simple';
          S.records = Array.isArray(o.records) ? o.records : [];
          S.reviews = (o.reviews && typeof o.reviews === 'object') ? o.reviews : {};
        }
      } catch (e) { S.records = []; }
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      S.theme = 'dark';   /* first visit only: follow the device */
    }
  }

  /* ------------------------------------------------------------------ */
  /* helpers                                                            */
  /* ------------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  function hasAr(s) { return ARABIC.test(String(s || '')); }

  /* Arabic prose with maths inside: every run of non-Arabic characters is
     isolated with <bdi dir="ltr">, otherwise the bidi algorithm reorders
     "3(x − 4) = 3x − 12" inside an Arabic sentence. */
  function rich(text) {
    var str = String(text == null ? '' : text), out = '', buf = '';
    function flush() {
      if (!buf) return;
      var lead = buf.match(/^\s*/)[0];
      var trail = buf.match(/\s*$/)[0];
      var core = buf.slice(lead.length, buf.length - trail.length);
      if (!core) { out += esc(buf); buf = ''; return; }   /* a run of spaces only */
      out += esc(lead);
      /* only a run with a digit, a letter or a maths sign is isolated: a bare
         full stop is part of the sentence, and wrapping it in its own element
         would cut the sentence in two and break the English lookup */
      out += (core && /[0-9A-Za-z=+\-−×÷()\[\]*\/]/.test(core))
        ? '<bdi class="math" dir="ltr">' + esc(core) + '</bdi>'
        : esc(core);
      out += esc(trail);
      buf = '';
    }
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      if (ARABIC.test(ch) || '«»،؛؟:'.indexOf(ch) >= 0) { flush(); out += esc(ch); }
      else buf += ch;
    }
    flush();
    return out;
  }

  /* one line of the student's working: LTR maths or RTL prose, escaped */
  function lineHTML(text) {
    return hasAr(text)
      ? '<span dir="rtl">' + rich(text) + '</span>'
      : '<span dir="ltr">' + esc(text) + '</span>';
  }

  function linesOf(text) {
    return String(text || '').split(/\r?\n/)
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length > 0; });
  }

  function typeDef(id) {
    for (var i = 0; i < D.taxonomy.length; i++) if (D.taxonomy[i].id === id) return D.taxonomy[i];
    return null;
  }

  /* Arabic counts: 1 مسألة · 2 مسألتين · 3..10 مسائل · 11+ مسألة */
  function plural(n) {
    n = Number(n) || 0;
    if (window.TZ && TZ.isEn && TZ.isEn()) return n === 1 ? 'problem' : 'problems';
    if (n === 1) return 'مسألة';
    if (n === 2) return 'مسألتين';
    if (n >= 3 && n <= 10) return 'مسائل';
    return 'مسألة';
  }

  function arNum(n) { return String(n); }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }

  /* ------------------------------------------------------------------ */
  /* records: one per diagnosis                                         */
  /* ------------------------------------------------------------------ */
  var seq = 0;
  function newId() { seq++; return 'r' + Date.now().toString(36) + seq; }

  function addRecord(question, working) {
    var rec = {
      id: newId(),
      q: question || '',
      w: working.slice(),
      t: Date.now()
    };
    S.records.push(rec);
    if (S.records.length > 60) S.records = S.records.slice(-60);
    save();
    return rec;
  }

  function getRecord(id) {
    for (var i = 0; i < S.records.length; i++) if (S.records[i].id === id) return S.records[i];
    return null;
  }

  /* the diagnosis is a pure function of the text, so it is recomputed
     instead of stored: no stale shapes, no schema to migrate */
  function diagnoseRecord(rec) {
    if (!rec || !window.TZ.Diagnose) return null;
    return window.TZ.Diagnose.diagnose({ problem: rec.q, working: rec.w });
  }

  function clearRecords() {
    S.records = [];
    S.reviews = {};
    save();
  }

  /* ------------------------------------------------------------------ */
  /* the return loop                                                    */
  /* ------------------------------------------------------------------ */
  /* A diagnosed mistake comes back after a day, then three days, then a
     week. Getting it right moves it to the next gap; getting it wrong
     again puts it back to tomorrow. There are no accounts and no server,
     so the schedule lives in this browser and nowhere else. */
  var REVIEW_DAYS = [1, 3, 7];
  var DAY = 24 * 60 * 60 * 1000;

  function dayStart(ts) {
    var d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  /* one item per problem, not per attempt: solving the same problem again
     moves the same item instead of piling up duplicates */
  function reviewKey(text) { return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().toLowerCase(); }

  function addReview(rec, typeId) {
    if (!rec || !typeId) return null;
    var key = reviewKey(rec.q || (rec.w && rec.w[0]) || '');
    if (!key) return null;
    var it = S.reviews[key];
    if (it) {
      /* the same problem came back wrong: back to tomorrow */
      it.stage = 0;
      it.due = dayStart(Date.now()) + DAY;
      it.recId = rec.id;
      it.typeId = typeId;
      it.tries = (it.tries || 0) + 1;
      it.last = Date.now();
    } else {
      it = S.reviews[key] = { stage: 0, due: dayStart(Date.now()) + DAY, tries: 0, typeId: typeId, made: Date.now(), recId: rec.id };
    }
    save();
    return it;
  }

  /* ok: solved again without a named mistake. Returns the item after the change. */
  function markReview(key, ok) {
    var it = S.reviews[key];
    if (!it) return null;
    it.tries = (it.tries || 0) + 1;
    it.last = Date.now();
    if (ok) {
      it.stage = Math.min((it.stage || 0) + 1, REVIEW_DAYS.length);
      it.due = it.stage >= REVIEW_DAYS.length ? null : dayStart(Date.now()) + REVIEW_DAYS[it.stage] * DAY;
    } else {
      it.stage = 0;
      it.due = dayStart(Date.now()) + DAY;
    }
    save();
    return it;
  }

  function dueReviews() {
    var out = [], now = Date.now(), key;
    for (key in S.reviews) {
      var it = S.reviews[key];
      if (it.due && it.due <= now) out.push({ key: key, item: it });
    }
    out.sort(function (a, b) { return a.item.due - b.item.due; });
    return out;
  }

  function scheduledReviews() {
    var out = [], key;
    for (key in S.reviews) if (S.reviews[key].due) out.push({ key: key, item: S.reviews[key] });
    out.sort(function (a, b) { return a.item.due - b.item.due; });
    return out;
  }

  function masteredCount() {
    var n = 0, id;
    for (id in S.reviews) if (!S.reviews[id].due) n++;
    return n;
  }

  /* ------------------------------------------------------------------ */
  /* routing                                                            */
  /* ------------------------------------------------------------------ */
  var SCREENS = ['entry', 'diagnosis', 'explain', 'file', 'practice', 'exam', 'review'];

  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/').filter(function (p) { return p.length; });
    if (!parts.length) return { screen: 'entry', id: null };
    if (SCREENS.indexOf(parts[0]) < 0) return { screen: 'entry', id: null };
    return { screen: parts[0], id: parts[1] || null };
  }

  function go(hash) {
    if (location.hash === hash) { render(true); return; }
    location.hash = hash;
  }

  /* a step with no record behind it falls back to the entry screen instead of
     showing an empty page (a stale bookmark, a cleared file) */
  function resolve(r) {
    if (r.screen === 'confirm') return { screen: 'entry', id: null };
    if (r.screen === 'diagnosis' || r.screen === 'explain') {
      if (!getRecord(r.id)) return { screen: 'entry', id: null };
    }
    return r;
  }

  var lastKey = null;

  function render(force) {
    var r = resolve(route());
    if (r.screen !== route().screen) {
      try { history.replaceState(null, '', '#/' + r.screen); } catch (e) { location.hash = '#/' + r.screen; }
    }
    S.view = r;
    paintNav(r);

    var main = $('#main');
    if (!main) return;
    main.innerHTML = window.TZ.screens[r.screen](r.id);
    if (window.TZ.applyLang) window.TZ.applyLang(main);

    var key = r.screen + '/' + (r.id || '');
    if (force || key !== lastKey) {
      lastKey = key;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      main.focus({ preventScroll: true });
    }
    if (window.TZ.afterRender) window.TZ.afterRender(r);
  }

  function paintNav(r) {
    var want = r.screen === 'entry' ? 'new' : (r.screen === 'file' ? 'file' : (r.screen === 'review' ? 'review' : ''));
    $$('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === want) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  /* ------------------------------------------------------------------ */
  /* settings                                                           */
  /* ------------------------------------------------------------------ */
  var SIZES = { '1': '0.92', '2': '1', '3': '1.08', '4': '1.16' };

  function applySettings() {
    var html = document.documentElement;
    html.setAttribute('data-theme', S.theme);
    html.setAttribute('data-size', S.size);
    html.setAttribute('data-contrast', S.contrast);
    html.style.setProperty('--fs', SIZES[S.size] || '1');
    $$('[data-act="theme"]').forEach(function (b) {
      b.setAttribute('aria-pressed', S.theme === 'dark' ? 'true' : 'false');
      b.setAttribute('title', S.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي');
    });
  }

  function toggleTheme() {
    S.theme = S.theme === 'dark' ? 'light' : 'dark';
    applySettings(); save();
    toast(S.theme === 'dark' ? 'الوضع الليلي اتشغّل' : 'الوضع النهاري اتشغّل');
  }

  function setSize(n) {
    S.size = String(n);
    applySettings(); save();
    toast('حجم الخط: ' + ({ '1': 'صغير', '2': 'عادي', '3': 'كبير', '4': 'أكبر' })[S.size]);
    syncToggles();
  }

  function toggleContrast() {
    S.contrast = S.contrast === 'high' ? 'normal' : 'high';
    applySettings(); save(); syncToggles();
    toast(S.contrast === 'high' ? 'تباين عالي اتشغّل' : 'رجعنا للتباين العادي');
  }

  function toggleFocus() {
    S.focus = !S.focus;
    save();
    render(true);
    toast(S.focus ? 'سطر واحد في المرة' : 'النص كامل');
  }

  /* the toggles are re-painted in place so a click never jumps the page */
  function syncToggles() {
    $$('[data-act="contrast"]').forEach(function (b) { b.setAttribute('aria-pressed', S.contrast === 'high' ? 'true' : 'false'); });
    $$('[data-act="focus"]').forEach(function (b) { b.setAttribute('aria-pressed', S.focus ? 'true' : 'false'); });
    $$('[data-act="size"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-size') === S.size ? 'true' : 'false');
    });
    $$('[data-act="level"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-level') === S.level ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------------ */
  /* speech                                                             */
  /* ------------------------------------------------------------------ */
  var speaking = false;
  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('المتصفح ده مفيش فيه قراءة صوتية'); return; }
    var synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); speaking = false; return; }
    var u = new SpeechSynthesisUtterance(text);
    var ar = (synth.getVoices() || []).filter(function (v) { return /^ar/i.test(v.lang); })[0];
    u.lang = ar ? ar.lang : 'ar-EG';
    u.rate = 0.95;
    u.onend = function () { speaking = false; };
    speaking = true;
    synth.cancel();
    synth.speak(u);
  }

  /* ------------------------------------------------------------------ */
  /* public surface                                                     */
  /* ------------------------------------------------------------------ */
  window.TZ = {
    D: D, S: S,
    $: $, $$: $$, esc: esc, rich: rich, lineHTML: lineHTML, hasAr: hasAr,
    linesOf: linesOf, typeDef: typeDef, plural: plural, arNum: arNum, toast: toast,
    go: go, render: render, route: route,
    addRecord: addRecord, getRecord: getRecord, diagnoseRecord: diagnoseRecord,
    clearRecords: clearRecords,
    addReview: addReview, markReview: markReview, dueReviews: dueReviews, reviewKey: reviewKey,
    scheduledReviews: scheduledReviews, masteredCount: masteredCount,
    REVIEW_DAYS: REVIEW_DAYS,
    save: save, load: load, applySettings: applySettings, syncToggles: syncToggles,
    toggleTheme: toggleTheme, setSize: setSize, toggleContrast: toggleContrast,
    toggleFocus: toggleFocus, speak: speak,
    screens: {}   /* filled by screens.js */
  };
})();
