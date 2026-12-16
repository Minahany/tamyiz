/* Tamyiz — language layer.
   ---------------------------------------------------------------------
   Arabic is the source: every screen is written in Arabic, and the English
   copy lives in js/english.js keyed by the Arabic text it replaces. That
   keeps one source of truth and means a missing key shows Arabic instead of
   an empty space, which is visible and easy to fix.

   Two ways a string gets translated:
     TZ.t('...')     a fixed string, looked up in the dictionary
     TZ.tf('...',{}) a string with {placeholders}, so counts and numbers can
                     sit inside a sentence without breaking its word order
   After every render the screen is walked once and its text nodes and
   attributes are swapped, so a screen does not need to call t() for every
   literal it prints.
   --------------------------------------------------------------------- */
(function (global) {
  'use strict';

  var TZ = global.TZ;
  var EN = global.TAMYIZ_EN || {};
  var KEY = 'tamyiz.lang';
  var ARABIC = /[\u0600-\u06FF]/;
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

  /* keys are looked up with whitespace collapsed, because the same sentence
     can reach the DOM as a text node or as an attribute with a newline in it */
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  var IDX = {};
  Object.keys(EN).forEach(function (k) { IDX[norm(k)] = EN[k]; });

  var lang = 'ar';

  function load() {
    try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (e) { /* private mode */ }
  }
  function save() {
    try { localStorage.setItem(KEY, lang); } catch (e) { /* private mode */ }
  }
  function isEn() { return lang === 'en'; }
  function dir() { return lang === 'ar' ? 'rtl' : 'ltr'; }

  /* a fixed string */
  function t(s) {
    if (!isEn() || s == null) return s;
    var e = EN[s];
    if (e === undefined) e = IDX[norm(s)];
    return e === undefined ? s : e;
  }

  /* a string with {name} placeholders: the dictionary may move them around */
  function tf(s, vars) {
    if (s == null) return s;
    var out = t(s);
    if (!vars) return out;
    return String(out).replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] === undefined ? m : String(vars[k]);
    });
  }

  function translateText(node) {
    var raw = node.nodeValue;
    if (!raw || !ARABIC.test(raw)) return;
    var core = norm(raw);
    var e = EN[core];
    if (e === undefined) e = IDX[core];
    if (e === undefined) return;
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    node.nodeValue = lead + e + trail;
  }

  function applyLang(root) {
    if (!isEn()) return;
    root = root || document.body;
    if (!root) return;
    var nodes = [], n;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(translateText);
    var els = root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
    Array.prototype.forEach.call(els, function (el) {
      ATTRS.forEach(function (a) {
        var v = el.getAttribute(a);
        if (!v || !ARABIC.test(v)) return;
        var e = IDX[norm(v)];
        if (e !== undefined) el.setAttribute(a, e);
      });
    });
  }

  /* the header button shows the language you would switch to */
  function paintSwitch() {
    var b = document.querySelector('[data-act="lang"]');
    if (!b) return;
    b.textContent = isEn() ? 'ع' : 'EN';
    b.setAttribute('lang', isEn() ? 'ar' : 'en');
    b.setAttribute('title', isEn() ? 'العربية' : 'English');
    b.setAttribute('aria-label', isEn() ? 'Switch to Arabic' : 'التبديل للإنجليزية');
  }

  /* the published data (taxonomy wording, level labels, the example chips and
     the practice templates) has an English twin in js/english-data.js */
  function applyData() {
    if (!isEn()) return;
    var D = global.TAMYIZ_DATA, E = global.TAMYIZ_EN_DATA;
    if (!D || !E) return;
    (D.taxonomy || []).forEach(function (t) {
      var e = E.taxonomy && E.taxonomy[t.id];
      if (e) Object.keys(e).forEach(function (k) { t[k] = e[k]; });
      if (E.practice && E.practice[t.id] && t.practice) t.practice.items = E.practice[t.id].slice();
    });
    (D.levels || []).forEach(function (l) {
      if (E.levels && E.levels[l.id]) l.label = E.levels[l.id];
    });
    (D.examples || []).forEach(function (x) {
      var e = E.examples && E.examples[x.id];
      if (!e) return;
      if (e.chip) x.chip = e.chip;
      if (e.question) x.question = e.question;
      if (e.working) x.working = e.working.slice();
    });
  }

  function applyDocument() {
    var h = document.documentElement;
    h.setAttribute('lang', lang);
    h.setAttribute('dir', dir());
    applyData();
    /* the header and the footer are plain markup in index.html, so they are
       translated here rather than in a screen render */
    applyLang(document.body);
    paintSwitch();
  }

  function setLang(next) {
    if (next !== 'en' && next !== 'ar') return;
    if (next === lang) return;
    lang = next;
    save();
    /* a full reload is the honest reset: the header, the footer and every
       cached screen string come back in the new language, and the hash keeps
       the student on the screen they were reading */
    location.reload();
  }

  function toggle() { setLang(isEn() ? 'ar' : 'en'); }

  load();

  if (TZ) {
    TZ.lang = {
      get: function () { return lang; },
      isEn: isEn,
      dir: dir,
      t: t,
      tf: tf,
      set: setLang,
      toggle: toggle,
      apply: applyLang,
      applyData: applyData,
      applyDocument: applyDocument
    };
    /* short aliases the screens use */
    TZ.t = t;
    TZ.tf = tf;
    TZ.isEn = isEn;
    TZ.applyLang = applyLang;
    TZ.applyDocument = applyDocument;
    if (global.document) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyDocument);
      else applyDocument();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
