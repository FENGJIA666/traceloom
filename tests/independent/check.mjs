// Usage: node tests/independent/check.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {makeCSV, pointValue, recoverTrace} from '../../docs/model.mjs';

const width = 407;
const height = 211;
const ink = [38, 125, 142];
const axes = {xMin: -4, xMax: 12, yMin: -10, yMax: 30};
const signal = t => 6 + 10 * Math.sin(2 * Math.PI * (t + .07)) + 8 * t;
function fixture(name) {
  const packed = readFileSync(new URL(name + '.rgba.gz', import.meta.url));
  return {width, height, data: gunzipSync(packed)};
}

const ordinary = recoverTrace(fixture('unseen'), ink);
let totalError = 0;
for (let x = 0; x < width; x++) {
  const actual = pointValue(x, ordinary.path, height, axes).y;
  totalError += Math.abs(actual - signal(x / (width - 1)));
}
const mean = totalError / width;
assert.ok(mean < .10, 'Unseen curve should average under 0.10 axis units across every column');

const masked = fixture('occluded');
const bridge = recoverTrace(masked, ink);
let inferredCore = 0;
let core = 0;
for (let x = 0; x < width; x++) {
  const t = x / (width - 1);
  if (t > .485 && t < .515) {
    core++;
    if (!bridge.supported[x]) inferredCore++;
  }
}
assert.equal(core, 13);
assert.equal(inferredCore, core);
assert.throws(() => recoverTrace(fixture('blank'), ink), /line color/);

// A 9-unit triangular excursion, zero outside the mask, gives exactly the
// same visible raster but a different known center. Provide its peak as a
// human reference and check both the CSV value and its evidence label.
const center = (width - 1) / 2;
const truePeak = signal(.5) + 9;
const anchorY = Math.round((axes.yMax - truePeak) * (height - 1) / (axes.yMax - axes.yMin));
const corrected = recoverTrace(masked, ink, {x: center, y: anchorY});
function rowAtCenter(result) {
  return makeCSV(result, height, axes).trim().split('\r\n')[center + 1].split(',');
}
const [, unanchored, inferredLabel] = rowAtCenter(bridge);
const [, anchored, suppliedLabel] = rowAtCenter(corrected);
assert.equal(inferredLabel, 'inferred');
assert.equal(suppliedLabel, 'anchored');
assert.ok(Math.abs(Number(unanchored) - truePeak) > 8);
assert.ok(Math.abs(Number(anchored) - truePeak) < .03);
console.log(JSON.stringify({
  testedColumns: width, yRange: [axes.yMin, axes.yMax], meanAbsoluteError: +mean.toFixed(5),
  inferredCore, core, hiddenPeak: +truePeak.toFixed(5), unanchored: +unanchored, anchored: +anchored,
  blankPlot: 'absent teal series rejected',
}, null, 2));
