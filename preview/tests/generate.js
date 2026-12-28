/* Generated test cases: templates with randomised numbers and one injected
   fault each. The point is to run the engine on numbers it was not written
   against, and to know the right answer in advance because the fault was
   injected on purpose.

   Deterministic: the same seed gives the same cases, so a result can be
   reproduced. `node tests/generate.js 200 7` prints them; the runner uses
   the same function.
   --------------------------------------------------------------------- */
function lcg(seed) {
  var s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
function pick(rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); }

var TEMPLATES = {
  /* a(x − b) = cx + d, expanded with the sign of the second product flipped */
  sign: function (rnd) {
    var a = pick(rnd, 2, 6), b = pick(rnd, 2, 9), c = pick(rnd, 1, a - 1), d = pick(rnd, 1, 9);
    return { q: a + '(x − ' + b + ') = ' + c + 'x + ' + d, w: [(a + 'x + ' + (a * b)) + ' = ' + c + 'x + ' + d] };
  },
  /* a + b × c answered as (a + b) × c */
  'order-of-operations': function (rnd) {
    var a = pick(rnd, 2, 9), b = pick(rnd, 2, 9), c = pick(rnd, 2, 9);
    return { q: a + ' + ' + b + ' × ' + c, w: [String((a + b) * c)] };
  },
  /* a(x + b) expanded with the second product left unmultiplied */
  distribution: function (rnd) {
    var a = pick(rnd, 2, 7), b = pick(rnd, 2, 9);
    return { q: a + '(x + ' + b + ')', w: [a + 'x + ' + b] };
  },
  /* (x + a)² expanded as x² + a² */
  square: function (rnd) {
    var a = pick(rnd, 2, 9);
    return { q: '(x + ' + a + ')^2', w: ['x^2 + ' + (a * a)] };
  },
  /* p/q + r/s added as (p + r)/(q + s) */
  fraction: function (rnd) {
    var q = pick(rnd, 2, 6), s = pick(rnd, 2, 6);
    if (q === s) s = q + 1;
    var p = pick(rnd, 1, 5), r = pick(rnd, 1, 5);
    return { q: p + '/' + q + ' + ' + r + '/' + s, w: [(p + r) + '/' + (q + s)] };
  },
  /* ax + b combined into (a + b)x */
  'like-terms': function (rnd) {
    var a = pick(rnd, 2, 8), b = pick(rnd, 2, 9);
    return { q: a + 'x + ' + b, w: [(a + b) + 'x'] };
  },
  /* a × b worked out one off */
  arithmetic: function (rnd) {
    var a = pick(rnd, 3, 9), b = pick(rnd, 3, 9);
    var wrong = a * b + (rnd() < 0.5 ? 1 : -1);
    return { q: a + ' × ' + b, w: [String(wrong)] };
  },
  /* speed in km/h multiplied by minutes, not converted */
  unit: function (rnd) {
    var v = pick(rnd, 20, 90), t = pick(rnd, 10, 50);
    return {
      q: 'قطار سرعته ' + v + ' كم/س. إيه المسافة اللي بيقطعها في ' + t + ' دقيقة؟',
      w: [v + ' × ' + t + ' = ' + (v * t), 'المسافة = ' + (v * t) + ' كم']
    };
  },
  /* asked for kx, stopped at x */
  'misread-question': function (rnd) {
    var m = pick(rnd, 2, 6), k = pick(rnd, 2, 5), x = pick(rnd, 2, 9);
    if (k === 1) k = 2;
    return { q: 'أوجد ' + k + 'x لو ' + m + 'x = ' + (m * x), w: [m + 'x = ' + (m * x), 'x = ' + x] };
  },
  /* the same shapes, solved correctly */
  correct: function (rnd) {
    var kind = pick(rnd, 1, 4);
    if (kind === 1) {
      var a = pick(rnd, 2, 6), x = pick(rnd, 2, 9), b = pick(rnd, 2, 9);
      return { q: a + 'x + ' + b + ' = ' + (a * x + b), w: [a + 'x = ' + (a * x), 'x = ' + x] };
    }
    if (kind === 2) {
      var p = pick(rnd, 2, 6), q = pick(rnd, 2, 9);
      return { q: p + '(x + ' + q + ')', w: [p + 'x + ' + (p * q)] };
    }
    if (kind === 3) {
      var m = pick(rnd, 2, 9), n = pick(rnd, 2, 9), c2 = pick(rnd, 2, 9);
      return { q: m + ' + ' + n + ' × ' + c2, w: [m + ' + ' + (n * c2), String(m + n * c2)] };
    }
    var a2 = pick(rnd, 2, 6), b2 = pick(rnd, 2, 6);
    return { q: '(x + ' + a2 + ')(x + ' + b2 + ')', w: ['x^2 + ' + (a2 + b2) + 'x + ' + (a2 * b2)] };
  }
};

function generate(perTemplate, seed) {
  perTemplate = perTemplate || 20;
  seed = seed || 7;
  var rnd = lcg(seed), out = [], names = Object.keys(TEMPLATES);
  names.forEach(function (name) {
    for (var i = 0; i < perTemplate; i++) {
      var c = TEMPLATES[name](rnd);
      out.push({ id: 'G-' + name + '-' + (i + 1), type: name, q: c.q, w: c.w, src: 'generated' });
    }
  });
  return out;
}

module.exports = { generate: generate, TEMPLATES: TEMPLATES };

if (require.main === module) {
  var n = parseInt(process.argv[2], 10) || 20;
  var seed = parseInt(process.argv[3], 10) || 7;
  generate(n, seed).forEach(function (c) {
    console.log(c.id + '\t' + c.q + '\t' + c.w.join(' | '));
  });
}
