// A node supplies one trip by the player or an assigned villager.
// Recovery times use the saved simulation clock, so a pause freezes them.
const grove = [
  [32, -1, "tree6", 1.04],
  [0, -13, "tree1", 1.15],
  [-33, 2, "tree5", 1.1],
];
const deposits = [
  {
    units: 30,
    capacity: grove.length,

    label: "林地",
    unit: "棵",
  },
  { units: 15, capacity: 6, recovery: 120, label: "矿床", unit: "处" },
  { capacity: 3, label: "鹿群", unit: "头" },
];
function initResources() {
  g.resources ??= [];
  for (const [i, { capacity }] of deposits.entries())
    g.resources[i] ??= { ready: Array(capacity).fill(0) };
  g.workers ??= [];
  g.autoLabor ??= {
    enabled: true,
    reserves: [200, 200, 100],
    next: g.time + 30,
  };
  if (g.standard) g.autoLabor.reserves[3] ??= 200;
  // Settle legacy raw materials once. No automatic job survives migration.
  for (const i of [0, 1]) {
    const store = g.resources[i];
    if (store.buffer) changeStock("旧版原料结转", sites[i].item, store.buffer);
    delete store.buffer;
  }
  for (const trip of Object.values(g.millTrips || {}))
    if (trip.harvested && !trip.delivered)
      changeStock("旧版原料结转", 0, deposits[0].units);
  delete g.millTrips;
  while (g.resources[0].ready.length < grove.length)
    g.resources[0].ready.push(0);
  // null marks a depleted node until the next natural recovery. Preserve living trees and
  // deer from timed saves, including any that had already returned.
  for (const i of [0, 2]) {
    const stock = g.resources[i];
    stock.ready = stock.ready.map((time) =>
      time === null || time > g.time ? null : 0,
    );
  }
  g.resources[0].stumps ??= {};
  const j = g.job;
  if (j && !j.wild && j.i < deposits.length && j.node == null) {
    // Existing in-transit saves have already started a trip.
    j.node = 0;
    if (j.t >= (j.outTime ?? sites[j.i].out[0]) + 4) harvest(j);
  }
}
function isReady(i, k) {
  const time = g.resources[i].ready[k];
  return time != null && time <= g.time;
}
function activeSite(i) {
  if (i === 0) return [0, 1, 2].some((k) => isReady(0, k));
  if (i === 2) return available(2).length > 0;
  return true;
}
function available(i, excludeJob = false) {
  const reserved =
    excludeJob && g.job?.i === i && !g.job.harvested ? g.job.node : -1;
  const claimed =
    i < 3 && excludeJob
      ? new Set(
          fieldWorkers()
            .filter(
              (trip) => trip.i === i && trip.node != null && !trip.harvested,
            )
            .map((trip) => trip.node),
        )
      : null;
  const nodes = [];
  g.resources[i].ready.forEach((time, k) => {
    if (i === 0 && (fogEnabled() || g.map === 8)) {
      const [x, y] = treePosition(k);
      if (seaLocked(x) || !explored(x, y)) return;
    }
    if (time !== null && time <= g.time && k !== reserved && !claimed?.has(k))
      nodes.push(k);
  });
  return nodes;
}
function replenishIn(i) {
  return Math.max(0, Math.ceil(Math.min(...g.resources[i].ready) - g.time));
}
function reserveText(i) {
  const n = available(i).length;
  if (!i) return "全图 " + n + " 棵";
  if (i === 2)
    return n
      ? "鹿群 " + n + " / 3 头"
      : wildIds().length
        ? "可选猎物"
        : "可改捕鱼";
  return n
    ? "剩 " + n + " / " + deposits[i].capacity + " " + deposits[i].unit
    : "恢复中 · " + replenishIn(i) + " 秒";
}
function harvest(j) {
  if (j.harvested) return;
  const recovery = deposits[j.i].recovery;
  g.resources[j.i].ready[j.node] = recovery ? g.time + recovery : null;
  if (j.i === 0) g.resources[0].stumps[j.node] = g.time;
  if (j.i === 2) g.nature.huntedAt["deer" + j.node] = g.time;
  j.harvested = true;
}
function drawGrove() {
  const j = g.job;
  const cuts = new Map();
  if (j?.i === 0 && !j.harvested)
    cuts.set(j.node, j.t - (j.outTime ?? sites[0].out[0]));
  for (const w of g.workers) {
    if (w.i === 0 && w.node != null && !w.harvested)
      cuts.set(w.node, w.phase === "work" ? (4 * w.t) / w.work : 0);
  }
  const rx = innerWidth / 2 / S + 95,
    ry = innerHeight / 2 / S + 175;
  const ox = cx - sites[0].x,
    oy = cy - sites[0].y;
  const tree = (k, paint) =>
    scenery(treePosition(k)[1], () => at(sites[0].x, sites[0].y, 1, paint));
  for (const k of forestOrder) {
    if (
      cuts.has(k) ||
      Math.abs(grove[k][0] - ox) > rx ||
      Math.abs(grove[k][1] - oy) > ry
    )
      continue;
    if (!isReady(0, k)) {
      const start = g.nature.saplings[k];
      if (start != null) {
        const [x, y, key, size] = grove[k];
        const growth = Math.min(1, (g.time - start) / saplingTime);
        tree(k, () => sprite(key, x, y, size * (0.24 + 0.76 * growth)));
        continue;
      }
      const when = g.resources[0].stumps[k];
      if (when != null && g.time - when < 35) {
        const [x, y] = treePosition(k);
        const covered = (kind, u, v) =>
          Math.abs(x - u) + 1.65 * Math.abs(y - v) <
          (kind === 0 || kind === branch ? 135 : kind === 15 ? 84 : 64);
        if (
          !g.b.some((b) => covered(...b)) &&
          !worksites().some((b) => covered(b.k, b.x, b.y))
        )
          tree(k, () => drawTree(k));
      }
    } else {
      const [x, y, key, size] = grove[k];
      tree(k, () => {
        shadow(x + 4 * size, y - 4 * size, 24 * size, 8 * size, 0.54);
        sprite(key, x, y, size);
      });
    }
  }
  for (const [node, elapsed] of cuts) tree(node, () => drawTree(node, elapsed));
}
function drawTree(k, elapsed = 0) {
  const [x, y, key, size] = grove[k],
    cut = !isReady(0, k);
  const fall = Math.min(1, Math.max(0, (elapsed - 3.15) / 0.85));
  at(x, y, 1, () => {
    if (cut || fall > 0) {
      shadow(0, 0, 22, 8, 0.64);
      rect(-7, -8, 14, 8, "#6c3d21");
      oval(0, 0, 7, 3, "#704224");
      for (let i = -6; i <= 6; i += 3) {
        line(i % 2 ? "#854c28" : "#462916", 1, i, -7, i * 1.32, 1);
      }
      oval(0, -8, 8, 4, "#e6b668");
      oval(0, -8, 5, 2.5, "#905024");
      oval(0, -8, 3, 1.5, "#ecc283");
      for (let q = 1; q <= 5; q++)
        oval(13 * Math.cos(q * 4), 4 * Math.sin(q * 4), 2, 1, "#d49851");
    }
    if (!cut) {
      shadow(0, -3, 31, 12, 0.48);
      c.rotate(
        (k === 2 ? -1 : 1) * fall * fall * 1.53 +
          (elapsed > 0 && fall === 0 ? 0.032 * Math.sin(elapsed * 11) : 0),
      );
      c.globalAlpha *= Math.min(1, (1 - fall) * 4);
      sprite(key, 0, 0, size);
    }
  });
}
const rockSlots = [
  [-8, 3],
  [12, -8],
  [-25, -9],
  [22, 3],
  [-32, 1],
  [33, -12],
];
function drawMine() {
  const n = available(1).length;
  const frac = n / deposits[1].capacity;
  shadow(0, -4, 74, 29, 0.67);
  // Draw the exposed quarry wall in ledges as the ore retreats.
  for (let j = 0; j < 6; j++) {
    const ring = [];
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13,
        r = 1 + 0.08 * Math.cos(i * 11) + 0.055 * Math.sin(i * 7 + j * 0.35);
      ring.push(
        (57 - j * 5) * r * Math.cos(a),
        -12 + j * 1.8 + (24 - j * 2.8) * r * Math.sin(a),
      );
    }
    poly(
      ["#71593688", "#816640", "#4d3929", "#614832", "#35281e", "#4c3a2b"][j],
      ...ring,
    );
  }
  for (let i = 0; i < 76; i++) {
    const a = i * 2.4,
      r = 1 + 0.12 * Math.cos(i * 3);
    const x = 50 * r * Math.cos(a),
      y = -10 + 21 * r * Math.sin(a);
    oval(
      x,
      y,
      2.5 + Math.sin(i),
      1.25,
      ["#ac9062aa", "#2a211899", "#503f29aa"][i % 3],
    );
    if (i % 6 === 0) sprite("rock" + (i % 5), x, y, 0.16 + 0.06 * Math.cos(i));
  }
  if (n) sprite("ore", 0, 9 + 7 * frac, 0.28 + 0.61 * frac);
  for (const [i, [x, y]] of rockSlots.entries()) {
    if (isReady(1, i))
      sprite("rock" + (i % 5), x, y, 0.86 + 0.13 * Math.sin(i));
  }
}
