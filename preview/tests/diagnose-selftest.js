/* Runs the diagnosis engine's own cases with node, no browser needed:
     node tests/diagnose-selftest.js
   Exit code 0 means every case matched its expected type, line and span. */
const path = require('path');
const engine = require(path.join(__dirname, '..', 'js', 'diagnose.js'));

const result = engine.selfTest();
let pad = 0;
result.rows.forEach(r => { pad = Math.max(pad, r.name.length); });
result.rows.forEach((r, i) => {
  const mark = r.pass ? 'PASS' : 'FAIL';
  const got = [r.got.status, r.got.typeId || '-', 'line ' + (r.got.line || '-'), r.got.span ? '«' + r.got.span + '»' : ''].join(' · ');
  console.log(String(i + 1).padStart(2) + '. ' + mark + '  ' + r.name.padEnd(pad) + '  ->  ' + got + (r.pass ? '' : '   [expected ' + JSON.stringify(r.expect) + ', got ' + r.why + ']'));
});
console.log('\n' + result.passed + '/' + result.total + ' passed');
process.exit(result.passed === result.total ? 0 : 1);
