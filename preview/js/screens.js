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

  /* the published types, in the order data.js lists them */
  function typeIds() { return D.taxonomy.filter(function (t) { return t.id !== 'none'; }).map(function (t) { return t.id; }); }

  function labelOf(id) {
    if (id === 'ok') return 'مفيش غلط';
    if (id === 'incomplete') return 'الحل ناقص';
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

  /* a quiet breadcrumb above a result screen: where you are, one way back */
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

  /* a section on the grid: rail on the right, body beside it */
  function sec(n, label, body, cls, railExtra) {
    return '<section class="sec ' + (cls || '') + '">' +
      '<div class="rail"><span class="mk">' + n + '</span><span class="mk-l">' + label + '</span>' + (railExtra || '') + '</div>' +
      '<div class="sec-body">' + body + '</div></section>';
  }

  /* the diagnosis page: the mistaken line is the hero, the rest of the
     student's page is dimmed and smaller around it */
  function pageHTML(dx) {
    var lines = dx.lines || [];
    var n = ((dx.status === 'mistake' || dx.status === 'unknown') && dx.line) ? dx.line : 0;
    var out = '';
    if (dx.question) {
      out += '<li class="pl q"><span class="pn">—</span><span class="pt" dir="' + (TZ.hasAr(dx.question) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(dx.question) + '</span></li>';
    }
    lines.forEach(function (t, i) {
      var k = i + 1, hot = k === n;
      var body = hot && dx.status === 'mistake' ? markedLine(t, dx.spanStart, dx.spanEnd) : TZ.lineHTML(t);
      out += '<li class="pl' + (hot ? ' hot' : '') + '"><span class="pn">' + k + '</span>' +
        '<span class="pt" dir="' + (TZ.hasAr(t) ? 'rtl' : 'ltr') + '">' + body + '</span></li>';
    });
    return '<ol class="page-lines' + (n ? ' has-hot' : '') + '">' + out + '</ol>';
  }

  function typeIdOfLabel(label) {
    for (var i = 0; i < D.taxonomy.length; i++) {
      if (D.taxonomy[i].label === label || D.taxonomy[i].id === label) return D.taxonomy[i].id;
    }
    return null;
  }

  /* ---------- the return loop: dates and counts ---------- */
  function dayStart(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  var DAY = 24 * 60 * 60 * 1000;

  function dueLabel(ts) {
    var d = Math.round((dayStart(ts) - dayStart(Date.now())) / DAY);
    if (d < 0) return TZ.tf('فاتت {n} {u}', { n: -d, u: TZ.t(-d === 1 ? 'يوم' : 'أيام') });
    if (d === 0) return TZ.t('النهاردة');
    if (d === 1) return TZ.t('بكرة');
    return TZ.tf('بعد {n} أيام', { n: d });
  }

  function attemptNo(rec) {
    var n = 1, r = rec, guard = 0;
    while (r && r.prev && guard++ < 20) { n++; r = TZ.getRecord(r.prev.id); }
    return n;
  }

  function typeName(id) {
    var t = TZ.typeDef(id);
    return t ? t.label : (id === 'ok' ? TZ.t('مفيش غلط') : TZ.t('مش محدد'));
  }

  /* the card at the top of the entry screen: what is waiting to come back */
  function dueBanner() {
    var due = TZ.dueReviews();
    if (!due.length) return '';
    var types = {}, order = [];
    due.forEach(function (d) {
      if (!types[d.item.typeId]) { types[d.item.typeId] = 0; order.push(d.item.typeId); }
      types[d.item.typeId]++;
    });
    var chips = order.map(function (id) {
      return '<span class="due-chip">' + esc(typeName(id)) + ' <b class="num">' + types[id] + '</b></span>';
    }).join('');
    return '<div class="due card">' +
      '<div class="due-l">' +
        '<div class="micro">' + TZ.t('مراجعة') + '</div>' +
        '<div class="due-n"><b class="num">' + due.length + '</b> ' + TZ.plural(due.length) + ' ' + TZ.t('مستنية ترجع لها') + '</div>' +
        '<div class="due-chips">' + chips + '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="go" data-to="#/review">' + TZ.t('افتح المراجعة') + '</button>' +
    '</div>';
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

    var typeCount = D.taxonomy.filter(function (t) { return t.id !== 'none'; }).length;
    return '<div class="wrap">' +
      sec('write', '01', 'اكتب',
        '<h1>غلطك مش «غلط».<br>غلطك نوع.</h1>' +
        '<p class="hero-p">اكتب المسألة وخطواتك زي ما كتبتهم على الورق. تمييز بيقرا سطورك، يسمّي نوع الغلط، ويستشهد بالسطر من شغلك انت.</p>' +
        '<p class="hero-sub">مبني بالعربي الأول: الواجهة والشرح من اليمين للشمال، والأرقام العربية (٠١٢٣) مقروءة، والحروف س و ص متغيرات زي الإنجليزي. وفيه نسخة إنجليزية كاملة.</p>' +
        dueBanner() +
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
        '<a class="textlink" href="#/exam" data-act="go" data-to="#/exam">عندك ورقة امتحان كاملة؟</a>' +
      '</div></div>' +
    '</div></div>' +

    '<div class="wrap">' +
      sec('how', '02', 'إزاي بيشتغل',
        '<h2>أربع خطوات، من غير حسابات</h2>' +
        '<div class="how">' +
          '<div><b>01</b><p>اكتب سطورك</p></div>' +
          '<div><b>02</b><p>يسمّي النوع</p></div>' +
          '<div><b>03</b><p>يشرح التصحيح</p></div>' +
          '<div><b>04</b><p>يرجّع لك المسألة</p></div>' +
        '</div>' +
        '<p class="lede">بعد التصحيح، المسألة بترجع لك في جدول مراجعة: بعد يوم، وبعد 3 أيام، وبعد أسبوع. الجدول ده محفوظ في المتصفح على جهازك، ومفيش حسابات ولا إشعارات برة الصفحة.</p>') +
      sec('types', '03', 'أنواع الأخطاء',
        '<h2>' + TZ.tf('{n} أنواع، وكل واحد ليه كاشف', { n: typeCount }) + '</h2>' +
        '<p class="lede">دي القائمة اللي تمييز بيعرفها، وكل نوع فيها بيتعرّف عليه من السطور نفسها مش من كلمة مفتاحية. لو الغلط مش من القائمة، بيقولك كده، مش بيخمّن.</p>' +
        '<div class="types-list">' + types + '</div>') +
      sec('limits', '04', 'حدود الأداة',
        '<h2>حدود الأداة</h2>' +
        '<p class="lede">الأداة بتقولك اللي بتعرفه واللي مابتعرفهوش. ده الجزء التاني.</p>' +
        '<div class="prose">' +
          '<h3>اللي بيتحقق منه فعليًا</h3>' +
          '<p>كل سطر بيتقارن باللي قبله، والتشخيص بيتحسب من سطورك: إشارة اتقلبت، ترتيب تنفيذ، توزيع ناقص، مربع قوس، جمع كسور، حدود غير متشابهة، تحويل وحدة، إجابة على كمية غير المطلوبة، أو حساب غلط. التعبيرات والمعادلات لحد درجة تانية في متغير واحد أو اتنين.</p>' +
          '<h3>اللي مابيعرفوش</h3>' +
          '<p>معادلات الدرجة التانية كمجموعة حل (بيفك الأقواس، بس مش بيحكم على كل الحلول)، والمسائل الكلامية كتحقق كامل (بيتحقق من الحساب والوحدات، مش من إنك حلّيت المسألة صح)، والجذور وحساب المثلثات والكسور الجبرية المعقدة، والرسم، والخط والإملاء.</p>' +
          '<h3>إيه اللي اتجرب</h3>' +
          '<p>اختبار آلي على المحرّك: مسائل مكتوبة بالعربي والإنجليزي، ومسائل مولّدة بأرقام عشوائية وغلط مزروع فيها. التقرير الكامل في الريبو في مجلد المستندات. ده اختبار للمحرّك، مش دليل إن طلبة استخدموا الموقع: مفيش طالب حقيقي جرّبه في اختبار لحد دلوقتي.</p>' +
        '</div>') +
      sec('privacy', '05', 'الخصوصية والشروط',
        '<h2>الخصوصية والشروط</h2>' +
        '<div class="prose">' +
          '<h3>الخصوصية</h3>' +
          '<p>مفيش حسابات ومفيش أسماء. المسألة وخطواتك بيتحلّلوا في المتصفح بتاعك، والملف بيتحفظ على جهازك انت. مفيش حاجة بتتبعت لحد.</p>' +
          '<h3>الشروط</h3>' +
          '<p>تمييز أداة تعليمية. بتسمّي نوع الغلط وبتشرحه، لكنها مش بديل عن مدرّسك، وممكن تغلط. لو التشخيص مش مقنع، اسأل مدرّسك.</p>' +
        '</div>') +
      sec('faq', '06', 'أسئلة شائعة',
        '<h2>أسئلة شائعة</h2>' +
        '<div class="faq">' +
          '<details><summary>هل تمييز بيحل المسألة؟</summary><p>لأ. عمره ما بيعرض الإجابة النهائية. بيقولك نوع الغلط وبيسيبك تكمّل.</p></details>' +
          '<details><summary>لو الغلط مش من الأنواع المنشورة؟</summary><p>بيقولك كده بدل ما يخمّن. القائمة منشورة، وبتتوسّع مع الوقت.</p></details>' +
          '<details><summary>إيه اللي لسه متجربش؟</summary><p>المحرّك اتجرب آليًا على مسائل مكتوبة ومولّدة، ومفيش طالب حقيقي استخدم الموقع في اختبار لحد دلوقتي. التفاصيل تحت في «حدود الأداة».</p></details>' +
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

  /* where this attempt stands against the one before it, in numbers the
     student can read: the line, the type, the lines that changed */
  function fixBanner(rec, dx) {
    if (!rec || !rec.prev) return '';
    var prevRec = TZ.getRecord(rec.prev.id);
    var prevDx = prevRec ? TZ.diagnoseRecord(prevRec) : null;
    var changed = 0, i;
    if (prevRec) {
      var n = Math.max(rec.w.length, prevRec.w.length);
      for (i = 0; i < n; i++) if ((rec.w[i] || '') !== (prevRec.w[i] || '')) changed++;
    }
    function cell(label, d) {
      if (!d) return '<div class="ba-cell"><span class="micro">' + esc(label) + '</span><b>—</b></div>';
      if (d.status === 'mistake') {
        return '<div class="ba-cell"><span class="micro">' + esc(label) + '</span>' +
          '<b>' + esc(TZ.tf('الغلط في السطر {a}', { a: d.line })) + '</b>' +
          '<span class="ba-t">' + esc(typeName(d.typeId)) + '</span></div>';
      }
      var b = d.status === 'correct' ? TZ.t('مفيش غلط') : (d.status === 'incomplete' ? TZ.t('الحل ناقص') : TZ.t('مش قادر أسمّي النوع'));
      return '<div class="ba-cell"><span class="micro">' + esc(label) + '</span><b>' + esc(b) + '</b>' +
        '<span class="ba-t">' + esc(TZ.tf('{n} سطر', { n: d.lines.length })) + '</span></div>';
    }
    var good = dx.status === 'correct' || (prevDx && dx.status === 'mistake' && dx.line > prevDx.line);
    return '<div class="ba card' + (good ? ' good' : '') + '" role="status">' +
      '<div class="ba-h"><span class="micro">' + TZ.t('محاولة تصليح') + '</span>' +
        '<span class="ba-n">' + TZ.tf('محاولة {n}', { n: attemptNo(rec) }) + '</span></div>' +
      '<div class="ba-grid">' + cell(TZ.t('قبل'), prevDx) + cell(TZ.t('بعد'), dx) + '</div>' +
      '<div class="ba-foot">' + esc(TZ.tf('اتغيّر {n} من {m} سطر', { n: changed, m: Math.max(rec.w.length, prevRec ? prevRec.w.length : rec.w.length) })) + '</div>' +
    '</div>';
  }

  /* after a review attempt: did the mistake come back or not */
  function reviewBanner(rec, dx) {
    if (!rec || !rec.reviewOf) return '';
    var it = TZ.S.reviews[rec.reviewOf];
    var ok = dx.status === 'correct';
    var msg = ok
      ? (it && it.due ? TZ.tf('تمام. المسألة بترجع لك {when}.', { when: dueLabel(it.due) }) : TZ.t('تمام. المسألة دي اتقنت، ومش هترجع تاني.'))
      : TZ.tf('لسه محتاجة شغل. بترجع لك {when}.', { when: it && it.due ? dueLabel(it.due) : TZ.t('بكرة') });
    return '<div class="ba card' + (ok ? ' good' : '') + '" role="status">' +
      '<div class="ba-h"><span class="micro">' + TZ.t('مراجعة') + '</span><span class="ba-n">' + esc(typeName(it ? it.typeId : rec.typeId)) + '</span></div>' +
      '<div class="ba-foot">' + esc(msg) + '</div></div>';
  }

  /* the trust device: the types it did not pick, each with one reason */
  function whyHTML(dx, tid) {
    var list = dx.whyNot || [];
    if (!list.length || dx.status !== 'mistake') return '';
    var rows = list.map(function (w) {
      var t = TZ.typeDef(w.type_id || w.typeId);
      return '<li><span class="why-t">' + esc(t ? t.label : (w.type || '')) + '</span><span class="why-r">' + TZ.rich(w.reason || '') + '</span></li>';
    }).join('');
    return '<details class="why" open><summary><span>ليه مش الأنواع التانية؟</span><span class="micro">' + TZ.tf('{n} أنواع استبعدتها', { n: list.length }) + '</span></summary>' +
      '<ul class="why-list">' + rows + '</ul></details>';
  }

  /* one short question, only when the engine says two types fit */
  function clarifyHTML(dx, rec) {
    if (!dx.clarify || dx.status !== 'mistake') return '';
    var c = dx.clarify;
    var p = pickOf(rec);
    var opts = [c.option_1, c.option_2].map(function (o, i) {
      if (!o) return '';
      var n = i + 1;
      return '<button type="button" class="opt' + (p === n ? ' on' : '') + '" data-act="pick" data-pick="' + n + '">' +
        '<span class="k">' + n + '</span><span>' + esc(o.text) + '</span></button>';
    }).join('');
    return '<div class="askq card">' +
      '<div class="micro">سؤال واحد قبل ما أحكم</div>' +
      '<div class="askq-q">' + TZ.rich(c.question) + '</div>' +
      '<div class="opts">' + opts + '</div>' +
      (c.note ? '<div class="askq-note">' + TZ.rich(c.note) + '</div>' : '') +
      (p ? '<div><button type="button" class="btn btn-quiet btn-sm" data-act="unpick">غيّر إجابتي</button></div>' : '') +
    '</div>';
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
    var isIncomplete = dx.status === 'incomplete';
    var title = isIncomplete ? 'الحل لسه ناقص' : (isCorrect ? 'مفيش غلط' : (isMistake && t ? t.label : 'مش قادر أسمّي النوع'));
    var eyebrow = isIncomplete
      ? TZ.t('وقفت قبل النتيجة')
      : (isCorrect
      ? TZ.tf('قريت {n} {unit} وكلها ماشية صح', { n: dx.lines.length, unit: TZ.t(dx.lines.length === 1 ? 'سطر' : 'أسطر') })
      : (isMistake ? TZ.tf('الغلط في السطر {a} من {b}', { a: dx.line, b: dx.lines.length }) : TZ.tf('وقفت عند السطر {a}', { a: dx.line || '' })));

    var note = isMistake ? (tid === dx.typeId ? dx.note : (t ? t.definition : '')) : dx.reason;
    var plain = isMistake ? (t && t.plain ? t.plain : '') :
      (isCorrect || isIncomplete ? '' : 'السطر ده مش ناتج عن اللي قبله، ومش من الأربعة اللي تمييز بيعرفهم.');

    /* the chip opens "why does this happen": two sentences from the type */
    var chip = isMistake && t
      ? '<details class="typechip"><summary><span class="tg" aria-hidden="true">' + esc(t.glyph) + '</span><span>' + esc(t.label) + '</span><span class="micro">ليه بيحصل؟</span></summary>' +
          '<div class="typechip-body card"><p>' + esc(t.definition) + '</p><p>' + esc(t.rule) + '</p></div></details>'
      : '<span class="typechip static"><span class="tg" aria-hidden="true">' + (isCorrect ? '✓' : '…') + '</span><span>' + esc(title) + '</span></span>';

    var fix = '';
    if (isMistake && dx.lineText) {
      fix = '<div class="fix card">' +
        '<label class="fix-h" for="fix-in">جرّب تصلّح السطر ' + dx.line + ' بنفسك</label>' +
        '<p class="fix-p">عدّل السطر واضغط شغّل. تمييز هيقولك لو اتصلّح، أو النوع اللي بعده.</p>' +
        '<div class="fix-row">' +
          '<input id="fix-in" class="fix-in" dir="ltr" value="' + esc(dx.lineText) + '" spellcheck="false" autocomplete="off" autocapitalize="off">' +
          '<button type="button" class="btn btn-primary" data-act="fixrun" data-line="' + dx.line + '"><span>شغّل تاني</span></button>' +
        '</div></div>';
    }

    var rot = (isMistake && t) ? '<span class="rot">' + esc(t.label) + '</span>' : '';
    var body =
      reviewBanner(rec, dx) +
      fixBanner(rec, dx) +
      '<div class="eyebrow" aria-live="polite">' + esc(eyebrow) + '</div>' +
      pageHTML(dx) +
      '<div class="verdict-row">' + chip + '</div>' +
      (plain ? '<p class="verdict-plain">' + TZ.rich(plain) + '</p>' : '') +
      (note ? '<p class="verdict-note">' + TZ.rich(note) + '</p>' : '') +
      clarifyHTML(dx, rec) +
      whyHTML(dx, tid) +
      fix +
      '<div class="cta-row">' +
        '<button type="button" class="btn btn-primary" data-act="go" data-to="#/explain/' + esc(rec.id) + '">' +
          '<span>' + (isMistake ? 'اشرحلي التصحيح' : (isCorrect ? 'إزاي أتأكد بنفسي؟' : (isIncomplete ? 'إيه الناقص؟' : 'شوف التفاصيل'))) + '</span>' + ICON_ARROW +
        '</button>' +
        '<button type="button" class="btn btn-ghost" data-act="edit-again">عدّل سطورك</button>' +
        (isMistake && t && t.practice ? '<button type="button" class="btn btn-ghost" data-act="go" data-to="#/practice/' + esc(t.id) + '">تمارين على النوع ده</button>' : '') +
        '<button type="button" class="btn btn-quiet" data-act="go" data-to="#/">مسألة تانية</button>' +
      '</div>';

    return subbar('التشخيص', '#/') +
      '<div class="wrap">' + sec('02', 'التشخيص', body, 'dx', rot) + '</div>';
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
        blocks.push({ h: 'اللي حصل', body: dx.span
          ? TZ.tf('{short} في السطر {n} — الحتة اللي اتغيرت «{span}».', { short: short, n: dx.line, span: dx.span })
          : TZ.tf('{short} في السطر {n}.', { short: short, n: dx.line }) });
        blocks.push({ h: 'القاعدة', body: t ? t.rule : '', rule: true });
      } else {
        blocks.push({ h: 'اللي حصل', body: dx.note });
        blocks.push({ h: 'القاعدة', body: t ? t.rule : '', rule: true });
        if (level === 'full') blocks.push({ h: 'علشان متتكررش', body: t ? t.avoid : '' });
      }
    } else if (dx.status === 'correct') {
      blocks.push({ h: 'النتيجة', body: dx.reason });
      if (level !== 'simple') {
        blocks.push({ h: 'إزاي تتأكد بنفسك', body: 'عوّض القيمة اللي وقفت عندها في المعادلة الأصلية. لو الطرفين طلعوا متساويين، السطر ده سليم، وكمّل على اللي بعده.', rule: true });
      }
    } else if (dx.status === 'incomplete') {
      blocks.push({ h: 'اللي ناقص', body: dx.reason });
      if (level !== 'simple') {
        blocks.push({ h: 'إزاي تكمّل', body: TZ.t('كمّل من السطر اللي وقفت عنده. لو السؤال معادلة، آخر خطوة بتخلي المتغير لوحده في طرف، ولو السؤال عملية حسابية، آخر خطوة بتكتب فيها الناتج النهائي.'), rule: true });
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
    var title = dx.status === 'incomplete' ? 'الحل لسه ناقص' : (isCorrect ? 'مفيش غلط' : (isMistake && t ? t.label : 'مش قادر أسمّي النوع'));

    var anchor = '';
    if (isMistake && dx.lineText) {
      anchor = '<div class="anchor"><span class="micro">' + esc(TZ.tf('السطر {a}', { a: dx.line })) + '</span>' +
        '<span class="at" dir="' + (TZ.hasAr(dx.lineText) ? 'rtl' : 'ltr') + '">' + markedLine(dx.lineText, dx.spanStart, dx.spanEnd) + '</span></div>';
    }

    var levelBtns = D.levels.map(function (l) {
      return '<button type="button" data-act="level" data-level="' + l.id + '" aria-pressed="' +
        (l.id === level ? 'true' : 'false') + '">' + esc(l.label) + '</button>';
    }).join('');
    var seg = function (cls) { return '<div class="seg ' + cls + ' no-print" role="group" aria-label="مستوى الشرح">' + levelBtns + '</div>'; };

    var blocks = blocksFor(dx, t, level);
    var steps = blocks.map(function (b, i) {
      return '<li class="step' + (i === 0 ? ' on' : '') + '" data-step="' + i + '"' + (i === 0 ? '' : ' hidden') + '>' +
        '<span class="sn num">' + (i + 1) + '</span>' +
        '<div class="sb">' + anchor + '<div class="xh">' + esc(b.h) + '</div>' +
        '<p class="' + (b.rule ? 'rule' : '') + '">' + paraHTML(b.body) + '</p></div></li>';
    }).join('');

    var whyFull = (level === 'full' && isMistake && dx.whyNot && dx.whyNot.length) ? whyHTML(dx, tid) : '';

    var a11y = '<div class="a11y no-print">' +
      '<span class="micro">حجم الخط</span>' +
      '<div class="sizes" role="group" aria-label="حجم الخط">' +
        ['1', '2', '3', '4'].map(function (n) {
          return '<button type="button" data-act="size" data-size="' + n + '" aria-pressed="' +
            (S.size === n ? 'true' : 'false') + '">' + ({ '1': 'A', '2': 'A+', '3': 'A++', '4': 'A+++' })[n] + '</button>';
        }).join('') +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="contrast" aria-pressed="' + (S.contrast === 'high') + '">تباين عالي</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="focus" aria-pressed="' + (S.focus ? 'true' : 'false') + '">سطر واحد في المرة</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="speak">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 8.5a5 5 0 010 7"/></svg>' +
        '<span>اسمع الشرح</span></button>' +
    '</div>';

    var focusNav = S.focus
      ? '<div class="focus-nav no-print">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="sentence" data-dir="-1">السابق</button>' +
          '<span id="focus-count" class="micro">1 من ' + sentences(blocks[0] ? blocks[0].body : '').length + '</span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="sentence" data-dir="1">التالي</button>' +
        '</div>' : '';

    /* "اسأل عن السطر ده": three set questions, answered from the same local engine */
    var asks = [];
    if (isMistake && t) {
      asks = [
        { q: 'ليه ده غلط؟', a: dx.note || t.definition },
        { q: 'إيه القاعدة؟', a: t.rule },
        { q: 'إزاي أتجنبه؟', a: t.avoid }
      ];
    }
    TZ.asks = asks;
    var askbar = asks.length
      ? '<div class="askbar no-print" id="askbar">' +
          '<div class="askbar-panel" id="ask-panel" hidden>' +
            '<div class="ask-qs">' + asks.map(function (a, i) {
              return '<button type="button" class="chip" data-act="ask" data-q="' + i + '">' + esc(a.q) + '</button>';
            }).join('') + '</div>' +
            '<p class="ask-a" id="ask-a" aria-live="polite"></p>' +
          '</div>' +
          '<button type="button" class="askbar-btn" data-act="ask-open" aria-expanded="false"><span>' + esc(TZ.tf('اسأل عن السطر {a}', { a: dx.line })) + '</span>' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>' +
        '</div>' : '';

    var body =
      '<div class="eyebrow">' + (isMistake ? esc(TZ.tf('السطر {a} · {b}', { a: dx.line, b: TZ.t(dx.subtype || (t ? t.short : '')) })) : esc(TZ.t('تمييز'))) + '</div>' +
      '<h1 class="x-title">' + esc(title) + '</h1>' +
      seg('seg-top') +
      '<ol class="steps">' + steps + '</ol>' +
      (blocks.length > 1 ? '<button type="button" class="btn btn-ghost next-step no-print" data-act="next-step"><span>الخطوة اللي بعدها</span>' + ICON_ARROW + '</button>' : '') +
      whyFull + focusNav + a11y +
      '<div class="cta-row no-print">' +
        '<button type="button" class="btn btn-primary" data-act="edit-again"><span>عدّل سطورك واعمل تاني</span>' + ICON_ARROW + '</button>' +
        '<button type="button" class="btn btn-ghost" data-act="go" data-to="#/">مسألة تانية</button>' +
        '<button type="button" class="btn btn-quiet" data-act="go" data-to="#/file">ملفي</button>' +
      '</div>';

    return subbar('الشرح', '#/diagnosis/' + rec.id) +
      '<div class="wrap" id="explain-screen">' +
        '<div class="' + (S.focus ? 'focus-on' : '') + '">' +
        sec('03', 'الشرح', body, 'ex-sec',
          '<span class="mk-l rail-lab">مستوى الشرح</span>' + seg('seg-rail')) +
        '</div></div>' + askbar;
  }

  /* ---------- 4. file ---------- */

  function fmtDate(ts) {
    try { return new Intl.DateTimeFormat(TZ.isEn && TZ.isEn() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long' }).format(new Date(ts)); }
    catch (e) { return ''; }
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

  function orderOf(T) {
    var order = typeIds().concat(['none', 'ok']);
    Object.keys(T.counts).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    return order;
  }

  /* consecutive local days, ending today, with at least one diagnosis */
  function streakOf(recs) {
    var days = {};
    recs.forEach(function (r) { var d = new Date(r.t); days[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()] = 1; });
    var n = 0, d = new Date();
    for (;;) {
      if (days[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()]) { n++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }

  /* the weak-spot map: every published type, how often it came up on this
     device, how that compares with the week before, and how far the reviews
     have got. Every number comes from records stored here; nothing is
     estimated. */
  function spotMap(recs) {
    var types = D.taxonomy.filter(function (t) { return t.id !== 'none'; });
    var counts = {}, total = 0;
    recs.forEach(function (r) {
      var k = r.typeId || 'none';
      counts[k] = (counts[k] || 0) + 1;
      total++;
    });
    var weekAgo = Date.now() - 7 * DAY, twoWeeks = Date.now() - 14 * DAY;
    var rows = types.map(function (t) {
      var c = counts[t.id] || 0;
      var recent = recs.filter(function (r) { return r.typeId === t.id && r.t >= weekAgo; }).length;
      var before = recs.filter(function (r) { return r.typeId === t.id && r.t >= twoWeeks && r.t < weekAgo; }).length;
      return { t: t, c: c, recent: recent, before: before, share: total ? Math.round((c / total) * 100) : 0 };
    }).filter(function (r) { return r.c > 0; })
      .sort(function (a, b) { return b.c - a.c; });

    if (!rows.length) return '';
    var max = rows[0].c;
    var mastered = {}, waiting = {};
    Object.keys(TZ.S.reviews).forEach(function (id) {
      var it = TZ.S.reviews[id];
      if (it.due) waiting[it.typeId] = (waiting[it.typeId] || 0) + 1;
      else mastered[it.typeId] = (mastered[it.typeId] || 0) + 1;
    });

    var body = rows.map(function (r) {
      var arrow = r.recent > r.before ? '↑' : (r.recent < r.before ? '↓' : '=');
      var trCls = r.recent > r.before ? ' up' : (r.recent < r.before ? ' down' : '');
      return '<div class="map-row">' +
        '<div class="map-l"><span class="tg" aria-hidden="true">' + esc(r.t.glyph) + '</span><span>' + esc(r.t.label) + '</span></div>' +
        '<div class="map-bar"><i style="width:' + Math.max(6, r.share) + '%"></i></div>' +
        '<div class="map-n"><b class="num">' + r.c + '</b><span class="num">' + r.share + '%</span></div>' +
        '<div class="map-tr' + trCls + '" title="' + esc(TZ.t('آخر 7 أيام مقابل الـ7 اللي قبلها')) + '">' + arrow +
          ' <span class="num">' + r.recent + '</span>/<span class="num">' + r.before + '</span></div>' +
        (mastered[r.t.id] || waiting[r.t.id]
          ? '<div class="map-m">' + (mastered[r.t.id] ? '<span class="num">' + mastered[r.t.id] + '</span> ' + TZ.t('اتقن') : '') +
            (waiting[r.t.id] ? '<span class="num">' + waiting[r.t.id] + '</span> ' + TZ.t('في الجدول') : '') + '</div>'
          : '<div class="map-m"></div>') +
      '</div>';
    }).join('');

    var top = rows[0];
    var tie = rows.length > 1 && rows[1].c === top.c;
    var recentAll = recs.filter(function (r) { return r.t >= weekAgo; }).length;
    var beforeAll = recs.filter(function (r) { return r.t >= twoWeeks && r.t < weekAgo; }).length;
    var summary = tie
      ? TZ.tf('مفيش نوع متكرر أكتر من التاني لحد دلوقتي: {names} كلهم {n}. آخر 7 أيام: {a}، والـ7 اللي قبلها: {b}.', {
          names: rows.filter(function (r) { return r.c === top.c; }).map(function (r) { return '<b>' + esc(r.t.label) + '</b>'; }).join('، '),
          n: '<span class="num">' + top.c + '</span>',
          a: '<span class="num">' + recentAll + '</span>', b: '<span class="num">' + beforeAll + '</span>'
        })
      : TZ.tf('أكتر نوع عندك {top}: {n} من {total}. آخر 7 أيام: {a}، والـ7 اللي قبلها: {b}.', {
          top: '<b>' + esc(top.t.label) + '</b>', n: '<span class="num">' + top.c + '</span>',
          total: '<span class="num">' + total + '</span>', a: '<span class="num">' + recentAll + '</span>', b: '<span class="num">' + beforeAll + '</span>'
        });
    return '<p class="read-line">' + summary + '</p>' +
      '<div class="map">' + body + '</div>' +
      '<div class="map-key micro">' + TZ.t('آخر 7 أيام مقابل الـ7 اللي قبلها · النسبة من كل المسائل على الجهاز ده') + '</div>';
  }

  function fileScreen() {
    var recs = S.records.slice().reverse();
    var T = tallyOf(S.records);

    if (!recs.length) {
      return subbar('ملفي', '#/') + '<div class="wrap">' + sec('04', 'ملفك',
        '<h1 class="x-title">ملفك فاضي لسه</h1>' +
        '<p class="lede">كل مسألة تشخّصها بتتسجل هنا على جهازك. بعد كام مسألة هتشوف نوع الغلط المتكرر عندك، وتقدر تنزّل ورقة توريها لمدرّسك.</p>' +
        '<div class="cta-row"><button type="button" class="btn btn-primary" data-act="go" data-to="#/"><span>ابدأ بمسألة</span>' + ICON_ARROW + '</button></div>') + '</div>';
    }

    var four = D.taxonomy.filter(function (t) { return t.id !== 'none'; });
    var topId = four.map(function (t) { return t.id; }).filter(function (k) { return T.counts[k]; })
      .sort(function (a, b) { return T.counts[b] - T.counts[a]; })[0];

    var cells = four.map(function (t) {
      var c = T.counts[t.id] || 0, ticks = '';
      for (var i = 0; i < Math.min(c, 12); i++) ticks += '<i></i>';
      return '<div class="cell' + (t.id === topId ? ' top' : '') + '">' +
        '<div class="cell-h"><span class="tg" aria-hidden="true">' + esc(t.glyph) + '</span><span class="cell-l">' + esc(t.label) + '</span></div>' +
        '<div class="cell-n num">' + c + '</div>' +
        '<div class="ticks" aria-hidden="true">' + ticks + '</div></div>';
    }).join('');

    var last = recs.slice(0, 10).map(function (r) {
      var first = (r.w && r.w[0]) || r.q || '';
      return '<li><button type="button" class="rec" data-act="go" data-to="#/explain/' + esc(r.id) + '">' +
        '<span class="rc"><span class="rm">' + esc(fmtDate(r.t)) + '</span>' +
        '<span class="rt math" dir="ltr">' + esc(first.length > 44 ? first.slice(0, 44) + '…' : first) + '</span></span>' +
        '<span class="tchip">' + esc(labelOf(r.typeId)) + '</span></button></li>';
    }).join('');

    var st = streakOf(S.records);
    var streak = st >= 2 ? '<p class="streak"><span class="dot" aria-hidden="true"></span>' + st + ' أيام ورا بعض بتتمرّن.</p>' : '';

    var s1 = '<h1 class="x-title">ملفك</h1>' +
      '<p class="read-line">' + TZ.tf(T.total === 2 ? 'شخّصت مسألتين على الجهاز ده. الغلط اللي بيتكرر عندك {top}، {a} من {b}.' : 'شخّصت {n} {p} على الجهاز ده. الغلط اللي بيتكرر عندك {top}، {a} من {b}.', {
        n: '<b class="num">' + T.total + '</b>',
        p: TZ.plural(T.total),
        top: '<b>' + esc(labelOf(topId || 'ok')) + '</b>',
        a: '<span class="num">' + (T.counts[topId] || 0) + '</span>',
        b: '<span class="num">' + T.total + '</span>'
      }) + '</p>' +
      spotMap(S.records) + streak +
      reviewLine() +
      '<p class="fineprint">' + TZ.t('كل رقم هنا من المسائل اللي اتشخصت على الجهاز ده بس. مفيش حسابات ومفيش بيانات من أي مكان تاني.') + '</p>';

    var s2 = '<h2>' + (recs.length > 10 ? esc(TZ.tf('آخر {n} مسائل', { n: '10' })) : esc(TZ.t('آخر المسائل'))) + '</h2>' +
      '<ul class="rec-list">' + last + '</ul>';

    var s3 = '<h2>اللي المدرّس هيشوفه</h2>' +
      '<p class="lede">نفس الورقة اللي هتتنزّل: أنواع الغلط وعددها، من غير اسمك ومن غير نص المسائل.</p>' +
      teacherDoc(T) +
      '<div class="cta-row no-print">' +
        '<button type="button" class="btn btn-primary" data-act="download"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg><span>نزّل الورقة</span></button>' +
        '<button type="button" class="btn btn-ghost" data-act="print">اطبع أو PDF</button>' +
        '<button type="button" class="btn btn-quiet" data-act="clear">امسح الملف</button>' +
      '</div>';

    return subbar('ملفي', '#/') + '<div class="wrap">' +
      sec('04', 'ملفك', s1) + sec('05', 'آخر المسائل', s2) + sec('06', 'ورقة المدرّس', s3) + '</div>';
  }

  /* one line about the return schedule, with the next date */
  function reviewLine() {
    var due = TZ.dueReviews();
    var sched = TZ.scheduledReviews();
    var mastered = TZ.masteredCount();
    if (!sched.length && !mastered) return '';
    var next = sched.filter(function (s) { return s.item.due > Date.now(); })[0];
    var bits = [];
    if (due.length) bits.push('<b class="num">' + due.length + '</b> ' + TZ.t('مستنية دلوقتي'));
    if (next) bits.push(TZ.t('أقرب مراجعة') + ' <b>' + esc(dueLabel(next.item.due)) + '</b>');
    if (mastered) bits.push('<b class="num">' + mastered + '</b> ' + TZ.t('اتقنوا'));
    return '<div class="rv-line">' +
      '<span class="micro">' + TZ.t('المراجعة') + '</span>' +
      '<span>' + bits.join(' · ') + '</span>' +
      '<button type="button" class="btn btn-quiet btn-sm" data-act="go" data-to="#/review">' + TZ.t('افتح المراجعة') + '</button>' +
    '</div>';
  }

  function teacherDoc(T) {
    var rows = orderOf(T).filter(function (k) { return T.counts[k] && k !== 'incomplete'; }).map(function (k) {
      var pct = Math.round((T.counts[k] / T.total) * 100);
      return '<tr><td>' + esc(labelOf(k)) + '</td><td class="n num">' + T.counts[k] + '</td><td class="n num">' + pct + '%</td></tr>';
    }).join('');
    return '<div class="paper"><div class="sheet-doc" id="doc">' +
      '<div class="doc-h"><div><div class="dh-t">تقرير أخطاء</div>' +
        '<div class="dh-s micro">' + T.total + ' ' + TZ.plural(T.total) + ' · ' + esc(fmtDate(Date.now())) + '</div></div>' +
        '<div class="doc-brand">' + LOGO + '<span>تمييز</span></div></div>' +
      '<table class="doc-table"><thead><tr><th>نوع الغلط</th><th class="n">مرات</th><th class="n">النسبة</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="doc-note">الورقة دي فيها أنواع الأخطاء وعددها بس: مفيش اسم، ومفيش نص مسائل. لو حابب تشوف مسألة بعينها، الطالب هو اللي يوريهالك.</p>' +
    '</div></div>';
  }


  /* ---------- 5. confirm, practice, exam ---------- */

  /* a hint per line, before any diagnosis: it never names a type or gives an answer,
     it only says whether this line follows from the ones before it */
  function hintFor(c, i) {
    try {
      var dx = window.TZ.Diagnose.diagnose({ problem: c.q, working: c.w.slice(0, i + 1) });
      if (dx.status === 'mistake' && dx.line === i + 1) return 'راجع السطر ده: قارنه بالسطر اللي قبله حتة حتة.';
      if (dx.status === 'mistake' && dx.line < i + 1) return 'فيه سطر قبل ده محتاج مراجعة الأول.';
      if (dx.status === 'unknown') return 'مقدرتش أحكم على السطر ده لوحده. اتأكد منه بإيدك.';
    } catch (e) { /* no hint is better than a wrong one */ }
    return 'السطر ده ماشي مع اللي قبله.';
  }

  /* "فهمت كده، صح؟": how the text was split, shown before any diagnosis */
  function confirmScreen() {
    var c = TZ.S.confirm;
    if (!c) return entry();
    var rows = '<li class="cf q"><span class="cn">المسألة</span><span class="ct" dir="' + (TZ.hasAr(c.q) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(c.q) + '</span></li>' +
      c.w.map(function (t, i) {
        return '<li class="cf"><span class="cn">خطوة ' + (i + 1) + '</span><span class="ct" dir="' + (TZ.hasAr(t) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(t) + '</span>' +
          '<span class="hint-box"><button type="button" class="textlink" data-act="hint" data-h="' + i + '">تلميح</button><span class="hint-t" hidden>' + esc(hintFor(c, i)) + '</span></span></li>';
      }).join('');
    return '<div class="wrap">' + sec('01', 'تأكيد',
      '<div class="eyebrow">قبل ما أشخّص</div><h2>فهمت كده، صح؟</h2>' +
      '<p class="lede">أول سطر المسألة، وكل سطر بعده خطوة من حلّك. لو القسمة غلط، التشخيص هيطلع غلط. وتقدر تطلب تلميح لأي سطر قبل ما تشخّص.</p>' +
      '<ol class="cf-list">' + rows + '</ol>' +
      '<div class="cta-row"><button type="button" class="btn btn-primary" data-act="confirm-ok"><span>صح، شخّص</span>' + ICON_ARROW + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="confirm-edit">لأ، هعدّل</button></div>') + '</div>';
  }

  /* practice: three short problems for one type, built from local templates, no model call */
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  /* a type's templates live in data.js (taxonomy[].practice): vars give each value a [min, max],
     {name} is replaced by it and {=expr} by a computed value */
  function buildPractice(spec) {
    var v = {}, names = [];
    Object.keys(spec.vars || {}).forEach(function (k) { v[k] = rnd(spec.vars[k][0], spec.vars[k][1]); names.push(k); });
    var vals = names.map(function (n) { return v[n]; });
    return (spec.items || []).map(function (it) {
      return it.replace(/\{=([^}]+)\}/g, function (m, e) { return String(Function.apply(null, names.concat('return ' + e)).apply(null, vals)); })
               .replace(/\{(\w+)\}/g, function (m, n) { return v[n]; });
    });
  }

  function practice(typeId) {
    var t = TZ.typeDef(typeId);
    if (!t || !t.practice) return entry();
    var items = buildPractice(t.practice).map(function (p, i) {
      return '<li class="pr"><span class="micro num">0' + (i + 1) + '</span>' +
        '<span class="pr-t math" dir="' + (TZ.hasAr(p) ? 'rtl' : 'ltr') + '">' + esc(p) + '</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-act="practice-go" data-p="' + esc(p) + '"><span>جرّب</span></button></li>';
    }).join('');
    return subbar('تمارين', '#/') + '<div class="wrap">' + sec('05', 'تمارين',
      '<h1 class="x-title">تلات مسائل على نوع غلطك</h1>' +
      '<p class="lede">' + esc(t.avoid) + '</p><ol class="pr-list">' + items + '</ol>' +
      '<div class="cta-row"><button type="button" class="btn btn-quiet" data-act="go" data-to="#/practice/' + esc(typeId) + '" >مسائل تانية</button></div>',
      '', '<span class="rot">' + esc(t.label) + '</span>') + '</div>';
  }

  /* exam paper: many questions at once, the first error per question, one line each */
  function examScreen() {
    var res = TZ.S.exam || null, out = '';
    if (res) {
      out = '<ol class="ex-res">' + res.map(function (r, i) {
        return '<li><a class="ex-row" href="#/diagnosis/' + esc(r.id) + '" data-act="go" data-to="#/diagnosis/' + esc(r.id) + '">' +
          '<span class="micro num">' + (i + 1) + '</span><span class="ex-q math" dir="ltr">' + esc(r.q.length > 40 ? r.q.slice(0, 40) + '…' : r.q) + '</span>' +
          '<span class="ex-v">' + esc(r.verdict) + '</span></a></li>';
      }).join('') + '</ol>';
    }
    return subbar('ورقة امتحان', '#/') + '<div class="wrap">' + sec('06', 'ورقة امتحان',
      '<h1 class="x-title">ورقة امتحان كاملة</h1>' +
      '<p class="lede">الصق حلولك كلها. سيب سطر فاضي بين كل مسألة والتانية. أول سطر في كل مسألة هو السؤال.</p>' +
      '<textarea id="exam-in" class="exam-in" dir="auto" wrap="off" spellcheck="false" rows="10" placeholder="3(x − 4) = 2x − 5&#10;3x + 12 = 2x − 5&#10;3x − 2x = −5 − 12&#10;x = −17&#10;&#10;8 ÷ 2 × (2 + 2)&#10;8 ÷ 2 × 4&#10;8 ÷ 8 = 1">' + esc(TZ.S.examText || '') + '</textarea>' +
      '<div class="cta-row"><button type="button" class="btn btn-primary" data-act="exam-run"><span>شخّص الورقة</span>' + ICON_ARROW + '</button></div>' +
      '<div id="exam-out">' + out + '</div>') + '</div>';
  }

  /* ---------- 6. review ---------- */
  /* What is due now, what is scheduled, and how the 1/3/7 rhythm works. It
     is all in this browser: there are no accounts and no notifications
     outside the page, and the screen says so. */
  function reviewScreen() {
    var due = TZ.dueReviews();
    var sched = TZ.scheduledReviews();
    var mastered = TZ.masteredCount();

    var note = '<p class="fineprint">' + TZ.t('الجدول ده محفوظ في المتصفح على الجهاز ده. مفيش حسابات ومفيش إشعارات برة الصفحة: لو مسحت بيانات المتصفح أو فتحت من جهاز تاني، الجدول مش هيكون موجود.') + '</p>';

    if (!due.length && !sched.length) {
      return subbar(TZ.t('المراجعة'), '#/') + '<div class="wrap">' + sec('07', TZ.t('المراجعة'),
        '<h1 class="x-title">' + TZ.t('مفيش مسائل في الجدول') + '</h1>' +
        '<p class="lede">' + TZ.t('كل مسألة يتسمّى فيها الغلط بتدخل جدول المراجعة: بعد يوم، وبعد 3 أيام، وبعد أسبوع. لسه مفيش مسألة اتشخصت على الجهاز ده.') + '</p>' +
        '<div class="cta-row"><button type="button" class="btn btn-primary" data-act="go" data-to="#/"><span>' + TZ.t('ابدأ بمسألة') + '</span>' + ICON_ARROW + '</button></div>' +
        note) + '</div>';
    }

    var items = due.map(function (d) {
      var rec = TZ.getRecord(d.item.recId);
      var first = rec ? (rec.q || (rec.w && rec.w[0]) || '') : '';
      var t = TZ.typeDef(d.item.typeId);
      return '<li class="rv">' +
        '<div class="rv-top"><span class="tchip">' + esc(t ? t.label : TZ.t('مش محدد')) + '</span>' +
          '<span class="rv-due">' + esc(dueLabel(d.item.due)) + '</span></div>' +
        '<div class="rv-q" dir="' + (TZ.hasAr(first) ? 'rtl' : 'ltr') + '">' + TZ.lineHTML(first) + '</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-act="review-go" data-key="' + esc(d.key) + '"><span>' + TZ.t('حلّها تاني') + '</span></button>' +
      '</li>';
    }).join('');

    var upcoming = sched.filter(function (s) { return s.item.due > Date.now(); }).slice(0, 6).map(function (s) {
      var rec = TZ.getRecord(s.item.recId);
      var first = rec ? (rec.q || (rec.w && rec.w[0]) || '') : '';
      return '<li class="rv-up"><span class="rv-up-d">' + esc(dueLabel(s.item.due)) + '</span>' +
        '<span class="rv-up-q math" dir="' + (TZ.hasAr(first) ? 'rtl' : 'ltr') + '">' + esc(first.length > 40 ? first.slice(0, 40) + '…' : first) + '</span>' +
        '<span class="tchip">' + esc(typeName(s.item.typeId)) + '</span></li>';
    }).join('');

    var rhythm = '<div class="rhythm">' +
      [1, 3, 7].map(function (n) {
        return '<div class="rh"><b class="num">' + n + '</b><span>' + TZ.t(n === 1 ? 'يوم' : 'أيام') + '</span></div>';
      }).join('') + '</div>';

    var body =
      '<h1 class="x-title">' + TZ.t('مسائل مستنية ترجع لها') + '</h1>' +
      '<p class="lede">' + TZ.t('تمييز بيرجّع لك المسألة بعد يوم، وبعد 3 أيام، وبعد أسبوع. لو حليتها صح، المسافة بتزيد؛ لو غلطت تاني، بترجع لبكرة.') + '</p>' +
      rhythm +
      (due.length
        ? '<h2 class="rv-h">' + TZ.tf('مستنية دلوقتي ({n})', { n: due.length }) + '</h2><ol class="rv-list">' + items + '</ol>'
        : '<div class="card rv-clear"><b>' + TZ.t('مفيش حاجة مستنية دلوقتي.') + '</b> ' + TZ.t('أقرب مسألة هترجع لك ') + esc(sched.length ? dueLabel(sched[0].item.due) : '—') + '.</div>') +
      (upcoming ? '<h2 class="rv-h">' + TZ.t('بعد كده') + '</h2><ul class="rv-ups">' + upcoming + '</ul>' : '') +
      '<div class="rv-stats">' +
        '<div><b class="num">' + sched.length + '</b><span>' + TZ.t('في الجدول') + '</span></div>' +
        '<div><b class="num">' + mastered + '</b><span>' + TZ.t('اتقنوا') + '</span></div>' +
      '</div>' +
      note;

    return subbar(TZ.t('المراجعة'), '#/') + '<div class="wrap">' + sec('07', TZ.t('المراجعة'), body) + '</div>';
  }

  /* the downloaded file: the same document, standalone and printable */
  function exportHTML() {
    var T = tallyOf(S.records);
    var order = typeIds().concat(['none', 'ok']);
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
    file: 'ملفي — تمييز',
    confirm: 'تأكيد — تمييز',
    practice: 'تمارين — تمييز',
    exam: 'ورقة امتحان — تمييز',
    review: 'المراجعة — تمييز'
  };

  var focusIdx = 0;

  function afterRender(r) {
    document.title = (window.TZ.t ? window.TZ.t(TITLES[r.screen] || TITLES.entry) : (TITLES[r.screen] || TITLES.entry));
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
  TZ.screens.confirm = confirmScreen;
  TZ.screens.practice = practice;
  TZ.screens.exam = examScreen;
  TZ.screens.review = reviewScreen;
  TZ.afterRender = afterRender;
  TZ.updateCount = updateCount;
  TZ.paintGutter = paintGutter;
  TZ.paintFocus = paintFocus;
  TZ.focusStep = function (d) { focusIdx += d; paintFocus(); };
  TZ.exportHTML = exportHTML;
  TZ.screens._h = { subbar: subbar, markedLine: markedLine, chosenType: chosenType, ICON_ARROW: ICON_ARROW, ICON_CHEV: ICON_CHEV, LOGO: LOGO, sentences: sentences };
})();
