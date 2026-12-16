/* Tamyiz — English copy of the published data.
   ---------------------------------------------------------------------
   js/data.js stays the Arabic source. When the site is in English this
   overlay replaces the words in the taxonomy, the reading levels, the four
   example chips and the practice templates, so the generated problems are
   English problems rather than translated Arabic ones.

   The maths in a practice template is the same in both languages; only the
   wording around it changes. The engine reads both: it knows "أوجد" and
   "Find", and it knows km/h, m/s, m, cm, minutes and seconds.
   --------------------------------------------------------------------- */
window.TAMYIZ_EN_DATA = {
  taxonomy: {
    'sign': {
      label: 'Sign error',
      short: 'a sign flipped',
      plain: 'The sign on this line is wrong: positive where it should be negative, or the other way round.',
      glyph: '±',
      definition: 'A sign changed when moving a term across, when opening a bracket, or when multiplying by a negative.',
      rule: 'Positive times negative is negative, and negative times negative is positive. The sign outside the bracket decides the sign of every term inside it.',
      avoid: 'After you open any bracket, go through the terms one by one and ask yourself: is this product positive or negative?'
    },
    'order-of-operations': {
      label: 'Order of operations',
      short: 'an operation jumped ahead',
      plain: 'An operation ran before one that should have come first.',
      glyph: '×',
      definition: 'An operation ran before one that should have come first, or the precedence was read wrong.',
      rule: 'Brackets first, then multiplication and division from left to right, then addition and subtraction from left to right.',
      avoid: 'Mark the brackets before you calculate anything, then work left to right on the same level.'
    },
    'misread-question': {
      label: 'Misread question',
      short: 'you answered something else',
      plain: 'Your answer is not the quantity the question asked for.',
      glyph: '?',
      definition: 'You solved something that was not asked, missed a condition in the question, or worked out a quantity nobody asked for.',
      rule: 'The last line has to answer exactly the quantity the question asked for, not a nearby quantity.',
      avoid: 'Before you stop, read the last sentence of the question again and ask: is this what I was asked for?'
    },
    'unit': {
      label: 'Unit error',
      short: 'two different units',
      plain: 'A number in one unit was used with a number in another unit, with no conversion.',
      glyph: '⇄',
      definition: 'The unit does not match what was asked for, or the conversion ran the wrong way.',
      rule: 'Before any operation the units have to be the same kind and the same unit. The conversion happens before the multiplication, not after it.',
      avoid: 'Write the unit next to every number on the line before you calculate, and check whether the units cancel each other.'
    }
  },

  levels: {
    'simple': 'Simple',
    'medium': 'Medium',
    'full': 'Full'
  },

  examples: {
    X1: {
      chip: '3(x − 4) = 2x − 5',
      question: '3(x − 4) = 2x − 5',
      working: ['3x + 12 = 2x − 5', '3x − 2x = −5 − 12', 'x = −17']
    },
    X2: {
      chip: '8 ÷ 2 × (2 + 2)',
      question: '8 ÷ 2 × (2 + 2)',
      working: ['8 ÷ 2 × 4', '8 ÷ 8 = 1']
    },
    X3: {
      chip: 'Find 2x if 3x = 12',
      question: 'Find 2x if 3x = 12',
      working: ['3x = 12', 'x = 4']
    },
    X4: {
      chip: 'A train in 30 minutes',
      question: 'A train runs at 72 km/h. How far does it go in 30 minutes?',
      working: ['72 × 30 = 2160', 'Distance = 2160 km']
    }
  },

  practice: {
    'sign': ['{a}(x − {b}) = {=a-1}x + {d}', '−{e}(x + {f}) = {=e*k}', '{h} − (x − {k}) = {m}'],
    'order-of-operations': ['{a} + {b} × {c} − {d}', '{=a*b} ÷ {b} × ({c} + {d})', '{h} − {b} × {c}'],
    'misread-question': ['Find {=m+1}x if {m}x = {=m*x}', 'Find x + {a} if {m}x = {=m*y}', 'Find {=m+2}x if {m}x + {a} = {=m*x+a}'],
    'unit': [
      'A car travels at {=20*s} km/h. How far does it go in {=15*t} minutes?',
      'Sound travels at 340 m/s. How far does it go in {n} minutes?',
      'A plank is {len} m long and {wid} cm wide. What is its area in cm²?'
    ]
  }
};
