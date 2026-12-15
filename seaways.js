// A common staggered grid allows continuous land across the middle of a real-world crop.
const realStart = 13;
const coastalMap = () => landscape >= realStart;
const seaSteps = [
  [30, 15],
  [30, -15],
  [-30, 15],
  [-30, -15],
  [0, 30],
  [0, -30],
  [60, 0],
  [-60, 0],
];
function coastAt(rows, u, v) {
  const row = rows[Math.floor(v * 256)];
  if (!row) return false;
  for (let i = 0; i < row.length; i += 2)
    if (u * 512 >= row[i] && u * 512 < row[i + 1]) return true;
  return false;
}
function chartCoast(id, span) {
  const rows = coastlines[landscapes[id][0]];
  const tiles = new Map();
  for (let j = -51; j <= 51; j++) {
    const y = 411 + j * 15;
    for (let i = -Math.ceil(span / 60); i <= Math.ceil(span / 60) + 5; i++) {
      const x = 755 + i * 60 + Math.abs(j % 2) * 30;
      if (x < world.left + 26 || x > world.right - 26) continue;
      if (
        coastAt(
          rows,
          (x - world.left) / (span * 2),
          (y - world.top) / land.height,
        )
      )
        tiles.set(x + "," + y, [x, y]);
    }
  }
  // Keep larger islands, and connect each one through its nearest pair of shores.
  const parts = [];
  while (tiles.size) {
    const p = tiles.values().next().value;
    const area = [p];
    tiles.delete(p.join(","));
    for (const [x, y] of area)
      for (const [dx, dy] of seaSteps) {
        const key = [x + dx, y + dy].join(",");
        if (tiles.has(key)) {
          area.push(tiles.get(key));
          tiles.delete(key);
        }
      }
    if (area.length >= 22) parts.push(area);
  }
  for (const area of parts)
    for (const p of area) {
      terrain.push([...p, 3]);
      trailGrid.set(p.join(","), p);
    }
  const edge = (area) =>
    area.filter(([x, y]) =>
      seaSteps.some(([dx, dy]) => !trailGrid.has([x + dx, y + dy].join(","))),
    );
  parts.sort((a, b) => b.length - a.length);
  const linked = [],
    remaining = [];
  for (const area of parts) {
    if (area === parts[0]) linked.push(...edge(area));
    else remaining.push(edge(area));
  }
  while (remaining.length) {
    let best = Infinity,
      index,
      route;
    for (let i = 0; i < remaining.length; i++)
      for (const [u, v] of remaining[i])
        for (const [x, y] of linked) {
          const dist = (u - x) ** 2 + 2 * (v - y) ** 2;
          if (dist < best) {
            best = dist;
            index = i;
            route = [x, y, u, v];
          }
        }
    ferries.push(route);
    linked.push(...remaining.splice(index, 1)[0]);
  }
  footbridges.length = 0;
  placeSettlements();
}
function passage(x, y) {
  return ferries.find(([a, b, u, v]) => {
    const dx = u - a,
      dy = v - b;
    const t = ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy);
    return t > 0 && t < 1 && Math.hypot(x - a - dx * t, y - b - dy * t) < 9;
  });
}
const seaCharts = [
  [
    "渤海湾",
    "沿环渤海平原开垦，向半岛拓展，乘渡船跨海贸易。",
    "#ddba5552",
    0.18,
  ],
  ["英伦群岛", "岛间渡运与西岸林场，北部海岸多狭湾。", "#25764739", 0.27],
  ["濑户内海", "内海穿过群山之间，岛屿间开通渡运。", "#50854f52", 0.34],
  ["丹麦群岛", "长半岛和沿岸岛群，适合沿海开垦。", "#b8c55c42", 0.14],
  ["地中海", "由南北两岸出发，探索半岛与离岸岛屿。", "#dfb15266", 0.17],
];
function chartButtons(select) {
  seaCharts.forEach(([name], i) => {
    const button = document.createElement("button");
    const mini = document.createElement("canvas");
    mini.width = 256;
    mini.height = 108;
    const a = mini.getContext("2d");
    a.fillStyle = "#285b71";
    a.fillRect(0, 0, 256, 108);
    const rows = coastlines[name];
    for (let y = 0; y < 108; y++) {
      const row = rows[Math.floor((y * 256) / 108)];
      for (let k = 0; k < row.length; k += 2) {
        a.fillStyle = "#d5bb83";
        a.fillRect(row[k] / 2 - 1, y - 1, (row[k + 1] - row[k]) / 2 + 2, 3);
      }
    }
    for (let y = 0; y < 108; y++) {
      const row = rows[Math.floor((y * 256) / 108)];
      for (let k = 0; k < row.length; k += 2) {
        a.fillStyle = "#8baf68";
        a.fillRect(row[k] / 2, y, (row[k + 1] - row[k]) / 2, 1);
      }
    }
    button.append(mini, name);
    button.onclick = () => select(realStart + i);
    $("realMaps").append(button);
  });
}
let startingTown = [575, 352],
  baseMissions;
