import { makeRandom } from "./color.mjs";
export const samples = {
  tide: {
    title: "Estuary tide ledger",
    caption: "Synthetic coastal survey",
    ink: [172, 67, 42],
    axes: { xMin: 0, xMax: 24, yMin: 0, yMax: 4 },
    xUnit: "h",
    yUnit: "m",
    seed: 44,
  },
  crossing: {
    title: "Crossing traces",
    caption: "Synthetic instrument record",
    ink: [63, 91, 144],
    axes: { xMin: 0, xMax: 12, yMin: 0, yMax: 100 },
    xUnit: "s",
    yUnit: "u",
    seed: 77,
  },
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function makeFixture(
  name = "tide",
  seed = samples[name].seed,
  width = 448,
  height = 180,
) {
  const spec = samples[name],
    rng = makeRandom(seed),
    data = new Uint8ClampedArray(width * height * 4);
  const ink = spec.ink,
    truth = new Float64Array(width),
    other = new Float64Array(width);
  const phase = rng() * 1.6 - 0.7,
    amplitude = 0.9 + 0.2 * rng(),
    offset = rng() * 0.035;
  const gapStart = Math.floor(width * (0.43 + 0.04 * rng())),
    gapEnd = gapStart + Math.floor(width * (0.075 + 0.012 * rng()));
  for (let x = 0; x < width; x++) {
    const t = x / (width - 1);
    const tide =
      0.53 -
      0.175 * Math.sin(t * Math.PI * 3.8 + phase) -
      0.058 * Math.sin(t * Math.PI * 8.2 + phase * 0.5) -
      0.03 * Math.cos(t * Math.PI * 15.5 + phase);
    const base =
      0.49 +
      0.115 * Math.sin(t * Math.PI * 2.1 + 0.4 * phase) +
      0.035 * Math.cos(t * Math.PI * 5);
    const arc = Math.sin(Math.PI * clamp((t - 0.21) / 0.61, 0, 1));
    truth[x] = clamp(
      (name === "tide" ? tide * amplitude + offset : base - 0.18 * arc) *
        (height - 1),
      3,
      height - 4,
    );
    other[x] = (base + 0.18 * arc) * (height - 1);
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const noise = (rng() - 0.5) * 10;
      const grid =
        x % Math.round((width - 1) / 12) === 0 ||
        y % Math.round((height - 1) / 8) === 0
          ? 19
          : x % Math.round((width - 1) / 48) === 0 ||
              y % Math.round((height - 1) / 32) === 0
            ? 7
            : 0;
      let rgb = [
        246 + noise - grid,
        240 + noise - grid,
        220 + noise - grid * 0.8,
      ];
      const mix = (c, a) => {
        if (a > 0) rgb = rgb.map((v, i) => v + (c[i] - v) * Math.min(1, a));
      };
      // A thin contrasting series, irregular ink coverage and a folded strip are baked into the pixels.
      if (name === "tide") {
        const secondary =
          (0.61 - 0.16 * Math.sin((x / width) * Math.PI * 3.5 + 1.1 + phase)) *
          (height - 1);
        mix(
          [115, 132, 126],
          clamp(1.05 - Math.abs(y - secondary), 0, 1) * 0.72,
        );
      }
      const lineWidth = Math.max(1.05, height * 0.0068);
      mix(
        ink,
        clamp(lineWidth + 0.55 - Math.abs(y - truth[x]), 0, 1) *
          (0.94 + 0.06 * rng()),
      );
      if (name === "crossing")
        mix(ink, clamp(lineWidth + 0.55 - Math.abs(y - other[x]), 0, 1) * 0.96);
      if (x >= gapStart && x <= gapEnd) {
        const edge = Math.min(x - gapStart, gapEnd - x);
        const strip =
          228 + noise + Math.min(9, edge / 2) + (x % 5 === 0 ? -3 : 0);
        rgb = [strip, strip - 5, strip - 16];
      }
      const pos = (y * width + x) * 4;
      data[pos] = rgb[0];
      data[pos + 1] = rgb[1];
      data[pos + 2] = rgb[2];
      data[pos + 3] = 255;
    }
  // Fragmented same-ink marks like marks on a print, on both sides of the hidden strip.
  for (let k = 0; k < Math.round(width * 0.12); k++) {
    const x0 = Math.floor(rng() * (width - 2)),
      y0 = Math.floor(rng() * (height - 2));
    if (x0 >= gapStart - 5 && x0 <= gapEnd + 2) continue;
    const length = 2 + Math.floor(rng() * 5);
    for (let dx = 0; dx < length && x0 + dx < width; dx++) {
      const i = (y0 * width + x0 + dx) * 4;
      data[i] = ink[0];
      data[i + 1] = ink[1];
      data[i + 2] = ink[2];
    }
  }
  return { width, height, data, truth, other, ink, gapStart, gapEnd };
}
