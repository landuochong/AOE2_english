// Project the stone plinth in tools/estates.py using its 30° yaw and 2:1 ground scale.
const plotCos = Math.sqrt(3) / 2;
const plotSizes = plans.map((_, k) => {
  // Reserve space for later town upgrades. The dock has a fixed shoreline site.
  if (k === 0 || k === branch) return [92, 78];
  const scale =
    buildingSize(k) /
    (k === 26 ? 12 : [5, 6, 15, 16, 23, 24].includes(k) ? 10.2 : 8.4);
  return [(k === 13 ? 3 : 2.8) * scale, 2.225 * scale];
});
function plotPoint(x, y, u, v) {
  return [x + plotCos * u - v / 2, y + u / 4 + (plotCos * v) / 2];
}
function plotOutline(k, x, y, fill, stroke) {
  const [a, b] = plotSizes[k];
  const points = [
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ].flatMap(([u, v]) => plotPoint(x, y, u, v));
  poly(fill, ...points);
  line(stroke, 2 / S, ...points, points[0], points[1]);
}
function overlapsPlot(x, y, k, [id, a, b]) {
  const dx = x - a,
    dy = y - b;
  if (k === branch && id === 0) return Math.hypot(dx, dy) < 310;
  const [w, h] = plotSizes[k],
    [u, v] = plotSizes[id];
  // Equality means the ground edges touch. Allow for floating point roundoff.
  return (
    Math.abs(plotCos * dx + dy) < w + u - 1e-6 &&
    Math.abs(-dx / 2 + 2 * plotCos * dy) < h + v - 1e-6
  );
}
function placementPoint(x, y) {
  if (mode === 20) return [x, y];
  if (suggestion && Math.hypot(x - suggestion.x, y - suggestion.y) < 22)
    return [suggestion.x, suggestion.y];
  const [w, h] = plotSizes[mode];
  let point = [x, y],
    best = Infinity;
  const plots = g.build
    ? [...g.b, ...worksites().map((b) => [b.k === branch ? 0 : b.k, b.x, b.y])]
    : g.b;
  for (const [id, a, b] of plots) {
    if (id === 20 || (mode === branch && id === 0)) continue;
    const dx = x - a,
      dy = y - b;
    if (Math.abs(dx) > 250 || Math.abs(dy) > 155) continue;
    const u = plotCos * dx + dy,
      v = -dx / 2 + 2 * plotCos * dy;
    const width = w + plotSizes[id][0],
      depth = h + plotSizes[id][1];
    // Prefer a full shared side near the four alignment points. Else slide
    // along the nearest edge so staggered rows remain possible.
    for (const [i, j] of [
      [Math.sign(u) * width, 0],
      [0, Math.sign(v) * depth],
    ]) {
      if (!i && !j) continue;
      const across = i ? v : u,
        along = i ? u - i : v - j;
      if (Math.abs(along) > 16 || Math.abs(across) > (i ? depth : width))
        continue;
      const aligned = Math.abs(across) <= 17;
      const [px, py] = plotPoint(
        a,
        b,
        i || (aligned ? 0 : u),
        j || (aligned ? 0 : v),
      );
      const score = Math.hypot(px - x, py - y) + (aligned ? 0 : 12);
      if (score < best && valid(px, py)) {
        best = score;
        point = [px, py];
      }
    }
  }
  return point;
}
