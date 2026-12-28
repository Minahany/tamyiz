/* Held-out set: written after the engine work and run once, as written, with
   no changes made to the engine afterwards. Its number is the one to quote
   as the honest estimate, because the other sets were used while building.
   --------------------------------------------------------------------- */
module.exports = [
  { id: 'H01', type: 'correct', q: '5x − 2 = 3x + 8', w: ['5x − 3x = 8 + 2', '2x = 10', 'x = 5'] },
  { id: 'H02', type: 'sign', q: '5x − 2 = 3x + 8', w: ['5x − 3x = 8 − 2', '2x = 6', 'x = 3'] },
  { id: 'H03', type: 'correct', q: '4(x − 3) + 2 = 14', w: ['4x − 12 + 2 = 14', '4x − 10 = 14', '4x = 24', 'x = 6'] },
  { id: 'H04', type: 'distribution', q: '4(x − 3) + 2 = 14', w: ['4x − 3 + 2 = 14', '4x − 1 = 14', '4x = 15', 'x = 3.75'] },
  { id: 'H05', type: 'correct', q: '2/3 x = 8', w: ['x = 8 × 3/2', 'x = 12'] },
  { id: 'H06', type: 'arithmetic', q: '2/3 x = 8', w: ['x = 8 × 3', 'x = 24'] },
  { id: 'H07', type: 'correct', q: '3x + 2y = 18', w: ['3x = 18 − 2y', 'x = 6 − 2y/3'] },
  { id: 'H08', type: 'order-of-operations', q: '18 − 3 × 4', w: ['15 × 4 = 60'] },
  { id: 'H09', type: 'correct', q: '18 − 3 × 4', w: ['18 − 12', '6'] },
  { id: 'H10', type: 'unit', q: 'A tap fills 15 litres a minute. How much water in 2 hours?', w: ['15 × 2 = 30', 'water = 30 litres'] },
  { id: 'H11', type: 'correct', q: 'A tap fills 15 litres a minute. How much water in 2 hours?', w: ['15 × 120 = 1800', 'water = 1800 litres'] },
  { id: 'H12', type: 'unknown', q: 'المستطيل طوله ٨ سم وعرضه ٥ سم. إيه مساحته؟', w: ['8 + 5 = 13', 'المساحة = 13 سم'] },
  { id: 'H13', type: 'correct', q: 'المستطيل طوله ٨ سم وعرضه ٥ سم. إيه مساحته؟', w: ['8 × 5 = 40', 'المساحة = 40 سم²'] },
  { id: 'H14', type: 'arithmetic', q: '9 × 9', w: ['9 × 9 = 72'] },
  { id: 'H15', type: 'like-terms', q: '6x + 4 − 2x', w: ['4x + 4', '8x'] },
  { id: 'H16', type: 'square', q: '(x + 10)^2', w: ['x^2 + 100'] },
  { id: 'H17', type: 'fraction', q: '1/3 + 1/4', w: ['2/7'] },
  { id: 'H18', type: 'correct', q: '1/3 + 1/4', w: ['7/12'] },
  { id: 'H19', type: 'incomplete', q: '3x + 5 = 20', w: ['3x = 15'] },
  { id: 'H20', type: 'unknown', q: '2x + 1 = 9', w: ['2x = 8', 'x = 4', 'التحقق: 2(4) + 1 = 9 صح'] },
  { id: 'H21', type: 'correct', q: '7(x − 1) = 3(x + 5)', w: ['7x − 7 = 3x + 15', '4x = 22', 'x = 5.5'] },
  { id: 'H22', type: 'sign', q: '7(x − 1) = 3(x + 5)', w: ['7x − 7 = 3x − 15', '4x = −8', 'x = −2'] },
  { id: 'H23', type: 'misread-question', q: 'أوجد 5x لو 2x = 8', w: ['2x = 8', 'x = 4'] },
  { id: 'H24', type: 'unknown', q: 'x^2 − 9 = 0', w: ['x^2 = 9', 'x = 3'] },
  { id: 'H25', type: 'correct', q: '0.5(x + 4) = 3', w: ['0.5x + 2 = 3', '0.5x = 1', 'x = 2'] },
  { id: 'H26', type: 'arithmetic', q: '0.5(x + 4) = 3', w: ['0.5x + 2 = 3', '0.5x = 1.5', 'x = 3'] },
  { id: 'H27', type: 'unknown', q: '٣س + ٢ص = ١٢', w: ['٣س = ١٢ − ٢ص', 'س = ٤ − ٢ص/٣'] },
  { id: 'H28', type: 'order-of-operations', q: '4 + 6 ÷ 2 × 3', w: ['10 ÷ 2 × 3', '5 × 3 = 15'] },
  { id: 'H29', type: 'correct', q: '4 + 6 ÷ 2 × 3', w: ['4 + 3 × 3', '4 + 9', '13'] },
  { id: 'H30', type: 'unknown', q: 'سؤال مش واضح', w: ['مش عارف'] }
];
