# How Tamyiz decides the mistake type

Written for Mina. Plain language, no maths jargon.

## What changed

Before, the app compared the student's lines with five stored strings. If the
lines matched, it showed that problem's stored mistake; if they did not, it said
"this version only works on the ready problems".

Now `js/diagnose.js` reads the working. It parses each line as real maths,
compares each line with the one before it, and when a step does not follow it
searches for the smallest change that would have made the step correct. The kind
of change it finds is the mistake type. Nothing is looked up in the problem list.

## How it decides, in four steps

1. **Read every line.** Each line becomes a real expression or equation:
   numbers, decimals, fractions, `x` and `y`, `+ − × ÷`, brackets, and implicit
   multiplication like `2(2+2)` or `3(x − 4)`. Arabic digits (٠١٢٣) are read as
   normal digits, and the keyboard's `-`, `x`, `÷` or the real `−`, `×`, `÷`
   signs all work.
2. **Check each step.** Does line 2 follow from line 1? For an equation that
   means "same solution", which is an exact test, not a text comparison. For a
   sum it means "same value".
3. **When a step breaks, find the smallest fix.** Four things are tried:
   flipping one sign; running the operators in a different order (left to right,
   right to left, or with the brackets dropped); converting one quantity; or
   answering a different quantity than the one asked. Whichever one turns the
   line back into a valid step is the answer.
4. **Point at the characters.** The step it found gives an exact character range
   in the student's own line, so the highlight works the same way it did before.

## What it can diagnose

- **Sign** — a term's sign changed with nothing to justify it, including
  brackets: `3(x − 4)` written as `3x + 12`, or `−2(3 − x)` written as `−6 − 2x`.
  It also knows whether the number outside the bracket was positive or negative,
  and says which.
- **Order of operations** — the multiplication ran before the division, the sum
  ran before the product, or the brackets were ignored.
- **Unit** — a rate per hour multiplied by a time in minutes, or a unit that
  does not match what the question asked for. It reads the units in the question
  (`72 كم/س`, `30 دقيقة`) and checks them against the student's line.
- **Misread question** — the question asked for `2x` and the student stopped at
  `x`, or the question is about `x` and the answer is about `y`.
- **No mistake** — when every step follows and the answer matches, it says so
  instead of inventing a mistake.
- **Cannot tell** — when a line breaks and none of the four explains it (an
  ordinary arithmetic slip, for example), it says which line and says it cannot
  name the type. It never guesses silently.

The confidence it reports is not decoration: a single sign flip that makes the
step exactly valid scores 0.95, a bracket-drop that reproduces the number scores
0.90, and a wrong answer it cannot explain scores nothing at all because it does
not report a type.

## What it cannot diagnose

- **Mistakes outside the four published types.** A plain arithmetic slip
  (`7 × 8 = 54`) has no published type, so it is reported as "cannot tell".
  That is on purpose: the published list is the product's promise.
- **Two unknowns, quadratics, roots, trigonometry.** It reads straight-line
  expressions and equations (`ax + b`). `x²` or `x·y` comes back as "cannot
  tell" rather than a wrong answer.
- **Word problems it cannot turn into maths.** It can check the units in an
  Arabic word problem, but it cannot check that the student set the problem up
  correctly. If the question is prose with no numbers and units in it, it will
  not claim the answer is right.
- **Units written as a single Latin letter** (`5 m`, `3 s`) are read as a
  variable, not a unit. Arabic units (`كم`, `م`, `س`, `دقيقة`) and multi-letter
  Latin ones (`km`, `min`, `kg`) work.
- **Spelling and presentation.** It judges the maths, not the handwriting.

## How to check it yourself

```
node tests/diagnose-selftest.js
```

19 cases: the five sample problems, thirteen problems the app has never seen
(including three correct solutions and two it should refuse to name), and the
character span it should highlight in each. The script exits non-zero if any case
disagrees, so it can be run before every submission.

## Files

- `js/diagnose.js` — the engine. No framework, no build step, no network.
- `tests/diagnose-selftest.js` — the 19 cases, run with node.
- `js/actions.js`, `js/screens.js`, `js/app.js` — three small hooks so the
  screens read the engine's result instead of the stored one.
