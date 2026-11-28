import { features } from "./color.mjs";
import { weights } from "./weights.mjs";

export function strokeProbability(r, g, b, ink) {
  const [a, c, d] = features(r, g, b, ink);
  return (
    1 /
    (1 +
      Math.exp(
        -(weights[0] + weights[1] * a + weights[2] * c + weights[3] * d),
      ))
  );
}
export function recoverTrace(image, ink, anchor = null) {
  const { width: w, height: h, data } = image;
  if (w < 2 || h < 2 || data.length !== w * h * 4)
    throw Error("Use an image with a two-dimensional plotting area.");
  if (
    anchor &&
    !(
      Number.isInteger(anchor.x) &&
      Number.isInteger(anchor.y) &&
      anchor.x >= 0 &&
      anchor.x < w &&
      anchor.y >= 0 &&
      anchor.y < h
    )
  )
    throw Error("Choose an anchor inside the plot.");
  const strength = new Float32Array(w * h);
  let inkPixels = 0;
  for (let i = 0; i < w * h; i++) {
    const p = strokeProbability(
      data[i * 4],
      data[i * 4 + 1],
      data[i * 4 + 2],
      ink,
    );
    strength[i] = p;
    if (p > 0.65) inkPixels++;
  }
  if (inkPixels < Math.max(3, w * 0.04) || inkPixels > w * h * 0.42)
    throw Error("Pick a contrasting line color in the source image.");
  // Negative log observation costs are clipped so one unprinted column cannot dominate the sequence.
  const emission = new Float32Array(w * h);
  for (let i = 0; i < emission.length; i++)
    emission[i] = -Math.log(0.055 + 0.945 * strength[i]);
  const step = Math.min(h - 1, Math.max(4, Math.ceil(h * 0.085)));
  const costs = Array.from({ length: step + 1 }, (_, s) => 0.045 * s * s);
  const prevRow = new Uint16Array(w * h);
  let prev = new Float64Array(h),
    next = new Float64Array(h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (anchor && x === anchor.x && y !== anchor.y) {
        next[y] = Infinity;
        continue;
      }
      let best = x ? Infinity : 0,
        parent = y;
      if (x) {
        for (
          let py = Math.max(0, y - step);
          py <= Math.min(h - 1, y + step);
          py++
        ) {
          const c = prev[py] + costs[Math.abs(y - py)];
          if (c < best) {
            best = c;
            parent = py;
          }
        }
      }
      prevRow[x * h + y] = parent;
      next[y] = best + emission[y * w + x];
    }
    [prev, next] = [next, prev];
  }
  let y = 0;
  for (let k = 1; k < h; k++) if (prev[k] < prev[y]) y = k;
  const path = new Float64Array(w),
    supported = new Uint8Array(w);
  for (let x = w - 1; x >= 0; x--) {
    path[x] = y;
    supported[x] = Number(strength[y * w + x] > 0.65);
    y = prevRow[x * h + y];
  }
  if (supported.reduce((a, b) => a + b, 0) < Math.max(2, w * 0.04))
    throw Error("Choose a line extending across more of the plotting area.");
  // Fit straight segments between supported observations. Leading/trailing gaps hold the nearest support.
  const knots = [];
  for (let x = 0; x < w; x++)
    if (supported[x] || x === anchor?.x) knots.push(x);
  for (let x = 0; x < knots[0]; x++) path[x] = path[knots[0]];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1],
      b = knots[i];
    for (let x = a + 1; x < b; x++)
      path[x] = path[a] + ((path[b] - path[a]) * (x - a)) / (b - a);
  }
  for (let x = knots.at(-1) + 1; x < w; x++) path[x] = path[knots.at(-1)];
  return { path, supported, anchor };
}

export function axisValue(index, count, low, high) {
  return low + ((high - low) * index) / (count - 1);
}
export function pointValue(x, path, height, axes) {
  return {
    x: axisValue(x, path.length, axes.xMin, axes.xMax),
    y: axisValue(height - 1 - path[x], height, axes.yMin, axes.yMax),
  };
}
export function provenance(result, x) {
  return x === result.anchor?.x
    ? "anchored"
    : result.supported[x]
      ? "visible ink"
      : "inferred";
}
export function makeCSV(result, height, axes) {
  const rows = ["x,y,evidence"];
  for (let i = 0; i < result.path.length; i++) {
    const p = pointValue(i, result.path, height, axes);
    rows.push(
      p.x.toFixed(5) + "," + p.y.toFixed(5) + "," + provenance(result, i),
    );
  }
  return rows.join("\r\n") + "\r\n";
}
