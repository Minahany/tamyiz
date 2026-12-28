/* Tamyiz — diagnosis engine.
   ---------------------------------------------------------------------
   This file decides the mistake type by *analysing the working*, not by
   matching the text against a stored answer. The whole pipeline is:

     1. parse      each line into an expression or an equation (real AST)
     2. compare    consecutive lines: does line n+1 follow from line n?
     3. explain    when it does not, try single-fault hypotheses and keep
                   the one that turns the line back into a valid step
     4. name       the type from the hypothesis that explained the break

   The four published types are all defined by a *transformation* of the
   maths, so they are all detectable as a single fault in a step:

     sign                one term's sign changed, nothing else
     order-of-operations the operators were applied in another order
     misread-question    the answer is a different quantity than asked
     unit                a quantity's unit was not converted before use

   Nothing here looks at the stored problem list. `data/problem-set.json`
   is only used for the hand-written explanations of the five samples.

   Plain browser JavaScript. No framework, no build step, no npm.
   Loaded after app.js (it needs TZ.D) and before screens.js/actions.js.
   --------------------------------------------------------------------- */
(function (global) {
  'use strict';

  var TZ = global.TZ;

  /* =================================================================== */
  /* 1. Exact arithmetic                                                 */
  /* =================================================================== */
  /* Every number is a rational {n, d} so 0.1 + 0.2 === 0.3 exactly and a
     comparison never fails because of a floating point tail. Values stay
     small: a student's working has no numbers big enough to overflow. */
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function R(n, d) {
    if (d === undefined) d = 1;
    if (!d) return null;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function rAdd(a, b) { return R(a.n * b.d + b.n * a.d, a.d * b.d); }
  function rSub(a, b) { return R(a.n * b.d - b.n * a.d, a.d * b.d); }
  function rMul(a, b) { return R(a.n * b.n, a.d * b.d); }
  function rDiv(a, b) { if (!b || b.n === 0) return null; return R(a.n * b.d, a.d * b.n); }
  function rNeg(a) { return R(-a.n, a.d); }
  function rEq(a, b) { return !!a && !!b && a.n === b.n && a.d === b.d; }
  function rIsZero(a) { return !!a && a.n === 0; }
  function rNum(a) { return a.n / a.d; }
  var ZERO = R(0), ONE = R(1);

  /* A sentence with numbers inside it is built as a template so the English
     copy can put the numbers where its own word order needs them. Outside the
     browser (node tests) there is no translator and the Arabic comes back. */
  function M(ar, vars) {
    var T = (typeof global !== 'undefined' && global.TZ) || (typeof window !== 'undefined' && window.TZ);
    if (T && T.tf) return T.tf(ar, vars || {});
    /* node (tests): no translator, so fill the placeholders here */
    return String(ar).replace(/\{(\w+)\}/g, function (m, k) {
      return (vars && vars[k] !== undefined) ? String(vars[k]) : m;
    });
  }
  function MW(word) {
    var T = (typeof global !== 'undefined' && global.TZ) || (typeof window !== 'undefined' && window.TZ);
    return (T && T.t) ? T.t(word) : word;
  }

  /* ---- the per-line style: "12 ÷ 6 = 2" as a step of its own ---- */
  /* A student who writes one operation per line writes a true statement
     each time, and the number after "=" is the value of the piece on the
     left. That piece is a piece of the line above, not a new equation to
     hold against the whole problem, so the running expression is rewritten
     step by step instead. */
  function rText(r) {
    if (!r) return '';
    return r.d === 1 ? String(r.n) : (r.n + '/' + r.d);
  }
  function squash(s) { return String(s == null ? '' : s).replace(/\s+/g, ''); }
  function plainStatement(line) {
    if (!line || line.kind !== 'equation') return null;
    if (Object.keys(variablesIn(line.sides[0])).length) return null;
    if (Object.keys(variablesIn(line.sides[1])).length) return null;
    var l = numericValue(line.sides[0]);
    var r = numericValue(line.sides[1]);
    if (l === null || r === null) return null;
    return { lhs: l, rhs: r, true_: rEq(l, r) };
  }

  /* "12", "3.25", "0.5" -> rational. Exact: 3.25 is 13/4, never 3.2499. */
  function rFromDecimal(text) {
    var s = String(text).replace(/,/g, '');
    var dot = s.indexOf('.');
    if (dot < 0) return R(parseInt(s, 10), 1);
    var whole = s.slice(0, dot) || '0';
    var frac = s.slice(dot + 1).replace(/0+$/, '');
    if (!frac) return R(parseInt(whole, 10), 1);
    var den = Math.pow(10, frac.length);
    return R(parseInt(whole, 10) * den + parseInt(frac, 10), den);
  }

  /* =================================================================== */
  /* 2. Text normalisation                                               */
  /* =================================================================== */
  /* One source character in, one character out, always. That keeps every
     character offset in the original string valid, which is what lets the
     engine quote the exact characters it is judging. Arabic-Indic digits,
     the real minus sign, the real multiplication and division signs all
     become their ASCII twin here and nowhere else. */
  var DIGIT_MAP = {};
  '٠١٢٣٤٥٦٧٨٩'.split('').forEach(function (c, i) { DIGIT_MAP[c] = String(i); });
  '۰۱۲۳۴۵۶۷۸۹'.split('').forEach(function (c, i) { DIGIT_MAP[c] = String(i); });
  var CHAR_MAP = {
    '\u2212': '-', '\u2013': '-', '\u2014': '-', '\u2010': '-', '\u2011': '-',
    '\u00d7': '*', '\u2715': '*', '\u00b7': '*', '\u22c5': '*', '\u2219': '*',
    '\u00f7': '/', '\u2215': '/', '\u2044': '/',
    '\u066b': '.', '\u066c': '', '\u00a0': ' ', '\u060c': ' ', '\u061b': ' '
  };
  function normalize(s) {
    var str = String(s == null ? '' : s), out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      if (DIGIT_MAP[c] !== undefined) out += DIGIT_MAP[c];
      else if (CHAR_MAP[c] !== undefined) out += CHAR_MAP[c];
      else out += c;
    }
    return out;
  }
  function spaces(n) { var s = ''; while (n-- > 0) s += ' '; return s; }
  function isDigit(c) { return c >= '0' && c <= '9'; }
  function isLatin(c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); }
  function isArabicLetter(c) {
    var k = c.charCodeAt(0);
    return (k >= 0x0620 && k <= 0x064a) || (k >= 0x066e && k <= 0x06d3) || k === 0x0621;
  }

  /* =================================================================== */
  /* 3. Units                                                            */
  /* =================================================================== */
  /* A unit is only recognised when it sits right after a number, which is
     how a unit is written in a school problem. The unit text is then
     blanked out with spaces before the maths is parsed, so "72 كم/س × 30"
     reaches the parser as "72       * 30" with the offsets untouched. */
  var UNIT_TABLE = [
    /* speed: length per time */
    { re: /^(كم|كيلومتر|km|م|متر|m|meter|metre|meters|metres)\s*(?:\/|per|a|an)\s*(ساعة|ساعات|س|h|hour|hr|hours|ثانية|ث|s|sec|second|seconds)$/i, dim: 'speed', num: 'length', den: 'time' },
    /* a flow: volume per time */
    { re: /^(لتر|litre|liter|litres|liters|l)\s*(?:\/|per|a|an)\s*(دقيقة|د|min|minute|minutes|ساعة|س|h|hour|hours)$/i, dim: 'flow', num: 'volume', den: 'time' },
    /* length */
    { re: /^(كيلومترات|كيلومتر|كم|km|kilometre|kilometres|kilometer|kilometers)$/i, dim: 'length', base: 'm', factor: 1000 },
    { re: /^(سنتيمتر|سم|cm)$/i, dim: 'length', base: 'm', factor: 0.01 },
    { re: /^(مليمتر|ملم|mm)$/i, dim: 'length', base: 'm', factor: 0.001 },
    { re: /^(متر|متر|م|m)$/i, dim: 'length', base: 'm', factor: 1 },
    /* time */
    { re: /^(ساعة|ساعات|س|h|hour|hr|hrs)$/i, dim: 'time', base: 's', factor: 3600 },
    { re: /^(دقيقة|دقايق|دقائق|د|min|mins|minute|minutes)$/i, dim: 'time', base: 's', factor: 60 },
    { re: /^(ثانية|ثواني|ث|s|sec|secs|second|seconds)$/i, dim: 'time', base: 's', factor: 1 },
    /* area: the squared unit an area answer is written in */
    { re: /^(كم|كيلومتر)\s*(مربع|²|2)$/i, dim: 'area', base: 'm2', factor: 1000000 },
    { re: /^(متر|م)\s*(مربع|²|2)$/i, dim: 'area', base: 'm2', factor: 1 },
    { re: /^(سنتيمتر|سم|cm)\s*(مربع|²|2)$/i, dim: 'area', base: 'm2', factor: 0.0001 },
    /* mass */
    { re: /^(كيلوجرام|كجم|kg)$/i, dim: 'mass', base: 'g', factor: 1000 },
    { re: /^(جرام|جم|g)$/i, dim: 'mass', base: 'g', factor: 1 },
    /* volume */
    { re: /^(لتر|L|liter|litre|litres|liters)$/i, dim: 'volume', base: 'L', factor: 1 },
    { re: /^(مليلتر|مل|ml|millilitre|millilitres|milliliter|milliliters)$/i, dim: 'volume', base: 'L', factor: 0.001 }
  ];
  var TIME_FACTOR = { 'h': 3600, 'س': 3600, 'ساعة': 3600, 'ساعات': 3600, 'min': 60, 'دقيقة': 60, 'دقايق': 60, 'دقائق': 60, 'د': 60, 's': 1, 'ث': 1, 'ثانية': 1, 'ثواني': 1 };
  var LEN_FACTOR = { 'km': 1000, 'كم': 1000, 'كيلومتر': 1000, 'm': 1, 'م': 1, 'متر': 1, 'cm': 0.01, 'سم': 0.01, 'mm': 0.001, 'ملم': 0.001 };

  function lookupUnit(text) {
    var t = String(text).replace(/\s+/g, ' ').trim();
    for (var i = 0; i < UNIT_TABLE.length; i++) {
      var u = UNIT_TABLE[i];
      var m = u.re.exec(t);
      if (!m) continue;
      if (u.dim === 'speed' || u.dim === 'flow') {
        return {
          dim: u.dim, label: t, num: u.num, den: 'time',
          numFactor: LEN_FACTOR[m[1].toLowerCase()] || LEN_FACTOR[m[1]] || 1,
          denFactor: TIME_FACTOR[m[2].toLowerCase()] || TIME_FACTOR[m[2]] || 1,
          factor: (LEN_FACTOR[m[1].toLowerCase()] || 1) / (TIME_FACTOR[m[2].toLowerCase()] || 1)
        };
      }
      return { dim: u.dim, label: t, base: u.base, factor: u.factor };
    }
    return null;
  }

  /* Find "<number> <unit>" pairs in a normalised line. Returns the quantity
     list; the caller blanks the unit characters out before parsing. */
  function findQuantities(norm) {
    var out = [], i = 0;
    while (i < norm.length) {
      if (!isDigit(norm[i])) { i++; continue; }
      var start = i;
      while (i < norm.length && (isDigit(norm[i]) || norm[i] === ',' || norm[i] === '.')) i++;
      var numEnd = i;
      var value = rFromDecimal(norm.slice(start, numEnd).replace(/[.,]$/, ''));
      var j = i;
      while (j < norm.length && norm[j] === ' ') j++;
      /* a unit is a run of letters, or a letter run with an inner slash */
      var k = j, seen = false;
      while (k < norm.length && (isLatin(norm[k]) || isArabicLetter(norm[k]) || norm[k] === '/' || norm[k] === '²')) {
        if (norm[k] !== '/') seen = true;
        k++;
      }
      if (!seen) { continue; }
      var unitText = norm.slice(j, k);
      var unit = lookupUnit(unitText);
      if (!unit) { i = j; continue; }
      /* a single Latin letter is a unit when it stands alone ("3 m long"),
         but not when it is glued to the number or followed by an operator,
         where it is the variable m ("3m", "3 m × 4") */
      if (unitText.length === 1 && (isLatin(unitText) || isArabicLetter(unitText))) {
        var rest = norm.slice(k).replace(/^\s+/, '');
        var glued = j === numEnd;
        var operatorNext = rest.length > 0 && /^[+\-*/^)(]/.test(rest);
        if (glued || operatorNext) { i = j; continue; }
      }
      out.push({ value: value, unit: unit, numStart: start, numEnd: numEnd, unitStart: j, unitEnd: k, text: norm.slice(start, k) });
      i = k;
    }
    return out;
  }

  /* =================================================================== */
  /* 4. Tokenizer                                                        */
  /* =================================================================== */
  /* Tokens carry [start,end) offsets into the normalised (and therefore
     into the original) string. Everything the engine later quotes comes
     from these offsets. */
  var OPCHARS = '+-*/^=()';
  function tokenize(text) {
    var toks = [], i = 0;
    while (i < text.length) {
      var c = text[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      if (isDigit(c)) {
        var s = i;
        while (i < text.length && (isDigit(text[i]) || (text[i] === ',' && isDigit(text[i + 1] || '')))) i++;
        if (text[i] === '.' && isDigit(text[i + 1] || '')) { i++; while (i < text.length && isDigit(text[i])) i++; }
        toks.push({ type: 'num', text: text.slice(s, i), value: rFromDecimal(text.slice(s, i)), start: s, end: i });
        continue;
      }
      if (isLatin(c)) {
        var a = i;
        while (i < text.length && isLatin(text[i])) i++;
        var word = text.slice(a, i);
        toks.push({ type: word.length === 1 ? 'var' : 'word', text: word, start: a, end: i });
        continue;
      }
      if (isArabicLetter(c)) {
        var b = i;
        while (i < text.length && (isArabicLetter(text[i]) || text[i] === ' ' && isArabicLetter(text[i + 1] || ''))) i++;
        var arWord = text.slice(b, i).trim();
        /* one Arabic letter on its own is a variable, the way س is written
           for x in an Arabic exercise; a longer run is a word */
        toks.push({ type: arWord.length === 1 ? 'var' : 'word', text: arWord, start: b, end: i });
        continue;
      }
      if (OPCHARS.indexOf(c) >= 0) {
        toks.push({ type: c === '(' || c === ')' ? (c === '(' ? 'lp' : 'rp') : 'op', text: c, start: i, end: i + 1 });
        i++;
        continue;
      }
      /* anything else: a character the engine does not understand */
      toks.push({ type: 'other', text: c, start: i, end: i + 1 });
      i++;
    }
    return toks;
  }

  /* =================================================================== */
  /* 5. Parser                                                           */
  /* =================================================================== */
  /* Recursive descent over the token list, one function per grammar rule.
     Precedence, lowest first:  + -   then   * / (and implicit product)   then
     unary minus, then ^, then a number, a letter, or a bracketed group.

       expression := term (('+' | '-') term)*
       term       := unary (('*' | '/' | <juxtaposition>) unary)*
       unary      := '-' unary | power
       power      := primary ('^' unary)?
       primary    := number | letter | '(' expression ')'

     Every node keeps [start,end) so a fault found in the tree can be quoted
     back to the student as the characters they wrote. */
  function ParseError(message, pos) { this.message = message; this.pos = pos; }

  function parseTokens(toks) {
    var i = 0;

    function peek() { return toks[i]; }
    function at(type) { return toks[i] && toks[i].type === type; }
    function atOp(ch) { return toks[i] && toks[i].type === 'op' && toks[i].text === ch; }
    function startsPrimary(t) {
      return !!t && (t.type === 'num' || t.type === 'var' || t.type === 'lp');
    }

    function expression() {
      var left = term();
      while (atOp('+') || atOp('-')) {
        var op = toks[i].text, start = toks[i].start;
        i++;
        var right = term();
        left = { t: 'op', op: op, l: left, r: right, start: left.start, end: right.end, opStart: start };
      }
      return left;
    }

    function term() {
      var left = unary();
      for (;;) {
        if (atOp('*') || atOp('/')) {
          var op = toks[i].text, start = toks[i].start;
          i++;
          var right = unary();
          left = { t: 'op', op: op, l: left, r: right, start: left.start, end: right.end, opStart: start };
          continue;
        }
        /* juxtaposition is multiplication: 2(2+2), 3(x-4), 2x, x(x+1) */
        if (startsPrimary(peek())) {
          var r2 = unary();
          left = { t: 'op', op: '*', implicit: true, l: left, r: r2, start: left.start, end: r2.end, opStart: left.end };
          continue;
        }
        return left;
      }
    }

    function unary() {
      if (atOp('-')) {
        var start = toks[i].start;
        i++;
        var a = unary();
        return { t: 'neg', a: a, start: start, end: a.end };
      }
      if (atOp('+')) { i++; return unary(); }
      return power();
    }

    function power() {
      var base = primary();
      if (atOp('^')) {
        var start = toks[i].start;
        i++;
        var exp = unary();
        return { t: 'op', op: '^', l: base, r: exp, start: base.start, end: exp.end, opStart: start };
      }
      return base;
    }

    function primary() {
      var t = peek();
      if (!t) throw new ParseError('السطر خلص بدري', toks.length ? toks[toks.length - 1].end : 0);
      if (t.type === 'num') { i++; return { t: 'num', v: t.value, start: t.start, end: t.end }; }
      if (t.type === 'var') { i++; return { t: 'var', name: t.text, start: t.start, end: t.end }; }
      if (t.type === 'lp') {
        var start = t.start;
        i++;
        var e = expression();
        if (!at('rp')) throw new ParseError('قوس مفتوح من غير قفل', start);
        var end = toks[i].end;
        i++;
        return { t: 'group', e: e, start: start, end: end };
      }
      throw new ParseError('حرف مش مفهوم في المكان ده: ' + t.text, t.start);
    }

    var ast = expression();
    if (i < toks.length) {
      var extra = toks[i];
      throw new ParseError('زيادة في السطر: ' + extra.text, extra.start);
    }
    return ast;
  }

  /* =================================================================== */
  /* 6. One line -> one parsed step                                      */
  /* =================================================================== */
  /* A line is one of:
       equation  a = b                       both sides parsed
       expr      a bare expression           (a simplification step)
       value     a single number             (an answer)
       labelled  <word> = <value>            "المسافة = 2160 كم"
       prose     words and numbers, no maths to parse (the question)
       empty
     `masked` is the line with the unit words blanked, so offsets are the
     same as the raw line and the parser never sees "كم" as a variable. */
  function parseLine(raw) {
    var norm = normalize(raw);
    var quantities = findQuantities(norm);
    var masked = norm;
    for (var q = 0; q < quantities.length; q++) {
      var qq = quantities[q];
      masked = masked.slice(0, qq.unitStart) + spaces(qq.unitEnd - qq.unitStart) + masked.slice(qq.unitEnd);
    }
    var line = {
      raw: String(raw), norm: norm, masked: masked, quantities: quantities,
      kind: 'empty', sides: [], error: null, label: null, unit: null
    };
    if (!/\S/.test(masked)) { return line; }

    var toks;
    try { toks = tokenize(masked); } catch (e) { line.kind = 'prose'; return line; }
    var eqAt = -1, eqCount = 0;
    for (var k = 0; k < toks.length; k++) if (toks[k].type === 'op' && toks[k].text === '=') { eqAt = k; eqCount++; }

    var hasWord = toks.some(function (t) { return t.type === 'word' || t.type === 'other'; });

    if (eqCount === 1) {
      var leftToks = toks.slice(0, eqAt), rightToks = toks.slice(eqAt + 1);
      var left = null, right = null, lErr = null, rErr = null;
      try { left = leftToks.length ? parseTokens(leftToks) : null; } catch (e) { lErr = e; }
      try { right = rightToks.length ? parseTokens(rightToks) : null; } catch (e) { rErr = e; }
      if (left && right) {
        line.kind = 'equation'; line.sides = [left, right];
        if (quantities.length && right.t === 'num') line.unit = quantities[0].unit;
        return line;
      }
      /* one side is a label ("المسافة = 2160 كم", "الجواب: 7") */
      var labelSide = null, valueSide = null;
      if (!left && right) { labelSide = leftToks; valueSide = right; }
      else if (left && !right) { labelSide = rightToks; valueSide = left; }
      if (valueSide && labelSide && !labelSide.length) {
        /* "= 18 ÷ 6": the student carried the equals sign down from the line
           above. That is a value line, not prose. */
        line.kind = (valueSide.t === 'num') ? 'value' : 'expr';
        line.sides = [valueSide];
        if (quantities.length && valueSide.t === 'num') line.unit = quantities[0].unit;
        return line;
      }
      if (valueSide && labelSide && labelSide.every(function (t) { return t.type === 'word' || t.type === 'var' || t.type === 'other' || (t.type === 'op' && t.text === ':'); })) {
        line.kind = 'labelled';
        line.label = labelSide.map(function (t) { return t.text; }).join(' ').trim();
        line.sides = [valueSide];
        line.unit = quantities.length ? quantities[0].unit : null;
        return line;
      }
      line.kind = 'prose';
      line.error = (lErr || rErr || {}).message || 'السطر مش معادلة مفهومة';
      return line;
    }

    /* "18 ÷ 3 × 2 = 18 ÷ 6 = 3": a chain of equalities. Students write this
       way all the time, so every segment is parsed and the chain is checked
       pair by pair, the same way two separate lines would be. */
    if (eqCount > 1) {
      var cuts = [0], segs = [], okChain = true;
      for (var t2 = 0; t2 < toks.length; t2++) if (toks[t2].type === 'op' && toks[t2].text === '=') cuts.push(t2);
      cuts.push(toks.length);
      for (var c2 = 0; c2 < cuts.length - 1; c2++) {
        var segToks = toks.slice(cuts[c2], cuts[c2 + 1]).filter(function (t) { return !(t.type === 'op' && t.text === '='); });
        try { segs.push(parseTokens(segToks)); } catch (e) { okChain = false; break; }
      }
      if (okChain && segs.length > 1) { line.kind = 'chain'; line.sides = segs; return line; }
      line.kind = 'prose'; line.error = 'أكتر من علامة = في سطر واحد، ومقدرتش أقراها'; return line;
    }

    /* no equals sign: an expression, a value, or prose */
    if (hasWord && !(toks.length && toks.every(function (t) { return t.type === 'num' || t.type === 'word' || t.type === 'var'; }))) {
      line.kind = 'prose'; return line;
    }
    try {
      var ast = parseTokens(toks.filter(function (t) { return t.type !== 'word'; }));
      line.sides = [ast];
      line.kind = (ast.t === 'num') ? 'value' : 'expr';
      if (quantities.length && ast.t === 'num') line.unit = quantities[0].unit;
      return line;
    } catch (e) {
      line.kind = 'prose';
      line.error = e.message;
      return line;
    }
  }

  /* =================================================================== */
  /* 7. Polynomial forms                                                 */
  /* =================================================================== */
  /* Every expression the app covers is a polynomial of degree at most two in
     one or two variables, so a whole side collapses to a sum of monomials
     and two sides are compared as coefficient maps, which is how "did this
     step follow from the last one" becomes an exact test instead of a string
     comparison.

     A monomial key is its variables with their exponents, sorted:
     '' (the constant), 'x', 'x^2', 'x*y', 'y^2'. Anything of degree three or
     more, or a product that leaves that class, comes back as {ok:false} with
     the reason, and the caller says it cannot judge instead of guessing. */
  var MAX_DEG = 2;

  function monoParse(key) {
    var m = {};
    if (!key) return m;
    String(key).split('*').forEach(function (part) {
      var bits = part.split('^');
      m[bits[0]] = (m[bits[0]] || 0) + (bits.length > 1 ? parseInt(bits[1], 10) : 1);
    });
    return m;
  }
  function monoKey(m) {
    return Object.keys(m).filter(function (v) { return m[v] > 0; }).sort()
      .map(function (v) { return m[v] === 1 ? v : v + '^' + m[v]; }).join('*');
  }
  function monoMulKey(a, b) {
    var ma = monoParse(a), mb = monoParse(b), k;
    for (k in mb) ma[k] = (ma[k] || 0) + mb[k];
    return monoKey(ma);
  }
  function monoDeg(key) {
    var m = monoParse(key), d = 0, k;
    for (k in m) d += m[k];
    return d;
  }

  function formMake(terms) {
    var out = {}, deg = 0, k, d;
    for (k in terms) {
      if (rIsZero(terms[k])) continue;
      out[k] = terms[k];
      d = monoDeg(k);
      if (d > deg) deg = d;
    }
    return { terms: out, ok: true, deg: deg };
  }
  function formZero() { return { terms: {}, ok: true, deg: 0 }; }
  function formVar(name) { var t = {}; t[name] = ONE; return { terms: t, ok: true, deg: 1 }; }
  function formConst(r) { var t = {}; if (!rIsZero(r)) t[''] = r; return { terms: t, ok: true, deg: 0 }; }
  function formClone(f) {
    var o = { terms: {}, ok: f.ok, deg: f.deg, why: f.why }, k;
    for (k in f.terms) o.terms[k] = f.terms[k];
    return o;
  }
  function formAdd(a, b) {
    if (!a.ok || !b.ok) return { ok: false, why: (a.why || b.why) };
    var o = formClone(a);
    for (var k in b.terms) o.terms[k] = o.terms[k] ? rAdd(o.terms[k], b.terms[k]) : b.terms[k];
    return formMake(o.terms);
  }
  function formSub(a, b) { return formAdd(a, formScale(b, rNeg(ONE))); }
  function formScale(f, k) {
    if (!f.ok) return f;
    var o = {}, key;
    for (key in f.terms) o[key] = rMul(f.terms[key], k);
    return formMake(o);
  }
  function formMul(a, b) {
    if (!a.ok || !b.ok) return { ok: false, why: (a.why || b.why) };
    if (a.deg + b.deg > MAX_DEG) return { ok: false, why: 'درجة أعلى من التانية' };
    var out = {}, ka, kb, k;
    for (ka in a.terms) {
      for (kb in b.terms) {
        k = monoMulKey(ka, kb);
        out[k] = out[k] ? rAdd(out[k], rMul(a.terms[ka], b.terms[kb])) : rMul(a.terms[ka], b.terms[kb]);
      }
    }
    return formMake(out);
  }
  function formIsZero(f) {
    if (!f.ok) return false;
    for (var k in f.terms) if (!rIsZero(f.terms[k])) return false;
    return true;
  }
  /* f = k * g for some rational k != 0 ? */
  function formProportional(f, g) {
    if (!f.ok || !g.ok) return null;
    var keys = {}, k, n = 0, ratio = null;
    for (k in f.terms) keys[k] = 1;
    for (k in g.terms) keys[k] = 1;
    for (k in keys) {
      var a = f.terms[k] || ZERO, b = g.terms[k] || ZERO;
      if (rIsZero(a) && rIsZero(b)) continue;
      if (rIsZero(a) || rIsZero(b)) return null;
      var r = rDiv(a, b);
      if (!ratio) ratio = r; else if (!rEq(ratio, r)) return null;
      n++;
    }
    if (n === 0) return ONE;
    return ratio;
  }

  /* The value of a variable-free form, or null. */
  function numericForm(f) {
    if (!f || !f.ok || f.deg !== 0) return null;
    return f.terms[''] || ZERO;
  }

  /* A form that is linear in at most one variable: {v, k, c} with
     k*x + c, or null when it is not of that shape. */
  function formLinear(f) {
    if (!f || !f.ok || f.deg > 1) return null;
    var v = null, k = ZERO, c = ZERO, names, m;
    for (var key in f.terms) {
      if (key === '') { c = f.terms[key]; continue; }
      m = monoParse(key);
      names = Object.keys(m);
      if (names.length !== 1 || m[names[0]] !== 1) return null;
      if (v && names[0] !== v) return null;
      v = names[0]; k = f.terms[key];
    }
    return { v: v, k: k, c: c };
  }

  /* Substitute one variable's value into a form; null when other variables
     are still in it. Used to check "does this answer satisfy that
     equation", which works the same for a quadratic as for a line. */
  function formAt(f, name, val) {
    if (!f || !f.ok) return null;
    var acc = ZERO, e, i, p;
    for (var key in f.terms) {
      var m = monoParse(key), coef = f.terms[key], other = false;
      e = 0;
      for (var v in m) { if (v === name) e = m[v]; else other = true; }
      if (other) return null;
      p = ONE;
      for (i = 0; i < e; i++) p = rMul(p, val);
      acc = rAdd(acc, rMul(coef, p));
    }
    return acc;
  }

  function formOf(ast) {
    switch (ast.t) {
      case 'num': return formConst(ast.v);
      case 'var': return formVar(ast.name);
      case 'neg': return formScale(formOf(ast.a), rNeg(ONE));
      case 'group': return formOf(ast.e);
      case 'op':
        if (ast.op === '+') return formAdd(formOf(ast.l), formOf(ast.r));
        if (ast.op === '-') return formSub(formOf(ast.l), formOf(ast.r));
        if (ast.op === '*') return formMul(formOf(ast.l), formOf(ast.r));
        if (ast.op === '/') {
          var den = formOf(ast.r);
          if (!den.ok) return den;
          if (den.deg !== 0) return { ok: false, why: 'قسمة على متغير' };
          var dv = numericForm(den);
          if (dv === null || rIsZero(dv)) return { ok: false, why: 'قسمة على صفر' };
          return formScale(formOf(ast.l), rDiv(ONE, dv));
        }
        if (ast.op === '^') {
          var base = formOf(ast.l), ex = formOf(ast.r);
          if (!base.ok || !ex.ok) return { ok: false, why: 'أس غير مفهوم' };
          var lx = formLinear(ex);
          if (!lx || lx.v) return { ok: false, why: 'أس فيه متغير' };
          var e = rNum(lx.c);
          if (e !== Math.floor(e) || Math.abs(e) > MAX_DEG) return { ok: false, why: 'أس أعلى من التانية' };
          if (e === 0) return formConst(ONE);
          if (e < 0) return { ok: false, why: 'أس سالب' };
          var acc = formConst(ONE);
          for (var i = 0; i < e; i++) {
            acc = formMul(acc, base);
            if (!acc.ok) return acc;
          }
          return acc;
        }
        return { ok: false, why: 'عملية مش مدعومة: ' + ast.op };
      default:
        return { ok: false, why: 'عقدة مش معروفة' };
    }
  }

  /* The exact numeric value of a variable-free side, or null. */
  function numericValue(ast) {
    return numericForm(formOf(ast));
  }
  function variablesIn(ast, out) {
    out = out || {};
    if (!ast) return out;
    if (ast.t === 'var') out[ast.name] = 1;
    else if (ast.t === 'neg' || ast.t === 'group') variablesIn(ast.e || ast.a, out);
    else if (ast.t === 'op') { variablesIn(ast.l, out); variablesIn(ast.r, out); }
    return out;
  }

  /* ---- hypothesis 3: a unit was used without converting --------------- */
  /* Units are checked by dimension, not by keyword. If a line multiplies a
     rate "per hour" by a time in minutes, the time unit never cancels, so
     the result cannot be the length the student claims: one conversion is
     missing. The span is the quantity that should have been converted. */
  var DIM_LABEL = { length: 'طول', time: 'زمن', mass: 'كتلة', volume: 'حجم', speed: 'سرعة' };

  function quantityTable(question) {
    var qs = findQuantities(normalize(question || ''));
    var table = {};
    qs.forEach(function (q) {
      var key = q.value.n + '/' + q.value.d;
      if (!table[key]) table[key] = [];
      table[key].push(q);
    });
    return table;
  }

  /* Walk a line's tokens and find "number × number" / "number ÷ number". */
  function operandPairs(line) {
    var toks = tokenize(line.masked);
    var pairs = [], i;
    for (i = 0; i < toks.length; i++) {
      if (toks[i].type !== 'num') continue;
      var j = i + 1;
      if (!(toks[j] && toks[j].type === 'op' && (toks[j].text === '*' || toks[j].text === '/'))) continue;
      var k = j + 1;
      if (!(toks[k] && toks[k].type === 'num')) continue;
      pairs.push({ a: toks[i], op: toks[j].text, b: toks[k] });
      i = k;
    }
    return pairs;
  }

  function unitFor(tok, table) {
    var key = tok.value.n + '/' + tok.value.d;
    var list = table[key];
    return list && list.length ? list[0].unit : null;
  }

  function unitCandidates(question, line, lineIndex) {
    var out = [];
    if (!/\S/.test(line.masked)) return out;
    var table = quantityTable(question);
    /* units written on the line itself win over the question's table */
    line.quantities.forEach(function (q) {
      var key = q.value.n + '/' + q.value.d;
      if (!table[key]) table[key] = [];
      table[key].unshift(q);
    });
    if (!Object.keys(table).length) return out;

    operandPairs(line).forEach(function (pair) {
      var ua = unitFor(pair.a, table), ub = unitFor(pair.b, table);
      if (!ua || !ub) return;
      var rate = (ua.dim === 'speed' || ua.dim === 'flow') ? ua : ((ub.dim === 'speed' || ub.dim === 'flow') ? ub : null);
      var time = ua.dim === 'time' ? ua : (ub.dim === 'time' ? ub : null);
      if (rate && time && pair.op === '*') {
        if (rate.denFactor !== time.factor) {
          var bad = (ua.dim === 'time') ? pair.a : pair.b;
          out.push({
            typeId: 'unit',
            confidence: 0.92,
            span: [bad.start, bad.end],
            subtype: 'الزمن بالدقايق اتضرب في سرعة بالساعة',
            note: M('السرعة محسوبة لكل {u}، والزمن اللي ضربته مكتوب بال{v}. لازم الزمن يتحول لنفس وحدة الزمن اللي في السرعة قبل الضرب، وإلا الناتج بيطلع بمعامل التحويل.', {
              u: MW(rate.denFactor === 3600 ? 'ساعة' : 'ثانية'),
              v: MW(time.factor === 60 ? 'دقايق' : (time.factor === 3600 ? 'ساعات' : 'ثواني'))
            })
          });
          return;
        }
      }
      /* a length divided by a time in minutes, written as a speed in km/h */
      if (pair.op === '/' && ua.dim === 'length' && ub.dim === 'time' && ub.factor !== 3600) {
        var answerSpeed = (line.unit && line.unit.dim === 'speed' && line.unit.denFactor === 3600);
        var proseSpeed = /(سرع|speed|velocity)/i.test(normalize(question || ''));
        if (answerSpeed || proseSpeed) {
          out.push({
            typeId: 'unit',
            confidence: 0.86,
            span: [pair.b.start, pair.b.end],
            subtype: 'الزمن بالدقايق اتقسم عليه من غير تحويل',
            note: M('السرعة بال{u} معناها المسافة لكل ساعة. الزمن اللي قسمته عليه مكتوب بال{v}، فلازم يتحول لساعة الأول.', {
              u: MW('كيلومتر في الساعة'),
              v: MW('دقايق')
            })
          });
        }
      }
      /* two lengths (or two times) multiplied with different factors */
      if (ua.dim === ub.dim && ua.dim !== 'speed' && (ua.factor !== ub.factor)) {
        var smaller = ua.factor < ub.factor ? pair.a : pair.b;
        out.push({
          typeId: 'unit',
          confidence: 0.6,
          span: [smaller.start, smaller.end],
          subtype: 'وحدتين مختلفتين من نفس النوع اتخلطوا',
          note: 'الكميتين من نفس النوع بس بوحدتين مختلفتين. لازم واحدة تتحول للتانية قبل أي عملية.'
        });
      }
    });
    return out;
  }

  /* ---- hypothesis 4: the student answered a different quantity -------- */
  /* The question says what it wants ("أوجد 2x", "إيه المسافة"). If the last
     line answers something else, every step can still be correct and the
     answer is still wrong, which is exactly what "misread the question"
     means. */
  var ASK_VERBS = /(أوجد|اوجد|احسب|احسبي|إيه قيمة|ايه قيمة|ما قيمة|قيمة|كام|كم|find|calculate|what is|how many|solve for)/i;
  var QUANT_WORDS = [
    { dim: 'length', re: /(مسافة|مسافه|طول|بعد)/ },
    { dim: 'time', re: /(زمن|وقت|مدة|مده)/ },
    { dim: 'speed', re: /(سرعة|سرعه)/ },
    { dim: 'mass', re: /(كتلة|وزن)/ },
    { dim: 'volume', re: /(حجم)/ }
  ];

  function extractTarget(question) {
    var out = { kind: 'unknown' };
    if (!question) return out;
    var norm = normalize(question);
    var qs = findQuantities(norm);
    /* blank the units so "72 كم/س" cannot be read as the word "كم" (how many) */
    var masked = norm;
    qs.forEach(function (q) {
      masked = masked.slice(0, q.unitStart) + spaces(q.unitEnd - q.unitStart) + masked.slice(q.unitEnd);
    });

    var asLine = parseLine(question);
    if (asLine.kind === 'equation') {
      var vars = Object.keys(variablesIn(asLine.sides[0])).concat(Object.keys(variablesIn(asLine.sides[1])));
      var uniq = vars.filter(function (v, i) { return vars.indexOf(v) === i; });
      if (uniq.length === 1) out = { kind: 'variable', varName: uniq[0], text: uniq[0], line: asLine };
    } else if (asLine.kind === 'expr' || asLine.kind === 'value') {
      out = { kind: 'value', ast: asLine.sides[0], text: question };
    }

    var m = ASK_VERBS.exec(masked);
    if (m) {
      var from = m.index + m[0].length;
      var rest = masked.slice(from);
      var stop = rest.search(/[.؟!?،\n]/);
      if (stop >= 0) rest = rest.slice(0, stop);
      if (/\S/.test(rest)) {
        var abs = from + rest.search(/\S/);
        var piece = masked.slice(abs, abs + rest.trim().length);
        /* the words both languages put between the verb and the quantity:
           "find the value of 2x", "أوجد قيمة 2x" */
        var fm = /^(?:(?:the\s+)?value\s+of\s+|the\s+|قيمة\s+|قيمه\s+)/i.exec(piece);
        if (fm) { abs += fm[0].length; piece = piece.slice(fm[0].length); }
        /* stop at the first word: in "2x لو 3x = 12" the thing asked for is
           2x and the rest is the condition it is asked under */
        var ptoks = tokenize(piece);
        for (var pi = 1; pi < ptoks.length; pi++) {
          if (ptoks[pi].type === 'word' || ptoks[pi].type === 'other') { piece = piece.slice(0, ptoks[pi].start); break; }
        }
        try {
          var toks = tokenize(piece).filter(function (t) { return t.type !== 'word'; });
          var ast = parseTokens(toks);
          var vs = Object.keys(variablesIn(ast));
          out = {
            kind: vs.length ? 'expression' : 'value',
            ast: ast, text: piece, offset: abs, verb: m[0]
          };
        } catch (e) { /* the thing after the verb is not maths: a word problem */ }
      }
    }

    if (out.kind === 'unknown' || out.kind === 'value') {
      /* a word problem: what quantity is being asked for? */
      var asked = null;
      for (var i = 0; i < QUANT_WORDS.length; i++) {
        if (QUANT_WORDS[i].re.test(masked)) { asked = QUANT_WORDS[i].dim; break; }
      }
      if (asked && qs.length) out = { kind: 'quantity', dim: asked, unit: qs[0].unit, text: question };
    }
    return out;
  }

  /* "30 دقيقة = 0.5 ساعة" is a unit conversion, not an equation to solve:
     the two sides are the same kind of quantity in different units, so their
     numbers only agree after the conversion. Reading it as 30 = 0.5 would
     blame a student for a correct line. */
  function isConversionLine(line) {
    if (!line || line.kind !== 'equation') return false;
    var qs = line.quantities || [];
    if (qs.length < 2) return false;
    var a = qs[0].unit, b = qs[1].unit;
    if (!a || !b || a.dim !== b.dim) return false;
    if (a.factor === b.factor && a.denFactor === b.denFactor) return false;
    if (Object.keys(variablesIn(line.sides[0])).length) return false;
    if (Object.keys(variablesIn(line.sides[1])).length) return false;
    return true;
  }

  function misreadCandidates(question, parsed, lines) {
    var out = [];
    if (!lines.length) return out;
    var target = extractTarget(question);
    if (target.kind === 'unknown') return out;

    /* the last line that is an answer: "x = 7", "= 36", "2160 كم", "7" */
    var lastIdx = -1, lastLine = null;
    for (var i = parsed.length - 1; i >= 0; i--) {
      var k = parsed[i].kind;
      if (k === 'equation' || k === 'value' || k === 'labelled') { lastIdx = i; lastLine = parsed[i]; break; }
    }
    if (!lastLine) return out;

    if (target.kind === 'expression' && target.ast) {
      var tv = variablesIn(target.ast);
      var tvars = Object.keys(tvars || tv);
      var simpleVar = target.ast.t === 'var';
      if (tvars.length && !simpleVar && lastLine.kind === 'equation') {
        var lf = formLinear(formOf(lastLine.sides[0]));
        if (lf && lf.v) {
          var lvars = Object.keys(variablesIn(lastLine.sides[0]));
          /* if the last line answers the quantity that was asked for, it is
             the right answer, not a stop at the variable: "4x = 36" answers
             "أوجد 4x", and only a bare "x = 9" is the misread */
          var lhsText = lines[lastIdx].slice(lastLine.sides[0].start, lastLine.sides[0].end).replace(/\s+/g, '');
          var wantText = String(target.text || '').replace(/\s+/g, '');
          if (lvars.length === 1 && tvars.indexOf(lvars[0]) >= 0 && lhsText !== wantText) {
            out.push({
              typeId: 'misread-question',
              confidence: 0.72,
              lineIdx: lastIdx,
              span: [lastLine.sides[0].start, lastLine.sides[0].end],
              subtype: 'وقفت عند المتغير بدل الكمية المطلوبة',
              note: M('السؤال طالب «{want}» وانت وقفت عند «{got}». السؤال مش بيطلب قيمة المتغير لوحده.', {
                want: target.text.trim(),
                got: lines[lastIdx].slice(lastLine.sides[0].start, lastLine.sides[0].end)
              })
            });
          }
        }
      }
      if (target.kind === 'variable' && lastLine.kind === 'equation') {
        var ansVars = Object.keys(variablesIn(lastLine.sides[0]));
        if (ansVars.length === 1 && ansVars[0] !== target.varName) {
          out.push({
            typeId: 'misread-question',
            confidence: 0.65,
            lineIdx: lastIdx,
            span: [lastLine.sides[0].start, lastLine.sides[0].end],
            subtype: 'حليت في متغير تاني',
            note: M('المسألة فيها «{a}» وانت خلصت بـ«{b}». راجع انت بتجيب قيمة إيه.', { a: target.varName, b: ansVars[0] })
          });
        }
      }
    }

    if (target.kind === 'quantity' && lastLine.kind === 'labelled' && lastLine.label) {
      var labelDim = null;
      for (var q = 0; q < QUANT_WORDS.length; q++) if (QUANT_WORDS[q].re.test(lastLine.label)) { labelDim = QUANT_WORDS[q].dim; break; }
      if (labelDim && labelDim !== target.dim) {
        out.push({
          typeId: 'misread-question',
          confidence: 0.7,
          lineIdx: lastIdx,
          span: [0, lastLine.label.length],
          subtype: 'جاوبت كمية تانية',
          note: M('السؤال طالب {want} وانت كتبت {got}.', { want: (DIM_LABEL[target.dim] || target.dim), got: (DIM_LABEL[labelDim] || labelDim) })
        });
      }
    }
    return out;
  }


  /* =================================================================== */
  /* 8. Comparing two steps                                              */
  /* =================================================================== */
  /* "Does line n+1 follow from line n?" is answered exactly, not fuzzily:
       equation -> equation      the two must have the same solution set,
                                 i.e. one is a non-zero multiple of the other
       equation -> number        the number must satisfy the equation
       expression -> expression  the two values must be equal
     A `break` means the step does not follow. Section 9 then works out
     which single change would have made it follow. */
  function eqForm(line) { return formSub(formOf(line.sides[0]), formOf(line.sides[1])); }

  function relation(prev, cur) {
    /* equation -> equation */
    if (prev.kind === 'equation' && cur.kind === 'equation') {
      var a = eqForm(prev), b = eqForm(cur);
      if (!a.ok || !b.ok) return { kind: 'unknown', why: a.why || b.why };
      if (formIsZero(a) && formIsZero(b)) return { kind: 'same' };
      var k = formProportional(b, a);
      if (k) return { kind: 'same', factor: k };
      if (a.deg > 1 || b.deg > 1) return { kind: 'break', quadratic: true };
      return { kind: 'break' };
    }
    /* equation -> a single value (the answer) */
    if (prev.kind === 'equation' && (cur.kind === 'value' || cur.kind === 'labelled')) {
      var eqf = eqForm(prev);
      if (!eqf.ok) return { kind: 'unknown', why: eqf.why };
      var vars = Object.keys(variablesIn(prev.sides[0])).concat(Object.keys(variablesIn(prev.sides[1])));
      var uniq = vars.filter(function (v, i) { return vars.indexOf(v) === i; });
      var val = numericValue(cur.sides[0]);
      if (val === null) return { kind: 'unknown', why: 'الإجابة مش رقم' };
      if (!uniq.length) {
        /* the line above was arithmetic that came out true ("24 - 3 = 21"),
           so the value below is just its result written on its own */
        var lv0 = numericValue(prev.sides[0]), rv0 = numericValue(prev.sides[1]);
        return (lv0 !== null && rv0 !== null && rEq(lv0, rv0) && rEq(lv0, val)) ? { kind: 'answer-ok' } : { kind: 'answer-wrong' };
      }
      if (uniq.length !== 1) return { kind: 'unknown', why: 'المعادلة فيها أكتر من متغير' };
      if (eqf.deg > 1) return { kind: 'unknown', limit: true, why: 'المعادلة من الدرجة التانية: ليها احتمال أكتر من حل، ومش بقدر أتأكد إن ده كل الحل' };
      var v = uniq[0];
      /* the answer must satisfy the equation as written, which is the same
         test for a line and for a quadratic */
      var residual = formAt(eqf, v, val);
      if (residual === null) return { kind: 'unknown', why: 'أكتر من متغير' };
      if (rIsZero(residual)) return { kind: 'answer-ok' };
      return { kind: 'answer-wrong' };
    }
    /* expression -> expression, compared as algebra: (x + 3)(x − 2) and
       x^2 + x − 6 are the same expression, and 3(x − 4) and 3x − 12 too */
    if ((prev.kind === 'expr' || prev.kind === 'value') && (cur.kind === 'expr' || cur.kind === 'value')) {
      var pf = formOf(prev.sides[0]), cf = formOf(cur.sides[0]);
      if (pf.ok && cf.ok) return sameForm(pf, cf) ? { kind: 'same' } : { kind: 'break' };
      return { kind: 'unknown', why: pf.why || cf.why || 'تعبير مش مدعوم' };
    }
    /* "8 ÷ 2 × 4" then "8 ÷ 8 = 1": the left side re-expresses the line
       above and the right side is the value the student got. */
    if ((prev.kind === 'expr' || prev.kind === 'value') && cur.kind === 'equation') {
      var lv = numericValue(cur.sides[0]), rv = numericValue(cur.sides[1]);
      if (lv === null || rv === null) return { kind: 'unknown', why: 'سطر فيه متغير وسط حساب' };
      if (!rEq(lv, rv)) return { kind: 'break', side: 1 };   /* the arithmetic on its own line is wrong */
      var pv2 = numericValue(prev.sides[0]);
      if (pv2 !== null && rEq(pv2, lv)) return { kind: 'same' };
      return { kind: 'break', side: 0 };
    }
    return { kind: 'unknown', why: 'السطرين مش من نفس النوع' };
  }

  /* =================================================================== */
  /* 9. Single-fault hypotheses                                          */
  /* =================================================================== */
  /* A mistake type is a *shape of change*. So instead of recognising text,
     the engine asks: is there one small edit to this line that turns it
     back into a step that follows? Each hypothesis is a different kind of
     edit, and the one that works names the type:

       sign                 negate exactly one term
       order-of-operations  apply the operators in a different order
       unit                 convert one quantity before using it
       misread-question     answer a different quantity than the one asked

     The edit is searched for in the student's own line, so the span that
     comes out of it is exactly the text to highlight. */

  /* Recompute a side's form with one node patched. */
  function formPatched(ast, target, patch) {
    if (ast === target) return patch(formOf(ast), ast);
    if (ast.t === 'neg') return formScale(formPatched(ast.a, target, patch), rNeg(ONE));
    if (ast.t === 'group') return formPatched(ast.e, target, patch);
    if (ast.t === 'op') {
      var l = formPatched(ast.l, target, patch), r = formPatched(ast.r, target, patch);
      if (ast.op === '+') return formAdd(l, r);
      if (ast.op === '-') return formSub(l, r);
      if (ast.op === '*') return formMul(l, r);
      if (ast.op === '/') {
        if (!r.ok) return r;
        var rv = numericForm(r);
        if (rv === null || rIsZero(rv)) return { ok: false, why: 'قسمة غير صالحة' };
        return formScale(l, rDiv(ONE, rv));
      }
      return formOf(ast);
    }
    return formOf(ast);
  }

  function eachNode(ast, fn, parent, grand) {
    if (!ast) return;
    fn(ast, parent, grand);
    if (ast.t === 'neg') eachNode(ast.a, fn, ast, parent);
    else if (ast.t === 'group') eachNode(ast.e, fn, ast, parent);
    else if (ast.t === 'op') { eachNode(ast.l, fn, ast, parent); eachNode(ast.r, fn, ast, parent); }
  }

  /* a + b - c  ->  [a, b, -c]  (the additive terms of a side) */
  function splitTerms(ast) {
    if (ast.t === 'op' && (ast.op === '+' || ast.op === '-')) {
      var left = splitTerms(ast.l);
      var right = splitTerms(ast.r);
      if (ast.op === '-') right = right.map(function (r) { return { t: 'neg', a: r, start: ast.opStart, end: r.end }; });
      return left.concat(right);
    }
    if (ast.t === 'group') return splitTerms(ast.e);
    return [ast];
  }

  /* Every term a correct bracket expansion of the previous line would
     produce: for each bracket with a constant factor f and each additive
     term t inside it, f*t. Matching a wrongly signed term against this list
     is how the engine knows the slip happened while opening a bracket, and
     whether the factor outside it was negative. */
  function bracketOrigins(prev) {
    var out = [];
    prev.sides.forEach(function (side) {
      eachNode(side, function (node) {
        if (node.t !== 'op' || node.op !== '*') return;
        var group = null, factor = null;
        if (node.r && node.r.t === 'group') { group = node.r; factor = formOf(node.l); }
        else if (node.l && node.l.t === 'group') { group = node.l; factor = formOf(node.r); }
        var fv = numericForm(factor);
        if (!group || !factor || !factor.ok || fv === null) return;
        splitTerms(group.e).forEach(function (t) {
          var tf = formOf(t);
          if (!tf.ok) return;
          out.push({ expected: formMul(tf, factor), factor: fv });
        });
      });
    });
    return out;
  }

  /* The characters to quote for a patched node: a term that hangs off a + or
     a - keeps its sign, so "+ 12" is quoted instead of just "12". */
  function spanForNode(node, parent) {
    if (parent && parent.t === 'op' && (parent.op === '+' || parent.op === '-') && parent.r === node) {
      return [parent.opStart, node.end];
    }
    if (parent && parent.t === 'neg') return [parent.start, node.end];
    return [node.start, node.end];
  }

  /* Hypothesis 1: exactly one sign flipped. */
  function signCandidates(prev, cur) {
    var out = [];
    var origins = bracketOrigins(prev);
    cur.sides.forEach(function (side, sideIdx) {
      var nodes = [];
      eachNode(side, function (node, parent, grand) {
        if (node.t === 'group') return;               /* the leaf inside it is the suspect */
        nodes.push({ node: node, parent: parent, grand: grand });
      });
      nodes.forEach(function (n) {
        var patchedForm = formPatched(side, n.node, function (f) { return formScale(f, rNeg(ONE)); });
        if (!patchedForm.ok) return;
        var ok = false;
        if (prev.kind === 'equation' && cur.kind === 'equation') {
          var other = cur.sides[1 - sideIdx];
          var d = (sideIdx === 0) ? formSub(patchedForm, formOf(other)) : formSub(formOf(other), patchedForm);
          ok = !!formProportional(d, eqForm(prev));
        } else if (prev.kind === 'expr' || prev.kind === 'value') {
          var pv = numericValue(prev.sides[0]);
          var cv = numericForm(patchedForm);
          if (pv !== null && cv !== null) ok = rEq(pv, cv);
          else {
            /* an expression with a variable in it: the patched line has to be
               the same expression, not merely the same number */
            var pform = formOf(prev.sides[0]);
            ok = pform.ok && sameForm(patchedForm, pform);
          }
        }
        if (!ok) return;
        var nodeForm = formOf(n.node);
        var origin = null;
        for (var oi = 0; oi < origins.length; oi++) {
          var ratio = formProportional(nodeForm, origins[oi].expected);
          if (ratio && (rEq(ratio, ONE) || rEq(ratio, rNeg(ONE)))) { origin = origins[oi]; break; }
        }
        out.push({
          typeId: 'sign',
          /* flipping a bare variable is a legal algebraic move; flipping a
             number is the arithmetic slip a student actually makes, so a
             number wins when both explain the line */
          confidence: n.node.t === 'var' ? 0.7 : (origin ? 0.95 : 0.88),
          span: spanForNode(n.node, n.parent),
          sideIdx: sideIdx,
          node: n.node,
          parent: n.parent,
          origin: origin,
          subtype: signSubtype(n.parent, origin),
          note: signNote(origin)
        });
      });
    });
    return out;
  }

  /* Which kind of sign slip is it? Read off where the flipped term came
     from, not off a list of problems. */
  function signSubtype(parent, origin) {
    if (origin) return (origin.factor.n < 0) ? 'فك الأقواس · سالب × سالب' : 'فك الأقواس · ضرب في سالب';
    if (parent && parent.t === 'neg') return 'إشارة السالب مش متوزعة على القوس';
    if (parent && parent.t === 'op' && parent.op === '/') return 'قسمة على سالب';
    if (parent && parent.t === 'op' && (parent.op === '+' || parent.op === '-')) return 'نقل حد بين الطرفين';
    return 'إشارة الحد اتقلبت';
  }

  function signNote(origin) {
    if (origin) {
      if (origin.factor.n < 0) {
        return 'الغلط وقع وانت بتفك القوس: العدد اللي بره القوس سالب، وضرب سالب في سالب بيطلع موجب. الإشارة هنا اتقلبت لسالب.';
      }
      return 'الغلط وقع وانت بتفك القوس: ضربت العدد اللي بره القوس في الحد اللي جوه، بس إشارة الحد اتقلبت. الضرب في عدد موجب مابيغيرش الإشارة.';
    }
    return 'إشارة الحد ده مش ناتجة من السطر اللي قبله. راجع الضرب أو النقل اللي جابه للسطر ده.';
  }

  /* A term moved to the other side of the equals sign without its sign
     flipping: "3x − 6 = 9" written as "3x = 3". Moving a term changes the
     equation by minus twice that term, which is an exact test. */
  function transpositionCandidates(prev, cur) {
    var out = [];
    if (!prev || prev.kind !== 'equation' || cur.kind !== 'equation') return out;
    var pf = eqForm(prev), cf = eqForm(cur);
    if (!pf.ok || !cf.ok) return out;
    [0, 1].forEach(function (side) {
      splitTerms(prev.sides[side]).forEach(function (term) {
        var tf = formOf(term);
        if (!tf.ok || formIsZero(tf)) return;
        var moved = formSub(pf, formScale(tf, R(2)));
        if (!sameForm(cf, moved)) return;
        var landed = cur.sides[1 - side];
        out.push({
          typeId: 'sign',
          confidence: 0.93,
          span: [landed.start, landed.end],
          sideIdx: 1 - side,
          subtype: 'نقل الحد من غير ما تقلب إشارته',
          note: 'حد اتنقل من طرف لطرف من غير ما إشارته تتقلب. القاعدة: اللي بيتنقل بيقلب إشارته، فالرقم اللي في الطرف التاني المفروض يتغير في الاتجاه التاني.'
        });
      });
    });
    return out;
  }

  /* ---- hypothesis 2: the operators ran in another order --------------- */
  /* Flatten an expression into [atom, op, atom, op, atom ...], descending
     through every operator. A bracket or a leading minus stays whole, so
     the atoms are the pieces a student would say out loud. */
  function flatChain(ast, out) {
    out = out || [];
    if (ast.t === 'group' || ast.t === 'neg' || ast.t === 'num' || ast.t === 'var') { out.push(ast); return out; }
    if (ast.t === 'op' && ast.op !== '^') {
      flatChain(ast.l, out);
      out.push({ op: ast.op, opStart: ast.opStart });
      flatChain(ast.r, out);
      return out;
    }
    out.push(ast);
    return out;
  }

  function foldChain(chain, dir) {
    var atoms = [], ops = [];
    chain.forEach(function (p, i) { if (i % 2 === 0) atoms.push(p); else ops.push(p); });
    var vals = atoms.map(function (a) {
      return numericForm(formOf(a));
    });
    if (vals.some(function (v) { return v === null; })) return null;
    function apply(a, op, b) {
      if (op === '+') return rAdd(a, b);
      if (op === '-') return rSub(a, b);
      if (op === '*') return rMul(a, b);
      if (op === '/') return rDiv(a, b);
      return null;
    }
    if (dir === 'right') {
      var acc = vals[vals.length - 1];
      for (var i = ops.length - 1; i >= 0; i--) acc = apply(vals[i], ops[i].op, acc);
      return acc;
    }
    var acc2 = vals[0];
    for (var k = 0; k < ops.length; k++) acc2 = apply(acc2, ops[k].op, vals[k + 1]);
    return acc2;
  }

  /* Write an expression back out as text with no brackets, so it can be
     read again the way a student reads it after dropping them. */
  function flattenText(ast) {
    if (!ast) return '';
    if (ast.t === 'num') return String(rNum(ast.v));
    if (ast.t === 'var') return ast.name;
    if (ast.t === 'neg') return '-' + flattenText(ast.a);
    if (ast.t === 'group') return flattenText(ast.e);
    if (ast.t === 'op') return flattenText(ast.l) + ast.op + flattenText(ast.r);
    return '';
  }

  /* "3 x (2 + 4)" written without its brackets is "3*2+4", and that is 10,
     not 18. Dropping a bracket is a re-read of the text, not a tree edit. */
  function evalWithoutBrackets(ast) {
    try {
      return numericValue(parseTokens(tokenize(flattenText(ast))));
    } catch (e) { return null; }
  }

  /* The value of a line read three other ways. 'standard' is the correct
     one; the other two are the readings that produce a wrong number. */
  function evalVariant(ast, variant) {
    if (variant === 'standard') return numericForm(formOf(ast));
    if (variant === 'noBrackets') return evalWithoutBrackets(ast);
    return foldChain(flatChain(ast), variant === 'right' ? 'right' : 'left');
  }

  var PRECEDENCE_VARIANTS = [
    { id: 'right', subtype: 'ضرب اتنفذ قبل قسمة من نفس الدرجة' },
    { id: 'flat', subtype: 'العمليات اتنفذت من الشمال لليمين من غير ترتيب' },
    { id: 'noBrackets', subtype: 'الأقواس اتلغت' }
  ];

  function precedenceCandidates(prev, cur) {
    var out = [];
    var prevSide = prev.sides[0];
    var pv = evalVariant(prevSide, 'standard');
    if (pv === null) return out;

    var targets = [];
    if (cur.kind === 'expr' || cur.kind === 'value') targets.push({ ast: cur.sides[0], side: 0 });
    else if (cur.kind === 'equation') {
      targets.push({ ast: cur.sides[0], side: 0 });
      targets.push({ ast: cur.sides[1], side: 1 });
    }
    var hasBracket = /[()\[\]]/.test(String(prev.masked || ''));
    targets.forEach(function (t) {
      var cv = numericValue(t.ast);
      if (cv === null || rEq(cv, pv)) return;        /* this side already agrees */
      PRECEDENCE_VARIANTS.forEach(function (v) {
        if (v.id === 'noBrackets' && !hasBracket) return;
        var got = evalVariant(prevSide, v.id);
        if (got === null || rEq(got, pv) || !rEq(got, cv)) return;
        out.push({
          typeId: 'order-of-operations',
          confidence: v.id === 'noBrackets' ? 0.9 : 0.88,
          span: [t.ast.start, t.ast.end],
          sideIdx: t.side,
          variant: v.id,
          subtype: v.subtype,
          note: 'الضرب والقسمة (والجمع والطرح) من نفس الدرجة وبتتنفذ من الشمال لليمين، والأقواس بتتحسب الأول. في السطر ده العملية اتنفذت بترتيب تاني، فالناتج مش ناتج السطر اللي قبله.'
        });
      });
    });
    return out;
  }

  /* ---- hypothesis 5: an expansion lost a product ---------------------- */
  /* Two shapes, and both are one edit away from the expansion the student
     should have got, so the test is exact rather than a guess:

       a(b + c)  written  ab + c            one product never happened
       (x + a)(x + b), (x + a)^2            the cross products never happened

     The expansion is built from the bracket in the student's own previous
     line, the fault is removed from it, and the result is compared with the
     line the student actually wrote. */
  function innerTermsOf(groupNode) {
    return splitTerms(groupNode.e).map(formOf);
  }

  function sameForm(a, b) {
    var r = formProportional(a, b);
    return !!r && rEq(r, ONE);
  }

  function expansionCandidates(prev, cur) {
    var out = [];
    if (!prev || !prev.sides) return out;

    cur.sides.forEach(function (curSide, sideIdx) {
      var curForm = formOf(curSide);
      if (!curForm.ok) return;
      var span = [curSide.start, curSide.end];

      prev.sides.forEach(function (prevSide) {
        var whole = formOf(prevSide);
        if (!whole.ok) return;
        eachNode(prevSide, function (node) {
          if (node.t !== 'op') return;
          var nodeForm = formOf(node);
          if (!nodeForm.ok) return;

          if (node.op === '*') {
            var constSide = null, groupSide = null;
            var lf = numericForm(formOf(node.l)), rf = numericForm(formOf(node.r));
            if (lf !== null && node.r.t === 'group') { constSide = lf; groupSide = node.r; }
            else if (rf !== null && node.l.t === 'group') { constSide = rf; groupSide = node.l; }
            if (constSide !== null && groupSide) {
              /* a(b + c): every inner term must be multiplied by a. A purely
                 numeric bracket is left to the order-of-operations reading,
                 which is the same fault named the way it was taught. */
              if (!Object.keys(variablesIn(groupSide.e)).length) return;
              var inner = innerTermsOf(groupSide);
              if (inner.length < 2) return;
              for (var k = 0; k < inner.length; k++) {
                var one = formScale(inner[k], constSide);
                /* that term left unmultiplied */
                var bad = formAdd(formSub(nodeForm, one), inner[k]);
                if (sameForm(curForm, formAdd(formSub(whole, nodeForm), bad))) {
                  out.push({
                    typeId: 'distribution',
                    confidence: 0.92,
                    span: span,
                    sideIdx: sideIdx,
                    subtype: 'العدد اللي بره القوس ماضربش في كل الحدود',
                    note: M('القوس جواه {n} حدود، والعدد اللي بره القوس لازم يتضرب في كل واحد منهم. السطر ده فيه حد جوه القوس ما اتحسبش معاه الضرب.', { n: inner.length })
                  });
                  return;
                }
                /* that product never written */
                var dropped = formSub(nodeForm, one);
                if (sameForm(curForm, formAdd(formSub(whole, nodeForm), dropped))) {
                  out.push({
                    typeId: 'distribution',
                    confidence: 0.9,
                    span: span,
                    sideIdx: sideIdx,
                    subtype: 'حد من القوس اتنسي في التوزيع',
                    note: M('القوس جواه {n} حدود، والسطر ده فيه {m} بس. حد من جوه القوس مااتكتبش بعد الضرب.', { n: inner.length, m: inner.length - 1 })
                  });
                  return;
                }
              }
              return;
            }
            /* (a + b)(c + d): the cross products are the ones students drop */
            if (node.l.t === 'group' && node.r.t === 'group') {
              binomialVariant(node.l, node.r, curForm, whole, nodeForm, span, sideIdx, false, out);
            } else if (node.l.t === 'group' && node.r.t === 'op' && node.r.op === '^' && node.r.r.t === 'num' && rEq(node.r.r.v, R(2))) {
              binomialVariant(node.l, node.r.l, curForm, whole, nodeForm, span, sideIdx, true, out);
            } else if (node.r.t === 'group' && node.l.t === 'op' && node.l.op === '^' && node.l.r.t === 'num' && rEq(node.l.r.v, R(2))) {
              binomialVariant(node.r, node.l.l, curForm, whole, nodeForm, span, sideIdx, true, out);
            }
            return;
          }
          if (node.op === '^' && node.r.t === 'num' && rEq(node.r.v, R(2)) && node.l.t === 'group') {
            binomialVariant(node.l, node.l, curForm, whole, nodeForm, span, sideIdx, true, out);
          }
        });
      });
    });
    return out;
  }

  /* the expansion of two sums, with every cross product removed: the shape
     of "(x + 3)(x − 2) = x² − 6" and "(x + 3)² = x² + 9" */
  function binomialVariant(ga, gb, curForm, whole, nodeForm, span, sideIdx, isSquare, out) {
    var A = innerTermsOf(ga), B = innerTermsOf(gb);
    if (A.length < 2 || B.length < 2) return;
    var expected = formZero(), diag = formZero();
    A.forEach(function (a, i) {
      B.forEach(function (b, j) {
        var p = formMul(a, b);
        if (!p.ok) return;
        expected = formAdd(expected, p);
        if ((i === 0 && j === 0) || (i === A.length - 1 && j === B.length - 1)) diag = formAdd(diag, p);
      });
    });
    var crossCount = A.length * B.length - 2;
    if (crossCount <= 0) return;
    /* (x − 5)² written x² − 25 is the same lost middle term, with the second
       square written as a difference of squares instead of a square */
    var signed = null;
    if (isSquare && A.length === 2) {
      signed = formZero();
      A.forEach(function (t, i) {
        var sq = formMul(t, t);
        if (!sq.ok) return;
        if (i === 0) signed = formAdd(signed, sq);
        else signed = formAdd(signed, rNum(t.terms[''] || ZERO) < 0 ? formScale(sq, rNeg(ONE)) : sq);
      });
      if (sameForm(curForm, formAdd(formSub(whole, nodeForm), signed))) {
        out.push({
          typeId: 'square',
          confidence: 0.92,
          span: span,
          sideIdx: sideIdx,
          subtype: 'مربع القوس اتكتب فرق مربعين',
          note: 'مربع القوس مش فرق بين مربعين. (a − b)² فيها الحد الأوسط كمان، وإشارته سالبة. السطر ده فيه المربعين بس.'
        });
        return;
      }
    }
    if (!sameForm(curForm, formAdd(formSub(whole, nodeForm), diag))) return;
    out.push({
      typeId: isSquare ? 'square' : 'distribution',
      confidence: 0.93,
      span: span,
      sideIdx: sideIdx,
      subtype: isSquare ? 'مربع القوس من غير الحد الأوسط' : 'ضرب القوسين من غير الحدود المتقاطعة',
      note: isSquare
        ? 'مربع القوس فيه تلات حدود: مربع الأول، ومربع التاني، والحد الأوسط اللي هو ضعف حاصل ضربهما. السطر ده فيه الأول والتاني بس.'
        : 'ضرب قوسين معناه إن كل حد في الأول بيتضرب في كل حد في التاني. السطر ده فيه طرفي القوسين بس، والحدود المتقاطعة ناقصة.'
    });
  }

  /* a line like "7 × 8 = 54": numbers on both sides, not equal */
  function arithmeticStatementCandidate(cur, isLast, asksValue) {
    var out = [];
    var st = plainStatement(cur);
    if (!st || st.true_) return out;
    var rhsNode = cur.sides[1];
    out.push({
      typeId: 'arithmetic',
      confidence: 0.9,
      span: [rhsNode.start, rhsNode.end],
      sideIdx: 1,
      subtype: 'الحساب في السطر ده غلط',
      note: (isLast && asksValue)
        ? 'الطرفين في السطر ده مش متساويين. راجع العملية الحسابية في السطر ده بنفسك.'
        : M('الطرفين في السطر ده مش متساويين: {lhs} = {val}، وانت كتبت {got}.', {
            lhs: showMath(cur.masked.slice(cur.sides[0].start, cur.sides[0].end)),
            val: rText(st.lhs), got: rText(st.rhs)
          })
    });
    return out;
  }

  /* ---- hypothesis 6: the arithmetic itself is wrong ------------------- */
  /* Not a rule about algebra: the operations were set up right and the
     numbers came out wrong. It is stated only when the engine can point at
     the exact piece, and the correct value is only printed when the piece is
     a step, never when it is the final answer the tool must not give. */
  function arithmeticCandidates(prev, cur, isLast, asksValue) {
    var out = [];
    if (!cur || !cur.sides) return out;

    /* (a) a statement with numbers on both sides that is not true:
           "7 × 8 = 54" */
    var stc = arithmeticStatementCandidate(cur, isLast, asksValue);
    if (stc.length) return stc;

    /* (b) a value that does not equal the value of the line above it */
    if (prev && (cur.kind === 'value' || cur.kind === 'expr') && (prev.kind === 'value' || prev.kind === 'expr')) {
      var pv = numericValue(prev.sides[0]), cv = numericValue(cur.sides[0]);
      if (pv !== null && cv !== null && !rEq(pv, cv)) {
        out.push({
          typeId: 'arithmetic',
          confidence: 0.84,
          span: [cur.sides[0].start, cur.sides[0].end],
          sideIdx: 0,
          subtype: 'ناتج العملية غلط',
          note: (isLast && asksValue)
            ? 'السطر ده مش بيساوي السطر اللي قبله. راجع العملية الحسابية.'
            : M('السطر اللي قبله بيساوي {val}، وانت كتبت {got}. العملية الحسابية هي اللي غلط، مش الخطوة.', { val: rText(pv), got: rText(cv) })
        });
      }
    }

    /* (c) the equation kept its shape and only the number moved wrong:
           "2x + 3 = 11" then "2x = 5" */
    if (prev && prev.kind === 'equation' && cur.kind === 'equation') {
      var a = formLinear(eqForm(prev)), b = formLinear(eqForm(cur));
      if (a && b && a.v && a.v === b.v && rEq(a.k, b.k) && !rEq(a.c, b.c)) {
        out.push({
          typeId: 'arithmetic',
          confidence: 0.82,
          span: [cur.sides[1].start, cur.sides[1].end],
          sideIdx: 1,
          subtype: 'نقل الحد والحساب غلط',
          note: 'المعادلة لسه على نفس الشكل، بس الرقم اللي على الطرف التاني مش ناتج النقل الصح. راجع الجمع أو الطرح في الخطوة دي.'
        });
      }
      /* (d) divided both sides and the quotient is wrong: "2x = 8" then
             "x = 5". A student who did not divide at all writes the other
             side unchanged ("x = 8"), which is a different fault and is left
             to the honest "I cannot name it" answer. */
      if (a && b && a.v && b.v === a.v && rEq(b.k, ONE) && !rIsZero(a.k) && !rEq(b.c, a.c)) {
        var wantC = rDiv(a.c, a.k);
        if (wantC && !rEq(b.c, wantC)) {
          out.push({
            typeId: 'arithmetic',
            confidence: 0.86,
            span: [cur.sides[1].start, cur.sides[1].end],
            sideIdx: 1,
            subtype: 'قسمة الطرفين',
            note: 'الخطوة دي قسمة الطرفين على نفس العدد، والقسمة مش مظبوطة. راجعها بنفسك.'
          });
        }
      }
    }
    return out;
  }

  /* ---- hypothesis 7: fractions added without a common denominator ----- */
  /* "1/2 + 1/3 = 2/5": the numerators were added and so were the
     denominators. The test is the naive result itself, computed from the
     fractions the student wrote, so it only fires on that exact shape. */
  function fractionCandidates(prev, cur) {
    var out = [];
    if (!prev || prev.kind !== 'expr' && prev.kind !== 'value') return out;
    var terms = splitTerms(prev.sides[0]);
    var parts = [];
    terms.forEach(function (t) {
      var sign = ONE, node = t;
      if (t.t === 'neg') { sign = rNeg(ONE); node = t.a; }
      if (node.t !== 'op' || node.op !== '/') return;
      var n = numericValue(node.l), d = numericValue(node.r);
      if (n === null || d === null || rIsZero(d)) return;
      parts.push({ sign: sign, n: n, d: d });
    });
    if (parts.length < 2) return out;
    var cv = numericValue(cur.sides[0]);
    if (cv === null) return out;
    /* two ways a student skips the common denominator: adding the
       denominators, or adding them with the signs of the numerators
       ("3/4 − 1/2 = 2/2") */
    var num = ZERO, denAdd = ZERO, denSub = ZERO;
    parts.forEach(function (p) {
      num = rAdd(num, rMul(p.sign, p.n));
      denAdd = rAdd(denAdd, p.d);
      denSub = rAdd(denSub, rMul(p.sign, p.d));
    });
    var naive = rDiv(num, denAdd);
    var naiveSub = rDiv(num, denSub);
    if ((!naive || !rEq(naive, cv)) && (!naiveSub || !rEq(naiveSub, cv))) return out;
    out.push({
      typeId: 'fraction',
      confidence: 0.93,
      span: [cur.sides[0].start, cur.sides[0].end],
      sideIdx: 0,
      subtype: 'الكسور اتجمعت من غير مقام مشترك',
      note: M('الكسور في السطر ده مقاماتها مختلفة ({d})، فمينفعش تتجمع كده. لازم توحّد المقام الأول، وبعدها تجمع البسوط بس.', { d: parts.map(function (p) { return rText(p.d); }).join('، ') })
    });
    return out;
  }

  /* ---- hypothesis 8: unlike terms combined ---------------------------- */
  /* "2x + 3" written "5x": the number and the term with x were added
     together as if they were the same kind of thing. */
  function likeTermCandidates(prev, cur) {
    var out = [];
    if (!prev || (prev.kind !== 'expr' && prev.kind !== 'value')) return out;
    var a = formLinear(formOf(prev.sides[0])), b = formLinear(formOf(cur.sides[0]));
    if (!a || !b || !a.v || b.v !== a.v) return out;
    if (rIsZero(a.c) || rIsZero(a.k)) return out;
    var total = rAdd(a.k, a.c);
    if (rIsZero(b.c) && rEq(b.k, total)) {
      out.push({
        typeId: 'like-terms',
        confidence: 0.93,
        span: [cur.sides[0].start, cur.sides[0].end],
        sideIdx: 0,
        subtype: 'حد فيه متغير اتجمع مع رقم',
        note: M('{k} و {c} مش حدود متشابهة: واحد فيهم معاه {v} والتاني رقم لوحده، فمينفعش يتجمعوا في حد واحد.', { k: rText(a.k) + a.v, c: rText(a.c), v: a.v })
      });
    } else if (rIsZero(b.k) && rEq(b.c, total)) {
      out.push({
        typeId: 'like-terms',
        confidence: 0.93,
        span: [cur.sides[0].start, cur.sides[0].end],
        sideIdx: 0,
        subtype: 'حد فيه متغير اتحول لرقم بالجمع',
        note: M('{k} و {c} مش حدود متشابهة، فمينفعش يتجمعوا في رقم واحد.', { k: rText(a.k) + a.v, c: rText(a.c) })
      });
    }
    return out;
  }

  /* write a slice of the student's own line for a sentence */
  function showMath(text) {
    return String(text == null ? '' : text).replace(/\*/g, '×').replace(/\//g, '÷');
  }

  /* =================================================================== */
  /* 10. The pipeline                                                    */
  /* =================================================================== */
  /* did the working actually arrive at the answer? An expression question
     needs a line that states the value of the whole expression; an equation
     needs its variable isolated with a value on the other side. Anything else
     is a solution that stopped halfway, which is its own state, not one of the
     four mistake types. */
  /* a line that states a value: a number, a single fraction, or the right
     side of "x = 4". "30 + 4" is not one: the addition has not been done. */
  function simpleValue(ast) {
    if (!ast) return false;
    if (ast.t === 'num') return true;
    if (ast.t === 'neg') return simpleValue(ast.a);
    if (ast.t === 'op' && ast.op === '/') return numericValue(ast) !== null;
    return false;
  }

  function statedValue(line) {
    if (!line) return null;
    if (line.kind === 'value') return numericValue(line.sides[0]);
    if (line.kind === 'expr' && simpleValue(line.sides[0])) return numericValue(line.sides[0]);
    if (line.kind === 'equation') return numericValue(line.sides[1]);
    return null;
  }

  function finishedWorking(questionLine, parsed, target, questionValue) {
    if (!questionLine) return true;                 /* no question written: nothing to hold it against */
    if (questionLine.kind === 'expr') {
      if (questionValue === null) return true;
      for (var i = parsed.length - 1; i >= 0; i--) {
        var v = statedValue(parsed[i]);
        if (v !== null && rEq(v, questionValue)) return true;
      }
      return false;
    }
    if (questionLine.kind === 'equation') {
      var want = {};
      Object.keys(variablesIn(questionLine.sides[0])).concat(Object.keys(variablesIn(questionLine.sides[1])))
        .forEach(function (k) { want[k] = 1; });
      if (Object.keys(want).length > 1) return true;   /* two unknowns: "solved for x" is a valid answer */
      var tq = (target && target.kind !== 'unknown' && target.text) ? squash(target.text) : null;
      for (var j = 0; j < parsed.length; j++) {
        var p = parsed[j];
        if (p.kind !== 'equation') continue;
        if (numericValue(p.sides[1]) === null) continue;
        var lhsText = squash(p.masked.slice(p.sides[0].start, p.sides[0].end));
        if (tq && lhsText === tq) return true;
        var lv = Object.keys(variablesIn(p.sides[0]));
        if (lv.length === 1 && want[lv[0]] && lhsText === squash(lv[0])) return true;
      }
      return false;
    }
    return true;                                    /* prose question: do not claim it is unfinished */
  }

  function blank(s) { return String(s == null ? '' : s); }

  function diagnose(input) {
    input = input || {};
    var question = blank(input.problem).trim();
    var raw = Array.isArray(input.working) ? input.working : blank(input.working).split(/\r?\n/);
    var lines = raw.map(function (l) { return String(l).trim(); }).filter(function (l) { return l.length > 0; });

    var result = {
      ok: true, status: 'unknown', typeId: null, typeLabel: null, subtype: '',
      confidence: 0, line: null, lineText: '', span: '', spanStart: 0, spanEnd: 0,
      quote: '', note: '', whyNot: [], clarify: null, alternatives: [],
      checks: [], reason: '', question: question, lines: lines, target: null
    };

    if (!lines.length) {
      result.ok = false;
      result.reason = 'مفيش سطور أتحللها.';
      return result;
    }

    var parsed = [];
    lines.forEach(function (text, idx) {
      var p = parseLine(text);
      p.origLine = idx + 1;
      if (p.kind === 'chain' && p.sides && p.sides.length > 1) {
        /* every segment of a chain is compared with the one before it, but
           the line number reported back is the student's own line */
        p.sides.forEach(function (side) {
          parsed.push({
            kind: side.t === 'num' ? 'value' : 'expr',
            sides: [side], masked: p.masked, norm: p.norm, raw: p.raw,
            quantities: p.quantities, unit: p.unit, origLine: idx + 1, chain: true
          });
        });
      } else {
        parsed.push(p);
      }
    });
    var target = extractTarget(question);
    result.target = target.kind === 'unknown' ? null : { kind: target.kind, text: target.text || '' };

    var questionLine = question ? parseLine(question) : null;
    var startable = questionLine && (questionLine.kind === 'equation' || questionLine.kind === 'expr' || questionLine.kind === 'value');
    /* a word problem is readable enough to check units against, even though
       its maths is in prose */
    var questionHasQuantities = !!question && findQuantities(normalize(question)).length > 0;
    /* a question it can pull a target out of ("أوجد 2x لو 3x = 12") is
       readable enough to hold the answer against, even though the whole
       sentence is not an equation */
    var questionReadable = !question || startable || questionHasQuantities || (target && target.kind !== 'unknown');

    /* --- 1. step by step: does each line follow from the one before? --- */
    var prev = startable ? questionLine : null;
    var prevLabel = startable ? 'المسألة' : null;
    var firstBreak = null;
    var sawUnknown = null;
    var allGood = true;
    /* the running expression for the one-operation-per-line style */
    var running = (questionLine && questionLine.kind === 'expr' && !Object.keys(variablesIn(questionLine.sides[0])).length)
      ? squash(questionLine.masked) : null;
    var questionValue = running ? numericValue(questionLine.sides[0]) : null;
    var stepStyle = false;

    for (var i = 0; i < parsed.length; i++) {
      var cur = parsed[i];
      if (cur.kind === 'prose' || cur.kind === 'empty') {
        result.checks.push({ line: cur.origLine, from: prevLabel || '-', relation: 'unparsed', detail: cur.error || 'سطر مش رياضي' });
        if (!sawUnknown) sawUnknown = { line: cur.origLine, why: 'السطر ده مش مكتوب كمعادلة ولا كعملية حسابية أقدر أقراها' };
        prev = null; prevLabel = null;
        allGood = false;
        continue;
      }
      /* a unit conversion line stands on its own: it is not a step from the
         line above, and the line below does not follow from it as an equation */
      if (isConversionLine(cur)) {
        result.checks.push({ line: cur.origLine, from: prevLabel || '-', relation: 'conversion', detail: 'تحويل وحدة' });
        prev = null; prevLabel = null;
        continue;
      }
      if (running) {
        var st = plainStatement(cur);
        var lhs = st ? squash(cur.masked.slice(cur.sides[0].start, cur.sides[0].end)) : null;
        if (st && lhs && running.indexOf(lhs) >= 0) {
          stepStyle = true;
          if (st.true_) {
            running = running.replace(lhs, squash(rText(st.rhs)));
            result.checks.push({ line: cur.origLine, from: prevLabel || '-', relation: 'step', detail: 'خطوة جزئية' });
          } else {
            allGood = false;
            if (!sawUnknown) sawUnknown = { line: cur.origLine, why: M('حساب السطر ده مش مطابق: {lhs} = {val}، وانت كتبت {got}', { lhs: showMath(lhs), val: rText(st.lhs), got: rText(st.rhs) }) };
            result.checks.push({ line: cur.origLine, from: prevLabel || '-', relation: 'step-wrong', detail: 'خطوة جزئية غلط' });
            if (!firstBreak) {
              var stc0 = arithmeticStatementCandidate(cur, i === parsed.length - 1,
                !!(questionLine && (questionLine.kind === 'expr' || questionLine.kind === 'value')));
              stc0.forEach(function (c) { c.lineIdx = cur.origLine - 1; });
              firstBreak = { index: i, line: cur.origLine, relation: { kind: 'break' }, candidates: stc0, prevLine: prev, curLine: cur };
            }
          }
          prev = null; prevLabel = null;
          continue;
        }
      }
      if (!prev) { prev = cur; prevLabel = 'سطر ' + cur.origLine; continue; }

      var rel = relation(prev, cur);
      result.checks.push({ line: i + 1, from: prevLabel, relation: rel.kind, detail: rel.why || '' });

      if (rel.kind === 'break' || rel.kind === 'answer-wrong') {
        allGood = false;
        if (!firstBreak) {
          var isLastLine = (i === parsed.length - 1);
          var quadStep = !!rel.quadratic;
          var asksValue = !!(questionLine && (questionLine.kind === 'expr' || questionLine.kind === 'value'));
          var cands = signCandidates(prev, cur)
            .concat(transpositionCandidates(prev, cur))
            .concat(precedenceCandidates(prev, cur))
            .concat(expansionCandidates(prev, cur))
            .concat(fractionCandidates(prev, cur))
            .concat(likeTermCandidates(prev, cur))
            .concat(arithmeticCandidates(prev, cur, isLastLine, asksValue));
          cands.forEach(function (c) { c.lineIdx = cur.origLine - 1; });
          if (rel.kind === 'answer-wrong') {
            var ac = answerSignCandidate(prev, cur);
            if (ac) { ac.lineIdx = i; cands.push(ac); }
          }
          firstBreak = { index: i, line: cur.origLine, relation: rel, candidates: cands, quadratic: quadStep, prevLine: prev, curLine: cur };
        }
      } else if (rel.kind === 'unknown') {
        if (!sawUnknown) sawUnknown = { line: cur.origLine, why: rel.why, limit: !!rel.limit };
        allGood = false;
      }
      prev = cur; prevLabel = 'سطر ' + cur.origLine;
    }

    /* every line follows the one before it, but did the working arrive? */
    var finished = true, unfinishedWhy = '';
    if (allGood && parsed.length && !finishedWorking(questionLine, parsed, target, questionValue)) {
      finished = false;
      var vlist = (questionLine && questionLine.kind === 'equation')
        ? Object.keys(variablesIn(questionLine.sides[0])).concat(Object.keys(variablesIn(questionLine.sides[1])))
        : [];
      if (questionLine && questionLine.kind === 'expr' && running) {
        unfinishedWhy = M('السطور كلها ماشية صح، بس الحل لسه ماوصلش للنتيجة. فاضل خطوة فيها {rest}.',
          { rest: String(running).replace(/\*/g, '×').replace(/\//g, '÷') });
      } else {
        var vv = vlist.length ? vlist[0] : 'x';
        unfinishedWhy = M('السطور كلها ماشية صح، بس {v} لسه مش لوحده. فاضل خطوة أخيرة تكتب فيها {v} = كام.', { v: vv });
      }
    }

    /* Which hypotheses were actually evaluated here? A reason is only
       printed for a type whose test ran: ruling a type out with a claim the
       engine never checked is the one thing it must not do. */
    function audit() {
      var ran = {
        sign: false, 'order-of-operations': false, distribution: false, square: false,
        fraction: false, 'like-terms': false, unit: false, 'misread-question': false, arithmetic: false
      };
      ran.unit = parsed.some(function (p) { return p.kind !== 'prose' && p.kind !== 'empty'; });
      ran['misread-question'] = !!(target && target.kind !== 'unknown');
      if (firstBreak && firstBreak.prevLine && firstBreak.curLine) {
        var pb = firstBreak.prevLine, cb = firstBreak.curLine;
        if (pb.sides && cb.sides) {
          ran.sign = true;
          ran.arithmetic = true;
          ran['order-of-operations'] = numericValue(pb.sides[0]) !== null;
          var pf2 = formOf(pb.sides[0]), cf2 = formOf(cb.sides[0]);
          ran.distribution = pf2.ok && cf2.ok;
          ran.square = pf2.ok && cf2.ok;
          ran.fraction = pf2.ok;
          ran['like-terms'] = pf2.ok && cf2.ok;
        }
      }
      return ran;
    }

    /* --- 2. independent checks that do not need two lines ------------- */
    var unitCands = [];
    parsed.forEach(function (line) {
      unitCandidates(question, line, line.origLine - 1).forEach(function (c) { c.lineIdx = line.origLine - 1; unitCands.push(c); });
    });
    var misCands = misreadCandidates(question, parsed, lines);

    /* --- 3. pick the earliest fault, then the strongest at that line --- */
    var pool = [];
    if (firstBreak) pool = pool.concat(firstBreak.candidates);
    pool = pool.concat(unitCands, misCands);

    var chosen = null;
    if (pool.length) {
      pool.sort(function (a, b) {
        if (a.lineIdx !== b.lineIdx) return a.lineIdx - b.lineIdx;
        return b.confidence - a.confidence;
      });
      chosen = pool[0];
    }

    if (!chosen) {
      var targetHolds = !!(target && target.kind === 'expression' && target.ast &&
        Object.keys(variablesIn(target.ast)).length);
      if (allGood && parsed.length && (!questionReadable || (!startable && !questionHasQuantities && !targetHolds))) {
        /* the steps hold together, but there is no readable question to hold
           them against, so "correct" would be a claim the engine cannot make */
        result.status = 'unknown';
        result.line = parsed.length;
        result.lineText = lines[parsed.length - 1];
        result.reason = 'خطواتك متسقة مع بعضها، بس السؤال مش مكتوب بشكل أقدر أقراه كمعادلة أو عملية، فمش قادر أتأكد إن الإجابة هي اللي مطلوبة.';
        result.note = result.reason;
        result.whyNot = whyNotFor(null, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
        return result;
      }
      /* a question with two unknowns: "solved for x" can be a valid answer,
         and the engine cannot know which one was wanted */
      var qVars = (questionLine && questionLine.kind === 'equation')
        ? Object.keys(variablesIn(questionLine.sides[0])).concat(Object.keys(variablesIn(questionLine.sides[1])))
        : [];
      var qUniq = qVars.filter(function (v, i) { return qVars.indexOf(v) === i; });
      if (allGood && parsed.length && qUniq.length > 1) {
        result.status = 'unknown';
        result.line = parsed.length;
        result.lineText = lines[parsed.length - 1];
        result.reason = M('السؤال فيه أكتر من متغير ({v})، فمش عارف المطلوب إيه بالظبط: حل لـ{v1} ولا قيمة عددية. الخطوات نفسها متسقة، بس مش بقدر أقول إن دي الإجابة.', { v: qUniq.join('، '), v1: qUniq[0] });
        result.note = result.reason;
        result.whyNot = whyNotFor(null, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
        return result;
      }
      if (allGood && parsed.length && !finished) {
        result.status = 'incomplete';
        result.line = parsed.length;
        result.lineText = lines[parsed.length - 1];
        result.confidence = 0.8;
        result.reason = unfinishedWhy;
        result.note = unfinishedWhy;
        result.whyNot = [];
        return result;
      }
      /* a word problem is not a solved word problem: the engine checked that
         the lines follow each other, not that the maths answers the story */
      if (allGood && parsed.length && !startable && !targetHolds) {
        result.status = 'unknown';
        result.line = parsed.length;
        result.lineText = lines[parsed.length - 1];
        result.reason = 'السطور كلها بتتبع بعضها، والحساب متسق. السؤال مسألة كلامية: المحرّك بيتحقق من الحساب والوحدات في سطورك، مش من إنك حلّيت المسألة صح.';
        result.note = result.reason;
        result.whyNot = whyNotFor(null, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
        return result;
      }
      if (allGood && parsed.length) {
        result.status = 'correct';
        result.reason = !question
          ? 'السطور كلها متساوية مع بعضها خطوة بخطوة، ومفيش غلط في التحويلات. (مفيش سؤال مكتوب، فمش بقدر أقول لو الإجابة هي المطلوبة.)'
          : (startable
            ? 'كل سطر بيتبع اللي قبله، والإجابة مطابقة للمطلوب. مفيش غلط من الأنواع المنشورة في السطور دي.'
            : 'كل سطر بيتبع اللي قبله، وآخر سطر بيجاوب على الكمية اللي السؤال طالبها.');
        result.line = parsed.length;
        result.lineText = lines[parsed.length - 1];
        result.note = result.reason;
        result.confidence = 0.85;
        result.whyNot = whyNotFor(null, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
        return result;
      }
      result.status = 'unknown';
      if (firstBreak) {
        /* the step does not follow, and none of the four single-fault
           hypotheses explains it: say where and say so */
        result.line = firstBreak.line;
        result.lineText = lines[firstBreak.line - 1] || '';
        result.span = result.lineText;
        result.spanStart = 0;
        result.spanEnd = result.lineText.length;
        result.reason = firstBreak.quadratic
          ? M('السطر {a} فيه معادلة من الدرجة التانية. المحرّك بيفك الأقواس ويتحقق من الخطوات، بس مش بيحكم على مجموعة حل معادلة من الدرجة التانية: مفيش ولا نوع من الأنواع المنشورة بيفسّر الاختلاف ده.', { a: result.line })
          : M('السطر {a} مش ناتج عن السطر اللي قبله، ومش قادر أسمّي الغلط من الأنواع المنشورة: مفيش إشارة واحدة اتقلبت، ومفيش ترتيب تنفيذ بيعطي الناتج ده، ومفيش تحويل وحدة ناقص، ومفيش حساب غلط في السطر نفسه يفسّره.', { a: result.line });
      } else {
        result.reason = sawUnknown
          ? (sawUnknown.limit
              ? M('مش قادر أحكم على السطر {a}: {why}.', { a: sawUnknown.line, why: sawUnknown.why })
              : M('الغلط في سطر {a}، ومش قادر أحدد نوعه من الأنواع المنشورة: {why}.', { a: sawUnknown.line, why: sawUnknown.why }))
          : 'السطور مش كفاية للحكم.';
        if (sawUnknown) { result.line = sawUnknown.line; result.lineText = lines[sawUnknown.line - 1] || ''; }
      }
      result.note = result.reason;
      result.whyNot = whyNotFor(null, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
      return result;
    }

    /* --- 4. describe the chosen fault --------------------------------- */
    var lineText = lines[chosen.lineIdx];
    result.status = 'mistake';
    result.typeId = chosen.typeId;
    result.typeLabel = TYPE_LABEL[chosen.typeId] || chosen.typeId;
    result.subtype = chosen.subtype || '';
    result.confidence = chosen.confidence;
    result.line = chosen.lineIdx + 1;
    result.lineText = lineText;
    result.span = lineText.slice(chosen.span[0], chosen.span[1]);
    result.spanStart = chosen.span[0];
    result.spanEnd = chosen.span[1];
    result.quote = lineText;
    result.note = chosen.note || '';

    /* --- 5. alternatives and the one question that separates them ------ */
    var alts = pool.filter(function (c) { return c !== chosen; });
    var seenTypes = {};
    result.alternatives = alts.filter(function (c) {
      if (seenTypes[c.typeId]) return false;
      seenTypes[c.typeId] = 1;
      return c.confidence >= chosen.confidence - 0.2;
    }).map(function (c) { return { typeId: c.typeId, confidence: c.confidence, subtype: c.subtype }; });

    if (chosen.typeId === 'order-of-operations' && chosen.variant === 'right') {
      result.alternatives.push({ typeId: 'misread-question', confidence: chosen.confidence - 0.08, subtype: 'قرا العملية كأنها حاجة واحدة' });
      result.clarify = {
        question: 'في السطر اللي قبله، انت قريت العملية كأنها حاجة واحدة، ولا نفّذت الضرب الأول قبل القسمة؟',
        option_1: { text: 'قريتها كأنها حاجة واحدة', type: 'قراءة السؤال غلط' },
        option_2: { text: 'عملت الضرب الأول', type: 'ترتيب العمليات' },
        note: M('الاحتمالين بيوصّلوا لنفس الناتج الغلط، وإجابتك هي اللي بتفرّق بينهم.')
      };
    } else if (result.alternatives.length) {
      var second = result.alternatives[0];
      if (second.confidence >= chosen.confidence - 0.12) {
        result.clarify = {
          question: M('في السطر {a}، إيه اللي حصل بالظبط؟', { a: result.line }),
          option_1: { text: 'إشارة أو حد اتكتب غلط', type: TYPE_LABEL[chosen.typeId] || chosen.typeId },
          option_2: { text: 'العملية اتنفذت بترتيب تاني', type: TYPE_LABEL[second.typeId] || second.typeId },
          note: M('الاحتمالين قريبين من بعض، وإجابتك بتفرّق بينهم.')
        };
      }
    }

    result.whyNot = whyNotFor(chosen, { question: question, parsed: parsed, unitCands: unitCands, misCands: misCands, ran: audit() });
    return result;
  }

  /* The answer is a single number that does not satisfy the equation above
     it. If its negative does, one sign went missing on the way. */
  function answerSignCandidate(prev, cur) {
    var eqf = eqForm(prev);
    if (!eqf.ok) return null;
    var lin = formLinear(eqf);
    if (!lin || !lin.v) return null;                 /* a line only: a quadratic has two answers */
    var v = lin.v;
    var val = numericValue(cur.sides[0]);
    if (val === null) return null;
    var withVal = formAt(eqf, v, val);
    var withNeg = formAt(eqf, v, rNeg(val));
    if (withVal === null || withNeg === null) return null;
    if (!rIsZero(withVal) && rIsZero(withNeg)) {
      return {
        typeId: 'sign',
        confidence: 0.8,
        span: [cur.sides[0].start, cur.sides[0].end],
        subtype: 'إشارة الإجابة',
        note: 'الإجابة اللي كتبتها مش بتحقق المعادلة اللي فوقها، ونفس الرقم بالإشارة التانية بيحققها. الإشارة هي اللي اتقلبت في الآخر.'
      };
    }
    return null;
  }

  var TYPE_LABEL = {
    'sign': 'خطأ إشارة',
    'order-of-operations': 'ترتيب العمليات',
    'distribution': 'توزيع ناقص',
    'square': 'مربع القوس',
    'fraction': 'جمع كسور غلط',
    'like-terms': 'جمع حدود غير متشابهة',
    'unit': 'خطأ وحدة قياس',
    'misread-question': 'قراءة السؤال غلط',
    'arithmetic': 'غلط حسابي'
  };
  var TYPE_ORDER = ['sign', 'order-of-operations', 'distribution', 'square', 'fraction', 'like-terms', 'unit', 'misread-question', 'arithmetic'];

  /* Why each of the other three types is not the answer, built from the
     checks the engine actually ran. A reason is only printed when the
     engine really tested that hypothesis and it failed. */
  function whyNotFor(chosen, ctx) {
    var out = [];
    var type = chosen ? chosen.typeId : null;
    var ran = ctx.ran || null;
    var anyUnit = ctx.unitCands.length > 0;
    var anyMis = ctx.misCands.length > 0;
    var hasUnits = ctx.parsed.some(function (l) { return l.quantities.length > 0; }) ||
                   (ctx.question && findQuantities(normalize(ctx.question)).length > 0);

    TYPE_ORDER.forEach(function (id) {
      if (id === type) return;
      var reason = '';
      if (ran && ran[id] === false) {
        out.push({ type_id: id, type: TYPE_LABEL[id], reason: 'مقدرتش أجرّب النوع ده على السطر ده، فمش بستبعده.' });
        return;
      }
      if (id === 'sign') reason = 'جربت أقلب إشارة كل حد في السطر، ومفيش إشارة واحدة لو اتقلبت السطر كان اتبع اللي قبله.';
      else if (id === 'order-of-operations') reason = 'جربت ترتيبات التنفيذ الممكنة (من الشمال لليمين، من اليمين، ومن غير أقواس) ومفيش ترتيب طلع نفس الناتج اللي كتبته.';
      else if (id === 'distribution') reason = 'جربت أفك الأقواس وأشيل حد واحد من الحدود الناتجة، ومفيش حد ناقص يفسّر السطر ده.';
      else if (id === 'square') reason = 'جربت أحسب الحد الأوسط في مربع القوس، والسطر مش ناقص الحد الأوسط.';
      else if (id === 'fraction') reason = 'مفيش كسور بمقامات مختلفة في السطر ده تتجمع بالطريقة الغلط.';
      else if (id === 'like-terms') reason = 'مفيش حد فيه متغير اتجمع مع رقم كأنهم حد واحد.';
      else if (id === 'arithmetic') reason = 'جربت أفسّره كعملية حسابية غلط في نفس السطر، ومفيش عملية غلط تفسّره.';
      else if (id === 'unit') reason = hasUnits
        ? 'الوحدات في السطور دي متسقة، ومفيش تحويل ناقص بين وحدة ووحدة.'
        : 'مفيش وحدات قياس في المسألة ولا في سطورك، فمفيش تحويل يحصل.';
      else if (id === 'misread-question') reason = 'اللي وقفت عنده هو نفس الكمية اللي السؤال طلبها.';
      if (reason) out.push({ type_id: id, type: TYPE_LABEL[id], reason: reason });
    });
    return out;
  }

  /* =================================================================== */
  /* 11. Free text -> question + working                                 */
  /* =================================================================== */
  /* The landing box takes the problem and the steps together, the way a
     student would copy them off paper. If the first line is maths and
     there is more below it, it is the question; otherwise the whole text
     is working and the engine compares the lines with each other only. */
  /* Spaces and sign spelling are ignored when comparing two lines for
     "is this the same line", because a student retypes the question. */
  function looseKey(s) { return normalize(s).toLowerCase().replace(/\s+/g, ''); }

  function split(text, knownQuestion) {
    var lines = String(text == null ? '' : text).split(/\r?\n/)
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length > 0; });
    /* the question is known (the solve screen has it): the student may or may
       not have typed it again above the steps */
    if (knownQuestion) {
      if (lines.length && looseKey(lines[0]) === looseKey(knownQuestion)) lines = lines.slice(1);
      return { problem: knownQuestion, working: lines };
    }
    if (lines.length < 2) return { problem: '', working: lines };
    var first = parseLine(lines[0]);
    var isQuestion = first.kind === 'equation' || first.kind === 'expr';
    if (!isQuestion && first.kind === 'prose') {
      /* a word problem reads as prose: it is the question when it names a
         quantity to find, or when it asks for one ("أوجد 2x لو ...") */
      if (findQuantities(normalize(lines[0])).length >= 2) isQuestion = true;
      else if (ASK_VERBS.test(normalize(lines[0]))) isQuestion = true;
    }
    return isQuestion
      ? { problem: lines[0], working: lines.slice(1) }
      : { problem: '', working: lines };
  }

  /* =================================================================== */
  /* 12. Turning a diagnosis into the card the screens render            */
  /* =================================================================== */
  /* The screens expect one shape: a type, an evidence line with a span,
     three explanation levels, and the reasons the other types are out.
     Everything below is generated from the diagnosis itself, so a problem
     the app has never seen produces the same shape as a stored one. The
     five samples keep their hand-written explanations when the engine
     agrees with them, because a person wrote those on purpose. */
  function levels(simple, medium, full) {
    return { simple: { text: simple }, medium: { text: medium }, full: { text: full } };
  }

  function explainFor(dx) {
    var n = dx.line || 1;
    var span = dx.span ? '«' + dx.span + '»' : '';
    var rule = {
      'sign': 'القاعدة: ضرب موجب في سالب = سالب، وسالب في سالب = موجب. الإشارة بتتقلب مرة واحدة بس لما يكون فيه عدد سالب واحد في الضرب.',
      'order-of-operations': 'القاعدة: الأقواس الأول، وبعدها الضرب والقسمة (من الشمال لليمين)، وبعدها الجمع والطرح (من الشمال لليمين).',
      'unit': 'القاعدة: قبل أي عملية، الوحدات لازم تبقى من نفس النوع وب نفس الوحدة. التحويل بيتعمل قبل الضرب مش بعده.',
      'misread-question': 'القاعدة: آخر سطر لازم يجاوب على نفس السؤال بالظبط: نفس الكمية اللي مطلوبة، مش كمية قريبة منها.'
    };
    var next = {
      'sign': 'علشان متتكررش: بعد ما تفك أي قوس، عدّي على الحدود واحد واحد واسأل نفسك: الضرب ده موجب ولا سالب؟',
      'order-of-operations': 'علشان متتكررش: علّم على الأقواس الأول قبل أي حساب، وبعدها اشتغل من الشمال لليمين على نفس الدرجة.',
      'unit': 'علشان متتكررش: اكتب الوحدة جنب كل رقم في السطر قبل ما تحسب، وشوف الوحدات بتتقص مع بعضها ولا لأ.',
      'misread-question': 'علشان متتكررش: قبل ما تقفل، اقرا آخر جملة في السؤال تاني واسأل: هو ده اللي أنا جبته؟'
    };

    if (dx.status === 'correct') {
      return levels(
        'السطور دي كلها بتتبع بعضها: كل سطر نتيجة صحيحة للي قبله، والإجابة مطابقة للمطلوب. مفيش حاجة من الأنواع المنشورة هنا.',
        'تمييز بيقارن كل سطر باللي قبله: المعادلة بتفضل بنفس الحل لما تعمل نفس العملية على الطرفين، والقيمة اللي وقفت عندها بتحقق المعادلة. الاتنين عدّوا.',
        'لو حابب تتأكد بنفسك: عوّض القيمة اللي وقفت عندها في المعادلة الأصلية. لو الطرفين طلعوا متساويين، يبقى السطر ده سليم، وكمّل على السطر اللي بعده.'
      );
    }
    if (dx.status === 'unknown' || !dx.typeId) {
      var why = dx.reason || 'مفيش تفسير واضح.';
      return levels(
        why + ' تمييز مابيخمّنش: لما ميقدرش يسمّي النوع من الأنواع المنشورة بيقول كده.',
        why + ' اللي اتعمل: قارنت كل سطر باللي قبله، وجربت أقلب إشارة حد واحد، وجربت ترتيبات التنفيذ المختلفة، وشوفت الوحدات. مفيش حاجة من دول فسّرت اللي حصل.',
        why + ' يعني إيه؟ يعني الغلط اللي وقعت فيه غالبًا مش من الأنواع اللي تمييز بيعرفهم، أو السطور مش مكتوبة بشكل يخلّي المقارنة ممكنة. راجع السطر ' + n + ' بنفسك، أو اكتب الخطوات كاملة من الأول.'
      );
    }
    var note = dx.note || '';
    var sub = dx.subtype ? ' (' + dx.subtype + ')' : '';
    return levels(
      'الغلط في سطر ' + n + sub + '. ' + note,
      'الغلط في سطر ' + n + sub + '. ' + note + ' ' + (rule[dx.typeId] || ''),
      'الغلط في سطر ' + n + sub + ': الحتة اللي فيها المشكلة هي ' + (span || 'السطر كله') + '. ' +
        note + ' ' + (rule[dx.typeId] || '') + ' ' + (next[dx.typeId] || '')
    );
  }

  function cardFrom(dx, base) {
    base = base || {};
    var isCorrect = dx.status === 'correct';
    var unknown = dx.status === 'unknown' || !dx.typeId;
    var typeLabel = isCorrect ? 'مفيش غلط في الخطوات دي'
      : (unknown ? 'مش قادر أحدد النوع' : (TYPE_LABEL[dx.typeId] || dx.typeId));
    var spanStart = dx.spanStart || 0, spanEnd = dx.spanEnd || (dx.lineText || '').length;
    /* a correct solution has no line to blame: quote the last line it checked
       but do not mark any row as the faulty one */
    var blameLine = isCorrect ? -1 : (dx.line || 1);
    var blameText = isCorrect ? '' : (dx.lineText || '');
    var lines = (dx.lines || []).map(function (t, i) { return { n: i + 1, text: t, status: 'consequence', error_type_id: null, note: '' }; });
    if (lines[dx.line - 1]) {
      lines[dx.line - 1].status = isCorrect ? 'correct' : 'introduced-error';
      lines[dx.line - 1].error_type_id = dx.typeId || null;
    }
    return {
      id: base.id, custom: !!base.custom,
      question: dx.question || base.question || '',
      question_key: base.question_key || '',
      subject: base.subject || '', grade: base.grade || '', unit: base.unit || '',
      wrong_working: dx.lines || [],
      lines: lines,
      mistake_type: typeLabel,
      mistake_type_id: unknown && !isCorrect ? 'none' : (isCorrect ? 'none' : dx.typeId),
      mistake_subtype: dx.subtype || (isCorrect ? 'الخطوات متسقة' : (unknown ? 'مش من الأنواع المنشورة' : '')),
      evidence: {
        line: blameLine,
        line_text: blameText,
        quote: isCorrect ? (dx.lineText || '') : (dx.quote || dx.lineText || ''),
        span: dx.span || '',
        span_start: spanStart,
        span_end: spanEnd,
        note: dx.note || dx.reason || ''
      },
      explain: explainFor(dx),
      why_not_other_types: dx.whyNot || [],
      clarify: dx.clarify || null,
      retry: base.retry || null,
      confidence: dx.confidence || 0,
      diagnosis: dx
    };
  }

  /* The screen asks for one object; this decides whether the engine has
     something to say about this submission or the stored card stands. */
  function cardFor(problem, st) {
    if (!problem) return problem;
    var dx = st && st.diagnosis;
    if (!dx || !dx.ok) return problem;
    var card = cardFrom(dx, problem);
    /* keep a human-written explanation for a stored sample when the engine
       reached the same conclusion: a person wrote it on purpose */
    if (!problem.custom && problem.explain && problem.mistake_type_id === dx.typeId) {
      card.explain = problem.explain;
    }
    if (!problem.custom && problem.clarify && dx.typeId === 'order-of-operations' && dx.clarify) {
      card.clarify = problem.clarify;
    }
    return card;
  }

  /* A problem the app has never seen: give it an id so the existing routing
     keeps working, and keep it in the browser so a reload does not lose it. */
  var CUSTOM_KEY = 'tamyiz.dx.custom';
  var customSeq = 0;

  function loadCustom() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(CUSTOM_KEY);
      if (!raw) return [];
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveCustom(list) {
    try { if (global.localStorage) global.localStorage.setItem(CUSTOM_KEY, JSON.stringify(list.slice(-20))); } catch (e) { /* private mode */ }
  }

  function register(question, working, dx) {
    var D = TZ && TZ.D;
    if (!D) return null;
    customSeq++;
    var id = 'X' + Date.now().toString(36) + customSeq;
    var card = cardFrom(dx, { id: id, custom: true, question: question });
    card.id = id;
    D.problems.push(card);
    var list = loadCustom();
    list.push({ id: id, question: question, working: dx.lines || working });
    saveCustom(list);
    return card;
  }

  function restoreCustom() {
    var D = TZ && TZ.D;
    if (!D) return;
    loadCustom().forEach(function (item) {
      if (D.problems.some(function (p) { return p.id === item.id; })) return;
      var dx = diagnose({ problem: item.question, working: item.working });
      var card = cardFrom(dx, { id: item.id, custom: true, question: item.question });
      card.id = item.id;
      D.problems.push(card);
    });
  }

  /* =================================================================== */
  /* 13. Self-test                                                       */
  /* =================================================================== */
  /* Cases kept next to the code so the claim "it analyses, it does not
     match" can be re-checked any time: `node tests/diagnose-selftest.js`.
     The last five are problems the repo has never contained. */
  var CASES = [
    { name: 'P1 sign, bracket times a positive', problem: '3(x − 4) = 2x − 5',
      working: ['3x + 12 = 2x − 5', '3x − 2x = −5 − 12', 'x = −17'], expect: { typeId: 'sign', line: 1, span: '+ 12' } },
    { name: 'P2 sign, same shape other numbers', problem: '4(x − 2) = 3x + 1',
      working: ['4x + 8 = 3x + 1', '4x − 3x = 1 − 8', 'x = −7'], expect: { typeId: 'sign', line: 1, span: '+ 8' } },
    { name: 'P3 order of operations', problem: '8 ÷ 2 × (2 + 2)',
      working: ['8 ÷ 2 × 4', '8 ÷ 8 = 1'], expect: { typeId: 'order-of-operations', line: 2, span: '8 ÷ 8' } },
    { name: 'P4 unit, minutes into a per-hour rate', problem: 'قطار سرعته 72 كم/س. إيه المسافة اللي بيقطعها في 30 دقيقة؟',
      working: ['72 × 30 = 2160', 'المسافة = 2160 كم'], expect: { typeId: 'unit', line: 1, span: '30' } },
    { name: 'P5 sign, negative times negative', problem: '−2(3 − x) = 8',
      working: ['−6 − 2x = 8', '−2x = 14', 'x = −7'], expect: { typeId: 'sign', line: 1, span: '− 2x' } },

    { name: 'sign: 5(x − 3) = 2x + 6', problem: '5(x − 3) = 2x + 6',
      working: ['5x + 15 = 2x + 6', '3x = −9', 'x = −3'], expect: { typeId: 'sign', line: 1, span: '+ 15' } },
    { name: 'sign: negative factor, −4(5 − x)', problem: '−4(5 − x) = 8',
      working: ['−20 − 4x = 8', '−4x = 28', 'x = −7'], expect: { typeId: 'sign', line: 1, span: '− 4x' } },
    { name: 'sign: only the answer flipped, 6x = 30', problem: '6x = 30',
      working: ['x = −5'], expect: { typeId: 'sign', line: 1, span: '−5' } },
    { name: 'order: 2 + 3 × 4 answered as 20', problem: '2 + 3 × 4',
      working: ['20'], expect: { typeId: 'order-of-operations', line: 1, span: '20' } },
    { name: 'order: brackets ignored, 3 × (2 + 4)', problem: '3 × (2 + 4)',
      working: ['3 × 2 + 4 = 10'], expect: { typeId: 'order-of-operations', line: 1 } },
    { name: 'order: 24 − 6 ÷ 2 done right', problem: '24 − 6 ÷ 2',
      working: ['24 − 3 = 21', '21'], expect: { status: 'correct' } },
    { name: 'unit: 36 km/h for 45 minutes', problem: 'عجلة سرعتها 36 كم/س. إيه المسافة اللي بتقطعها في 45 دقيقة؟',
      working: ['36 × 45 = 1620', 'المسافة = 1620 كم'], expect: { typeId: 'unit', line: 1, span: '45' } },
    { name: 'misread: asked for 2x, stopped at x', problem: 'أوجد 2x لو 3x = 12',
      working: ['3x = 12', 'x = 4'], expect: { typeId: 'misread-question', line: 2 } },
    { name: 'correct: 2x + 3 = 11', problem: '2x + 3 = 11',
      working: ['2x = 8', 'x = 4'], expect: { status: 'correct' } },
    { name: 'correct: brackets, 4(x + 2) = 20', problem: '4(x + 2) = 20',
      working: ['4x + 8 = 20', '4x = 12', 'x = 3'], expect: { status: 'correct' } },
    { name: 'correct: decimals, 0.5x + 1 = 3', problem: '0.5x + 1 = 3',
      working: ['0.5x = 2', 'x = 4'], expect: { status: 'correct' } },
    { name: 'correct: implicit product 2(2 + 2)', problem: '2(2 + 2)',
      working: ['2 × 4', '8'], expect: { status: 'correct' } },
    { name: 'arithmetic: 2x = 8 answered x = 5', problem: '2x + 5 = 13',
      working: ['2x = 8', 'x = 5'], expect: { typeId: 'arithmetic', line: 2 } },
    { name: 'honest: divided one side only', problem: '2x + 3 = 11',
      working: ['x + 3 = 11', 'x = 8'], expect: { status: 'unknown' } },
    { name: 'honest: a line it cannot read', problem: '2x + 3 = 9',
      working: ['أنا مش عارف أعمل إيه', 'x = 3'], expect: { status: 'unknown' } }
  ];

  function selfTest() {
    var rows = CASES.map(function (c) {
      var dx = diagnose({ problem: c.problem, working: c.working });
      var got = { status: dx.status, typeId: dx.typeId, line: dx.line, span: dx.span };
      var pass = true, why = [];
      if (c.expect.status && got.status !== c.expect.status) { pass = false; why.push('status ' + got.status); }
      if (c.expect.typeId && got.typeId !== c.expect.typeId) { pass = false; why.push('type ' + got.typeId); }
      if (c.expect.line && got.line !== c.expect.line) { pass = false; why.push('line ' + got.line); }
      if (c.expect.span && got.span !== c.expect.span) { pass = false; why.push('span «' + got.span + '»'); }
      return { name: c.name, expect: c.expect, got: got, pass: pass, why: why.join(', ') };
    });
    return { total: rows.length, passed: rows.filter(function (r) { return r.pass; }).length, rows: rows };
  }

  /* =================================================================== */
  /* 14. Export                                                          */
  /* =================================================================== */
  var api = {
    version: '1.0.0',
    diagnose: diagnose,
    split: split,
    register: register,
    cardFor: cardFor,
    cardFrom: cardFrom,
    explainFor: explainFor,
    selfTest: selfTest,
    cases: CASES,
    parseLine: parseLine,
    parseTokens: parseTokens,
    normalize: normalize,
    formOf: formOf,
    relation: relation,
    evalVariant: evalVariant,
    extractTarget: extractTarget,
    findQuantities: findQuantities,
    _dbg: { fractionCandidates: fractionCandidates, splitTerms: splitTerms, expansionCandidates: expansionCandidates, arithmeticCandidates: arithmeticCandidates },
    TYPE_LABEL: TYPE_LABEL
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (TZ) {
    TZ.Diagnose = api;
    /* the "no mistake" and "cannot tell" cards need a taxonomy entry so the
       rest of the app can look up a definition for them */
    if (TZ.D && TZ.D.taxonomy && !TZ.D.taxonomy.some(function (t) { return t.id === 'none'; })) {
      TZ.D.taxonomy.push({
        id: 'none',
        label: 'مفيش غلط محدد',
        definition: 'مفيش حاجة من الأنواع المنشورة في السطور دي: يا إما الحل سليم، يا إما الغلط من نوع تاني تمييز مابيدّعيش إنه بيعرفه.'
      });
    }
    if (global.document && global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', restoreCustom);
    } else {
      restoreCustom();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
