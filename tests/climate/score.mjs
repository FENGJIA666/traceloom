// node tests/climate/score.mjs [path-to-a-fresh-browser-export.csv]
import assert from 'node:assert/strict';
import fs from 'node:fs';
const input = process.argv[2] || new URL('browser-export.csv', import.meta.url);
function numericRows(file) {
  return fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1)
    .map(line => line.split(',').slice(0, 2).map(Number));
}
const recovered = numericRows(input);
const reference = numericRows(new URL('reference.csv', import.meta.url));
assert.equal(reference.length, 21);
assert.ok(recovered.length > 20);
const deviations = reference.map(([year, source]) => {
  const nearest = recovered.reduce((best, row) =>
    Math.abs(row[0] - year) <= Math.abs(best[0] - year) ? row : best
  );
  return Math.abs(source - nearest[1]);
});
const mean = deviations.reduce((sum, value) => sum + value, 0) / deviations.length;
console.log(JSON.stringify({
  annualReadings: reference.length, exportedColumns: recovered.length,
  meanAbsoluteDigitizationErrorC: +mean.toFixed(5), maxAbsoluteDigitizationErrorC: +Math.max(...deviations).toFixed(5)
}, null, 2));
