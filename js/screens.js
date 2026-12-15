/* Tamyiz — screens.
   Each screen is a function that returns the HTML for #app-main, and re-runs
   whenever the hash changes. Nothing here talks to a server: every number comes
   from js/data.js or from what the student typed. */
(function () {
  'use strict';
  var TZ = window.TZ, D = TZ.D, S = TZ.S;
  var esc = TZ.esc, mathSpans = TZ.mathSpans;

  function mount(html) { TZ.$('#app-main').innerHTML = html; }

  /* the question, in LTR maths when it is pure maths, RTL with LTR numbers when
     it is a word problem */
  function questionHTML(p, cls) {
    var isMath = !/[\u0600-\u06FF]/.test(p.question);
    return isMath
      ? '<div class="' + (cls || 'eq') + ' math">' + esc(p.question) + '</div>'
      : '<div class="' + (cls || 'qtext') + '">' + mathSpans(p.question) + '</div>';
  }

  function workingEditor(pid, value, which) {
    var id = which === 'retry' ? 'retry-work' : 'work';
    var rows = TZ.linesOf(value).length;
    return '' +
      '<div>' +
        '<div class="row" style="justify-content:space-between;margin-bottom:10px">' +
          '<label class="label" for="' + id + '">خطواتك</label>' +
          '<div class="small" style="color:var(--ink-45)"><span class="num" id="' + id + '-count">' + rows + '</span> أسطر</div>' +
        '</div>' +
        '<div class="editor">' +
          '<div class="editor-head">' +
            '<span class="small" style="color:var(--ink-70)">اكتب سطر ورا سطر، زي الورقة</span>' +
            '<span class="small" style="color:var(--ink-45)">سطر جديد <span class="lat">↵</span></span>' +
          '</div>' +
          '<textarea id="' + id + '" data-pid="' + pid + '" data-which="' + which + '" spellcheck="false" ' +
            'aria-describedby="' + id + '-hint" placeholder="اكتب أول سطر من حلك هنا">' + esc(value) + '</textarea>' +
          '<div class="hint" id="' + id + '-hint">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>' +
            'مش لازم توصل للإجابة النهائية. لو وقفت في النص، ده كفاية.' +
          '</div>' +
        '</div>' +
        '<div id="' + id + '-error" hidden></div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* 2 · solve                                                          */
  /* ------------------------------------------------------------------ */
  TZ.screens.solve = function (pid) {
    var p = TZ.problem(pid), st = TZ.ps(pid);
    TZ.paintHeader('solve', p);
    document.title = 'تمييز · ' + p.question;

    mount('' +
      '<div class="crumb-row">' +
        '<div>' +
          '<div class="label" style="margin-bottom:10px">الخطوة 2 · الحل</div>' +
          '<h1 class="h1">اقرا المسألة، واكتب خطواتك.</h1>' +
        '</div>' +
        '<div class="row gap-8">' +
          '<span class="chip chip-line">الوقت <span class="num" id="solve-timer" data-pid="' + pid + '">' +
            TZ.fmtTime(st.elapsed) + '</span></span>' +
        '</div>' +
      '</div>' +
      '<div class="app-grid">' +
        '<div class="stack-24">' +
          '<div class="problem">' +
            '<div class="label">المسألة</div>' +
            questionHTML(p) +
            '<div class="small">' + mathSpans(p.unit) + '</div>' +
          '</div>' +
          workingEditor(pid, st.working, 'work') +
          '<div class="row gap-12" style="flex-wrap:wrap">' +
            '<button class="btn btn-primary btn-lg" data-act="submit-work" data-pid="' + pid + '">شوف التشخيص</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="fill-example" data-pid="' + pid + '" ' +
              'title="بيلزق مثال الحل الغلط المسجل، للتجربة السريعة">املا بمثال للتجربة</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="clear-work" data-pid="' + pid + '">امسح</button>' +
            '<div class="grow"></div>' +
            '<span class="small" style="color:var(--ink-45)">مفيش إجابة هتظهرلك من عندنا</span>' +
          '</div>' +
        '</div>' +
        '<aside class="stack-16">' +
          '<div class="panel">' +
            '<div class="panel-head"><span class="label">قبل ما تبعت</span></div>' +
            '<div class="panel-body">' +
              '<div class="tip"><span class="n">01</span><span>اكتب كل خطوة عملتها، حتى لو حسّيتها بديهية.</span></div>' +
              '<div class="tip"><span class="n">02</span><span>سيب الأرقام زي ما كتبتها، مش لازم تصلحها.</span></div>' +
              '<div class="tip" style="padding-bottom:0"><span class="n">03</span><span>لو مش متأكد من سطر، اكتبه وبعدين علّم عليه.</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="panel" style="background:var(--wash)">' +
            '<div class="panel-body">' +
              '<div class="row gap-8" style="margin-bottom:8px">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
                  'style="color:var(--accent)" aria-hidden="true"><path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7l7-4z"/></svg>' +
                '<span style="font-size:14px;font-weight:600">بيتبعت إيه؟</span>' +
              '</div>' +
              '<p class="small" style="font-size:13px">المسألة وخطواتك بس. مفيش اسم، ومفيش حساب، ومفيش مدرسة.</p>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>');

    TZ.startTimer();
    var ta = TZ.$('#work');
    ta.addEventListener('input', function () {
      var st2 = TZ.ps(pid);
      st2.working = ta.value;
      TZ.$('#work-count').textContent = TZ.linesOf(ta.value).length;
      var e = TZ.$('#work-error'); if (e) e.hidden = true;
      TZ.save();
    });
  };

  /* ------------------------------------------------------------------ */
  /* 3 · diagnosis                                                      */
  /* ------------------------------------------------------------------ */
  TZ.screens.diagnosis = function (pid) {
    var p = TZ.problem(pid), st = TZ.ps(pid);
    TZ.paintHeader('diagnosis', p);
    document.title = 'تمييز · ' + p.mistake_type;

    /* Which lines to show, and where the highlighted span sits. In "own" mode
       the lines are the student's own; the recorded line is only used when the
       student's working did not contain it, and the card says so. */
    var own = st.mode === 'own';
    var ev = p.evidence;
    var rows = [], span = null;

    if (own) {
      var mine = TZ.linesOf(st.working);
      mine.forEach(function (line) {
        var isErr = TZ.key(line) === TZ.key(ev.line_text);
        rows.push({ text: line, flag: isErr });
        if (isErr) span = TZ.findSpan(line, ev.span);
      });
    } else {
      p.lines.forEach(function (l) {
        var isErr = l.n === ev.line;
        rows.push({ text: l.text, flag: isErr });
      });
    }
    if (!span) span = [ev.span_start, ev.span_end];

    var linesHTML = rows.map(function (r, i) {
      var body = (r.flag && span) ? TZ.markHTML(r.text, span[0], span[1]) : esc(r.text);
      return '<div class="sline' + (r.flag ? ' bad' : '') + '">' +
        '<span class="ln num">' + (i + 1) + '</span>' +
        '<span class="eq math">' + body + '</span></div>';
    }).join('');

    var level = st.level || 'simple';
    var segs = D.levels.map(function (l) {
      return '<button type="button" data-act="level" data-level="' + l.id + '" data-pid="' + pid + '"' +
        (l.id === level ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
        l.label.split(' · ')[0] + '</button>';
    }).join('');

    var whyNot = p.why_not_other_types.map(function (w) {
      return '<div style="font-size:13px;line-height:1.7;color:var(--muted);margin-top:6px">' +
        '<b style="font-weight:500;color:var(--ink)">مش ' + esc(w.type.replace(/^خطأ /, '')) + ':</b> ' +
        mathSpans(w.reason) + '</div>';
    }).join('');

    var conflict = st.clarify && st.clarify !== p.mistake_type;

    var clarifyCard = '';
    if (p.clarify) {
      var c = p.clarify;
      clarifyCard = '<div class="amber-card">' +
        '<div class="k">سؤال واحد قبل ما أحكم</div>' +
        '<div class="q">' + mathSpans(c.question) + '</div>' +
        [['1', c.option_1], ['2', c.option_2]].map(function (o) {
          var sel = st.clarify === o[1].type;
          return '<button type="button" class="answer-btn' + (sel ? ' sel' : '') + '" data-act="clarify-pick" ' +
            'data-pid="' + pid + '" data-type="' + esc(o[1].type) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
            '<span class="key">' + o[0] + '</span><span>' + esc(o[1].text) + '</span></button>';
        }).join('') +
        '<div style="font-size:13px;color:var(--muted);margin-top:6px">' +
          '<a href="#/clarify/' + pid + '" data-go="#/clarify/' + pid + '" style="color:var(--teal);text-decoration:underline;text-underline-offset:3px">افتح السؤال في صفحة كاملة</a>' +
        '</div>' +
      '</div>';
    }

    mount('' +
      '<h1 class="sr-only">تشخيص الغلط</h1>' +
      '<div class="diag">' +
        '<div>' +
          '<div class="label" style="margin-bottom:10px">شغلك</div>' +
          '<div class="steps-card">' +
            linesHTML +
            '<div class="step-foot">' +
              '<span class="chip chip-accent">' + esc(p.mistake_type) + '</span>' +
              '<span class="small" style="color:var(--muted)">سطر <span class="num">' + ev.line + '</span></span>' +
            '</div>' +
            '<div class="step-quote">' +
              '<div style="font-size:15px">«' + mathSpans(ev.quote) + '»</div>' +
              '<div style="margin-top:4px">' + mathSpans(ev.note) + '</div>' +
            '</div>' +
          '</div>' +
          (own ? '' :
            '<div class="notice" style="margin-top:16px">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
              '<circle cx="12" cy="12" r="9"/><path d="M12 8v.01M11.5 11.5h.5v4h.5"/></svg>' +
              '<span>السطور اللي كتبتها مفيهاش الغلط المسجل للمسألة، فالكارت بيعرض السطور المسجلة. ' +
              '<a href="#/solve/' + pid + '" data-go="#/solve/' + pid + '" style="color:var(--teal);text-decoration:underline;text-underline-offset:3px">ارجع لسطوري</a></span>' +
            '</div>') +
        '</div>' +
        '<aside class="diag-rail">' +
          '<div class="rail-card">' +
            '<h2>' + esc(p.mistake_type) + '</h2>' +
            '<div class="blk2"><div class="k">إيه اللي حصل</div>' +
              '<p>الغلط في سطر <span class="num">' + ev.line + '</span>: ' + mathSpans(p.mistake_subtype) + '.</p></div>' +
            '<div class="blk2"><div class="k">ليه</div>' +
              '<p>' + esc((TZ.typeDef(p.mistake_type_id) || {}).definition || '') + '</p></div>' +
            '<div class="blk2"><div class="k">وليه مش التلاتة التانيين</div>' + whyNot + '</div>' +
          '</div>' +
          '<div class="rail-card">' +
            '<div class="seg-text" role="group" aria-label="مستوى الشرح">' + segs + '</div>' +
            '<div class="rail-explain" id="rail-explain">' + mathSpans(p.explain[level].text) + '</div>' +
            '<div style="margin-top:12px;display:flex;gap:14px;flex-wrap:wrap">' +
              '<a href="#/explain/' + pid + '" data-go="#/explain/' + pid + '" style="font-size:14px;color:var(--teal);text-decoration:underline;text-underline-offset:3px">الشرح كامل + أدوات الوصول</a>' +
            '</div>' +
            (conflict ?
              '<div style="margin-top:12px;font-size:13px;line-height:1.7;color:var(--muted)">' +
                'إجابتك في السؤال كانت أقرب لـ<b>' + esc(st.clarify) + '</b>، والشرح فوق مبني على النوع المسجل للمسألة.</div>' : '') +
          '</div>' +
          clarifyCard +
          '<div class="rail-actions">' +
            '<button class="btn btn-primary" data-go="#/retry/' + pid + '">جرّب مسألة شبهها</button>' +
            '<button class="btn btn-ghost" data-go="#/solve/' + pid + '">أعد المحاولة</button>' +
          '</div>' +
        '</aside>' +
      '</div>');
  };

  /* ------------------------------------------------------------------ */
  /* 4 · clarify (only the problem that has a clarify question)         */
  /* ------------------------------------------------------------------ */
  TZ.screens.clarify = function (pid) {
    var p = TZ.problem(pid), st = TZ.ps(pid), c = p.clarify;
    TZ.paintHeader('clarify', p);
    document.title = 'تمييز · سؤال توضيح';
    var picked = st.clarify;

    var opts = [['1', c.option_1], ['2', c.option_2]].map(function (o) {
      var sel = picked === o[1].type;
      return '<button type="button" class="opt' + (sel ? ' sel' : '') + '" data-act="clarify-pick" data-pid="' + pid + '" data-type="' +
        esc(o[1].type) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
        '<span class="key">' + o[0] + '</span>' +
        '<span class="grow"><span class="t">' + esc(o[1].text) + '</span>' +
        '<span class="s">النوع: ' + esc(o[1].type) + '</span></span>' +
        '<svg class="tick" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>' +
      '</button>';
    }).join('');

    var last = p.lines[p.lines.length - 1];
    mount('' +
      '<div class="narrow">' +
        '<div class="label" style="margin-bottom:14px">الخطوة 4 · توضيح · سؤال واحد</div>' +
        '<h1 class="h1" style="margin-bottom:14px">سؤال واحد، وبعدين أقرر.</h1>' +
        '<p class="lede" style="margin-bottom:28px">فيه احتمالين قريبين من بعض. إجابتك بتفرّق بين ' +
          '<b>' + esc(c.option_1.type) + '</b> و<b>' + esc(c.option_2.type) + '</b>، ومش هسألك تاني.</p>' +
        '<div class="ctx">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v12H8l-4 4z"/></svg>' +
          '<div class="small" style="color:var(--ink-70)">في سطرك التاني كتبت <span class="math" style="font-weight:600">' +
            esc(last.text) + '</span>، والمسألة كانت <span class="math" style="font-weight:600">' +
            esc(p.question) + '</span>.</div>' +
        '</div>' +
        '<div style="font-size:22px;font-weight:600;margin-bottom:18px">' + mathSpans(c.question) + '</div>' +
        opts +
        '<div class="row gap-12" style="margin-top:26px;flex-wrap:wrap">' +
          '<button class="btn btn-primary btn-lg" data-act="clarify-continue" data-pid="' + pid + '"' +
            (picked ? '' : ' disabled aria-disabled="true"') + '>كمّل للشرح</button>' +
          '<button class="btn btn-ghost btn-lg" data-go="#/diagnosis/' + pid + '">رجوع للتشخيص</button>' +
          '<span class="small" style="color:var(--ink-45)">سؤال واحد بس، ومش بيتسجل باسمك.</span>' +
        '</div>' +
      '</div>');
  };

  /* ------------------------------------------------------------------ */
  /* 5 · explain                                                        */
  /* ------------------------------------------------------------------ */
  S.focusIdx = S.focusIdx || 0;   /* which sentence the single-line mode shows */

  /* Split Arabic prose into sentences, so "single line at a time" can show one. */
  function sentences(text) {
    var out = [], buf = '';
    for (var i = 0; i < text.length; i++) {
      buf += text[i];
      var end = '.؟!…'.indexOf(text[i]) >= 0;
      if (end && (i + 1 >= text.length || /\s/.test(text[i + 1]))) { out.push(buf.trim()); buf = ''; }
    }
    if (buf.trim()) out.push(buf.trim());
    return out.length ? out : [text];
  }

  TZ.screens.explain = function (pid) {
    var p = TZ.problem(pid), st = TZ.ps(pid);
    TZ.paintHeader('explain', p);
    document.title = 'تمييز · الشرح';
    var level = st.level || 'simple';
    var body = p.explain[level];

    var segs = D.levels.map(function (l) {
      return '<button type="button" data-act="level" data-level="' + l.id + '" data-pid="' + pid + '"' +
        (l.id === level ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' +
        l.label.split(' · ')[0] + '</button>';
    }).join('');

    var prose;
    if (S.focusMode) {
      var parts = sentences(body.text);
      if (S.focusIdx > parts.length - 1) S.focusIdx = 0;
      prose = '<div class="focus-box">' +
        '<div class="one" id="focus-one">' + mathSpans(parts[S.focusIdx]) + '</div>' +
        '<div class="focus-bar">' +
          '<button class="btn btn-ghost btn-sm" data-act="focus-prev" data-n="' + parts.length + '">السابق</button>' +
          '<span class="count">' + (S.focusIdx + 1) + ' من ' + parts.length + '</span>' +
          '<button class="btn btn-ghost btn-sm" data-act="focus-next" data-n="' + parts.length + '">التالي</button>' +
        '</div></div>';
    } else {
      prose = '<div class="prose"><p>' + mathSpans(body.text) + '</p></div>';
    }

    var conflict = st.clarify && st.clarify !== p.mistake_type && st.clarify !== 'ترتيب العمليات';

    mount('' +
      '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:26px;gap:16px;flex-wrap:wrap">' +
        '<div>' +
          '<div class="label" style="margin-bottom:12px">الخطوة 5 · الشرح</div>' +
          '<h1 class="h1">ليه الغلط، وإزاي يتصلح.</h1>' +
        '</div>' +
        '<div class="seg" role="group" aria-label="مستوى الشرح">' + segs + '</div>' +
      '</div>' +
      '<div class="app-grid">' +
        '<div class="reading">' +
          '<div class="row gap-8" style="margin-bottom:6px;flex-wrap:wrap">' +
            '<span class="chip chip-accent">' + esc(p.mistake_type) + '</span>' +
            '<span class="small" style="color:var(--ink-45)">مستوى: ' + esc(body.label) + '</span>' +
          '</div>' +
          '<div class="compare">' +
            '<div class="cmp bad">' +
              '<div class="k">اللي كتبته</div>' +
              '<div class="eq math">' + TZ.markHTML(p.evidence.quote, p.evidence.span_start, p.evidence.span_end) + '</div>' +
            '</div>' +
            '<div class="cmp good">' +
              '<div class="k">إزاي تبقى</div>' +
              '<div class="eq">' + mathSpans(p.fix_line) + '</div>' +
            '</div>' +
          '</div>' +
          prose +
          '<div class="row gap-12" style="margin-top:30px;flex-wrap:wrap">' +
            '<button class="btn btn-primary btn-lg" data-go="#/retry/' + pid + '">فهمت، جرّبني</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="not-clear" data-pid="' + pid + '">لسه مش واضح</button>' +
          '</div>' +
        '</div>' +
        '<aside class="stack-16">' +
          '<div class="panel">' +
            '<div class="panel-head"><span class="label">الوصول</span>' +
              '<span class="small" style="color:var(--ink-45)">بتتسجل على جهازك</span></div>' +
            '<div class="panel-body" style="padding-top:0"><div id="a11y-inline"></div></div>' +
          '</div>' +
          (conflict ?
            '<div class="panel" style="background:var(--wash)"><div class="panel-body">' +
              '<p class="small" style="font-size:13px">إجابتك في سؤال التوضيح كانت أقرب لـ<b>' + esc(st.clarify) +
              '</b>. الشرح اللي فوق مبني على النوع المسجل للمسألة (<b>' + esc(p.mistake_type) +
              '</b>)، لأن النسخة دي بتشتغل على بيانات ثابتة من غير نموذج.</p></div></div>' : '') +
          '<div class="panel" style="background:var(--wash)"><div class="panel-body">' +
            '<p class="small" style="font-size:13px">الشرح مش بيقول الإجابة النهائية. بيفكّلك الخطوة اللي فيها الغلط، وتسيبك تكمل.</p>' +
          '</div></div>' +
        '</aside>' +
      '</div>');

    TZ.paintA11y();
  };

  /* ------------------------------------------------------------------ */
  /* 6 · retry                                                          */
  /* ------------------------------------------------------------------ */
  TZ.screens.retry = function (pid) {
    var p = TZ.problem(pid), st = TZ.ps(pid), r = p.retry;
    TZ.paintHeader('retry', p);
    document.title = 'تمييز · مسألة زيها';

    var resultHTML = '';
    if (st.retryDone) {
      var mine = TZ.linesOf(st.retryWorking);
      var hit = -1, span = null;
      for (var i = 0; i < mine.length; i++) {
        if (TZ.key(mine[i]) === TZ.key(r.evidence.line_text)) { hit = i; span = TZ.findSpan(mine[i], r.evidence.span); }
      }
      if (hit >= 0) {
        resultHTML =
          '<div class="panel" style="border-color:var(--accent)">' +
            '<div class="panel-head"><span class="label">نفس الغلط اتكرر</span>' +
              '<span class="chip chip-accent">' + esc(p.mistake_type) + '</span></div>' +
            '<div class="panel-body">' +
              '<div class="work" style="margin-bottom:14px">' +
                '<div class="wline flag"><span class="ln num">' + (hit + 1) + '</span>' +
                  '<span class="eq math">' + (span ? TZ.markHTML(mine[hit], span[0], span[1]) : esc(mine[hit])) + '</span></div>' +
              '</div>' +
              '<div class="note" style="border-radius:var(--r)"><span class="k">هنا بالظبط</span>' +
                '<span class="small" style="color:var(--ink-70)">' + mathSpans(r.evidence.note) + '</span></div>' +
              '<p class="body" style="margin-top:14px">' + mathSpans(r.recap) + '</p>' +
            '</div>' +
          '</div>';
      } else {
        resultHTML =
          '<div class="panel" style="border-color:var(--good)">' +
            '<div class="panel-head"><span class="label">مفيش نفس الغلط في السطور دي</span>' +
              '<span class="chip chip-good">اتعدّت</span></div>' +
            '<div class="panel-body">' +
              '<p class="body" style="margin-bottom:14px">' + mathSpans(r.recap) + '</p>' +
              '<div class="notice">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>' +
                '<span>إحنا بنقارن السطور بمثال الغلط المسجل لنفس النوع. لو حلك مختلف تمامًا، ' +
                'النسخة اللي فيها نموذج حقيقي هتفحصه سطر بسطر.</span>' +
              '</div>' +
            '</div>' +
          '</div>';
      }
    }

    mount('' +
      '<div class="label" style="margin-bottom:12px">الخطوة 6 · مسألة زيها</div>' +
      '<h1 class="h1" style="margin-bottom:12px">جرّب واحدة بنفس الشكل.</h1>' +
      '<p class="lede" style="max-width:32em;margin-bottom:26px">نفس نوع الغلط اللي وقعت فيه، وأرقام مختلفة. مش هقولك الإجابة.</p>' +
      '<div class="app-grid">' +
        '<div class="stack-24">' +
          '<div class="problem">' +
            '<div class="row" style="justify-content:space-between;gap:12px;flex-wrap:wrap">' +
              '<span class="label">المسألة</span>' +
              '<span class="chip chip-line">نفس النوع · ' + esc(p.mistake_type) + '</span>' +
            '</div>' +
            questionHTML(r) +
            '<div class="small">' + mathSpans(p.unit) + '</div>' +
          '</div>' +
          workingEditor(pid, st.retryWorking, 'retry') +
          '<div class="row gap-12" style="flex-wrap:wrap">' +
            '<button class="btn btn-primary btn-lg" data-act="submit-retry" data-pid="' + pid + '">شوف لو كررت نفس الغلط</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="fill-example" data-pid="' + pid + '" data-which="retry">املا بمثال للتجربة</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="clear-work" data-pid="' + pid + '" data-which="retry">امسح</button>' +
            '<div class="grow"></div>' +
            '<span class="small" style="color:var(--ink-45)">لو وقعت في نفس الغلط تاني، هنقولهالك</span>' +
          '</div>' +
          resultHTML +
          (st.retryDone ?
            '<div class="row gap-12" style="flex-wrap:wrap">' +
              '<button class="btn btn-dark btn-lg" data-go="#/profile">شوف ملف أخطائك</button>' +
              '<button class="btn btn-ghost btn-lg" data-go="#/">مسألة تانية</button>' +
            '</div>' : '') +
        '</div>' +
        '<aside>' +
          '<div class="panel">' +
            '<div class="panel-head"><span class="label">فاكر إيه؟</span></div>' +
            '<div class="panel-body">' +
              '<div class="prev"><span class="chip chip-accent">' + esc(p.mistake_type) + '</span>' +
                '<span class="small" style="color:var(--ink-45)">المسألة السابقة</span></div>' +
              '<p class="small">' + mathSpans(r.recap) + '</p>' +
              '<div class="kv" style="margin-top:14px"><span class="small">الوقت</span>' +
                '<span class="small num">' + TZ.fmtTime(st.elapsed) + '</span></div>' +
              '<div class="kv"><span class="small">محاولات الإعادة</span>' +
                '<span class="small num">' + (st.retryTries || 0) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>');
  };

  /* ------------------------------------------------------------------ */
  /* session maths — every number on the profile and the export sheet    */
  /* comes from this one function, so the screens cannot disagree       */
  /* ------------------------------------------------------------------ */
  function stats() {
    var counts = {};
    D.taxonomy.forEach(function (t) { counts[t.id] = 0; });
    S.session.forEach(function (r) { if (counts[r.typeId] != null) counts[r.typeId]++; });
    var rows = D.taxonomy.map(function (t) { return { id: t.id, label: t.label, count: counts[t.id] }; });
    var sum = rows.reduce(function (a, r) { return a + r.count; }, 0);
    var max = rows.reduce(function (a, r) { return Math.max(a, r.count); }, 0);
    var top = rows.slice().sort(function (a, b) { return b.count - a.count; })[0];
    var retries = S.session.filter(function (r) { return r.retrySame === true; }).length;
    var retriesDone = S.session.filter(function (r) { return r.retrySame === true || r.retrySame === false; }).length;
    var demo = S.session.filter(function (r) { return r.demo; }).length;
    return { rows: rows, sum: sum, total: S.session.length, max: max, top: top,
             retries: retries, retriesDone: retriesDone, demo: demo };
  }
  TZ.stats = stats;

  function demoSession() {
    /* The five recorded problems, in order — the same set the problem file
       describes, so the sample session and the data can never drift apart. */
    return D.problems.map(function (p) {
      return { problemId: p.id, typeId: p.mistake_type_id, at: Date.now(), mode: 'recorded', demo: true, retrySame: null };
    });
  }
  TZ.demoSession = demoSession;

  /* ------------------------------------------------------------------ */
  /* 7 · profile                                                        */
  /* ------------------------------------------------------------------ */
  TZ.screens.profile = function () {
    TZ.paintHeader('profile', null);
    document.title = 'تمييز · ملف أخطائك';
    var s = stats();

    if (!s.total) {
      mount('' +
        '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:24px;gap:16px;flex-wrap:wrap">' +
          '<div><div class="label" style="margin-bottom:12px">ملف الأخطاء</div><h1 class="h1">لسه مفيش مسائل.</h1></div>' +
        '</div>' +
        '<div class="empty">' +
          '<p class="lede" style="margin:0 auto 22px;max-width:28em">ملف الأخطاء بيتجمع من المسائل اللي بتحلها. حل مسألة واحدة وهيبان أول نوع.</p>' +
          '<div class="row gap-12" style="justify-content:center;flex-wrap:wrap">' +
            '<button class="btn btn-primary btn-lg" data-go="#/solve/P1">ابدأ مسألة</button>' +
            '<button class="btn btn-ghost btn-lg" data-act="seed-demo">املا بجلسة تجريبية (5 مسائل)</button>' +
          '</div>' +
        '</div>');
      return;
    }

    var chart = s.rows.map(function (r) {
      var h = s.max ? Math.max(2, Math.round((r.count / s.max) * 100)) : 2;
      var cls = r.count === 0 ? 'blk zero' : (r.id === s.top.id ? 'blk' : 'blk mute');
      return '<div class="col"><span class="v">' + r.count + '</span>' +
        '<div class="' + cls + '" style="height:' + h + '%"></div></div>';
    }).join('');

    var axis = s.rows.map(function (r) { return '<span>' + esc(r.label) + '</span>'; }).join('');

    var bars = s.rows.map(function (r) {
      var w = s.max ? Math.round((r.count / s.max) * 100) : 0;
      return '<div class="bar-row">' +
        '<span class="small">' + esc(r.label) + '</span>' +
        '<div class="bar' + (r.count ? '' : ' mute') + '"><i style="width:' + w + '%"></i></div>' +
        '<span class="small num" style="text-align:end">' + r.count + '</span></div>';
    }).join('');

    var list = S.session.slice().reverse().map(function (r) {
      var p = TZ.problem(r.problemId) || {};
      var retry = r.retrySame === true ? '<span class="chip chip-accent">كرر الغلط</span>' :
        (r.retrySame === false ? '<span class="chip chip-good">اتعدّى</span>' : '<span class="small" style="color:var(--ink-45)">لسه</span>');
      return '<div class="kv"><span class="small">مسألة <span class="num">' + (p.order || '?') + '</span> · ' +
        '<span>' + mathSpans(p.short_label || '') + '</span>' +
        (r.demo ? ' <span class="chip" style="height:20px;font-size:11px">تجريبي</span>' : '') + '</span>' +
        '<span class="row gap-8"><span class="chip chip-line" style="height:24px;font-size:12px">' +
        esc(TZ.typeLabel(r.typeId)) + '</span>' + retry + '</span></div>';
    }).join('');

    mount('' +
      '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:24px;gap:16px;flex-wrap:wrap">' +
        '<div>' +
          '<div class="label" style="margin-bottom:12px">بعد <span class="num">' + s.total + '</span> ' + TZ.plural(s.total) + '</div>' +
          '<h1 class="h1">ملف أخطائك.</h1>' +
        '</div>' +
        '<div class="row gap-8" style="flex-wrap:wrap">' +
          (s.demo ? '<span class="chip" title="فيه مسائل من الجلسة التجريبية">بيانات تجريبية: <span class="num">' + s.demo + '</span></span>' : '') +
          '<button class="btn btn-dark" data-go="#/export">حوّله لحاجة تبعتها للمدرّس</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2" style="margin-bottom:24px">' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">الأكثر تكرارًا</span>' +
            '<span class="small" style="color:var(--ink-45)"><span class="num">' + s.total + '</span> ' + TZ.plural(s.total) + '</span></div>' +
          '<div class="panel-body">' +
            '<div style="font-size:34px;font-weight:600;margin-bottom:8px">' + esc(s.top.label) + '</div>' +
            '<div class="row gap-12" style="margin-bottom:14px;align-items:baseline">' +
              '<span class="bignum num">' + s.top.count + '</span>' +
              '<span class="body">من <span class="num">' + s.sum + '</span> ' + TZ.plural(s.sum) + '</span>' +
            '</div>' +
            '<p class="small" style="max-width:26em">' + (s.top.count >= 2
              ? 'النوع ده هو الأكثر ظهورًا في المسائل اللي حلتها.'
              : 'لسه مسألة واحدة بالنوع ده. محتاج مسائل أكتر قبل ما نقول إنه نمط.') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">توزيع الأنواع</span>' +
            '<span class="small" style="color:var(--ink-45)">مجموع <span class="num">' + s.sum + '</span></span></div>' +
          '<div class="panel-body">' +
            '<div class="chart" role="img" aria-label="عدد المسائل لكل نوع غلط">' + chart + '</div>' +
            '<div class="axis">' + axis + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">العدد لكل نوع</span>' +
            '<span class="small" style="color:var(--ink-45)">بيجمع مع اللي فوق</span></div>' +
          '<div class="panel-body">' + bars +
            '<div class="kv" style="border-top:1px solid var(--line);margin-top:6px">' +
              '<span class="small" style="font-weight:600">المجموع</span>' +
              '<span class="small num" style="font-weight:600">' + s.sum + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">المسائل بالترتيب</span>' +
            '<span class="small" style="color:var(--ink-45)">الأحدث الأول</span></div>' +
          '<div class="panel-body" style="padding-top:6px">' + list +
            '<p class="small" style="font-size:13px;margin-top:14px;color:var(--ink-45)">' +
              (s.retriesDone
                ? 'كررت نفس الغلط في <span class="num">' + s.retries + '</span> من <span class="num">' +
                  s.retriesDone + '</span> محاولات إعادة.'
                : 'لسه مجربتش مسألة إعادة.') + '</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="row gap-8" style="margin-top:24px;color:var(--ink-45)">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7l7-4z"/></svg>' +
        '<span class="small" style="font-size:13px">الملف ده على جهازك. مش بيتبعت لحد إلا لو انت بعتّه.</span>' +
      '</div>');
  };

  /* ------------------------------------------------------------------ */
  /* 8 · export                                                         */
  /* ------------------------------------------------------------------ */
  TZ.screens.export = function () {
    TZ.paintHeader('export', null);
    document.title = 'تمييز · تصدير';
    var s = stats();
    var use = Math.min(S.exportCount, s.total) || 0;
    var slice = S.session.slice(-use);
    var counts = {};
    D.taxonomy.forEach(function (t) { counts[t.id] = 0; });
    slice.forEach(function (r) { if (counts[r.typeId] != null) counts[r.typeId]++; });
    var rows = D.taxonomy.map(function (t) { return { label: t.label, count: counts[t.id] }; });
    var max = rows.reduce(function (a, r) { return Math.max(a, r.count); }, 0);
    var top = rows.slice().sort(function (a, b) { return b.count - a.count; })[0];
    var sum = rows.reduce(function (a, r) { return a + r.count; }, 0);
    var today = new Date();
    var dateTxt = today.getDate() + ' ' + ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][today.getMonth()] + ' ' + today.getFullYear();

    var sheetBars = rows.map(function (r) {
      var w = max ? Math.round((r.count / max) * 100) : 0;
      return '<div class="bar-row"><span class="small">' + esc(r.label) + '</span>' +
        '<div class="bar' + (r.count ? '' : ' mute') + '"><i style="width:' + w + '%"></i></div>' +
        '<span class="small num" style="text-align:end">' + r.count + '</span></div>';
    }).join('');

    var sheet = '' +
      '<div class="sheet" id="sheet">' +
        '<div class="hd">' +
          '<div class="row gap-8">' +
            '<svg style="width:18px;height:auto" viewBox="0 0 500 430" aria-hidden="true">' +
              '<path d="M0 0 L55 0 L102 70 L150 0 L500 0 L500 110 L0 110 Z" fill="var(--accent)"/>' +
              '<rect x="180" y="0" width="120" height="430" fill="var(--ink)"/></svg>' +
            '<span style="font-weight:600;font-size:15px">تمييز</span>' +
          '</div>' +
          '<span class="small" style="color:var(--ink-45)">ملف أخطاء · ' + use + ' مسائل</span>' +
        '</div>' +
        '<div class="label" style="margin-bottom:8px">الأكثر تكرارًا</div>' +
        '<div style="font-size:30px;font-weight:600;margin-bottom:6px">' + esc(top.count ? top.label : 'مفيش') + '</div>' +
        '<div class="small" style="margin-bottom:22px">ظهر في <span class="num">' + top.count +
          '</span> من <span class="num">' + sum + '</span> ' + TZ.plural(sum) + '</div>' +
        sheetBars +
        '<div style="border-top:1px solid var(--line);padding-top:16px;margin-top:14px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
          '<span class="small" style="color:var(--ink-45)">بدون اسم · بدون حساب</span>' +
          '<span class="small" style="color:var(--ink-45)">' + dateTxt + '</span>' +
        '</div>' +
        (slice.some(function (r) { return r.demo; })
          ? '<p class="small" style="font-size:12px;color:var(--ink-45);margin-top:10px">فيه مسائل من الجلسة التجريبية في الورقة دي.</p>' : '') +
      '</div>';

    mount('' +
      '<div class="label" style="margin-bottom:12px">الخطوة 7 · التصدير</div>' +
      '<h1 class="h1" style="margin-bottom:12px">حوّله لحاجة تبعتها.</h1>' +
      '<p class="lede" style="max-width:32em;margin-bottom:34px">ورقة واحدة فيها نوع الغلط الأكثر تكرارًا، وعدد المسائل، والرسمة. من غير اسمك.</p>' +
      (s.total ? '' : '<div class="notice" style="margin-bottom:24px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg><span>لسه مفيش مسائل في الملف. <button class="btn btn-quiet btn-sm" data-go="#/solve/P1" style="margin-inline-start:6px">ابدأ مسألة</button></span></div>') +
      '<div class="exp-grid">' +
        sheet +
        '<aside class="no-print">' +
          '<div class="panel">' +
            '<div class="panel-head"><span class="label">إعدادات التصدير</span></div>' +
            '<div class="panel-body">' +
              '<div class="opt-row">' +
                '<div><div style="font-size:15px;font-weight:600">من غير اسمي</div>' +
                  '<div class="small" style="font-size:13px">ثابت، مش بيتغير</div></div>' +
                '<span class="lock"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 018 0v3"/></svg> مقفول</span>' +
              '</div>' +
              '<div class="opt-row">' +
                '<div><div style="font-size:15px;font-weight:600">عدد المسائل</div>' +
                  '<div class="small" style="font-size:13px">آخر مسائل بس</div></div>' +
                '<div class="chips">' + [3, 5, 10].map(function (n) {
                  return '<button type="button" data-act="export-count" data-n="' + n + '"' +
                    (S.exportCount === n ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + n + '</button>';
                }).join('') + '</div>' +
              '</div>' +
              '<div class="opt-row">' +
                '<div><div style="font-size:15px;font-weight:600">الصيغة</div>' +
                  '<div class="small" style="font-size:13px">PDF من نافذة الطباعة، أو ملف HTML</div></div>' +
                '<div class="chips">' + [['pdf', 'PDF'], ['html', 'HTML']].map(function (f) {
                  return '<button type="button" data-act="export-format" data-f="' + f[0] + '"' +
                    (S.exportFormat === f[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + f[1] + '</button>';
                }).join('') + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="stack-12" style="margin-top:16px">' +
            '<button class="btn btn-primary btn-lg" style="width:100%" data-act="export-download">' +
              (S.exportFormat === 'html' ? 'نزّل الورقة (HTML)' : 'اطبع / احفظ PDF') + '</button>' +
            '<button class="btn btn-ghost" style="width:100%" data-act="export-copy">انسخ الورقة كنص</button>' +
          '</div>' +
          '<p class="small" style="font-size:13px;color:var(--ink-45);margin-top:16px">' +
            'الورقة بتتولد في المتصفح من مسائلك انت. مفيش سيرفر، ومفيش لينك بيتفتح لحد غيرك.</p>' +
        '</aside>' +
      '</div>');
  };

  /* ------------------------------------------------------------------ */
  /* 9 · teacher                                                        */
  /* ------------------------------------------------------------------ */
  TZ.screens.teacher = function () {
    TZ.paintHeader('teacher', null);
    document.title = 'تمييز · صفحة المدرّس';
    var T = D.teacherDemo;
    var rows = T.distribution.map(function (d) {
      return '<div class="bar-row"><span class="small">' + esc(TZ.typeLabel(d[0])) + '</span>' +
        '<div class="bar"><i style="width:' + d[1] + '%"></i></div>' +
        '<span class="small num" style="text-align:end">' + d[1] + '%</span></div>';
    }).join('');

    var table = T.table.map(function (t) {
      var p = TZ.problem(t[0]);
      return '<tr><td>' + mathSpans(p.short_label) + '</td>' +
        '<td><span class="chip chip-line" style="height:24px;font-size:12px">' + esc(p.mistake_type) + '</span></td>' +
        '<td class="num" style="text-align:end">' + t[1] + '</td></tr>';
    }).join('');

    mount('' +
      '<div class="row" style="justify-content:space-between;align-items:flex-end;margin-bottom:26px;gap:16px;flex-wrap:wrap">' +
        '<div>' +
          '<div class="label" style="margin-bottom:12px">الفصل</div>' +
          '<h1 class="h1">أكتر غلطة في الفصل.</h1>' +
        '</div>' +
        '<div class="code" style="width:300px">' +
          '<label class="small" style="color:var(--ink-45)" for="class-code">كود</label>' +
          '<input id="class-code" class="lat" value="' + (S.teacherJoined ? T.class_code : '') + '" placeholder="TZ-0000" maxlength="9" autocomplete="off">' +
          '<button class="btn btn-dark btn-sm" data-act="teacher-code">' + (S.teacherJoined ? 'خروج' : 'دخول') + '</button>' +
        '</div>' +
      '</div>' +
      '<div id="code-msg"></div>' +
      '<div class="notice" style="margin-bottom:24px">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>' +
        '<span>الأرقام دي بيانات صف تجريبية جاهزة للعرض، مش من حساب حقيقي — النسخة دي مفيش فيها سيرفر. ' +
        'الكود التجريبي: <span class="math">' + esc(T.class_code) + '</span></span>' +
      '</div>' +
      '<div class="t-grid" style="margin-bottom:24px">' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">الأكثر تكرارًا هذا الأسبوع</span>' +
            '<span class="small" style="color:var(--ink-45)"><span class="num">' + T.problems_count + '</span> مسألة</span></div>' +
          '<div class="panel-body">' +
            '<div class="big" style="margin-bottom:6px">' + esc(TZ.typeLabel(T.top_type)) + '</div>' +
            '<div class="small" style="margin-bottom:22px"><span class="num">' + T.distribution[0][1] +
              '%</span> من الأخطاء · <span class="num">' + T.students + '</span> طالب</div>' +
            rows +
          '</div>' +
        '</div>' +
        '<div class="panel">' +
          '<div class="panel-head"><span class="label">الخصوصية</span>' +
            '<span class="chip chip-line" style="height:24px;font-size:12px">مفيش أسماء</span></div>' +
          '<div class="panel-body">' +
            '<p class="body" style="font-size:15px;margin-bottom:16px">الشاشة دي بتجمع أنواع الأخطاء بس. مفيش اسم طالب، ولا رقم جلوس، ولا إيميل. الطالب هو اللي بيقرر يشارك ملفه.</p>' +
            '<div class="kv"><span class="small">بيظهر</span><span class="small">نوع الغلط · العدد · المسألة</span></div>' +
            '<div class="kv"><span class="small">مش بيظهر</span><span class="small">اسم · رقم · مدرسة · وقت الحل</span></div>' +
            '<div class="kv"><span class="small">مدة الاحتفاظ</span><span class="small">30 يوم وبعدين يتمسح</span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="panel">' +
        '<div class="panel-head"><span class="label">المسائل اللي وقع فيها الفصل</span>' +
          '<span class="small" style="color:var(--ink-45)">آخر ' + T.table.length + ' مسائل</span></div>' +
        '<div class="panel-body" style="padding-top:6px">' +
          '<table><thead><tr><th style="width:40%">المسألة</th><th>الغلط الأكثر</th>' +
          '<th style="text-align:end">عدد الطلبة</th></tr></thead><tbody>' + table + '</tbody></table>' +
        '</div>' +
      '</div>');
  };

  /* __NEXT__ */
})();
