// One in-game day lasts 60 simulation seconds. Only the running simulation
// advances these dates. Reopening a save cannot trigger offline catch-up.
const treeRest = 600,
  saplingTime = 60,
  huntRest = 480;
function nextGrowth(min, max) {
  return g.time + 5 * (min + Math.floor(Math.random() * (max - min + 1)));
}
function initNature() {
  g.nature ??= {
    since: g.time,
    trees: nextGrowth(9, 18),
    animals: nextGrowth(18, 36),
    saplings: {},
    huntedAt: {},
    ranges: {},
  };
}
function clearHabitat(x, y, margin = 0) {
  const near = (a, b, r) => Math.hypot(x - a, y - b) < r + margin;
  const built = (k, a, b) =>
    near(a, b, k === 0 || k === branch ? 175 : k === 15 ? 125 : 96);
  if (
    !onLand(x, y) ||
    g.b.some((b) => built(...b)) ||
    worksites().some((b) => built(b.k, b.x, b.y)) ||
    (mode && suggestion && built(mode, suggestion.x, suggestion.y))
  )
    return false;
  if (
    nearGold(x, y, 85 + margin) ||
    rivalNear(x, y, 180) ||
    neighbors.some((p) => near(p.x, p.y, 175)) ||
    ruins.some(([a, b]) => near(a, b, 75)) ||
    missions.some((m, i) => i >= g.q && m[4] != null && near(m[4], m[5], 74)) ||
    (g.meeting && near(...g.meeting, 74))
  )
    return false;
  return !footbridges.some(([a, b, c, d]) => near(a, b, 54) || near(c, d, 54));
}
function treeHabitat(node) {
  const [x, y] = treePosition(node);
  return (
    clearHabitat(x, y) &&
    !sites.slice(1).some((s) => Math.hypot(x - s.x, y - s.y) < 75)
  );
}
function takeRandom(list) {
  const i = Math.floor(Math.random() * list.length);
  const value = list[i];
  list[i] = list.at(-1);
  list.pop();
  return value;
}
function growForest() {
  const n = g.nature,
    forest = g.resources[0];
  for (const [key, start] of Object.entries(n.saplings)) {
    const node = Number(key);
    if (!treeHabitat(node) || forest.ready[node] !== null) {
      delete n.saplings[key];
    } else if (g.time - start >= saplingTime) {
      forest.ready[node] = 0;
      delete forest.stumps[node];
      delete n.saplings[key];
    }
  }
  if (g.time < n.trees) return;
  n.trees = nextGrowth(9, 18);
  const eligible = [];
  forest.ready.forEach((time, node) => {
    if (
      time === null &&
      n.saplings[node] == null &&
      g.time - (forest.stumps[node] ?? n.since) >= treeRest
    )
      eligible.push(node);
  });
  let budget = 1 + Math.floor(Math.random() * 3);
  while (eligible.length && budget) {
    const node = takeRandom(eligible);
    if (treeHabitat(node)) {
      n.saplings[node] = g.time;
      budget--;
    }
  }
}
function newRange(id) {
  const [kind, x, y] = gameAnimals[id];
  const reach = kind === "bird" ? 61 : 21;
  // Stay in the original region so the hunt menu and the map still agree.
  const candidates = [];
  for (const [u, v] of trailGrid.values()) {
    const d = (x - u) ** 2 + (y - v) ** 2;
    if (
      d > 155 ** 2 ||
      d < 36 ** 2 ||
      seaLocked(u) ||
      !onLand(u - reach, v - 7) ||
      !onLand(u + reach, v + 7)
    )
      continue;
    if (
      !clearHabitat(u, v, reach) ||
      sites.some((s) => Math.hypot(u - s.x, v - s.y) < 75)
    )
      continue;
    candidates.push([u, v]);
  }
  return candidates.length ? takeRandom(candidates) : null;
}
function repopulateHunts() {
  const n = g.nature;
  if (g.time < n.animals) return;
  n.animals = nextGrowth(18, 36);
  const eligible = [];
  const rested = (key) => g.time - (n.huntedAt[key] ?? n.since) >= huntRest;
  g.resources[2].ready.forEach((time, node) => {
    if (time === null && rested("deer" + node)) eligible.push(node);
  });
  for (const id of Object.keys(g.hunted))
    if (g.hunted[id] && gameAnimals[id] && rested(id)) eligible.push(id);
  while (eligible.length) {
    const id = takeRandom(eligible);
    if (typeof id === "number") {
      if (!clearHabitat(sites[2].x, sites[2].y, 24)) continue;
      g.resources[2].ready[id] = 0;
      delete n.huntedAt["deer" + id];
    } else {
      const point = newRange(id);
      if (!point) continue;
      n.ranges[id] = point;
      wildlifeHomes.delete(g.b);
      delete g.hunted[id];
      delete n.huntedAt[id];
    }
    const label = $("huntList")?.querySelector("small");
    if (label)
      label.textContent =
        "全图 " + (available(2).length + wildIds().length) + " 只";
    break;
  }
}
function tickNature() {
  growForest();
  repopulateHunts();
}
