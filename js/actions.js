/* Tamyiz — actions.
   Every click in the app lands here: one delegated listener, a switch on
   data-act. Also the export (download / print / copy) and the browser's own
   speech synthesis for the "listen" button. */
(function () {
  'use strict';
  var TZ = window.TZ, D = TZ.D, S = TZ.S;
  var esc = TZ.esc;

  function currentPid() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/');
    return h[1] || null;
  }

  /* ------------------------------------------------------------------ */
  /* validation                                                         */
  /* ------------------------------------------------------------------ */
  /* "A submit that validates something real": empty, digit-free or
     operator-free text is refused with a reason, in place. */
  function validate(text) {
    var lines = TZ.linesOf(text);
    if (!lines.length) return { ok: false, msg: 'اكتب خطوة واحدة على الأقل قبل ما تبعت.' };
    if (lines.length > 20) return { ok: false, msg: 'السطور كتير. عشرين سطر كفاية.' };
    var all = lines.join(' ');
    if (!/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(all))
      return { ok: false, msg: 'مفيش أرقام في السطور. اكتب الخطوات بالأرقام زي ما كتبتها على الورق.' };
    if (!/[=+\-−×÷*\/]/.test(all))
      return { ok: false, msg: 'مفيش أي عملية حسابية أو علامة = في السطور. اكتبها زي ما عملتها.' };
    return { ok: true, lines: lines };
  }

  function showError(textareaId, msg) {
    var box = document.getElementById(textareaId + '-error');
    if (box) {
      box.hidden = false;
      box.innerHTML = '<div class="err" role="alert">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg><span>' + esc(msg) + '</span></div>';
    }
    var ta = document.getElementById(textareaId);
    if (ta) ta.focus();
  }

  /* ------------------------------------------------------------------ */
  /* session record                                                     */
  /* ------------------------------------------------------------------ */
  /* One record per problem the student actually worked through. Demo rows
     (the sample session) are never overwritten by real work. */
  function record(pid, typeId, mode) {
    var rec = null;
    for (var i = 0; i < S.session.length; i++) {
      if (S.session[i].problemId === pid && !S.session[i].demo) rec = S.session[i];
    }
    if (!rec) {
      rec = { problemId: pid, typeId: typeId, at: Date.now(), mode: mode, demo: false, retrySame: null };
      S.session.push(rec);
    } else {
      rec.typeId = typeId; rec.mode = mode; rec.at = Date.now();
    }
    TZ.save();
    return rec;
  }

  function setRetry(pid, same) {
    var rec = null;
    for (var i = 0; i < S.session.length; i++) {
      if (S.session[i].problemId === pid && !S.session[i].demo) rec = S.session[i];
    }
    if (rec) { rec.retrySame = same; TZ.save(); }
  }

  /* ------------------------------------------------------------------ */
  /* speech                                                             */
  /* ------------------------------------------------------------------ */
  function speak() {
    if (!('speechSynthesis' in window)) return;
    var synth = window.speechSynthesis;
    var btn = TZ.$('[data-act="speak"]');
    if (synth.speaking) {
      synth.cancel();
      TZ.$$('[data-act="speak"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      TZ.toast('القراءة وقفت');
      return;
    }
    var text = '';
    var pid = currentPid(), p = pid ? TZ.problem(pid) : null;
    var screen = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
    if (p && screen === 'explain') text = p.explain[TZ.ps(pid).level || 'simple'].text;
    else if (p) text = p.mistake_type + '. ' + p.evidence.note;
    if (!text) { TZ.toast('مفيش نص للقراءة في الشاشة دي'); return; }

    var u = new SpeechSynthesisUtterance(text);
    var ar = (synth.getVoices() || []).filter(function (v) { return /^ar/i.test(v.lang); })[0];
    u.lang = ar ? ar.lang : 'ar-EG';
    if (ar) u.voice = ar;
    u.rate = 0.95;
    u.onend = function () {
      TZ.$$('[data-act="speak"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    };
    TZ.$$('[data-act="speak"]').forEach(function (b) { b.setAttribute('aria-pressed', 'true'); });
    synth.speak(u);
    if (btn) TZ.toast(ar ? 'بقرا الشرح بصوت المتصفح' : 'مفيش صوت عربي مثبّت — بقرا بأقرب صوت متاح');
  }

  /* ------------------------------------------------------------------ */
  /* export: build, download, print, copy                               */
  /* ------------------------------------------------------------------ */
  function download(name, html) {
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function sheetHTML() {
    var sheet = document.getElementById('sheet');
    if (!sheet) return '';
    var css = '' +
      'body{font-family:"IBM Plex Sans Arabic",system-ui,sans-serif;background:#fff;color:#111;margin:0;padding:28px;direction:rtl}' +
      '.sheet{max-width:520px;border:1px solid #D5CDC6;border-radius:4px;padding:32px}' +
      '.hd{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #E7E1DB;padding-bottom:18px;margin-bottom:22px}' +
      '.row{display:flex;align-items:center}.gap-8{gap:8px}' +
      '.label{font-size:13px;color:#7D766F;font-weight:600}' +
      '.small{font-size:14px;line-height:1.6;color:#4B4642}' +
      '.num{font-variant-numeric:tabular-nums}.math{direction:ltr;unicode-bidi:isolate}' +
      '.bar-row{display:grid;grid-template-columns:150px 1fr 44px;gap:14px;align-items:center;padding:11px 0}' +
      '.bar{height:8px;border-radius:999px;background:#F2ECE7;overflow:hidden}' +
      '.bar i{display:block;height:100%;background:#F2542D;border-radius:999px}' +
      '.bar.mute i{background:#ADA6A0}' +
      '@media print{body{padding:0}.sheet{border:1px solid #000}}';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<title>ملف أخطاء — تمييز</title><style>' + css + '</style></head><body>' +
      sheet.outerHTML + '</body></html>';
  }

  function exportText() {
    var s = TZ.stats();
    var out = ['تمييز — ملف أخطاء', s.total + ' مسائل', ''];
    out.push('الأكثر تكرارًا: ' + s.top.label + ' (' + s.top.count + ' من ' + s.sum + ')');
    out.push('');
    s.rows.forEach(function (r) { out.push('- ' + r.label + ': ' + r.count); });
    out.push('');
    out.push('المسائل:');
    S.session.slice(-S.exportCount).forEach(function (r) {
      var p = TZ.problem(r.problemId) || {};
      out.push('  مسألة ' + (p.order || '?') + ' — ' + (p.short_label || '') + ' — ' + TZ.typeLabel(r.typeId));
    });
    out.push('');
    out.push('بدون اسم · بدون حساب · اتحاد من متصفح الطالب');
    return out.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { TZ.toast('الورقة اتنسخت'); },
        function () { TZ.toast('المتصفح منع النسخ — حدد النص وانسخه يدوي'); });
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); TZ.toast('الورقة اتنسخت'); }
    catch (e) { TZ.toast('المتصفح منع النسخ — حدد النص وانسخه يدوي'); }
    ta.remove();
  }

  /* ------------------------------------------------------------------ */
  /* clicks                                                             */
  /* ------------------------------------------------------------------ */
  function onClick(e) {
    var goEl = e.target.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      TZ.go(goEl.getAttribute('data-go'));
      return;
    }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    var pid = el.getAttribute('data-pid');

    switch (act) {
      case 'landing-submit': {
        var ta0 = document.getElementById('landing-work');
        var text0 = (ta0 && ta0.value) || '';
        var v0 = validate(text0);
        if (!v0.ok) { showLandingError(v0.msg); break; }
        var p0 = matchProblem(text0);
        if (!p0) {
          showLandingError('النسخة دي بتشتغل على المسائل الجاهزة. اضغط واحدة من الأمثلة تحت، أو ابدأ من مسألة في القائمة.');
          break;
        }
        var st0 = TZ.ps(p0.id);
        st0.working = text0;
        st0.submitted = true;
        st0.level = st0.level || 'simple';
        st0.mode = v0.lines.some(function (l) { return TZ.key(l) === TZ.key(p0.evidence.line_text); }) ? 'own' : 'recorded';
        record(p0.id, p0.mistake_type_id, st0.mode);
        TZ.go('#/diagnosis/' + p0.id);
        break;
      }

      case 'ex-chip': {
        var pc = TZ.problem(el.getAttribute('data-pid'));
        var tac = document.getElementById('landing-work');
        if (tac) {
          tac.value = pc.question + '\n' + pc.wrong_working.join('\n');
          tac.focus();
        }
        var ec = document.getElementById('landing-error');
        if (ec) ec.hidden = true;
        break;
      }

      case 'new-problem': {
        e.preventDefault();
        var cur = currentPid(), idx = 0;
        D.problems.forEach(function (p, i) { if (p.id === cur) idx = i; });
        var next = D.problems[(idx + 1) % D.problems.length];
        TZ.go('#/solve/' + next.id);
        break;
      }

      case 'theme': TZ.toggleTheme(); break;
      case 'drawer-open': TZ.openDrawer(); break;
      case 'drawer-close': TZ.closeDrawer(); break;
      case 'size': TZ.setSize(el.getAttribute('data-size')); break;
      case 'contrast': TZ.toggleContrast(); break;
      case 'focus': TZ.toggleFocus(); break;

      case 'focus-prev':
      case 'focus-next': {
        var n = parseInt(el.getAttribute('data-n'), 10) || 1;
        S.focusIdx = ((S.focusIdx || 0) + (act === 'focus-next' ? 1 : -1) + n) % n;
        TZ.render();
        break;
      }

      case 'speak': speak(); break;

      case 'lang-ar':
        TZ.toast('المحتوى عربي في النسخة دي');
        break;
      case 'lang-en':
        TZ.toast('النسخة الإنجليزية مش جاهزة في البيلد ده — المحتوى عربي بس');
        break;

      case 'fill-example': {
        var which = el.getAttribute('data-which') || 'work';
        var p0 = TZ.problem(pid), st0 = TZ.ps(pid);
        var example = which === 'retry' ? p0.retry.wrong_working.join('\n') : p0.wrong_working.join('\n');
        if (which === 'retry') st0.retryWorking = example; else st0.working = example;
        var id0 = which === 'retry' ? 'retry-work' : 'work';
        var ta0 = document.getElementById(id0);
        if (ta0) { ta0.value = example; ta0.focus(); }
        var c0 = document.getElementById(id0 + '-count');
        if (c0) c0.textContent = TZ.linesOf(example).length;
        TZ.save();
        TZ.toast('مثال اتلزق — عدّله لو حابب، أو ابعت على طول');
        break;
      }

      case 'clear-work': {
        var which1 = el.getAttribute('data-which') || 'work';
        var st1 = TZ.ps(pid);
        if (which1 === 'retry') st1.retryWorking = ''; else st1.working = '';
        var id1 = which1 === 'retry' ? 'retry-work' : 'work';
        var ta1 = document.getElementById(id1);
        if (ta1) { ta1.value = ''; ta1.focus(); }
        var c1 = document.getElementById(id1 + '-count');
        if (c1) c1.textContent = '0';
        TZ.save();
        break;
      }

      case 'submit-work': {
        var p = TZ.problem(pid), st = TZ.ps(pid);
        var v = validate(st.working);
        if (!v.ok) { showError('work', v.msg); break; }
        var ownMatch = v.lines.some(function (l) { return TZ.key(l) === TZ.key(p.evidence.line_text); });
        st.submitted = true;
        st.mode = ownMatch ? 'own' : 'recorded';
        st.level = st.level || 'simple';
        record(pid, p.mistake_type_id, st.mode);
        TZ.go('#/diagnosis/' + pid);
        break;
      }

      case 'submit-retry': {
        var p2 = TZ.problem(pid), st2 = TZ.ps(pid);
        var v2 = validate(st2.retryWorking);
        if (!v2.ok) { showError('retry-work', v2.msg); break; }
        st2.retryTries = (st2.retryTries || 0) + 1;
        st2.retrySame = v2.lines.some(function (l) { return TZ.key(l) === TZ.key(p2.retry.evidence.line_text); });
        st2.retryDone = true;
        record(pid, p2.mistake_type_id, st2.mode || 'own');
        setRetry(pid, st2.retrySame);
        TZ.render();
        break;
      }

      case 'level': {
        var st3 = TZ.ps(pid);
        st3.level = el.getAttribute('data-level');
        S.focusIdx = 0;
        TZ.save();
        TZ.render();
        break;
      }

      case 'not-clear': {
        var st4 = TZ.ps(pid);
        if (st4.level !== 'full') {
          st4.level = 'full';
          S.focusIdx = 0;
          TZ.save();
          TZ.toast('بنعرض أكتر مستوى تفصيل — ومفيش إجابة نهائية فيه');
          TZ.render();
        } else {
          TZ.toast('ده أكتر مستوى تفصيل عندنا. جرّب مسألة الإعادة، هي اللي بتثبّت القاعدة');
        }
        break;
      }

      case 'clarify-pick': {
        var st5 = TZ.ps(pid);
        st5.clarify = el.getAttribute('data-type');
        TZ.save();
        TZ.render();
        break;
      }

      case 'clarify-continue': {
        TZ.go('#/explain/' + pid);
        break;
      }

      case 'seed-demo': {
        S.session = TZ.demoSession();
        TZ.save();
        TZ.render();
        TZ.toast('اتملا بجلسة تجريبية من 5 مسائل');
        break;
      }

      case 'export-count': S.exportCount = parseInt(el.getAttribute('data-n'), 10); TZ.save(); TZ.render(); break;
      case 'export-format': S.exportFormat = el.getAttribute('data-f'); TZ.save(); TZ.render(); break;

      case 'export-download': {
        if (!TZ.stats().total) { TZ.toast('لسه مفيش مسائل تتصدّر'); break; }
        if (S.exportFormat === 'html') {
          download('tamyiz-report.html', sheetHTML());
          TZ.toast('الورقة نزلت كملف HTML');
        } else {
          TZ.toast('اختار "حفظ كـ PDF" من نافذة الطباعة');
          setTimeout(function () { window.print(); }, 350);
        }
        break;
      }

      case 'export-copy': copyText(exportText()); break;

      case 'teacher-code': {
        var input = document.getElementById('class-code');
        var code = (input && input.value || '').trim().toUpperCase();
        if (S.teacherJoined) {
          S.teacherJoined = false; TZ.save(); TZ.render();
          TZ.toast('خرجت من الفصل');
          break;
        }
        if (code === D.teacherDemo.class_code) {
          S.teacherJoined = true; TZ.save(); TZ.render();
          TZ.toast('الكود اتقبل — الفصل 3/2');
        } else {
          var box = document.getElementById('code-msg');
          if (box) {
            box.innerHTML = '<div class="err" role="alert" style="margin-bottom:18px">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
              '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>' +
              '<span>الكود ده مش موجود. الكود التجريبي في الملاحظة تحت.</span></div>';
          }
          if (input) input.focus();
        }
        break;
      }
      default: break;
    }
  }

  /* ------------------------------------------------------------------ */
  /* typing                                                             */
  /* ------------------------------------------------------------------ */
  function onInput(e) {
    var ta = e.target.closest ? e.target.closest('textarea[data-pid]') : null;
    if (!ta) return;
    var pid = ta.getAttribute('data-pid');
    var which = ta.getAttribute('data-which');
    var st = TZ.ps(pid);
    if (which === 'retry') st.retryWorking = ta.value; else st.working = ta.value;
    var c = document.getElementById(ta.id + '-count');
    if (c) c.textContent = TZ.linesOf(ta.value).length;
    var err = document.getElementById(ta.id + '-error');
    if (err) err.hidden = true;
    TZ.save();
  }

  /* ------------------------------------------------------------------ */
  /* landing: the published mistake list comes from the data file       */
  /* ------------------------------------------------------------------ */
  /* One short real example per published mistake type, taken from the sample
     problems: P1 (sign), P3 (order of operations), P4 (units). */
  var TYPE_EXAMPLE = {
    'sign': '3 × (−4) = +12 بدل −12',
    'order-of-operations': '8 ÷ 2 × 4 → 8 ÷ 8',
    'misread-question': 'حسبت الزمن بدل المسافة',
    'unit': '72 × 30 دقيقة من غير تحويل'
  };

  function fillLanding() {
    var box = document.getElementById('type-rows');
    if (box) {
      box.innerHTML = D.taxonomy.map(function (t) {
        return '<div class="type-row">' +
          '<div class="name">' + esc(t.label) + '</div>' +
          '<div class="ex">' + TZ.mathSpans(TYPE_EXAMPLE[t.id] || t.definition) + '</div>' +
        '</div>';
      }).join('');
    }

    /* The diagnosis card next to the hero is built from the first problem in
       the data file, so the picture can never disagree with the product. */
    var pv = document.getElementById('preview-card');
    var p = TZ.problem('P1');
    if (pv && p) {
      var ev = p.evidence;
      pv.innerHTML = '<div class="pv-label">شغلك · ' + p.lines.length + ' أسطر</div>' +
        p.lines.map(function (l) {
          var isErr = l.n === ev.line;
          var body = isErr ? TZ.markHTML(l.text, ev.span_start, ev.span_end) : esc(l.text);
          return '<div class="pv-step' + (isErr ? '' : ' plain') + ' math">' + body + '</div>';
        }).join('') +
        '<div><span class="pv-tag">' + esc(p.mistake_type) + '</span></div>' +
        '<div class="pv-quote">' + TZ.mathSpans(ev.note) + '</div>';
    }
  }

  /* Which sample problem is this text about? Matched on the question, or on a
     line of the recorded wrong working. This build has no model behind it, so
     anything else is answered honestly instead of guessed. */
  function matchProblem(text) {
    var k = TZ.key(text);
    var i;
    for (i = 0; i < D.problems.length; i++) {
      if (k.indexOf(TZ.key(D.problems[i].question_key)) >= 0) return D.problems[i];
    }
    var lines = TZ.linesOf(text);
    for (i = 0; i < D.problems.length; i++) {
      for (var n = 0; n < lines.length; n++) {
        if (TZ.key(lines[n]) === TZ.key(D.problems[i].evidence.line_text)) return D.problems[i];
      }
    }
    return null;
  }

  function showLandingError(msg) {
    var box = document.getElementById('landing-error');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="err" role="alert">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M12 8v.01M11.5 11.5h.5v4h.5"/></svg><span>' + esc(msg) + '</span></div>';
    var ta = document.getElementById('landing-work');
    if (ta) ta.focus();
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                               */
  /* ------------------------------------------------------------------ */
  function boot() {
    TZ.load();
    TZ.applySettings();
    fillLanding();
    TZ.paintA11y();
    TZ.render();
    window.addEventListener('hashchange', function () { TZ.render(); });
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && S.drawerOpen) TZ.closeDrawer();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
