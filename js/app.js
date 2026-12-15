/* Tamyiz — core.
   State, storage, hash routing, settings, and the small helpers everything else
   uses. Plain JavaScript: no framework, no build step, no npm. Read this file
   first — it is the map of the rest. */
(function () {
  'use strict';

  var D = window.TAMYIZ_DATA;
  var STORE_KEY = 'tamyiz.v2';

  /* ------------------------------------------------------------------ */
  /* state                                                              */
  /* ------------------------------------------------------------------ */
  var S = {
    theme: 'light',        // 'light' | 'dark'
    size: '2',             // text size 1..4
    contrast: 'normal',    // 'normal' | 'high'
    focusMode: false,      // single-line focus for the explanation
    problems: {},          // problemId -> per-problem working state
    session: [],           // one record per diagnosed problem, in order
    drawerOpen: false,
    menuOpen: false,       // the mobile menu panel
    exportCount: 5,        // how many problems the export sheet shows
    exportFormat: 'pdf',   // 'pdf' | 'html'
    teacherJoined: false
  };

  /* One blank working state per problem. */
  function ps(pid) {
    if (!S.problems[pid]) {
      S.problems[pid] = {
        working: '', submitted: false, mode: null,
        clarify: null, retryWorking: '', retryDone: false, retrySame: null,
        elapsed: 0
      };
    }
    return S.problems[pid];
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        theme: S.theme, size: S.size, contrast: S.contrast, focusMode: S.focusMode,
        problems: S.problems, session: S.session,
        exportCount: S.exportCount, exportFormat: S.exportFormat,
        teacherJoined: S.teacherJoined
      }));
    } catch (e) { /* private mode / quota: the app still works, just forgets */ }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          S.theme = o.theme === 'dark' ? 'dark' : 'light';
          S.size = o.size || '2';
          S.contrast = o.contrast === 'high' ? 'high' : 'normal';
          S.focusMode = !!o.focusMode;
          S.problems = o.problems && typeof o.problems === 'object' ? o.problems : {};
          S.session = Array.isArray(o.session) ? o.session : [];
          S.exportCount = o.exportCount || 5;
          S.exportFormat = o.exportFormat === 'html' ? 'html' : 'pdf';
          S.teacherJoined = !!o.teacherJoined;
        }
      } catch (e) { /* corrupt store: start fresh */ }
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      S.theme = 'dark';   // first visit only: follow the operating system
    }
  }

  /* ------------------------------------------------------------------ */
  /* helpers                                                            */
  /* ------------------------------------------------------------------ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Escape anything that came from the student before it goes into innerHTML. */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
                 '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

  /* Normalise maths notation one character at a time, so the length never
     changes and a highlight found on the normalised text still lines up with
     the original. Arabic-Indic digits are accepted here too. */
  function norm(s) {
    var out = '';
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (DIGITS[c]) out += DIGITS[c];
      else if (c === '−' || c === '–' || c === '—') out += '-';
      else if (c === '×' || c === '✕' || c === '·') out += '*';
      else if (c === '÷' || c === '∕') out += '/';
      else if (c === '\u00a0') out += ' ';
      else out += c;
    }
    return out;
  }

  /* Comparison key: normalised, lower case, single spaces. */
  function key(s) { return norm(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

  function linesOf(text) {
    return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length > 0; });
  }

  /* Locate the evidence span inside a line. Returns [start,end] or null. */
  function findSpan(line, span) {
    var i = line.indexOf(span);
    if (i >= 0) return [i, i + span.length];
    var nl = norm(line), ns = norm(span);
    i = nl.indexOf(ns);
    if (i >= 0) return [i, i + ns.length];
    return null;
  }

  /* Highlight [start,end) of a raw line, escaping everything else. */
  function markHTML(line, start, end) {
    return esc(line.slice(0, start)) +
      '<span class="hl">' + esc(line.slice(start, end)) + '</span>' +
      esc(line.slice(end));
  }

  /* Arabic script test (letters, presentation forms). */
  var ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  /* Arabic prose that contains maths. Every run of non-Arabic characters
     (digits, letters, operators, brackets) is wrapped in <bdi dir="ltr">, which
     isolates it from the surrounding RTL text. Without this the bidi algorithm
     reorders "3(x − 4) = 3x − 12" inside an Arabic sentence. */
  function mathSpans(text) {
    var str = String(text == null ? '' : text), out = '', buf = '';
    function flush() {
      if (!buf) return;
      var lead = buf.match(/^\s*/)[0];
      var trail = buf.match(/\s*$/)[0];
      var core = buf.slice(lead.length, buf.length - trail.length);
      out += esc(lead);
      out += (core && /[0-9A-Za-z=+\-−×÷()\[\].,*\/]/.test(core))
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

  function problem(id) {
    for (var i = 0; i < D.problems.length; i++) if (D.problems[i].id === id) return D.problems[i];
    return null;
  }

  function typeLabel(id) {
    for (var i = 0; i < D.taxonomy.length; i++) if (D.taxonomy[i].id === id) return D.taxonomy[i].label;
    return 'غير معروف';
  }
  function typeDef(id) {
    for (var i = 0; i < D.taxonomy.length; i++) if (D.taxonomy[i].id === id) return D.taxonomy[i];
    return null;
  }

  /* Arabic counts: 1 -> مسألة, 2 -> مسألتين, 3..10 -> مسائل, 11+ -> مسألة */
  function plural(n) {
    n = Number(n) || 0;
    if (n === 1) return 'مسألة';
    if (n === 2) return 'مسألتين';
    if (n >= 3 && n <= 10) return 'مسائل';
    return 'مسألة';
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* routing                                                            */
  /* ------------------------------------------------------------------ */
  /* Every screen is a hash: #/solve/P1, #/explain/P1, #/profile …
     Hash routing means the browser's own back/forward buttons work, and a
     refresh re-opens the same step. An unknown hash (an old #how link, a
     typo, a stale bookmark) opens the landing screen instead of a blank page. */
  var SCREENS = ['solve', 'diagnosis', 'clarify', 'explain', 'retry', 'profile', 'export', 'teacher'];

  function parseHash() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/').filter(function (p) { return p.length; });
    if (!parts.length) return { screen: 'landing', id: null };
    if (SCREENS.indexOf(parts[0]) < 0) return { screen: 'landing', id: null };
    return { screen: parts[0], id: parts[1] || null };
  }

  function go(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  function replace(hash) {
    try { history.replaceState(null, '', hash); } catch (e) { location.hash = hash; }
    render();
  }

  /* Guard rails: a step that has no data behind it falls back to the step that
     does, instead of showing an empty screen. */
  function resolve(route) {
    var steps = ['solve', 'diagnosis', 'clarify', 'explain', 'retry'];
    if (steps.indexOf(route.screen) < 0) return route;
    var p = problem(route.id);
    if (!p) return { screen: 'landing', id: null };
    var st = ps(p.id);
    if (route.screen === 'clarify' && !p.clarify && !(st.diagnosis && st.diagnosis.clarify)) return { screen: 'explain', id: p.id };
    if (route.screen !== 'solve' && !st.submitted) return { screen: 'solve', id: p.id };
    if (route.screen === 'retry' && !st.submitted) return { screen: 'solve', id: p.id };
    return route;
  }

  var lastRouteKey = null;
  var pendingScroll = null;   /* a section to open after the route change */

  /* Jump to a section of the landing page from anywhere in the app. When the
     landing is not on screen yet, the target is remembered and used by the
     route change instead of the usual scroll-to-top. */
  function scrollToSection(id) {
    var t = document.getElementById(id);
    /* the landing sections stay in the DOM while another screen is showing,
       so "can I see it" is the test, not "does it exist" */
    if (t && t.getClientRects().length) {
      t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    pendingScroll = id;
    go('#/');
  }

  function render() {
    var raw = parseHash();
    var route = resolve(raw);
    if (route.screen !== raw.screen) { replace('#/' + route.screen + (route.id ? '/' + route.id : '')); return; }
    if (route.screen !== 'landing' && !TZ.screens[route.screen]) { replace('#/'); return; }

    var landing = $('#landing-view'), app = $('#app-view');
    var isLanding = route.screen === 'landing';
    landing.hidden = !isLanding;
    app.hidden = isLanding;

    closeMenu(false);
    closeDrawer(false);
    paintNav(route);
    var skip = $('#skip');
    if (skip) skip.setAttribute('href', isLanding ? '#main' : '#app-main');

    stopTimer();
    if (isLanding) {
      var sb = $('#subbar');
      if (sb) sb.innerHTML = '';
      document.title = 'تمييز · Tamyiz — بيميّز نوع غلطتك، مش بس إنك غلطت';
      var arriving = lastRouteKey !== 'landing';
      lastRouteKey = 'landing';
      if (arriving) {
        var jump0 = pendingScroll;
        pendingScroll = null;
        var t0 = jump0 ? document.getElementById(jump0) : null;
        if (t0) t0.scrollIntoView({ behavior: 'instant', block: 'start' });
        else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        var lm = $('#main');
        if (lm) lm.focus({ preventScroll: true });
      }
      return;
    }
    TZ.screens[route.screen](route.id);

    /* Move the reading position and the focus only when the screen actually
       changed. Re-painting the same screen (a level switch, a pick) must not
       throw the keyboard user back to the top of the page. */
    var key = route.screen + '/' + (route.id || '');
    if (key !== lastRouteKey) {
      lastRouteKey = key;
      var main = $('#app-main');
      if (main) main.focus({ preventScroll: true });
      var jump = pendingScroll;
      pendingScroll = null;
      var target = jump ? document.getElementById(jump) : null;
      if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
      else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* step pips                                                          */
  /* ------------------------------------------------------------------ */
  var STEP_LABEL = { solve: 'الحل', diagnosis: 'التشخيص', clarify: 'توضيح', explain: 'الشرح', retry: 'إعادة' };

  function stepsFor(p) {
    var s = ['solve', 'diagnosis'];
    var st = p ? ps(p.id) : null;
    if (p && (p.clarify || (st && st.diagnosis && st.diagnosis.clarify))) s.push('clarify');
    s.push('explain');
    /* a problem the student typed has no prepared second version, so it has
       no retry step to walk through */
    if (p && p.retry) s.push('retry');
    return s;
  }

  /* where «رجوع» goes from each screen: always a real screen, never a dead
     end, even when the page was opened straight from a link */
  var BACK_TO = {
    solve: '#/', diagnosis: 'solve', clarify: 'diagnosis', explain: 'diagnosis',
    retry: 'explain', profile: '#/', export: '#/profile', teacher: '#/'
  };
  function backTarget(screen, id) {
    var t = BACK_TO[screen];
    if (!t) return '#/';
    if (t.charAt(0) === '#') return t;
    return '#/' + t + (id ? '/' + id : '');
  }

  function sampleCount() {
    return D.problems.filter(function (p) { return !p.custom; }).length;
  }

  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var ICON_A11Y = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v.01M11.5 11.5h.5v4h.5"/></svg>';

  /* The bar under the navbar: a way back, which step this is, how far in, the
     subject, and the access tools. It is built here, once, so every screen has
     the same one. */
  function paintHeader(screen, p) {
    var bar = $('#subbar');
    if (!bar) return;
    var label, pipsHTML = '', ctx = '';
    if (!p) {
      label = { profile: 'ملف الأخطاء', export: 'تصدير للمدرّس', teacher: 'صفحة المدرّس' }[screen] || '';
    } else {
      var steps = stepsFor(p), idx = steps.indexOf(screen);
      if (idx < 0) idx = steps.length - 1;
      label = p.custom
        ? 'مسألة من عندك'
        : 'مسألة <span class="num">' + esc(p.order) + '</span> من <span class="num">' + sampleCount() + '</span>';
      pipsHTML = steps.map(function (s, i) {
        var cls = i < idx ? 'pip on' : (i === idx ? 'pip now' : 'pip');
        return '<span class="' + cls + '"></span>';
      }).join('');
      ctx = [p.subject, p.grade].filter(Boolean).join(' · ');
    }
    bar.innerHTML = '<div class="subbar-in">' +
      '<div class="sub-left">' +
        '<button type="button" class="back-btn" data-act="back" data-back="' + backTarget(screen, p ? p.id : null) + '">' +
          ICON_BACK + '<span>رجوع</span></button>' +
        '<span class="sub-sep" aria-hidden="true"></span>' +
        '<span class="sub-label" id="app-step-label">' + label + '</span>' +
        '<div class="pips" id="app-pips" aria-hidden="true">' + pipsHTML + '</div>' +
      '</div>' +
      '<div class="sub-right">' +
        '<span class="sub-ctx" id="app-context">' + esc(ctx) + '</span>' +
        '<button type="button" class="icon-btn" data-act="drawer-open" title="أدوات الوصول" aria-label="أدوات الوصول">' + ICON_A11Y + '</button>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* navbar: which destination is current, and the mobile menu          */
  /* ------------------------------------------------------------------ */
  var NAV_OF = {
    landing: 'home', solve: 'problem', diagnosis: 'problem', clarify: 'problem',
    explain: 'problem', retry: 'problem', profile: 'profile', export: 'profile', teacher: 'teacher'
  };

  function paintNav(route) {
    var want = NAV_OF[route.screen] || 'home';
    $$('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === want) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function focusables(root) {
    if (!root) return [];
    return $$('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])', root)
      .filter(function (el) { return el.offsetWidth > 0 || el.offsetHeight > 0; });
  }

  function trapTab(e, root) {
    if (e.key !== 'Tab') return;
    var f = focusables(root);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === root)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }

  function openMenu() {
    var m = $('#nav-menu'), b = $('#nav-burger'), s = $('#nav-scrim');
    if (!m) return;
    m.hidden = false;
    m.classList.add('open');
    if (s) s.hidden = false;
    if (b) { b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-label', 'اقفل القائمة'); }
    S.menuOpen = true;
    var first = focusables(m)[0];
    if (first) first.focus();
  }

  function closeMenu(returnFocus) {
    var m = $('#nav-menu'), b = $('#nav-burger'), s = $('#nav-scrim');
    if (!m || !S.menuOpen) { if (m) { m.hidden = true; m.classList.remove('open'); } if (s) s.hidden = true; return; }
    m.hidden = true;
    m.classList.remove('open');
    if (s) s.hidden = true;
    if (b) { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'افتح القائمة'); }
    S.menuOpen = false;
    if (returnFocus && b) b.focus();
  }

  function toggleMenu() { if (S.menuOpen) closeMenu(true); else openMenu(); }

  /* ------------------------------------------------------------------ */
  /* settings: theme, text size, contrast, focus                        */
  /* ------------------------------------------------------------------ */
  function applySettings() {
    var html = document.documentElement;
    html.setAttribute('data-theme', S.theme);
    html.setAttribute('data-size', S.size);
    html.setAttribute('data-contrast', S.contrast);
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
    S.size = String(n); applySettings(); save();
    paintA11y();
    toast('حجم الخط: ' + ({ '1': 'صغير', '2': 'عادي', '3': 'كبير', '4': 'أكبر' })[S.size]);
  }

  function toggleContrast() {
    S.contrast = S.contrast === 'high' ? 'normal' : 'high';
    applySettings(); save(); paintA11y();
    toast(S.contrast === 'high' ? 'تباين عالي اتشغّل' : 'رجعنا للتباين العادي');
  }

  function toggleFocus() {
    S.focusMode = !S.focusMode;
    save(); paintA11y();
    if (parseHash().screen === 'explain') render();
    toast(S.focusMode ? 'سطر واحد في المرة' : 'عرض النص كامل');
  }

  /* The accessibility panel exists twice — inline on the explain screen and in
     the drawer — so it is built from one function and both copies are repainted
     from the same state. */
  function a11yHTML() {
    var sizes = [['1', 'A'], ['2', 'A+'], ['3', 'A++'], ['4', 'A+++']];
    var speech = ('speechSynthesis' in window);
    return '' +
      '<div style="font-size:14px;font-weight:600;padding-top:12px">حجم الخط</div>' +
      '<div class="size-btns" role="group" aria-label="حجم الخط">' +
      sizes.map(function (s) {
        return '<button type="button" data-act="size" data-size="' + s[0] + '"' +
          (S.size === s[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + s[1] + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="tog" data-act="contrast" aria-pressed="' + (S.contrast === 'high') + '">' +
        '<span><span style="font-size:14px;font-weight:600;display:block">تباين عالي</span>' +
        '<span class="small" style="font-size:12px">أسود على أبيض صريح، وحدود أتخن</span></span>' +
        '<span class="switch ' + (S.contrast === 'high' ? 'on' : '') + '" aria-hidden="true"><i></i></span>' +
      '</button>' +
      '<button type="button" class="tog" data-act="focus" aria-pressed="' + (S.focusMode ? 'true' : 'false') + '">' +
        '<span><span style="font-size:14px;font-weight:600;display:block">سطر واحد في المرة</span>' +
        '<span class="small" style="font-size:12px">الشرح يظهر جملة جملة</span></span>' +
        '<span class="switch ' + (S.focusMode ? 'on' : '') + '" aria-hidden="true"><i></i></span>' +
      '</button>' +
      '<button type="button" class="listen" data-act="speak" aria-pressed="false"' +
        (speech ? '' : ' disabled title="المتصفح ده مفيش فيه قراءة صوتية"') + '>' +
        '<svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
        '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 010 7"/></svg>' +
        '<span class="grow"><span style="font-size:14px;font-weight:600;display:block">اسمع الشرح</span>' +
        '<span class="small" style="font-size:12px">' +
          (speech ? 'بصوت المتصفح' : 'مش متاح في المتصفح ده') + '</span></span>' +
        '<span class="wave" aria-hidden="true"><i style="height:6px"></i><i style="height:14px"></i>' +
        '<i style="height:9px"></i><i style="height:18px"></i><i style="height:11px"></i></span>' +
      '</button>';
  }

  function paintA11y() {
    var box = $('#a11y-inline');
    if (box) box.innerHTML = a11yHTML();
    var d = $('#drawer-body');
    if (d) d.innerHTML = a11yHTML();
  }

  var drawerOpener = null;
  function openDrawer() {
    if (S.menuOpen) closeMenu(false);
    drawerOpener = document.activeElement;
    S.drawerOpen = true;
    $('#drawer').hidden = false;
    $('#scrim').hidden = false;
    paintA11y();
    var first = focusables($('#drawer'))[0];
    if (first) first.focus();
  }
  function closeDrawer(returnFocus) {
    var was = S.drawerOpen;
    S.drawerOpen = false;
    var d = $('#drawer'), s = $('#scrim');
    if (d) d.hidden = true;
    if (s) s.hidden = true;
    $$('[data-act="speak"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    if (was && returnFocus !== false && drawerOpener && document.contains(drawerOpener)) {
      try { drawerOpener.focus(); } catch (e) { /* the opener is gone */ }
    }
    drawerOpener = null;
  }

  /* ------------------------------------------------------------------ */
  /* the timer shown on the solve screen                                */
  /* ------------------------------------------------------------------ */
  var timerId = null;
  function startTimer() {
    stopTimer();
    timerId = setInterval(function () {
      var el = $('#solve-timer');
      if (!el) { stopTimer(); return; }
      var st = ps(el.getAttribute('data-pid'));
      st.elapsed = (st.elapsed || 0) + 1;
      el.textContent = fmtTime(st.elapsed);
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
  function fmtTime(sec) {
    sec = Math.max(0, sec | 0);
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ------------------------------------------------------------------ */
  /* loading                                                            */
  /* ------------------------------------------------------------------ */
  /* The app does its thinking in the browser: reading the lines, comparing
     each step with the one before it, choosing the type. That takes a beat,
     so the screen says what it is doing instead of freezing on the old one. */
  function showLoading(title, sub) {
    var main = $('#app-main');
    if (!main) return;
    main.innerHTML = '<div class="narrow" style="max-width:640px">' +
      '<div class="loading-card" role="status" aria-live="polite">' +
        '<span class="spinner" aria-hidden="true"></span>' +
        '<div class="skel-stack">' +
          '<div class="lc-t">' + esc(title || 'بقرا سطورك…') + '</div>' +
          '<div class="lc-s">' + esc(sub || 'بقارن كل سطر باللي قبله، وبسمّي النوع من الأربعة المنشورين.') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad" style="padding-inline:0;margin-top:20px">' +
        '<div class="skel w80"></div><div class="skel w60" style="margin-top:12px"></div>' +
        '<div class="skel block"></div><div class="skel block"></div>' +
      '</div>' +
    '</div>';
    main.setAttribute('aria-busy', 'true');
  }

  function endLoading() {
    var main = $('#app-main');
    if (main) main.removeAttribute('aria-busy');
  }

  /* ------------------------------------------------------------------ */
  /* public surface                                                     */
  /* ------------------------------------------------------------------ */
  window.TZ = {
    D: D, S: S, ps: ps, save: save, load: load,
    $: $, $$: $$, esc: esc, norm: norm, key: key, linesOf: linesOf,
    findSpan: findSpan, markHTML: markHTML, mathSpans: mathSpans,
    problem: problem, typeLabel: typeLabel, typeDef: typeDef,
    plural: plural, toast: toast, go: go, replace: replace, render: render,
    paintHeader: paintHeader, paintNav: paintNav, stepsFor: stepsFor, STEP_LABEL: STEP_LABEL,
    scrollToSection: scrollToSection,
    backTarget: backTarget, sampleCount: sampleCount,
    applySettings: applySettings, toggleTheme: toggleTheme, setSize: setSize,
    toggleContrast: toggleContrast, toggleFocus: toggleFocus,
    a11yHTML: a11yHTML, paintA11y: paintA11y,
    openDrawer: openDrawer, closeDrawer: closeDrawer,
    openMenu: openMenu, closeMenu: closeMenu, toggleMenu: toggleMenu,
    trapTab: trapTab, focusables: focusables,
    showLoading: showLoading, endLoading: endLoading,
    startTimer: startTimer, stopTimer: stopTimer, fmtTime: fmtTime,
    screens: {}   // filled in by screens.js
  };
})();
