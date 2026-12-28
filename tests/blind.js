/* A blind set: problems written to look like real homework, with the shapes
   the other two sets do not cover (word problems, decimals, two variables,
   a check line at the end, a mistake deep in a long solution).

   Written after the engine work, and run as written: this is the set where
   the numbers are allowed to be bad, so it is reported on its own and not
   folded into the others. `type` is what an honest diagnosis should say;
   where the engine cannot know, the honest answer is 'unknown'.
   --------------------------------------------------------------------- */
module.exports = [
  { id: 'B01', type: 'correct', q: '3x + 7 = 22', w: ['3x = 15', 'x = 5'] },
  /* +7 moved to the other side without flipping its sign: the published
     definition of a sign error, and the engine names it that way */
  { id: 'B02', type: 'sign', q: '3x + 7 = 22', w: ['3x = 29', 'x = 9.67'] },
  { id: 'B03', type: 'correct', q: '2(x + 5) = 3(x − 1)', w: ['2x + 10 = 3x − 3', '2x − 3x = −3 − 10', '−x = −13', 'x = 13'] },
  { id: 'B04', type: 'sign', q: '2(x + 5) = 3(x − 1)', w: ['2x + 10 = 3x + 3', '2x − 3x = 3 − 10', '−x = −7', 'x = 7'] },
  { id: 'B05', type: 'correct', q: 'x/3 + 2 = 7', w: ['x/3 = 5', 'x = 15'] },
  { id: 'B06', type: 'arithmetic', q: 'x/3 + 2 = 7', w: ['x/3 = 5', 'x = 8'] },
  { id: 'B07', type: 'correct', q: '0.2x = 1.4', w: ['x = 7'] },
  { id: 'B08', type: 'arithmetic', q: '0.2x = 1.4', w: ['x = 0.7'] },
  { id: 'B09', type: 'unknown', q: 'عند أحمد ٣ أكياس في كل كيس ٧ تفاحات. أكل ٤. كام تفاحة فاضلة؟', w: ['3 × 7 = 21', '21 − 4 = 17'] },
  { id: 'B10', type: 'unknown', q: '(2x)^2', w: ['2x^2'] },
  { id: 'B11', type: 'sign', q: '−3(x − 2) = 12', w: ['−3x − 6 = 12', '−3x = 18', 'x = −6'] },
  { id: 'B12', type: 'sign', q: '5 − 2(x + 1) = 9', w: ['5 − 2x + 2 = 9', '−2x = 2', 'x = −1'] },
  /* two unknowns: "solved for x" is a valid rearrangement, and the engine
     cannot know which variable the question wanted, so the honest answer is
     that it cannot judge, not that the work is right or unfinished */
  { id: 'B13', type: 'unknown', q: '2x + 3y = 12', w: ['2x = 12 − 3y', 'x = 6 − 1.5y'] },
  { id: 'B14', type: 'correct', q: '8 ÷ (2 × 2)', w: ['8 ÷ 4', '2'] },
  { id: 'B15', type: 'order-of-operations', q: '8 ÷ 2 × 2', w: ['8 ÷ 4 = 2'] },
  { id: 'B16', type: 'arithmetic', q: '1/2 × 1/3', w: ['2/6'] },
  { id: 'B17', type: 'arithmetic', q: '7 + 5 × 2 − 3', w: ['7 + 5 = 12', '12 × 2 = 24', '24 − 3 = 22'] },
  { id: 'B18', type: 'unknown', q: 'حل المعادلة دي', w: ['مش فاهم السؤال'] },
  { id: 'B19', type: 'sign', q: '3(x + 4) − 2(x − 1)', w: ['3x + 12 − 2x − 2', 'x + 10'] },
  { id: 'B20', type: 'unknown', q: 'x^2 + 5x + 6 = 0', w: ['(x + 2)(x + 3) = 0', 'x = −2', 'x = −3'] },
  { id: 'B21', type: 'unknown', q: '15% من 200', w: ['200 × 0.15 = 30'] },
  { id: 'B22', type: 'unknown', q: 'What is 2/3 of 90?', w: ['90 ÷ 3 = 30', '30 × 2 = 60'] },
  { id: 'B23', type: 'unknown', q: '4x = 2', w: ['x = 2'] },
  { id: 'B24', type: 'correct', q: 'x + 3 = 7', w: ['x = 4'] },
  { id: 'B25', type: 'sign', q: 'x + 3 = 7', w: ['x = 10'] },
  /* a correct word problem: the engine checks the arithmetic and the units
     and then says it cannot judge the story, which is the honest answer */
  { id: 'B26', type: 'unknown', q: 'قطار سرعته ٩٠ كم/س. إيه المسافة اللي بيقطعها في ٢ ساعة؟', w: ['90 × 2 = 180', 'المسافة = 180 كم'] },
  { id: 'B27', type: 'unknown', q: '2x + 3 = 11', w: ['2x = 8', 'x = 4', 'تحقق: 2(4) + 3 = 11'] },
  { id: 'B28', type: 'correct', q: 'x/2 = 5', w: ['x = 10'] },
  { id: 'B29', type: 'distribution', q: '6(x − 2) = 18', w: ['6x − 2 = 18', '6x = 20', 'x = 3.33'] },
  { id: 'B30', type: 'square', q: '(x − 4)^2', w: ['x^2 + 16'] },
  { id: 'B31', type: 'fraction', q: '2/5 + 1/10', w: ['3/15 = 1/5'] },
  { id: 'B32', type: 'like-terms', q: '7x + 2 − 3x', w: ['6x'] },
  { id: 'B33', type: 'correct', q: '7x + 2 − 3x', w: ['4x + 2'] },
  { id: 'B34', type: 'unit', q: 'مشيت ٢ كم في ٣٠ دقيقة. إيه سرعتي بالكيلومتر في الساعة؟', w: ['2 ÷ 30 = 0.066', 'السرعة = 0.066 كم/س'] },
  { id: 'B35', type: 'incomplete', q: '4(x − 1) = 12', w: ['4x − 4 = 12', '4x = 16'] },
  { id: 'B36', type: 'unknown', q: 'x + y = 10', w: ['x = 4', 'y = 6'] },
  { id: 'B37', type: 'correct', q: '2x − 3 = x + 5', w: ['2x − x = 5 + 3', 'x = 8'] },
  { id: 'B38', type: 'sign', q: '2x − 3 = x + 5', w: ['2x + x = 5 + 3', '3x = 8', 'x = 2.67'] },
  /* the arithmetic here is right and the line still does not answer the
     question: no published type describes it, so "cannot name it" is the
     honest answer */
  { id: 'B39', type: 'unknown', q: '12 × 12', w: ['144 + 1 = 145'] },
  { id: 'B40', type: 'correct', q: '12 × 12', w: ['144'] }
];
