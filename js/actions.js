/* Tamyiz — actions.
   One delegated click handler and one input handler for the whole app.
   Nothing here renders a screen: it changes state and asks app.js to render.
   --------------------------------------------------------------------- */
(function () {
  'use strict';
  var TZ = window.TZ, S = TZ.S;

  function $(s) { return document.querySelector(s); }

  /* ---------- the entry box ---------- */

  function showErr(msg) {
    var el = $('#work-err');
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = msg;
    el.hidden = false;
  }

  function showLoading() {
    var main = $('#main');
    if (!main) return;
    main.innerHTML = '<div class="wrap"><section class="sec"><div class="rail"><span class="mk">…</span></div><div class="sec-body">' +
      '<div class="loading" role="status" aria-live="polite">' +
        '<span class="spinner" aria-hidden="true"></span>' +
        '<div><div class="lt">بقرا سطورك…</div>' +
        '<div class="ls">بقارن كل سطر باللي قبله، وبسمّي النوع من الأربعة المنشورين.</div></div>' +
      '</div></div></section></div>';
    main.setAttribute('aria-busy', 'true');
  }

  /* diagnose, store, open the result; prev links a fix attempt to the one before it */
  function runRecord(question, working, prev) {
    showLoading();
    setTimeout(function () {
      var dx = window.TZ.Diagnose.diagnose({ problem: question, working: working });
      var rec = TZ.addRecord(question, working);
      rec.typeId = (dx && dx.typeId) ? dx.typeId : (dx && dx.status === 'correct' ? 'ok' : (dx && dx.status === 'incomplete' ? 'incomplete' : 'none'));
      if (prev) rec.prev = prev;
      /* a named mistake goes into the return schedule; solving a scheduled
         problem again without a mistake moves it on */
      if (dx && dx.status === 'mistake' && dx.typeId) TZ.addReview(rec, dx.typeId);
      if (TZ.S.reviewTarget) {
        rec.reviewOf = TZ.S.reviewTarget;
        TZ.markReview(TZ.S.reviewTarget, !!(dx && dx.status === 'correct'));
        TZ.S.reviewTarget = null;
      }
      TZ.save();
      TZ.go('#/diagnosis/' + rec.id);
    }, 200);
  }

  function fixRun() {
    var rec = TZ.getRecord(TZ.S.view.id), inp = $('#fix-in');
    if (!rec || !inp) return;
    var val = inp.value.replace(/\s+/g, ' ').trim();
    var dx = TZ.diagnoseRecord(rec);
    var n = parseInt(document.querySelector('[data-act="fixrun"]').getAttribute('data-line'), 10);
    if (!val) { TZ.toast('اكتب السطر الأول'); return; }
    var w = rec.w.slice();
    if (!dx || !n || n > w.length) return;
    w[n - 1] = val;
    runRecord(rec.q, w, { id: rec.id, line: n, typeId: rec.typeId });
  }

  function run(text) {
    var lines = TZ.linesOf(text);
    if (lines.length === 0) { showErr('اكتب المسألة وخطواتك الأول.'); return; }
    if (lines.length === 1) { showErr('اكتب المسألة في سطر، وخطوة واحدة على الأقل في السطر اللي بعده.'); return; }
    showErr('');

    var split = window.TZ.Diagnose.split(text, '');
    var question = split.problem || '';
    var working = split.working || [];
    if (!working.length) { showErr('اكتب خطوة واحدة على الأقل بعد المسألة.'); return; }

    TZ.S.confirm = { q: question, w: working };
    var main = $('#main');
    main.innerHTML = TZ.screens.confirm();
    if (window.TZ.applyLang) window.TZ.applyLang(main);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function runExam() {
    var ta = $('#exam-in'); if (!ta) return;
    var blocks = ta.value.split(/\n\s*\n/).map(function (b) { return TZ.linesOf(b); }).filter(function (l) { return l.length >= 2; });
    if (!blocks.length) { TZ.toast('اكتب مسألة وخطوة على الأقل'); return; }
    TZ.S.examText = ta.value;
    TZ.S.exam = blocks.map(function (lines) {
      var sp = window.TZ.Diagnose.split(lines.join('\n'), '');
      var q = sp.problem || '', w = sp.working || [];
      var dx = window.TZ.Diagnose.diagnose({ problem: q, working: w });
      var rec = TZ.addRecord(q, w);
      rec.typeId = (dx && dx.typeId) ? dx.typeId : (dx && dx.status === 'correct' ? 'ok' : (dx && dx.status === 'incomplete' ? 'incomplete' : 'none'));
      var t = TZ.typeDef(rec.typeId), v;
      if (dx.status === 'mistake') v = TZ.tf('السطر {a}: {b}', { a: dx.line, b: (t ? t.label : TZ.t('غلط')) });
      else if (dx.status === 'correct') v = TZ.t('مفيش غلط');
      else if (dx.status === 'incomplete') v = TZ.t('الحل ناقص');
      else v = TZ.t('مش قادر أسمّي النوع');
      return { id: rec.id, q: q, verdict: v };
    });
    TZ.save();
    TZ.render(true);
  }

  function example(exId) {
    var ex = null;
    for (var k = 0; k < TZ.D.examples.length; k++) if (TZ.D.examples[k].id === exId) ex = TZ.D.examples[k];
    if (!ex) return;
    runRecord(ex.question, ex.working.slice(), null);   /* examples are known-good splits: no confirmation */
  }

  /* ---------- the file ---------- */

  function download() {
    var html = TZ.exportHTML();
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'tamyiz-' + new Date().toISOString().slice(0, 10) + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    TZ.toast('الملف اتنزّل');
  }

  function speakText() {
    var scr = document.getElementById('explain-screen');
    if (!scr) return '';
    var parts = [];
    var q = scr.querySelector('.anchor .at');
    if (q) parts.push(q.textContent.trim());
    TZ.$$('.step', scr).forEach(function (b) { parts.push(b.textContent.trim()); });
    return parts.join('. ');
  }

  /* ---------- clicks ---------- */

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    switch (act) {
      case 'go':
        e.preventDefault();
        TZ.go(el.getAttribute('data-to'));
        break;

      case 'diagnose': {
        var ta = $('#work');
        run(ta ? ta.value : '');
        break;
      }

      case 'example':
        example(el.getAttribute('data-ex'));
        break;

      case 'jump': {
        e.preventDefault();
        var id = el.getAttribute('data-id');
        if (TZ.S.view.screen === 'entry') {
          var t = document.getElementById(id); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' });
        } else { TZ.S.pendingJump = id; TZ.go('#/'); }
        break;
      }

      case 'try': {
        e.preventDefault();
        var go2 = function () { var w = $('#work'); if (w) { window.scrollTo({ top: 0, behavior: 'smooth' }); w.focus({ preventScroll: true }); } };
        if (TZ.S.view.screen === 'entry') go2(); else { TZ.go('#/'); setTimeout(go2, 60); }
        break;
      }

      case 'fixrun': fixRun(); break;
      case 'confirm-ok': { var cf = TZ.S.confirm; TZ.S.confirm = null; if (cf) runRecord(cf.q, cf.w, null); break; }
      case 'confirm-edit': { var cf2 = TZ.S.confirm; TZ.S.confirm = null; if (cf2) TZ.S.pendingText = [cf2.q].concat(cf2.w).join('\n'); TZ.render(true); break; }
      case 'practice-go': TZ.S.pendingText = el.getAttribute('data-p') + '\n'; TZ.go('#/'); break;

      case 'review-go': {
        var rkey = el.getAttribute('data-key');
        var ritem = TZ.S.reviews[rkey];
        var rrec = ritem ? TZ.getRecord(ritem.recId) : null;
        if (!rrec) { TZ.toast(TZ.t('المسألة دي مش موجودة في الملف')); break; }
        TZ.S.reviewTarget = rkey;
        TZ.S.pendingText = (rrec.q || (rrec.w && rrec.w[0]) || '') + '\n';
        TZ.go('#/');
        break;
      }
      case 'exam-run': runExam(); break;
      case 'hint': { var ht = el.parentNode.querySelector('.hint-t'); if (ht) { ht.hidden = !ht.hidden; el.setAttribute('aria-expanded', ht.hidden ? 'false' : 'true'); } break; }

      case 'next-step': {
        var nx = document.querySelector('.step[hidden]');
        if (nx) {
          Array.prototype.forEach.call(document.querySelectorAll('.step.on'), function (s) { s.classList.remove('on'); s.classList.add('done'); });
          nx.hidden = false; nx.classList.add('on');
          nx.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
        if (!document.querySelector('.step[hidden]')) el.hidden = true;
        break;
      }

      case 'ask-open': {
        var panel = $('#ask-panel'), open = panel.hidden;
        panel.hidden = !open;
        el.setAttribute('aria-expanded', open ? 'true' : 'false');
        $('#askbar').classList.toggle('open', open);
        document.body.classList.toggle('ask-open', open);
        break;
      }

      case 'ask': {
        var q = TZ.asks && TZ.asks[parseInt(el.getAttribute('data-q'), 10)];
        var box = $('#ask-a');
        if (q && box) {
          box.innerHTML = TZ.rich(q.a);
          TZ.$$('#ask-panel .chip').forEach(function (c) { c.classList.toggle('on', c === el); });
        }
        break;
      }

      case 'lang': if (TZ.lang) TZ.lang.toggle(); break;
      case 'theme': TZ.toggleTheme(); break;
      case 'size': TZ.setSize(el.getAttribute('data-size')); break;
      case 'contrast': TZ.toggleContrast(); break;
      case 'focus': TZ.toggleFocus(); break;
      case 'speak': TZ.speak(speakText()); break;
      case 'sentence': TZ.focusStep(parseInt(el.getAttribute('data-dir'), 10)); break;

      case 'level': {
        var lv = el.getAttribute('data-level');
        if (lv === S.level) break;
        S.level = lv;
        TZ.save();
        var y = window.scrollY;
        TZ.render(true);
        window.scrollTo({ top: y, behavior: 'auto' });
        break;
      }

      case 'pick': {
        var rec = TZ.getRecord(TZ.S.view.id);
        if (!rec) break;
        rec.pick = parseInt(el.getAttribute('data-pick'), 10);
        TZ.save();
        TZ.render(true);
        break;
      }

      case 'unpick': {
        var rec2 = TZ.getRecord(TZ.S.view.id);
        if (!rec2) break;
        delete rec2.pick;
        TZ.save();
        TZ.render(true);
        break;
      }

      case 'clear':
        if (window.confirm('هتمسح كل المسائل المحفوظة على الجهاز. متأكد؟')) {
          TZ.clearRecords();
          TZ.toast('الملف اتمسح');
          TZ.render(true);
        }
        break;

      case 'edit-again': {
        var rec3 = TZ.getRecord(TZ.S.view.id);
        if (!rec3) break;
        TZ.S.pendingText = [rec3.q].concat(rec3.w).filter(Boolean).join('\n');
        TZ.go('#/');
        break;
      }

      case 'download': download(); break;
      case 'print': window.print(); break;
    }
  });

  /* ---------- typing ---------- */

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'work') {
      document.body.removeAttribute('data-quiet');
      TZ.updateCount();
      var err = $('#work-err');
      if (err && !err.hidden) showErr('');
    }
  });

  document.addEventListener('scroll', function (e) {
    if (e.target && e.target.id === 'work') TZ.paintGutter();
  }, true);

  document.addEventListener('selectionchange', function () {
    if (document.activeElement && document.activeElement.id === 'work') TZ.paintGutter();
  });

  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'work' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      run(e.target.value);
    }
  });

  /* ---------- boot ---------- */
  function boot() {
    TZ.load();
    TZ.applySettings();
    if (!location.hash) {
      try { history.replaceState(null, '', '#/'); } catch (err) { location.hash = '#/'; }
    }
    TZ.render(true);
    window.addEventListener('hashchange', function () { TZ.render(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
