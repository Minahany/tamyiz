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
    main.innerHTML = '<div class="wrap narrow"><div class="screen">' +
      '<div class="loading" role="status" aria-live="polite">' +
        '<span class="spinner" aria-hidden="true"></span>' +
        '<div><div class="lt">بقرا سطورك…</div>' +
        '<div class="ls">بقارن كل سطر باللي قبله، وبسمّي النوع من الأربعة المنشورين.</div></div>' +
      '</div>' +
      '<div class="sheet" aria-hidden="true"><div class="sheet-h"><span>سطورك</span></div>' +
        '<ol class="lines">' +
          '<li class="line"><span class="ln">1</span><div class="lc" style="color:var(--muted-2)">…</div></li>' +
          '<li class="line"><span class="ln">2</span><div class="lc" style="color:var(--muted-2)">…</div></li>' +
        '</ol>' +
      '</div>' +
    '</div></div>';
    main.setAttribute('aria-busy', 'true');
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

    showLoading();
    /* the engine is synchronous and fast; the beat is only so the page does not
       flash from one screen to the next */
    setTimeout(function () {
      var dx = window.TZ.Diagnose.diagnose({ problem: question, working: working });
      var rec = TZ.addRecord(question, working);
      rec.typeId = (dx && dx.typeId) ? dx.typeId : (dx && dx.status === 'correct' ? 'ok' : 'none');
      TZ.save();
      TZ.go('#/diagnosis/' + rec.id);
    }, 360);
  }

  function example(exId) {
    var ex = null;
    for (var i = 0; i < TZ.D.examples.length; i++) if (TZ.D.examples[i].id === exId) ex = TZ.D.examples[i];
    if (!ex) return;
    var text = [ex.question].concat(ex.working).join('\n');
    var ta = $('#work');
    if (ta) ta.value = text;
    run(text);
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
    var q = scr.querySelector('.quote .qt');
    if (q) parts.push(q.textContent.trim());
    TZ.$$('.x-block', scr).forEach(function (b) { parts.push(b.textContent.trim()); });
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
