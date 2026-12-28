/* The engine's test corpus, in two sets kept apart on purpose.

   SET A — hand-written cases (this file). School-style problems written by
   hand for this repo, Arabic and English, one known fault or one known
   correct solution each. They are NOT collected from students: nobody has
   used the site in a test yet.

   SET B — generated cases (tests/generate.js). Templates with randomised
   numbers and one injected fault, so the numbers are not the ones the
   engine was written against.

   `type` is the typeId the engine should name, or a status it should return
   instead ('correct', 'incomplete', 'unknown'). `line` is the line the fault
   is on, when it matters.
   --------------------------------------------------------------------- */
module.exports = [
  /* ---------- sign ---------- */
  { id: 'S1', type: 'sign', line: 1, q: '3(x − 4) = 2x − 5', w: ['3x + 12 = 2x − 5', '3x − 2x = −5 − 12', 'x = −17'] },
  { id: 'S2', type: 'sign', line: 1, q: '5(x − 3) = 2x + 6', w: ['5x + 15 = 2x + 6', '3x = −9', 'x = −3'] },
  { id: 'S3', type: 'sign', line: 1, q: '−4(5 − x) = 8', w: ['−20 − 4x = 8', '−4x = 28', 'x = −7'] },
  { id: 'S4', type: 'sign', line: 1, q: '6x = 30', w: ['x = −5'] },
  { id: 'S5', type: 'sign', line: 1, q: '7 − 2(x − 1) = 3', w: ['7 − 2x − 2 = 3', '−2x = −2', 'x = 1'] },
  { id: 'S6', type: 'sign', line: 1, q: '−(x − 4) = 9', w: ['−x − 4 = 9', '−x = 13', 'x = −13'] },
  { id: 'S7', type: 'sign', line: 1, q: '2(3 − x) = 10', w: ['6 + 2x = 10', '2x = 4', 'x = 2'] },
  { id: 'S8', type: 'sign', line: 2, q: '4x − 7 = 9', w: ['4x = 16', 'x = −4'] },

  /* ---------- order of operations ---------- */
  { id: 'O1', type: 'order-of-operations', line: 2, q: '8 ÷ 2 × (2 + 2)', w: ['8 ÷ 2 × 4', '8 ÷ 8 = 1'] },
  { id: 'O2', type: 'order-of-operations', line: 1, q: '2 + 3 × 4', w: ['20'] },
  { id: 'O3', type: 'order-of-operations', line: 1, q: '3 × (2 + 4)', w: ['3 × 2 + 4 = 10'] },
  { id: 'O4', type: 'order-of-operations', line: 1, q: '10 − 2 × 3', w: ['(10 − 2) × 3 = 24'] },
  { id: 'O5', type: 'order-of-operations', line: 1, q: '20 ÷ 5 × 2', w: ['20 ÷ 10 = 2'] },
  { id: 'O6', type: 'order-of-operations', line: 2, q: '6 + 12 ÷ 3 × 2', w: ['6 + 12 ÷ 6', '6 + 2 = 8'] },
  { id: 'O7', type: 'order-of-operations', line: 1, q: '5 + 3 × (8 − 6)', w: ['8 × 2 = 16'] },

  /* ---------- distribution ---------- */
  { id: 'D1', type: 'distribution', line: 1, q: '3(x − 4)', w: ['3x − 4'] },
  { id: 'D2', type: 'distribution', line: 1, q: '5(2x + 3)', w: ['10x + 3'] },
  { id: 'D3', type: 'distribution', line: 1, q: '4(2x − 1)', w: ['8x − 1'] },
  { id: 'D4', type: 'distribution', line: 1, q: '(x + 3)(x − 2)', w: ['x^2 − 6'] },
  { id: 'D5', type: 'distribution', line: 1, q: '(x + 1)(x + 4)', w: ['x^2 + 4'] },
  { id: 'D6', type: 'distribution', line: 1, q: '2(x + 3) = 10', w: ['2x + 3 = 10', '2x = 7', 'x = 3.5'] },
  { id: 'D7', type: 'distribution', line: 1, q: '−2(x + 5) = 6', w: ['−2x + 5 = 6', '−2x = 1', 'x = −0.5'] },

  /* ---------- square of a bracket ---------- */
  { id: 'Q1', type: 'square', line: 1, q: '(x + 3)^2', w: ['x^2 + 9'] },
  { id: 'Q2', type: 'square', line: 1, q: '(x − 5)^2', w: ['x^2 − 25'] },
  { id: 'Q3', type: 'square', line: 1, q: '(2x + 1)^2', w: ['4x^2 + 1'] },
  { id: 'Q4', type: 'square', line: 1, q: '(x + 7)^2 = 0', w: ['x^2 + 49 = 0'] },
  { id: 'Q5', type: 'correct', line: 1, q: '(x + 3)^2', w: ['x^2 + 6x + 9'] },
  { id: 'Q6', type: 'correct', line: 2, q: '(x − 2)(x + 5)', w: ['x^2 + 5x − 2x − 10', 'x^2 + 3x − 10'] },

  /* ---------- fractions ---------- */
  { id: 'F1', type: 'fraction', line: 1, q: '1/2 + 1/3', w: ['2/5'] },
  { id: 'F2', type: 'fraction', line: 1, q: '3/4 − 1/2', w: ['2/2 = 1'] },
  { id: 'F3', type: 'fraction', line: 1, q: '2/3 + 1/6', w: ['3/9 = 1/3'] },
  { id: 'F4', type: 'fraction', line: 1, q: '5/6 − 1/3', w: ['4/3'] },
  { id: 'F5', type: 'fraction', line: 1, q: '1/2 + 1/4', w: ['2/6 = 1/3'] },
  { id: 'F6', type: 'correct', line: 1, q: '1/2 + 1/3', w: ['5/6'] },

  /* ---------- unlike terms ---------- */
  { id: 'L1', type: 'like-terms', line: 1, q: '2x + 3', w: ['5x'] },
  { id: 'L2', type: 'like-terms', line: 1, q: '4x + 9', w: ['13x'] },
  { id: 'L3', type: 'like-terms', line: 1, q: '3x + 5', w: ['8x'] },
  { id: 'L4', type: 'like-terms', line: 1, q: '5x − 7', w: ['−2x'] },

  /* ---------- arithmetic ---------- */
  { id: 'A1', type: 'arithmetic', line: 1, q: '7 × 8', w: ['54'] },
  { id: 'A2', type: 'arithmetic', line: 1, q: '2x + 3 = 11', w: ['2x = 5', 'x = 2.5'] },
  { id: 'A3', type: 'arithmetic', line: 2, q: '2x + 5 = 13', w: ['2x = 8', 'x = 5'] },
  { id: 'A4', type: 'arithmetic', line: 1, q: '13 − 5', w: ['13 − 5 = 9'] },
  { id: 'A5', type: 'arithmetic', line: 1, q: '6 × 7', w: ['6 × 7 = 41'] },
  { id: 'A6', type: 'arithmetic', line: 2, q: '45 + 38', w: ['45 + 38', '45 + 38 = 73'] },
  { id: 'A7', type: 'arithmetic', line: 2, q: '2x + 7 = 19', w: ['2x = 12', 'x = 5'] },

  /* ---------- unit ---------- */
  { id: 'U1', type: 'unit', line: 1, q: 'قطار سرعته 72 كم/س. إيه المسافة اللي بيقطعها في 30 دقيقة؟', w: ['72 × 30 = 2160', 'المسافة = 2160 كم'] },
  { id: 'U2', type: 'unit', line: 1, q: 'عجلة سرعتها 36 كم/س. إيه المسافة اللي بتقطعها في 45 دقيقة؟', w: ['36 × 45 = 1620', 'المسافة = 1620 كم'] },
  { id: 'U3', type: 'unit', line: 1, q: 'A car goes 60 km/h. How far does it go in 20 minutes?', w: ['60 × 20 = 1200', 'distance = 1200 km'] },
  { id: 'U4', type: 'unit', line: 1, q: 'سرعة الصوت 340 م/ث. إيه المسافة اللي بيقطعها في 3 دقايق؟', w: ['340 × 3 = 1020', 'المسافة = 1020 م'] },
  { id: 'U5', type: 'unit', line: 1, q: 'لوح خشب طوله 2 متر وعرضه 40 سم. إيه مساحته بالسنتيمتر المربع؟', w: ['2 × 40 = 80', 'المساحة = 80 سم'] },

  /* ---------- misread the question ---------- */
  { id: 'M1', type: 'misread-question', line: 2, q: 'أوجد 2x لو 3x = 12', w: ['3x = 12', 'x = 4'] },
  { id: 'M2', type: 'misread-question', line: 2, q: 'أوجد 3x لو 2x = 10', w: ['2x = 10', 'x = 5'] },
  { id: 'M3', type: 'misread-question', line: 2, q: 'Find 2x if 3x = 12', w: ['3x = 12', 'x = 4'] },
  { id: 'M4', type: 'misread-question', line: 2, q: 'أوجد 4x لو 2x = 7', w: ['2x = 7', 'x = 3.5'] },

  /* ---------- correct solutions ---------- */
  { id: 'C1', type: 'correct', line: 2, q: '2x + 3 = 11', w: ['2x = 8', 'x = 4'] },
  { id: 'C2', type: 'correct', line: 3, q: '4(x + 2) = 20', w: ['4x + 8 = 20', '4x = 12', 'x = 3'] },
  { id: 'C3', type: 'correct', line: 2, q: '0.5x + 1 = 3', w: ['0.5x = 2', 'x = 4'] },
  { id: 'C4', type: 'correct', line: 2, q: '2(2 + 2)', w: ['2 × 4', '8'] },
  { id: 'C5', type: 'correct', line: 2, q: '24 − 6 ÷ 2', w: ['24 − 3 = 21', '21'] },
  { id: 'C6', type: 'correct', line: 3, q: '5(x + 2) = 3x + 8', w: ['5x + 10 = 3x + 8', '2x = −2', 'x = −1'] },
  { id: 'C7', type: 'correct', line: 1, q: '(x + 3)(x − 2)', w: ['x^2 + x − 6'] },
  { id: 'C8', type: 'correct', line: 2, q: '٣س + ٥ = ٢٠', w: ['٣س = ١٥', 'س = ٥'] },
  { id: 'C9', type: 'correct', line: 2, q: '8 ÷ 2 × (2 + 2)', w: ['8 ÷ 2 × 4', '4 × 4 = 16'] },

  /* ---------- incomplete ---------- */
  { id: 'I1', type: 'incomplete', line: 1, q: '2x + 7 = 15', w: ['2x = 8'] },
  { id: 'I2', type: 'incomplete', line: 2, q: '3(x + 1) = 12', w: ['3x + 3 = 12', '3x = 9'] },
  { id: 'I3', type: 'incomplete', line: 1, q: '5 × 6 + 4', w: ['30 + 4'] },

  /* ---------- regressions from the class test of v1 (Dec 28) ---------- */
  /* مريم: the working is written as a chain of equalities on one line */
  { id: 'T1', type: 'order-of-operations', line: 1, q: '18 ÷ 3 × 2', w: ['18 ÷ 3 × 2 = 18 ÷ 6 = 3'] },
  /* the same working carried down the page, each line starting with "=" */
  { id: 'T2', type: 'order-of-operations', line: 2, q: '18 ÷ 3 × 2', w: ['18 ÷ 3 × 2', '= 18 ÷ 6', '= 3'] },
  /* جيجي: a negative first term and a negative factor */
  { id: 'T3', type: 'order-of-operations', line: 1, q: '−5 + 3 × (−2)', w: ['−5 + 3 × (−2) = −2 × (−2) = 4'] },
  /* Caddy: −6 moved across without its sign flipping */
  { id: 'T4', type: 'sign', line: 2, q: '3(x − 2) = 9', w: ['3x − 6 = 9', '3x = 3', 'x = 1'] },
  /* the same move on a plainer equation */
  { id: 'T5', type: 'sign', line: 1, q: 'x + 3 = 7', w: ['x = 10'] },

  /* ---------- honest "I cannot judge" ---------- */
  { id: 'N1', type: 'unknown', q: '2x + 3 = 11', w: ['x + 3 = 11', 'x = 8'] },
  { id: 'N2', type: 'unknown', q: '2x + 3 = 9', w: ['أنا مش عارف أعمل إيه', 'x = 3'] },
  { id: 'N3', type: 'unknown', q: 'x^2 = 4', w: ['x = 2'] },
  { id: 'N4', type: 'unknown', q: 'x^2 − 5x + 6 = 0', w: ['(x − 2)(x − 3) = 0', 'x = 2'] },
  { id: 'N5', type: 'unknown', q: 'x × y = 12', w: ['x = 12/y', 'x = 4'] }
];
