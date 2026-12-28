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
    'distribution': {
      label: 'Incomplete distribution',
      short: 'a term never got multiplied',
      plain: 'The number outside the bracket was not multiplied into every term inside it.',
      glyph: '⤢',
      definition: 'A bracket with more than one term, and the multiplication outside reached only some of them.',
      rule: 'a(b + c) = ab + ac. The multiplication goes into every term inside the bracket, not just the first.',
      avoid: 'After you open a bracket, count the terms: the result has to have as many terms as the bracket did.'
    },
    'square': {
      label: 'Squared bracket',
      short: 'the middle term is missing',
      plain: 'The square of a bracket is not the square of each term on its own.',
      glyph: '²',
      definition: 'The square of a two-term bracket has three terms, and the middle one is the one that goes missing.',
      rule: '(a + b)² = a² + 2ab + b², and (a − b)² = a² − 2ab + b². The middle term is twice the product of the two terms.',
      avoid: 'Write the middle term (2ab) first, before the two squares, then check its sign.'
    },
    'fraction': {
      label: 'Fractions added wrong',
      short: 'no common denominator',
      plain: 'The fractions were added without a common denominator.',
      glyph: '½',
      definition: 'Fractions with different denominators added or subtracted without making the denominators the same first.',
      rule: 'Make the denominators the same first, then add the numerators only. The denominator stays as it is.',
      avoid: 'Before adding fractions, put the denominators next to each other and ask: are they the same? If not, make them the same first.'
    },
    'like-terms': {
      label: 'Unlike terms combined',
      short: 'a term and a number added together',
      plain: 'A term with a variable was added to a number as if they were the same kind of thing.',
      glyph: 'x',
      definition: 'A term with a variable added to a constant, or terms with different variables added, as if they were alike.',
      rule: 'Only like terms combine: 2x + 3x = 5x, but 2x + 3 stays 2x + 3.',
      avoid: 'Underline the terms with the same variable and add those on their own, and the constants on their own.'
    },
    'arithmetic': {
      label: 'Arithmetic slip',
      short: 'the number came out wrong',
      plain: 'The arithmetic itself is wrong, not the shape of the step.',
      glyph: '=',
      definition: 'The arithmetic was carried out wrong: the result is not the result of the numbers written on that line.',
      rule: 'Check each operation on its own before moving on: subtraction checks addition, division checks multiplication.',
      avoid: 'Check the operation backwards (subtract to check the addition, divide to check the multiplication) before writing the next line.'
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
