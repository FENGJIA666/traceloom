import assert from "node:assert/strict";
import { test } from "node:test";
import { makeFixture } from "../docs/fixtures.mjs";
import {
  recoverTrace,
  makeCSV,
  pointValue,
  strokeProbability,
  provenance,
} from "../docs/model.mjs";

test("the learned observation distinguishes source ink from chart paper", () => {
  const ink = [172, 67, 42];
  assert.ok(strokeProbability(...ink, ink) > 0.95);
  assert.ok(strokeProbability(245, 240, 220, ink) < 0.05);
});
test("the model bridges the fold, exposes provenance and exports all calibrated columns", () => {
  const f = makeFixture("tide"),
    r = recoverTrace(f, f.ink);
  assert.equal(r.path.length, 448);
  assert.ok(r.path.every(Number.isFinite));
  assert.equal(
    r.supported.reduce((a, b) => a + b),
    410,
  );
  assert.equal(provenance(r, 224), "inferred");
  const axes = { xMin: -1, xMax: 23, yMin: 2, yMax: 6 },
    csv = makeCSV(r, f.height, axes).trim().split("\r\n");
  assert.equal(csv.length, 449);
  assert.equal(csv[0], "x,y,evidence");
  assert.equal(csv[1].split(",")[0], "-1.00000");
  assert.equal(csv.at(-1).split(",")[0], "23.00000");
  assert.equal(pointValue(0, [0, 179], 180, axes).y, 6);
  assert.equal(pointValue(1, [0, 179], 180, axes).y, 2);
});
test("one point resolves an alternate same-ink branch and stays fixed inside an occlusion", () => {
  const f = makeFixture("crossing"),
    original = recoverTrace(f, f.ink);
  const x = 244,
    upper = { x, y: Math.round(f.truth[x]) },
    alt = recoverTrace(f, f.ink, upper);
  assert.equal(alt.path[x], upper.y);
  assert.equal(provenance(alt, x), "anchored");
  assert.ok(Math.abs(upper.y - original.path[x]) > 40);
  assert.ok(
    alt.path.filter((v, i) => Math.abs(v - original.path[i]) > 5).length > 90,
  );
  const covered = { x: Math.round((f.gapStart + f.gapEnd) / 2), y: 60 },
    patched = recoverTrace(f, f.ink, covered);
  assert.equal(patched.path[covered.x], covered.y);
});
test("blank images and an out-of-bounds anchor produce actionable feedback", () => {
  const f = makeFixture("tide"),
    white = {
      width: 30,
      height: 30,
      data: new Uint8ClampedArray(30 * 30 * 4).fill(255),
    };
  assert.throws(() => recoverTrace(white, [172, 67, 42]), /contrasting/);
  assert.throws(() => recoverTrace(white, [255, 255, 255]), /contrasting/);
  assert.throws(() => recoverTrace(f, f.ink, { x: -1, y: 0 }), /inside/);
});
