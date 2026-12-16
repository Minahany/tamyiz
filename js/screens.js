/* Tamyiz — screens.
   Four screens, each a function that returns the HTML for #main:
     entry      the box: the problem and the steps, one field, one button
     diagnosis  what the engine found, on the student's own lines
     explain    the correction, at one of three reading levels
     file       everything diagnosed so far, and what a teacher would receive
   --------------------------------------------------------------------- */
(function () {
  'use strict';
  var TZ = window.TZ, D = TZ.D, S = TZ.S;
  var esc = TZ.esc;

  var ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var ICON_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var LOGO = '<svg viewBox="0 0 500 430" aria-hidden="true"><path d="M0 0 L55 0 L102 70 L150 0 L500 0 L500 110 L0 110 Z" fill="var(--terra)"/><rect x="180" y="0" width="120" height="430" fill="var(--ink)"/></svg>';

  function labelOf(id) {
    if (id === 'ok') return 'مفيش غلط';
    if (id === 'none' || !id) return 'مش محدد';
    var t = TZ.typeDef(id);
    return t ? t.label : 'مش محدد';
  }

  function glyphOf(id) {
    if (id === 'ok') return '✓';
    if (id === 'none' || !id) return '…';
    var t = TZ.typeDef(id);
    return t ? t.glyph : '…';
  }

  function glyphFor(typeId) {
    var t = TZ.typeDef(typeId);
    return t ? t.glyph : '…';
  }

  /* ---------- shared pieces ---------- */

  function subbar(label, backTo) {
    return '<div class="subbar"><div class="sub-in">' +
      '<button type="button" class="back" data-act="go" data-to="' + backTo + '">' + ICON_BACK + '<span>رجوع</span></button>' +
      '<span class="sub-label">' + esc(label) + '</span>' +
    '</div></div>';
  }

  /* one line of the student's page, with the exact characters marked */
  function markedLine(text, start, end) {
    if (start == null || end == null || start >= end) return TZ.lineHTML(text);
    return esc(text.slice(0, start)) +
      '<mark class="hl">' + esc(text.slice(start, end)) + '</mark>' +
      esc(text.slice(end));
  }

  function workingHTML(dx) {
    var lines = dx.lines || [];
    var fault = (dx.status === 'mistake' && dx.line) ? dx.line : 0;
    var flag = (dx.status === 'unknown' && dx.line) ? dx.line : 0;
    var out = '';
    if (dx.question) {
      out += '<li class="line is-q">' +
        '<span class="ln">—</span>' +
        '<div class="lc" dir="' + (TZ.hasAr(dx.question) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(dx.question) + '</div>' +
      '</li>';
    }
    lines.forEach(function (t, i) {
      var n = i + 1;
      var isFault = n === fault;
      var isFlag = n === flag;
      var body = isFault ? markedLine(t, dx.spanStart, dx.spanEnd) : TZ.lineHTML(t);
      out += '<li class="line' + (isFault ? ' is-fault' : (isFlag ? ' is-flag' : '')) + '">' +
        '<span class="ln">' + n + '</span>' +
        '<div class="lc" dir="' + (TZ.hasAr(t) ? 'rtl' : 'ltr') + '">' + body + '</div>' +
      '</li>';
    });
    var hint = fault
      ? '<span class="hint">السطر اللي فيه الغلط متعلّم</span>'
      : (flag ? '<span class="hint neutral">السطر اللي وقفت عنده متعلّم</span>' : '<span class="hint neutral">مفيش سطر متعلّم</span>');
    return '<section class="sheet">' +
      '<div class="sheet-h"><span>سطورك</span>' + hint + '</div>' +
      '<ol class="lines">' + out + '</ol>' +
    '</section>';
  }

  /* the line the diagnosis is about, big, on its own — the evidence first */
  function spotHTML(dx) {
    var lines = dx.lines || [];
    var n = (dx.status === 'mistake' && dx.line) ? dx.line : ((dx.status === 'unknown' && dx.line) ? dx.line : 0);
    if (!n || !lines[n - 1]) return workingHTML(dx);
    var text = lines[n - 1];
    var body = dx.status === 'mistake' ? markedLine(text, dx.spanStart, dx.spanEnd) : TZ.lineHTML(text);
    var rest = '';
    if (dx.question) {
      rest += '<div class="sr"><span class="sr-n">—</span>' +
        '<span class="sr-c" dir="' + (TZ.hasAr(dx.question) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(dx.question) + '</span></div>';
    }
    lines.forEach(function (t, i) {
      if (i + 1 === n) return;
      rest += '<div class="sr"><span class="sr-n">' + (i + 1) + '</span>' +
        '<span class="sr-c" dir="' + (TZ.hasAr(t) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(t) + '</span></div>';
    });
    return '<section class="spot' + (dx.status === 'mistake' ? ' is-fault' : '') + '">' +
      '<div class="spot-h">' +
        '<span>' + (dx.status === 'mistake' ? 'السطر اللي فيه الغلط' : 'السطر اللي وقفت عنده') + '</span>' +
        '<span class="spot-n">' + n + ' من ' + lines.length + '</span>' +
      '</div>' +
      '<div class="spot-line" dir="' + (TZ.hasAr(text) ? 'rtl' : 'ltr') + '">' + body + '</div>' +
      (rest ? '<div class="spot-rest">' + rest + '</div>' : '') +
    '</section>';
  }

  function typeIdOfLabel(label) {
    for (var i = 0; i < D.taxonomy.length; i++) {
      if (D.taxonomy[i].label === label || D.taxonomy[i].id === label) return D.taxonomy[i].id;
    }
    return null;
  }

  /* ---------- 1. entry ---------- */

  var ROW = 44;                 /* one ruled line, px: the sheet and its numbers share it */
  var MIN_ROWS = 5, MAX_ROWS = 12;

  function rawLines(v) { return String(v || '').split('\n').length; }

  /* the numbers down the margin rail: one per ruled line, the first is the problem */
  function gutterHTML(n, active) {
    var out = '';
    for (var i = 1; i <= n; i++) {
      out += '<div class="gr' + (i - 1 === active ? ' on' : '') + '">' +
        '<span class="n">' + i + '</span>' +
        '<span class="l">' + (i === 1 ? 'المسألة' : 'خطوة') + '</span></div>';
    }
    return out;
  }

  function caretLine(ta) {
    return ta.value.slice(0, ta.selectionStart || 0).split('\n').length - 1;
  }

  /* the sheet grows by a line, the active number turns accent, the caret line is banded */
  function paintGutter() {
    var ta = document.getElementById('work');
    var g = document.getElementById('gutter');
    if (!ta || !g) return;
    var raw = rawLines(ta.value);
    var rows = Math.min(MAX_ROWS, Math.max(MIN_ROWS, raw + 1));
    ta.style.height = (rows * ROW) + 'px';
    var total = Math.max(rows, raw + 1);
    var act = caretLine(ta);
    var inner = document.getElementById('gutter-in');
    if (inner.childElementCount !== total) inner.innerHTML = gutterHTML(total, act);
    else Array.prototype.forEach.call(inner.children, function (el, i) { el.classList.toggle('on', i === act); });
    g.style.height = (rows * ROW + 12) + 'px';
    inner.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
    var band = document.getElementById('band');
    if (band) band.style.transform = 'translateY(' + (act * ROW - ta.scrollTop) + 'px)';
  }

  function exampleChips() {
    return D.examples.map(function (x) {
      return '<button type="button" class="chip" data-act="example" data-ex="' + x.id + '">' +
        '<span class="' + (TZ.hasAr(x.chip) ? '' : 'math') + '">' + esc(x.chip) + '</span>' +
      '</button>';
    }).join('');
  }

  function entry() {
    var types = D.taxonomy.filter(function (t) { return t.id !== 'none'; }).map(function (t) {
      return '<div class="type-row">' +
        '<span class="type-glyph" aria-hidden="true">' + esc(t.glyph) + '</span>' +
        '<div><h3>' + esc(t.label) + '</h3><p>' + esc(t.definition) + '</p></div>' +
      '</div>';
    }).join('');

    var sec = function (id, n, label, body, cls) {
      return '<section class="sec ' + (cls || '') + '" id="' + id + '">' +
        '<div class="rail"><span class="mk">' + n + '</span><span class="mk-l">' + label + '</span></div>' +
        '<div class="sec-body">' + body + '</div></section>';
    };

    return '<div class="wrap">' +
      sec('write', '01', 'اكتب',
        '<h1>غلطك مش «غلط».<br>غلطك نوع.</h1>' +
        '<p class="hero-p">اكتب المسألة وخطواتك زي ما كتبتهم على الورق. تمييز بيقرا سطورك، يسمّي نوع الغلط، ويستشهد بالسطر من شغلك انت.</p>' +
        '<div class="ex"><span class="ex-h">أمثلة</span>' + exampleChips() + '</div>',
        'hero') +
    '</div>' +

    '<div class="sheet-sec"><div class="wrap">' +
      '<div class="field">' +
        '<div class="editor" id="editor">' +
          '<div class="gutter" id="gutter" aria-hidden="true"><div id="gutter-in">' + gutterHTML(MIN_ROWS, 0) + '</div></div>' +
          '<div class="pad">' +
            '<div class="band" id="band" aria-hidden="true"></div>' +
            '<label class="sr-only" for="work">المسألة وخطواتك</label>' +
            '<textarea id="work" dir="auto" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" ' +
              'placeholder="اكتب المسألة في أول سطر&#10;وكل خطوة من حلّك في سطر"></textarea>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="editor-foot"><div class="rail-cell"></div><div class="ef">' +
        '<div id="work-err" class="err" hidden></div>' +
        '<button type="button" class="btn btn-primary btn-lg" data-act="diagnose"><span>شوف نوع الغلط</span>' + ICON_ARROW + '</button>' +
        '<span class="fineprint">عمر تمييز ما بيديك الإجابة النهائية.</span>' +
      '</div></div>' +
    '</div></div>' +

    '<div class="wrap">' +
      sec('how', '02', 'إزاي بيشتغل',
        '<h2>ثلاث خطوات، من غير حسابات</h2>' +
        '<div class="how">' +
          '<div><b>01</b><p>اكتب سطورك</p></div>' +
          '<div><b>02</b><p>يسمّي النوع</p></div>' +
          '<div><b>03</b><p>يشرح التصحيح</p></div>' +
        '</div>') +
      sec('types', '03', 'أنواع الأخطاء',
        '<h2>أنواع الأخطاء الأربعة</h2>' +
        '<p class="lede">دي القائمة اللي تمييز بيعرفها. لو الغلط مش من الأربعة، بيقولك كده، مش بيخمّن.</p>' +
        '<div class="types-list">' + types + '</div>') +
      sec('privacy', '04', 'الخصوصية والشروط',
        '<h2>الخصوصية والشروط</h2>' +
        '<div class="prose">' +
          '<h3>الخصوصية</h3>' +
          '<p>مفيش حسابات ومفيش أسماء. المسألة وخطواتك بيتحلّلوا في المتصفح بتاعك، والملف بيتحفظ على جهازك انت. مفيش حاجة بتتبعت لحد.</p>' +
          '<h3>الشروط</h3>' +
          '<p>تمييز أداة تعليمية. بتسمّي نوع الغلط وبتشرحه، لكنها مش بديل عن مدرّسك، وممكن تغلط. لو التشخيص مش مقنع، اسأل مدرّسك.</p>' +
        '</div>') +
      sec('faq', '05', 'أسئلة شائعة',
        '<h2>أسئلة شائعة</h2>' +
        '<div class="faq">' +
          '<details><summary>هل تمييز بيحل المسألة؟</summary><p>لأ. عمره ما بيعرض الإجابة النهائية. بيقولك نوع الغلط وبيسيبك تكمّل.</p></details>' +
          '<details><summary>لو الغلط مش من الأنواع الأربعة؟</summary><p>بيقولك كده بدل ما يخمّن. القائمة منشورة، وبتتوسّع مع الوقت.</p></details>' +
          '<details><summary>الملف بيتحفظ فين؟</summary><p>على جهازك، جوه المتصفح. لو مسحت بيانات المتصفح الملف بيتمسح.</p></details>' +
          '<details><summary>المدرّس بيشوف إيه؟</summary><p>أنواع الأخطاء وعددها، من غير اسمك ومن غير نص المسائل. وانت اللي بتقرّر تبعته ولا لأ.</p></details>' +
        '</div>') +
    '</div>';
  }

  /* ---------- 2. diagnosis ---------- */

  function pickOf(rec) {
    return rec && (rec.pick === 2 ? 2 : (rec.pick === 1 ? 1 : 0));
  }

  function chosenType(dx, rec) {
    if (!dx || dx.status !== 'mistake') return dx && dx.typeId ? dx.typeId : null;
    var p = pickOf(rec);
    if (p && dx.clarify) {
      var opt = p === 1 ? dx.clarify.option_1 : dx.clarify.option_2;
      var id = opt && typeIdOfLabel(opt.type);
      if (id) return id;
    }
    return dx.typeId;
  }

  function diagnosis(id) {
    var rec = TZ.getRecord(id);
    if (!rec) return entry();
    var dx = TZ.diagnoseRecord(rec);
    if (!dx) return entry();

    var tid = chosenType(dx, rec);
    var t = TZ.typeDef(tid);
    var isMistake = dx.status === 'mistake';
    var isCorrect = dx.status === 'correct';

    var glyph = isCorrect ? '✓' : (isMistake && t ? t.glyph : '…');
    var badgeCls = isCorrect ? 'type-badge ok' : (isMistake ? 'type-badge' : 'type-badge none');
    var title = isCorrect ? 'مفيش غلط'
      : (isMistake && t ? t.label : 'مش قادر أسمّي النوع');
    var sub = isMistake && t ? (dx.subtype || t.short) : '';
    var eyebrow = isCorrect
      ? 'تمييز قرا ' + dx.lines.length + ' ' + (dx.lines.length === 1 ? 'سطر' : 'أسطر') + ' · كله ماشي صح'
      : (isMistake
        ? 'الغلط في السطر ' + dx.line + ' من ' + dx.lines.length
        : 'تمييز قرا ' + dx.lines.length + ' ' + (dx.lines.length === 1 ? 'سطر' : 'أسطر'));

    var note = isMistake
      ? (tid === dx.typeId ? dx.note : (t ? t.definition : ''))
      : dx.reason;

    /* one short sentence a young student reads in one go; the engine's own
       sentence stays underneath as the detail */
    var plain = isMistake
      ? (t && t.plain ? t.plain : '')
      : (isCorrect
        ? 'كل سطر بيتبع اللي قبله، والإجابة مطابقة للمطلوب.'
        : 'السطر ده مش ناتج عن اللي قبله، ومش من الأربعة اللي تمييز بيعرفهم.');

    var out = subbar('التشخيص', '#/') +
      '<div class="wrap narrow">' +
      '<div class="screen">' +
        '<div class="verdict" aria-live="polite">' +
          '<div class="verdict-top">' +
            '<span class="' + badgeCls + '">' + esc(glyph) + '</span>' +
            '<div>' +
              '<div class="eyebrow">' + esc(eyebrow) + '</div>' +
              '<h1 class="verdict-type">' + esc(title) + '</h1>' +
            '</div>' +
          '</div>' +
          (plain ? '<p class="verdict-plain">' + TZ.rich(plain) + '</p>' : '') +
        '</div>' +

        spotHTML(dx) +
        (note ? '<p class="verdict-note">' + TZ.rich(note) + '</p>' : '') +
        clarifyHTML(dx, rec) +
        whyHTML(dx, tid) +

        '<div class="cta-row">' +
          '<button type="button" class="btn btn-primary" data-act="go" data-to="#/explain/' + esc(rec.id) + '">' +
            '<span>' + (isMistake ? 'اشرحلي التصحيح' : (isCorrect ? 'إزاي أتأكد بنفسي؟' : 'شوف التفاصيل')) + '</span>' + ICON_ARROW +
          '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="edit-again">عدّل سطورك</button>' +
          '<button type="button" class="btn btn-ghost" data-act="go" data-to="#/">مسألة تانية</button>' +
        '</div>' +
      '</div></div>';
    return out;
  }

  /* the one short question, only when the engine says two types fit */
  function clarifyHTML(dx, rec) {
    if (!dx.clarify || dx.status !== 'mistake') return '';
    var c = dx.clarify;
    var p = pickOf(rec);
    var opts = [c.option_1, c.option_2].map(function (o, i) {
      if (!o) return '';
      var n = i + 1;
      var on = p === n;
      return '<button type="button" class="opt" data-act="pick" data-pick="' + n + '"' +
        (on ? ' style="border-color:var(--terra);background:var(--terra-tint)"' : '') + '>' +
        '<span class="k">' + n + '</span>' +
        '<span>' + esc(o.text) + '</span>' +
      '</button>';
    }).join('');
    return '<div class="askq">' +
      '<div class="askq-h">سؤال واحد قبل ما أحكم</div>' +
      '<div class="askq-q">' + TZ.rich(c.question) + '</div>' +
      '<div class="opts">' + opts + '</div>' +
      (c.note ? '<div class="askq-note">' + TZ.rich(c.note) + '</div>' : '') +
      (p ? '<div class="askq-done"><button type="button" class="btn btn-quiet btn-sm" data-act="unpick">غيّر إجابتي</button></div>' : '') +
    '</div>';
  }

  function whyHTML(dx, tid) {
    var list = dx.whyNot || [];
    if (!list.length || dx.status !== 'mistake') return '';
    var rows = list.map(function (w) {
      var t = TZ.typeDef(w.typeId);
      return '<div class="why-item"><b>' + esc(t ? t.label : w.typeId) + '؟</b>' + TZ.rich(w.reason || '') + '</div>';
    }).join('');
    return '<details class="why"><summary>ليه مش الأنواع التانية؟</summary>' +
      '<div class="why-body">' + rows + '</div></details>';
  }


  /* ---------- 3. explain ---------- */

  function sentences(text) {
    var parts = String(text || '').match(/[^.!؟]+[.!؟]*/g) || [String(text || '')];
    return parts.map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function paraHTML(text) {
    var list = sentences(text);
    if (list.length < 2) return TZ.rich(text);
    return list.map(function (s, i) {
      return '<span class="s' + (i === 0 ? ' on' : '') + '">' + TZ.rich(s) + ' </span>';
    }).join('');
  }

  function blocksFor(dx, t, level) {
    var blocks = [];
    if (dx.status === 'mistake') {
      if (level === 'simple') {
        var short = t ? t.short : '';
        var where = ' في السطر ' + dx.line;
        var what = dx.span ? ' — الحتة اللي اتغيرت «' + dx.span + '»' : '';
        blocks.push({ h: 'اللي حصل', body: (short + where + what + '.').trim() });
        blocks.push({ h: 'القاعدة', body: t ? t.rule : '', rule: true });
      } else {
        blocks.push({ h: 'اللي حصل', body: dx.note });
        blocks.push({ h: 'القاعدة', body: t ? t.rule : '', rule: true });
        if (level === 'full') {
          blocks.push({ h: 'علشان متتكررش', body: t ? t.avoid : '' });
        }
      }
    } else if (dx.status === 'correct') {
      blocks.push({ h: 'النتيجة', body: dx.reason });
      if (level !== 'simple') {
        blocks.push({ h: 'إزاي تتأكد بنفسك', body: 'عوّض القيمة اللي وقفت عندها في المعادلة الأصلية. لو الطرفين طلعوا متساويين، السطر ده سليم، وكمّل على اللي بعده.', rule: true });
      }
    } else {
      blocks.push({ h: 'ليه مش قادر أسمّي النوع', body: dx.reason });
      if (level !== 'simple') {
        blocks.push({ h: 'اللي جربته', body: 'قارنت كل سطر باللي قبله، وجربت أقلب إشارة حد واحد، وجربت ترتيبات التنفيذ المختلفة، وشوفت الوحدات. مفيش حاجة من دول فسّرت اللي حصل.', rule: true });
      }
    }
    return blocks.filter(function (b) { return b.body; });
  }

  function explain(id) {
    var rec = TZ.getRecord(id);
    if (!rec) return entry();
    var dx = TZ.diagnoseRecord(rec);
    if (!dx) return entry();

    var tid = chosenType(dx, rec);
    var t = TZ.typeDef(tid);
    var isMistake = dx.status === 'mistake';
    var isCorrect = dx.status === 'correct';
    var level = S.level;

    var title = isCorrect ? 'مفيش غلط' : (isMistake && t ? t.label : 'مش قادر أسمّي النوع');
    var subBits = [];
    if (isMistake) subBits.push('السطر ' + dx.line);
    if (isMistake && t) subBits.push(dx.subtype || t.short);
    var glyph = isCorrect ? '✓' : (isMistake && t ? t.glyph : '…');
    var badgeCls = isCorrect ? 'type-badge ok' : (isMistake ? 'type-badge' : 'type-badge none');

    var quote = '';
    if (isMistake && dx.lineText) {
      quote = '<div class="quote">' +
        '<span class="qn">السطر ' + dx.line + '</span>' +
        '<div class="qt" dir="' + (TZ.hasAr(dx.lineText) ? 'rtl' : 'ltr') + '">' +
          markedLine(dx.lineText, dx.spanStart, dx.spanEnd) +
        '</div>' +
      '</div>';
    }

    var levels = D.levels.map(function (l) {
      return '<button type="button" data-act="level" data-level="' + l.id + '" aria-pressed="' +
        (l.id === level ? 'true' : 'false') + '">' + esc(l.label) + '</button>';
    }).join('');

    var blocks = blocksFor(dx, t, level).map(function (b) {
      return '<div class="x-block' + (b.rule ? ' rule' : '') + '">' +
        '<div class="xh">' + esc(b.h) + '</div>' +
        '<p>' + paraHTML(b.body) + '</p>' +
      '</div>';
    }).join('');

    var whyFull = '';
    if (level === 'full' && isMistake && dx.whyNot && dx.whyNot.length) {
      whyFull = whyHTML(dx, tid);
    }

    var a11y = '<div class="a11y">' +
      '<span class="lab">حجم الخط</span>' +
      '<div class="sizes" role="group" aria-label="حجم الخط">' +
        ['1', '2', '3', '4'].map(function (n) {
          return '<button type="button" data-act="size" data-size="' + n + '" aria-pressed="' +
            (S.size === n ? 'true' : 'false') + '">' + ({ '1': 'A', '2': 'A+', '3': 'A++', '4': 'A+++' })[n] + '</button>';
        }).join('') +
      '</div>' +
      '<button type="button" class="btn btn-ghost" data-act="contrast" aria-pressed="' + (S.contrast === 'high') + '">تباين عالي</button>' +
      '<button type="button" class="btn btn-ghost" data-act="focus" aria-pressed="' + (S.focus ? 'true' : 'false') + '">سطر واحد في المرة</button>' +
      '<button type="button" class="btn btn-ghost" data-act="speak">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" style="width:17px;height:17px"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 010 7"/></svg>' +
        '<span>اسمع الشرح</span>' +
      '</button>' +
    '</div>';

    var focusNav = S.focus
      ? '<div class="focus-nav no-print">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="sentence" data-dir="-1">السابق</button>' +
          '<span id="focus-count">1 من ' + sentences(blocksFor(dx, t, level)[0] ? blocksFor(dx, t, level)[0].body : '').length + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="sentence" data-dir="1">التالي</button>' +
        '</div>'
      : '';

    return subbar('الشرح', '#/diagnosis/' + rec.id) +
      '<div class="wrap narrow"><div class="screen' + (S.focus ? ' focus-on' : '') + '" id="explain-screen">' +
        '<div class="verdict-top">' +
          '<span class="' + badgeCls + '">' + esc(glyph) + '</span>' +
          '<div>' +
            '<h1 class="verdict-type" style="font-size:clamp(24px,3.4vw,32px)">' + esc(title) + '</h1>' +
            (subBits.length ? '<div class="verdict-sub">' + esc(subBits.join(' · ')) + '</div>' : '') +
          '</div>' +
        '</div>' +
        quote +
        '<div class="levels-row no-print">' +
          '<span class="lab">مستوى الشرح</span>' +
          '<div class="levels" role="group" aria-label="مستوى الشرح">' + levels + '</div>' +
        '</div>' +
        blocks +
        whyFull +
        focusNav +
        a11y +
        '<div class="cta-row">' +
          '<button type="button" class="btn btn-primary" data-act="edit-again">' +
            '<span>عدّل سطورك واعمل تاني</span>' + ICON_ARROW +
          '</button>' +
          '<button type="button" class="btn btn-ghost" data-act="go" data-to="#/">مسألة تانية</button>' +
          '<button type="button" class="btn btn-quiet" data-act="go" data-to="#/file">ملفي</button>' +
        '</div>' +
      '</div></div>';
  }

  /* ---------- 4. file ---------- */

  function fmtDate(ts) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(new Date(ts));
    } catch (e) { return ''; }
  }

  function tallyOf(recs) {
    var counts = {}, total = 0;
    recs.forEach(function (r) {
      var k = r.typeId || 'none';
      counts[k] = (counts[k] || 0) + 1;
      total++;
    });
    return { counts: counts, total: total };
  }

  function fileScreen() {
    var recs = S.records.slice().reverse();
    var T = tallyOf(S.records);

    if (!recs.length) {
      return subbar('ملفي', '#/') +
        '<div class="wrap narrow"><div class="screen">' +
          '<div class="empty">' +
            '<h2>ملفك فاضي لسه</h2>' +
            '<p>كل مسألة تشخّصها بتتسجل هنا على جهازك. لما يبقى عندك كام مسألة، هتشوف نوع الغلط المتكرر عندك، وتقدر تنزّل ملف توريه لمدرّسك.</p>' +
            '<button type="button" class="btn btn-primary" data-act="go" data-to="#/">' +
              '<span>ابدأ بمسألة</span>' + ICON_ARROW +
            '</button>' +
          '</div>' +
        '</div></div>';
    }

    var order = ['sign', 'order-of-operations', 'misread-question', 'unit', 'none', 'ok'];
    Object.keys(T.counts).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });

    var readRows = order.filter(function (k) { return T.counts[k]; }).map(function (k) {
      return '<li><span class="rl">' + esc(labelOf(k)) + '</span>' +
        '<span class="rn num">' + T.counts[k] + '</span></li>';
    }).join('');

    var topId = order.filter(function (k) { return T.counts[k] && k !== 'ok' && k !== 'none'; })
      .sort(function (a, b) { return T.counts[b] - T.counts[a]; })[0];

    var list = recs.map(function (r) {
      var first = (r.w && r.w[0]) || r.q || '';
      return '<button type="button" class="rec" data-act="go" data-to="#/explain/' + esc(r.id) + '">' +
        '<span class="type-badge' + (r.typeId && r.typeId !== 'ok' ? '' : ' none') + '" style="width:34px;height:34px;font-size:15px;border-radius:10px">' +
          esc(glyphOf(r.typeId)) + '</span>' +
        '<span class="rc">' +
          '<span class="rt">' + esc(labelOf(r.typeId)) + '</span>' +
          '<span class="rm">' + esc(fmtDate(r.t)) + ' · ' + esc(first.length > 42 ? first.slice(0, 42) + '…' : first) + '</span>' +
        '</span>' +
        ICON_CHEV +
      '</button>';
    }).join('');

    return subbar('ملفي', '#/') +
      '<div class="wrap narrow"><div class="screen">' +
        '<div class="file-head">' +
          '<div>' +
            '<h1>ملفك</h1>' +
            '<p class="lede">كل مسألة شخّصتها، محفوظة على جهازك انت. مفيش حسابات ومفيش أسماء.</p>' +
          '</div>' +
        '</div>' +

        '<section class="read">' +
          '<p class="read-line">' +
            'شخّصت <b>' + T.total + '</b> ' + TZ.plural(T.total) + ' على الجهاز ده. ' +
            (topId
              ? 'الغلط اللي بيتكرر عندك <b>' + esc(labelOf(topId)) + '</b>، ' + T.counts[topId] + ' من ' + T.total + '.'
              : 'كلها ماشية صح لحد دلوقتي.') +
          '</p>' +
          '<ul class="read-list">' + readRows + '</ul>' +
        '</section>' +

        '<div class="rec-list">' + list + '</div>' +

        '<div class="doc-wrap">' +
          '<h2>اللي المدرّس هيشوفه</h2>' +
          '<p class="lede">ده نفس الملف اللي هيتنزّل: أنواع الغلط وعددها، من غير اسمك ومن غير نص المسائل.</p>' +
          teacherDoc(T) +
          '<div class="cta-row no-print">' +
            '<button type="button" class="btn btn-primary" data-act="download">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>' +
              '<span>نزّل الملف</span>' +
            '</button>' +
            '<button type="button" class="btn btn-ghost" data-act="print">اطبع أو PDF</button>' +
          '</div>' +
        '</div>' +

        '<div class="cta-row">' +
          '<button type="button" class="btn btn-primary" data-act="go" data-to="#/">' +
            '<span>مسألة جديدة</span>' + ICON_ARROW +
          '</button>' +
          '<button type="button" class="btn btn-quiet" data-act="clear">امسح الملف</button>' +
        '</div>' +
      '</div></div>';
  }

  function teacherDoc(T) {
    var order = ['sign', 'order-of-operations', 'misread-question', 'unit', 'none', 'ok'];
    Object.keys(T.counts).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    var rows = order.filter(function (k) { return T.counts[k]; }).map(function (k) {
      var pct = Math.round((T.counts[k] / T.total) * 100);
      return '<tr><td>' + esc(labelOf(k)) + '</td>' +
        '<td class="n num">' + T.counts[k] + '</td>' +
        '<td class="n num">' + pct + '%</td></tr>';
    }).join('');
    return '<div class="sheet-doc" id="doc">' +
      '<div class="doc-h">' +
        '<div>' +
          '<div class="dh-t">تقرير أخطاء — تمييز</div>' +
          '<div class="dh-s">' + T.total + ' ' + TZ.plural(T.total) + ' · اتعمل في ' + esc(fmtDate(Date.now())) + '</div>' +
        '</div>' +
        '<div class="doc-brand">' + LOGO + '<span>تمييز</span></div>' +
      '</div>' +
      '<table class="doc-table">' +
        '<thead><tr><th>نوع الغلط</th><th class="n">مرات</th><th class="n">النسبة</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '<p class="doc-note">الملف ده فيه أنواع الأخطاء وعددها بس: مفيش اسم، ومفيش نص مسائل. لو حابب تشوف مسألة بعينها، الطالب هو اللي يوريهالك.</p>' +
    '</div>';
  }

  /* the downloaded file: the same document, standalone and printable */
  function exportHTML() {
    var T = tallyOf(S.records);
    var order = ['sign', 'order-of-operations', 'misread-question', 'unit', 'none', 'ok'];
    Object.keys(T.counts).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    var rows = order.filter(function (k) { return T.counts[k]; }).map(function (k) {
      var pct = Math.round((T.counts[k] / T.total) * 100);
      return '<tr><td>' + esc(labelOf(k)) + '</td><td class="n">' + T.counts[k] + '</td><td class="n">' + pct + '%</td></tr>';
    }).join('');
    var css = 'body{font-family:"IBM Plex Sans Arabic",system-ui,sans-serif;background:#FAF7F4;color:#111;margin:0;padding:40px 20px;line-height:1.7}' +
      '.doc{max-width:640px;margin:0 auto;background:#fff;border:1px solid #E7E1DB;border-radius:16px;padding:32px}' +
      'h1{font-size:22px;margin:0 0 4px;font-weight:600}' +
      '.sub{color:#6B6560;font-size:13px;margin:0 0 22px}' +
      'table{width:100%;border-collapse:collapse;font-size:15px}' +
      'th,td{padding:11px 0;border-bottom:1px solid #E7E1DB;text-align:start}' +
      'th{font-size:12px;color:#6B6560;font-weight:600}' +
      '.n{text-align:end;font-variant-numeric:tabular-nums}' +
      '.note{margin-top:20px;font-size:12.5px;color:#6B6560;border-top:1px solid #E7E1DB;padding-top:14px}' +
      '.brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;color:#6B6560;margin-bottom:18px}' +
      '@media print{body{background:#fff;padding:0}.doc{border:0;padding:0}}';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<title>تقرير أخطاء — تمييز</title><style>' + css + '</style></head><body>' +
      '<div class="doc">' +
        '<div class="brand">' + LOGO.replace(/var\(--terra\)/g, '#F2542D').replace(/var\(--ink\)/g, '#111') + '<span>تمييز</span></div>' +
        '<h1>تقرير أخطاء</h1>' +
        '<p class="sub">' + T.total + ' ' + TZ.plural(T.total) + ' · ' + esc(fmtDate(Date.now())) + '</p>' +
        '<table><thead><tr><th>نوع الغلط</th><th class="n">مرات</th><th class="n">النسبة</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="note">الملف ده فيه أنواع الأخطاء وعددها بس: مفيش اسم، ومفيش نص مسائل. لو حابب تشوف مسألة بعينها، الطالب هو اللي يوريهالك.</p>' +
      '</div></body></html>';
  }

  /* ---------- after render ---------- */
  var TITLES = {
    entry: 'تمييز — غلطك نوع، مش «غلط»',
    diagnosis: 'التشخيص — تمييز',
    explain: 'الشرح — تمييز',
    file: 'ملفي — تمييز'
  };

  var focusIdx = 0;

  function afterRender(r) {
    document.title = TITLES[r.screen] || TITLES.entry;
    TZ.syncToggles();
    if (r.screen === 'entry') {
      var ta = document.getElementById('work');
      if (ta && TZ.S.pendingText) {
        ta.value = TZ.S.pendingText;
        TZ.S.pendingText = null;
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
      }
      document.body.toggleAttribute('data-quiet', !(ta && ta.value));
      updateCount();
      if (TZ.S.pendingJump) { var j = document.getElementById(TZ.S.pendingJump); TZ.S.pendingJump = null; if (j) setTimeout(function(){ j.scrollIntoView({block:'start'}); }, 0); }
    } else {
      document.body.removeAttribute('data-quiet');
    }
    if (r.screen === 'explain') {
      focusIdx = 0;
      paintFocus();
    }
  }

  function updateCount() {
    var ta = document.getElementById('work');
    if (!ta) return;
    paintGutter();
  }

  function paintFocus() {
    var all = TZ.$$('#explain-screen .s');
    if (!all.length) return;
    if (focusIdx >= all.length) focusIdx = all.length - 1;
    if (focusIdx < 0) focusIdx = 0;
    all.forEach(function (s, i) { s.classList.toggle('on', i === focusIdx); });
    var c = document.getElementById('focus-count');
    if (c) c.textContent = (focusIdx + 1) + ' من ' + all.length;
  }

  TZ.screens.entry = entry;
  TZ.screens.diagnosis = diagnosis;
  TZ.screens.explain = explain;
  TZ.screens.file = fileScreen;
  TZ.afterRender = afterRender;
  TZ.updateCount = updateCount;
  TZ.paintGutter = paintGutter;
  TZ.paintFocus = paintFocus;
  TZ.focusStep = function (d) { focusIdx += d; paintFocus(); };
  TZ.exportHTML = exportHTML;
  TZ.screens._h = { subbar: subbar, workingHTML: workingHTML, markedLine: markedLine, chosenType: chosenType, ICON_ARROW: ICON_ARROW, ICON_CHEV: ICON_CHEV, LOGO: LOGO, sentences: sentences };
})();
