// Color-pair features, scaled to the same range for training and inference.
export function features(r, g, b, ink) {
  const [ir, ig, ib] = ink;
  const dr = r - ir,
    dg = g - ig,
    db = b - ib;
  const distance = Math.hypot(dr, dg, db) / 441.673;
  const channelDifference =
    (Math.abs(dr - dg) + Math.abs(dg - db) + Math.abs(db - dr)) / 1020;
  const inkChroma = Math.max(...ink) - Math.min(...ink);
  const pixelChroma = Math.max(r, g, b) - Math.min(r, g, b);
  const chromaChange = Math.abs(pixelChroma - inkChroma) / 255;
  return [distance, channelDifference, chromaChange];
}
export function makeRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