const classicSites = sites.map((s) => [s.x, s.y]);
const classicAnimals = structuredClone(gameAnimals);
function resetGeography() {
  baseMissions ??= structuredClone(missions);
  startingTown = [575, 352];
  for (let i = 0; i < sites.length; i++)
    [sites[i].x, sites[i].y] = classicSites[i];
  Object.assign(gameAnimals, structuredClone(classicAnimals));
  missions.splice(0, missions.length, ...structuredClone(baseMissions));
}
function placeSettlements() {
  const has = (x, y) => trailGrid.has(x + "," + y);
  const land = terrain.filter(
    ([x, y]) =>
      has(x - 60, y) && has(x + 60, y) && has(x, y - 30) && has(x, y + 30),
  );
  function nearest(points, x, y, ok = () => true) {
    let score = Infinity,
      target;
    for (const [u, v] of points) {
      const d = (x - u) ** 2 + 2 * (y - v) ** 2;
      if (d < score && ok(u, v)) {
        score = d;
        target = [u, v];
      }
    }
    return target;
  }
  const safe = (x, y) =>
    has(x + 90, y + 45) &&
    has(x - 90, y + 45) &&
    [0, 60, -60].every(
      (d) => has(x - 120, y + d) && has(x + 120, y + d) && has(x, y + d),
    );
  const coast = land.filter(([x, y]) => !has(x + 120, y) && !has(x + 180, y));
  startingTown =
    nearest(
      land,
      575,
      352,
      (x, y) =>
        safe(x, y) &&
        y > -80 &&
        y < 900 &&
        coast.some(([u, v]) => u > x + 145 && Math.hypot(x - u, y - v) < 385),
    ) || nearest(land, 575, 352, safe);
  const [x, y] = startingTown,
    reserved = [startingTown];
  function reserve(points, a, b, space) {
    const p =
      nearest(points, a, b, (u, v) =>
        reserved.every(([l, h]) => Math.hypot(u - l, v - h) > space),
      ) || nearest(land, a, b);
    reserved.push(p);
    return p;
  }
  for (const [i, dx, dy] of [
    [3, 260, 90],
    [0, -270, -70],
    [1, 70, -212],
    [2, -146, 222],
  ]) {
    const p = reserve(i === 3 ? coast : land, x + dx, y + dy, 165);
    [sites[i].x, sites[i].y] = p;
  }
  for (const [i, dx, dy] of [
    [2, 700, -86],
    [3, 752, 188],
    [8, 840, -250],
    [9, -570, -207],
    [10, -473, 250],
    [17, 805, 320],
  ]) {
    const p = reserve(land, x + dx, y + dy, 184);
    missions[i].splice(4, 2, ...p);
  }
  for (const i of [4, 11]) missions[i].splice(4, 2, x, y + 46);
  for (const [i, name, desc] of [
    [2, "沿岸足迹", "调查海岸的金色标记，沿途可乘渡船。"],
    [3, "带他们回家", "前往海岸营地，救助两名村民。"],
    [8, "夺回商路", "点击据点，率卫队夺回商路。"],
    [9, "远山来信", "寻找下一批移民的线索。"],
    [10, "山脚炊烟", "沿标记寻找移民。"],
    [17, "沿海测绘", "调查新航线的金色标记。"],
  ]) {
    missions[i][1] = name;
    missions[i][3] = desc;
  }
  for (const animal of Object.values(gameAnimals)) {
    const p = reserve(land, x + animal[1] - 575, y + animal[2] - 352, 105);
    animal[1] = p[0];
    animal[2] = p[1];
    animal[4] = "沿海";
  }
}
function coastalReserve(x, y, r) {
  return (
    Math.hypot(x - startingTown[0], y - startingTown[1]) < r ||
    sites.some((s) => Math.hypot(x - s.x, y - s.y) < 135) ||
    missions.some((m) => m[4] != null && Math.hypot(x - m[4], y - m[5]) < 120)
  );
}
