// The three original trees retain their indices in older saves.
const forestOrder = [],
  treeHeights = [79, 70, 75, 91, 70, 99, 117, 94, 92, 92];
const treePosition = (k) => [
  sites[0].x + grove[k][0],
  sites[0].y + grove[k][1],
];
function registerForest() {
  for (const [x, y, key, size] of woods)
    grove.push([x - sites[0].x, y - sites[0].y, key, size]);
  deposits[0].capacity = grove.length;
  forestOrder.push(
    ...grove.map((_, k) => k).sort((a, b) => grove[a][1] - grove[b][1]),
  );
}
function treeAt(x, y) {
  const dx = x - sites[0].x,
    dy = y - sites[0].y;
  let best,
    score = 1;
  for (const k of forestOrder) {
    const [u, v, key, size] = grove[k];
    if (Math.abs(dx - u) > 32 * size || !isReady(0, k)) continue;
    const h = treeHeights[Number(key.slice(4))] * size;
    const d = Math.min(
      ((dx - u) / (25 * size)) ** 2 + ((dy - v + 0.62 * h) / (0.4 * h)) ** 2,
      ((dx - u) / (10 * size)) ** 2 + ((dy - v + 0.16 * h) / (0.25 * h)) ** 2,
    );
    if (d <= score) {
      best = k;
      score = d;
    }
  }
  return best;
}
function nearestTree(nodes, x, y) {
  let best,
    bestDist = Infinity;
  for (const k of nodes) {
    const [a, b] = treePosition(k);
    const d = (a - x) ** 2 + (b - y) ** 2;
    if (d < bestDist) {
      best = k;
      bestDist = d;
    }
  }
  return best;
}
// Land tile centers form two staggered grids. Connect their banks only at the bridge.
const footbridges = [
  [245, -144, 275, -69],
  [1605, 966, 1575, 891],
  [-1135, -144, -1165, -69],
  [2985, 966, 3015, 891],
];
const originalBridges = footbridges.slice();
function drawFootbridges() {
  for (const [x, y, u, v] of footbridges) {
    const d = Math.hypot(u - x, v - y);
    at(x, y, 1, () => {
      c.rotate(Math.atan2(v - y, u - x));
      rect(0, -13, d, 28, "#573721");
      for (let i = 0; i < d; i += 7)
        rect(i, -13, 6, 25, i % 2 ? "#b68b59" : "#9c6c44");
      for (const side of [-1, 1])
        line("#644529", 2, 0, side * 11, d, side * 11);
    });
  }
}
const trailGrid = new Map();
for (const [x, y, t] of terrain)
  if (t === 3) trailGrid.set(x + "," + y, [x, y]);
function trailTile(x, y) {
  let best,
    dist = Infinity;
  for (const pt of trailGrid.values()) {
    const d = (pt[0] - x) ** 2 + 2 * (pt[1] - y) ** 2;
    if (d < dist) {
      best = pt;
      dist = d;
    }
  }
  return best;
}
function forestRoute(k, x, y) {
  return landRoute(...treePosition(k), x, y);
}
// Routes are immutable. Share recurring door-to-site journeys between workers.
// The terrain, bridges and ferry links are fixed until changeLandscape().
const landRoutes = new Map();
function landRoute(tx, ty, x, y, exactStart = false) {
  const id = [tx, ty, x, y, exactStart].join(",");
  let result = landRoutes.get(id);
  if (!result) {
    result = findLandRoute(tx, ty, x, y, exactStart);
    if (landRoutes.size >= 512)
      landRoutes.delete(landRoutes.keys().next().value);
    landRoutes.set(id, result);
  }
  return result;
}
const trailEdges = new WeakMap();
function trailNeighbors(p) {
  let edges = trailEdges.get(p);
  if (edges) return edges;
  const [u, v] = p;

  const adjacent = [
    [30, 15],
    [30, -15],
    [-30, 15],
    [-30, -15],
    [0, 30],
    [0, -30],
    [60, 0],
    [-60, 0],
  ];
  const crossing = coastalMap() ? 360 : 340;
  if (!coastalMap() && v === 411 && (u === 755 || u === 755 + crossing))
    adjacent.push([u === 755 ? crossing : -crossing, 0]);
  for (const [x1, y1, x2, y2] of [...footbridges, ...ferries]) {
    const ax = x1;
    if (u === ax && v === y1) adjacent.push([x2 - ax, y2 - y1]);
    if (u === x2 && v === y2) adjacent.push([ax - x2, y1 - y2]);
  }
  edges = adjacent
    .map(([a, b]) => trailGrid.get(u + a + "," + (v + b)))
    .filter(Boolean);
  trailEdges.set(p, edges);
  return edges;
}
function findLandRoute(tx, ty, x, y, exactStart) {
  const from = trailTile(tx, ty),
    to = trailTile(x, y);
  const queue = [from],
    parent = new Map([[from, null]]);
  for (let i = 0; i < queue.length && !parent.has(to); i++) {
    const p = queue[i];
    for (const next of trailNeighbors(p)) {
      if (parent.has(next)) continue;
      if (
        !recipe &&
        Math.abs(next[0] - 575) < 95 &&
        next[1] > 223 &&
        next[1] < 380 &&
        next !== to
      )
        continue;
      parent.set(next, p);
      queue.push(next);
    }
  }
  const path = [[x, y]];
  if (!parent.has(to)) throw Error("Missing land route to " + [x, y]);
  for (let p = to; p; p = parent.get(p)) {
    if (
      parent.get(p) &&
      !coastalMap() &&
      p[1] === 411 &&
      Math.abs(p[0] - parent.get(p)[0]) === (coastalMap() ? 360 : 340)
    )
      path.push(p, [920, 396]);
    else path.push(p);
  }
  path.reverse();
  path[0] = exactStart ? [tx, ty] : [tx - 15, ty + 8];
  if (path.every(([u, v]) => u === x && v === y))
    return makeRoute([
      [x, y],
      [x, y],
    ]);
  return makeRoute(
    path.filter(
      ([a, b], i) => !i || a !== path[i - 1][0] || b !== path[i - 1][1],
    ),
  );
}
function focusTree() {
  if (combatParty()) return;
  if (g.job?.i === 0 && !g.job.harvested) return g.job.node;
  if (!pointer || mode || drag || g.job || move || siege || heroBuilding())
    return;
  return treeAt(
    cx + (pointer[0] - innerWidth / 2) / S,
    cy + (pointer[1] - innerHeight / 2) / S,
  );
}
function highlightTree() {
  const k = focusTree();
  if (k == null) return;
  const [x, y] = treePosition(k);
  c.save();
  c.strokeStyle = "#ffdf83";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y - 3, 17, 7, 0, 0, Math.PI * 2);
  c.stroke();
  if (g.job) {
    const dy = y - treeHeights[Number(grove[k][2].slice(4))] * grove[k][3] - 4;
    poly("#ffda62", x - 7, dy - 10, x + 7, dy - 10, x, dy);
  }
  c.restore();
}
