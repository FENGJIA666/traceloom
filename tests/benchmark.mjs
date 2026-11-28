// The benchmark does not feed truth, generator parameters, or intentionally hidden pixels to recovery.
import { makeFixture } from "../docs/fixtures.mjs";
import { recoverTrace } from "../docs/model.mjs";
function nearestInkBaseline(image, ink) {
  const { width: w, height: h, data } = image,
    path = Array(w).fill(null);
  for (let x = 0; x < w; x++) {
    let best = Infinity,
      ys = [];
    for (let y = 0; y < h; y++) {
      const at = (y * w + x) * 4;
      const d = ink.reduce((s, c, i) => s + (data[at + i] - c) ** 2, 0);
      if (d < best) {
        best = d;
        ys = [y];
      } else if (d === best) ys.push(y);
    }
    if (best < 40 ** 2) path[x] = ys[(ys.length - 1) >> 1];
  }
  const indices = path
    .map((v, i) => (v === null ? -1 : i))
    .filter((i) => i >= 0);
  for (let i = 1; i < indices.length; i++) {
    const a = indices[i - 1],
      b = indices[i];
    for (let x = a + 1; x < b; x++)
      path[x] = path[a] + ((path[b] - path[a]) * (x - a)) / (b - a);
  }
  for (let x = 0; x < indices[0]; x++) path[x] = path[indices[0]];
  for (let x = indices.at(-1) + 1; x < w; x++) path[x] = path[indices.at(-1)];
  return path;
}
const stats = {
  charts: 24,
  columns: 0,
  gapColumns: 0,
  allTrace: 0,
  allBaseline: 0,
  gapTrace: 0,
  gapBaseline: 0,
};
for (let i = 0; i < stats.charts; i++) {
  const chart = makeFixture("tide", 81031 + i * 701, 240, 112);
  const result = recoverTrace(
    { width: chart.width, height: chart.height, data: chart.data },
    chart.ink,
  );
  const baseline = nearestInkBaseline(chart, chart.ink);
  for (let x = 0; x < chart.width; x++) {
    const a = Math.abs(result.path[x] - chart.truth[x]),
      b = Math.abs(baseline[x] - chart.truth[x]);
    stats.columns++;
    stats.allTrace += a;
    stats.allBaseline += b;
    if (x >= chart.gapStart && x <= chart.gapEnd) {
      stats.gapColumns++;
      stats.gapTrace += a;
      stats.gapBaseline += b;
    }
  }
}
const round = (v) => Number(v.toFixed(3));
const result = {
  charts: stats.charts,
  columns: stats.columns,
  gapColumns: stats.gapColumns,
  size: "240 × 112",
  metric: "mean absolute vertical error (pixels)",
  model: round(stats.allTrace / stats.columns),
  baseline: round(stats.allBaseline / stats.columns),
  modelInGap: round(stats.gapTrace / stats.gapColumns),
  baselineInGap: round(stats.gapBaseline / stats.gapColumns),
};
console.log(JSON.stringify(result, null, 2));
if (!(result.model < result.baseline)) process.exitCode = 1;
