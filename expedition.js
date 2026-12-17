// Generated worlds have their own tile grid. The three legacy worlds retain their original tile IDs.
const biomes = [
  [
    "丰饶平原",
    "平缓的河岸与大片农田用地，农田每趟多产 2 粮。",
    "#d1bd5336",
    0.12,
  ],
  ["江南水乡", "河汊和湖泊分隔村落，捕鱼每趟多得 8 粮。", "#4baf9224", 0.24],
  ["远古森林", "古木密集，砍伐林地后才能大规模扩建。", "#073e3c52", 0.75],
  ["辽阔草原", "树木稀少，野兔与野猪遍布草场。", "#dbc96851", 0.07],
  ["群山环谷", "岩岭围绕山谷，矿藏更丰富。", "#615c5640", 0.28],
  ["海上群岛", "沿岸建造渡船后，可乘船前往外岛定居。", "#46c7b138", 0.28],
  ["沙漠绿洲", "沿绿洲寻找木材，农田每趟少产 1 粮。", "#eeb85899", 0.09],
  ["极北雪原", "林间积雪，农田每趟少产 1 粮，猎物更多。", "#e7f7ffaf", 0.32],
  ["火山盆地", "火山口与玄武岩环绕盆地，石矿丰富。", "#502d2896", 0.17],
  ["远古大陆", "草甸、湖群、山脉与森林交错分布。", "#d6b25719", 0.32],
];
const sizes = ["小型", "中型", "大型", "超大型", "巨型"],
  spans = [2020, 2370, 2825, 3220, 3670];
let ruins = [];
let recipe = null,
  worldKey = "",
  neighbors = [],
  ferries = [],
  peaks = [],
  extraPrey = [],
  chart;
const originalTerrain = terrain;
const seaLocked = (x) => g.map === 8 && !g.ferry && (x < -265 || x > 1575);
function setupWorld(id, options) {
  const key = JSON.stringify([id, options]);
  if (worldKey === key) return false;
  worldKey = key;
  resetGeography();
  recipe = options;
  const span = spans[options?.size ?? 2];
  world.left = 925 - span;
  world.right = 925 + span;
  land.width = bounds[2] = span * 2;
  bounds[0] = world.left;
  regions[2][1] = world.left + 35;
  regions[3][2] = world.right - 35;
  regions[2][3] = Math.max(world.left + 180, -1140);
  regions[3][3] = Math.min(world.right - 180, 2710);
  for (const id of extraPrey) delete gameAnimals[id];
  extraPrey = [];
  neighbors = [];
  peaks = [];
  ferries = [];
  ruins = [];
  deposits[1].capacity = 6;
  sites[1].x = 723;
  sites[1].y = 162;
  terrain = originalTerrain;
  return true;
}
function generateLand(id, opt) {
  seed = 1 + ((opt.seed + id * 8731) % 2147483645);
  rand();
  rand();
  const phase = R(6.28),
    kind = landscapes[id] || biomes[9];
  const islands = id === 8,
    wet = id === 4 || id === 2,
    rugged = [7, 11, 12, 15].includes(id);
  const range = spans[opt.size];
  terrain = [];
  if (id >= realStart) chartCoast(id, range);
  else {
    const basins = [];
    for (
      let i = 0;
      i < ((wet ? 17 : islands ? 8 : rugged ? 7 : 3) * range) / 2300;
      i++
    ) {
      const x = 925 + (R(2) - 1) * (range - 200);
      if (x > 0 && x < 1450) continue;
      basins.push([
        x,
        (i % 2 ? 120 : 700) + R(180) - 90,
        90 + R(180),
        60 + R(115),
      ]);
    }
    for (let side of [1, -1]) {
      const origin = side === 1 ? 755 : 1095;
      for (let j = -47; j <= 47; j++) {
        const y = 411 + j * 15;
        for (let i = 0; i < range / 60; i++) {
          const x = origin - side * (i * 60 - Math.abs(j % 2) * 30);
          const edge = Math.abs(x - 925) / (range - 70);
          const wave =
            Math.sin(x / 127 + phase) * 58 +
            Math.cos(x / 68 - phase) * 31 +
            Math.sin(y / 65 + x / 43) * 19;
          const half =
            (islands ? 376 : 535) + wave + Math.sin(x / 268 + phase) * 89;
          const core = x >= 35 && x <= 1395 && y > 40 && y < 780;
          const gap =
            islands && (Math.abs(x + 265) < 128 || Math.abs(x - 1575) < 128);
          if (
            !core &&
            (gap ||
              edge > 1 ||
              Math.abs(y - 411) > half * Math.sqrt(1 - edge ** 6) ||
              basins.some(
                ([a, b, w, h]) => ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1,
              ))
          )
            continue;
          trailGrid.set(x + "," + y, [x, y]);
        }
      }
    }
    if (islands) {
      ferries = [
        [-445, 411, -85, 411],
        [1395, 411, 1755, 411],
      ];
      for (const [x, y, u, v] of ferries)
        for (const p of [
          [x, y],
          [u, v],
        ])
          trailGrid.set(p.join(","), p);
    }
    // Discard disconnected slivers before assigning any resources or settlements.
    const queue = [
      [755, 411],
      [1095, 411],
      ...ferries.flatMap(([x, y, u, v]) => [
        [x, y],
        [u, v],
      ]),
    ];
    const seen = new Set(queue.map((p) => p.join(",")));
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i];
      for (const [dx, dy] of [
        [30, 15],
        [-30, 15],
        [30, -15],
        [-30, -15],
        [0, 30],
        [0, -30],
        [60, 0],
        [-60, 0],
      ]) {
        const key = [x + dx, y + dy].join(",");
        if (!seen.has(key) && trailGrid.has(key)) {
          seen.add(key);
          queue.push(trailGrid.get(key));
        }
      }
    }
    for (const [key, [x, y]] of trailGrid)
      if (seen.has(key)) terrain.push([x, y, 3]);
      else trailGrid.delete(key);
    footbridges.length = 0;
    if (id === 4 || id === 1 || id === 2 || id === 12)
      footbridges.push([755, 201, 1155, 201]);
    if (id === 4 || id === 1) footbridges.push([725, 606, 1065, 606]);
  }
  const interior = terrain.filter(
    ([x, y]) =>
      (x < 55 || x > 1410) &&
      [-120, 120].every(
        (d) =>
          trailGrid.has([x + d, y].join(",")) &&
          trailGrid.has([x, y + d].join(",")),
      ),
  );
  const clear = (x, y, r) =>
    (!coastalMap() || !coastalReserve(x, y, 350)) &&
    neighbors.every((p) => Math.hypot(p.x - x, p.y - y) > r) &&
    ferries.every(
      ([a, h, b]) => Math.abs(y - h) > 80 || x < a - 80 || x > b + 80,
    );
  for (let i = 0; i < opt.others; i++) {
    let candidate = interior.filter(([x, y]) => clear(x, y, 270));
    if (!candidate.length)
      candidate = interior.filter(([x, y]) => clear(x, y, 194));
    if (!candidate.length)
      candidate = terrain.filter(
        ([x, y]) =>
          (x < 0 || x > 1480) &&
          clear(x, y, 190) &&
          [-60, 60].every(
            (d) =>
              trailGrid.has([x + d, y].join(",")) &&
              trailGrid.has([x, y + d].join(",")),
          ),
      );
    if (!candidate.length) break;
    const [x, y] = candidate[Math.floor(R(candidate.length))];
    neighbors.push({
      x,
      y,
      name: ["青岚", "白鹿", "海陵", "云中", "丹丘", "松原", "月湾"][i],
      n: i % 3,
      item: i % 3,
    });
  }
  for (
    let i = 0;
    i < (id === 6 ? 26 : id === 10 ? 18 : 7) * [0.65, 1, 1.55][opt.rich];
    i++
  ) {
    if (!interior.length) break;
    const [x, y] = interior[Math.floor(R(interior.length))];
    const key = "roaming" + i,
      boar = i % 3 === 0;
    extraPrey.push(key);
    gameAnimals[key] = [
      boar ? "boar" : "rabbit",
      x,
      y,
      boar ? 82 : 43,
      x < 0 ? "西境" : "东境",
    ];
  }
  for (const side of [-1, 1]) {
    const options = interior.filter(
      ([x, y]) => (x - 925) * side > 0 && clear(x, y, 198),
    );
    if (options.length)
      ruins.push(options[Math.floor(R(options.length))].slice(0, 2));
  }
  deposits[1].capacity = [4, 6, 10][opt.rich] + ([7, 11].includes(id) ? 6 : 0);
  if (!coastalMap()) {
    sites[1].x = 595 + Math.floor(R(115));
    sites[1].y = 103 + Math.floor(R(82));
  }
  for (const [x, y] of terrain) {
    if (
      ruins.some(([a, b]) => Math.hypot(a - x, b - y) < 94) ||
      !clear(x, y, 147) ||
      (coastalMap()
        ? coastalReserve(x, y, 260)
        : Math.hypot(x - 575, y - 352) < 235) ||
      sites.some((s) => Math.hypot(x - s.x, y - s.y) < 98) ||
      (!coastalMap() && x > 120 && x < 1300 && y > 116 && y < 680)
    )
      continue;
    const ridge = Math.sin(x / 121 + phase) + Math.cos(y / 100 + x / 276);
    if (rugged && ridge > 1.12 && R(1) < 0.42) {
      peaks.push([x, y, 28 + R(51)]);
      continue;
    }
    const density =
      id === 9
        ? ridge > 1.3
          ? 0.66
          : 0.015
        : kind[3] * (id === 12 ? 1 + ridge * 0.55 : 1 + ridge * 0.32);
    if (rand() < density * [0.58, 1, 1.42][opt.rich])
      woods.push([
        x + R(12) - 6,
        y + R(12) - 6,
        "tree" + Math.floor(R(10)),
        0.78 + R(0.55),
      ]);
  }
}
function paintGenerated() {
  const coast = new Path2D();
  for (const [x, y] of terrain) {
    ground.add(tile(x, y));
    coast.moveTo(x - 30, y);
    coast.lineTo(x, y - 15);
    coast.lineTo(x + 30, y);
    coast.lineTo(x, y + 15);
    coast.closePath();
  }
  // Blur a low-resolution coverage mask, then tint the shoreline by depth.
  const mask = document.createElement("canvas");
  mask.width = land.width / 4;
  mask.height = land.height / 4;
  const m = mask.getContext("2d");
  m.scale(0.25, 0.25);
  m.translate(-world.left, -world.top);
  m.filter = "blur(3px)";
  m.fill(coast);
  m.filter = "none";
  const pixels = m.getImageData(0, 0, mask.width, mask.height),
    data = pixels.data;
  const sand = [201, 177, 129],
    surf = [168, 213, 195],
    shallows = [59, 140, 150];
  const edge = document.createElement("canvas");
  edge.width = mask.width;
  edge.height = mask.height;
  const e = edge.getContext("2d"),
    shore = e.createImageData(edge.width, edge.height);
  for (let i = 3; i < data.length; i += 4) {
    const alpha = data[i];
    data[i] = Math.max(0, Math.min(255, (alpha - 112) * 11));
    if (!alpha || alpha > 175) continue;
    const rgb = alpha > 68 ? sand : alpha > 50 ? surf : shallows;
    for (let k = 0; k < 3; k++) shore.data[i - 3 + k] = rgb[k];
    shore.data[i] = Math.min(255, alpha * 6);
  }
  m.putImageData(pixels, 0, 0);
  e.putImageData(shore, 0, 0);
  const ocean = c;
  ocean.drawImage(edge, ...bounds);
  const surface = document.createElement("canvas");
  surface.width = land.width;
  surface.height = land.height;
  c = surface.getContext("2d");
  c.translate(-world.left, -world.top);
  rect(
    ...bounds,
    c.createPattern(
      landscape === 9 ? sprites.dry[0] : sprites.grass[0],
      "repeat",
    ),
  );
  rect(...bounds, (landscapes[landscape] || biomes[9])[2]);
  c.lineCap = "round";
  if (!coastalMap())
    for (const [w, a] of [
      [25, 0.16],
      [15, 0.23],
      [6, 0.18],
    ]) {
      c.globalAlpha = a;
      line(
        c.createPattern(sprites.dry[0], "repeat"),
        w,
        279,
        262,
        388,
        301,
        520,
        393,
        575,
        412,
        755,
        411,
      );
      line(
        c.createPattern(sprites.dry[0], "repeat"),
        w,
        427,
        562,
        515,
        469,
        575,
        412,
        672,
        390,
        sites[1].x,
        sites[1].y,
      );
    }
  c.globalAlpha = 1;
  for (let i = 0; i < 2300; i++)
    shadow(
      world.left + R(land.width),
      R(1600) - 400,
      65 + R(130),
      28 + R(52),
      R(0.2),
    );
  for (const [x, y, h] of peaks.sort((a, b) => a[1] - b[1])) {
    shadow(x, y, 65, 28, 0.75);
    poly("#665b52", x - 44, y, x - 6, y - h, x + 39, y, x, y + 9);
    poly(
      "#a6977b",
      x - 44,
      y,
      x - 6,
      y - h,
      x + 5,
      y - h * 0.55,
      x - 9,
      y - 13,
    );
    poly(
      landscape === 11 ? "#ed8343" : "#efe8d6",
      x - 18,
      y - h * 0.68,
      x - 6,
      y - h,
      x + 9,
      y - h * 0.67,
      x - 4,
      y - h * 0.76,
      x - 8,
      y - h * 0.61,
    );
  }
  c.globalCompositeOperation = "destination-in";
  c.drawImage(mask, ...bounds);
  c = ocean;
  c.drawImage(surface, world.left, world.top);
  surface.width = 0;
}
function explored(x, y) {
  if (!fogEnabled()) return true;
  return !!g.seen?.[Math.round(x / 60) + "," + Math.round(y / 60)];
}
function clearMist(a, x, y) {
  const gradient = a.createRadialGradient(x, y, 43, x, y, 88);
  gradient.addColorStop(0, "black");
  gradient.addColorStop(1, "transparent");
  a.fillStyle = gradient;
  a.fillRect(x - 89, y - 89, 178, 178);
}
function prepareFog() {
  resetSight();
  chart = null;
  if (!fogEnabled()) return;
  g.seen ??= {};
  chart = document.createElement("canvas");
  chart.width = Math.ceil(land.width / 4);
  chart.height = land.height / 4;
  const a = chart.getContext("2d");
  a.scale(0.25, 0.25);
  a.translate(-world.left, -world.top);
  a.fillStyle = "#102625";
  a.fillRect(...bounds);
  a.globalCompositeOperation = "destination-out";
  for (const key of Object.keys(g.seen)) {
    const [u, v] = key.split(",").map(Number);
    clearMist(a, u * 60, v * 60);
  }
  survey();
}
function survey() {
  if (!chart) return;
  const a = chart.getContext("2d");
  const sources = sightMask ? new Map() : null;
  function reveal(x, y, r) {
    if (!sources) return uncover(x, y, r);
    const key = Math.round(x / 60) + "," + Math.round(y / 60);
    if ((sources.get(key) || 0) < r) sources.set(key, r);
  }
  function uncover(x, y, r) {
    const u = Math.round(x / 60),
      v = Math.round(y / 60);
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (i * i + j * j > r * r) continue;
        const key = u + i + "," + (v + j);
        if (sources) sightCells.add(key);
        if (g.seen[key]) continue;
        g.seen[key] = 1;
        clearMist(a, (u + i) * 60, (v + j) * 60);
      }
  }
  for (const b of g.b)
    if (!offline(b))
      reveal(
        b[1],
        b[2],
        b[0] === 0
          ? 6
          : b[0] === 5
            ? towerSight(b)
            : b[0] === 24
              ? knows("scout")
                ? 8
                : 5
              : 2,
      );
  for (const m of g.party || [])
    if (m.independent)
      reveal(m.x, m.y, normalMode() && m.kind === "rider" ? 4 : 2);
  for (const m of deployedMembers())
    reveal(m.x, m.y, normalMode() && m.kind === "rider" ? 4 : 2);
  if (normalMode()) {
    if (g.founding) reveal(...startingTown, 6);
    for (const w of g.workers || []) reveal(w.x, w.y, 2);
    for (const b of worksites()) reveal(b.x, b.y, 2);
    for (const m of g.garrison || []) if (m.path?.length) reveal(m.x, m.y, 2);
    for (const v of g.refuge || [])
      if (!insideTown(v)) {
        const pos = refugePosition(v);
        reveal(pos.x, pos.y, 2);
      }
    if (sources) updateSight(sources, uncover);
    return;
  }
  const actor = g.job?.x != null ? g.job : g;
  reveal(actor.x, actor.y, g.scouting ? (hasTroop("rider") ? 9 : 7) : 4);
}
function fogLayer(a) {
  paintSight(a);
  if (chart) a.drawImage(chart, world.left, world.top, land.width, land.height);
}
function nearby(x, y) {
  return neighbors.find((p) => Math.hypot(x - p.x, y - p.y + 24) < 98);
}
function drawNeighbors() {
  for (const [i, [x, y]] of ruins.entries()) {
    if (!explored(x, y) || g.relics?.[i]) continue;
    estate(13, x - 15, y - 2, g.time, 2);
    sprite("rock3", x + 18, y + 5, 0.8);
    tag(x, y + 30, "古迹 · 探访");
  }
  for (const p of neighbors) {
    if (!explored(p.x, p.y)) continue;
    const level = Math.min(3, Math.floor(g.time / 180));
    estate(branch, p.x, p.y, g.time, p.n, level);
    if (level) estate(1, p.x - 92, p.y + 46, g.time, p.n);
    villager(
      p.x + Math.sin(g.time * 0.6) * 63,
      p.y + 52,
      Math.cos(g.time * 0.6) > 0 ? 0 : 180,
      g.time * 30,
      "male",
      1.1,
    );
    tag(p.x, p.y + 75, p.name + "国 · 贸易");
  }
  for (const [x, y, u, v] of ferries) {
    for (const [a, b] of [
      [x, y],
      [u, v],
    ])
      if (explored(a, b)) {
        sprite("dock", a, b + 12, 0.64);
        if (g.ferry || coastalMap())
          sprite(
            "boat",
            a +
              (a === x ? 1 : -1) *
                Math.sign(u - x) *
                Math.min(48, Math.abs(u - x) / 4),
            b +
              8 +
              (a === x ? 1 : -1) *
                Math.sign(v - y) *
                Math.min(24, Math.abs(v - y) / 4),
            0.62,
          );
      }
  }
}
function tag(x, y, label, color = "#142e29ee") {
  c.save();
  c.textAlign = "center";
  c.font = "bold 15px system-ui";
  rect(x - 55, y - 18, 110, 25, color);
  c.fillStyle = "#f7da92";
  c.fillText(label, x, y);
  c.restore();
}
function visit(p, amount = tradeLots[0]) {
  const i = p.item,
    j = (i + 1) % 3;
  const wait = Math.ceil((g.trades?.[p.name] || 0) - g.time);
  const received = tradeYield(amount, 125);
  $("modal").innerHTML =
    `<h3>${p.name}国 · ${stages[Math.min(3, Math.floor(g.time / 180))]}</h3><p>每 60 秒可交易一次。现有${goods[i]} ${g.r[i]} 份。</p><button id="barter" class="gold" ${wait > 0 || g.r[i] < amount ? "disabled" : ""}>${amount} ${goods[i]} 换 ${received} ${goods[j]}${wait > 0 ? " · " + wait + " 秒后开放" : ""}</button><button onclick="modal.close()">返回</button>`;
  lotPicker(amount, (n) => visit(p, n));
  $("barter").onclick = () => {
    if (
      !tradeLots.includes(amount) ||
      g.r[i] < amount ||
      g.trades?.[p.name] > g.time
    )
      return;
    changeStock("邻邦贸易", i, -amount);
    changeStock("邻邦贸易", j, received);
    g.trades ??= {};
    g.trades[p.name] = g.time + 60;
    stock();
    save();
    $("modal").close();
  };
  if (!$("modal").open) $("modal").showModal();
}
function buildFerry() {
  if (g.ferry || g.r[0] < 30) return toast("建造渡船需要 30 木材");
  changeStock("建造渡船", 0, -30);
  g.ferry = true;
  save();
  ui();
  toast("渡船已就绪，点击外岛陆地自动乘船");
}
function lostSite(x, y) {
  return ruins.findIndex(
    ([a, b], i) => !g.relics?.[i] && Math.hypot(a - x, b - y) < 70,
  );
}
function collectRelic(actor = g) {
  if (g.founding) return;
  const i = lostSite(actor.x, actor.y);
  if (i < 0) return;
  g.relics ??= {};
  g.relics[i] = true;
  changeStock("探访古迹", 2, 45);
  stock();
  toast("探访古迹 · 找到 45 石料");
}
function foundable(x, y) {
  return (
    lostSite(x, y) < 0 &&
    !seaLocked(x) &&
    explored(x, y) &&
    !nearby(x, y) &&
    !sites.some((s) => Math.hypot(x - s.x, y - s.y) < 145) &&
    !neighbors.some((p) => Math.hypot(x - p.x, y - p.y) < 225) &&
    !peaks.some(([a, b]) => Math.hypot(x - a, y - b) < 125) &&
    !(
      coastalMap()
        ? missions
            .filter((m, i) => m[4] != null && ![4, 11].includes(i))
            .map((m) => m.slice(4))
        : [
            [165, 200],
            [263, 477],
            [1145, 300],
            [1140, 505],
            [1195, 237],
            [1170, 649],
            [755, 411],
            [1095, 411],
          ]
    ).some(([a, b]) => Math.hypot(x - a, y - b) < 145) &&
    [
      [0, 0],
      [0, 60],
      [0, -60],
      [110, 0],
      [-110, 0],
      [90, 42],
      [-90, 42],
    ].every(([a, b]) => onLand(x + a, y + b)) &&
    !blockingTrees(x, y, branch).length
  );
}
function settle(x, y) {
  if (!foundable(x, y))
    return toast("请选择已探索的平坦空地，避开林木、矿区和任务地点");
  g.b = [[0, x, y, 0]];
  scoutingOrder = false;
  g.x = x;
  g.y = y + 60;
  g.founding = false;
  if (g.standard) g.r[3] = 4;
  initRival();
  initGoldFields();
  g.walk = null;
  g.scouting = false;
  survey();
  centerHome();
  ui();
  save();
}
function exploreTo(x, y) {
  if (normalMode()) return toast("选中单位后右键前往探索");
  if (paused || g.job || heroBuilding() || move || mode || siege) return;
  if (!onLand(x, y)) {
    const [a, b] = trailTile(x, y);
    x = a;
    y = b;
  }
  if (seaLocked(x)) return toast("先用 30 木材建造渡船");
  walkTo(x, y);
  if (g.walk) {
    g.scouting = true;
    save();
  }
}
function expeditionPanel() {
  if (g.founding) {
    $("quest").innerHTML =
      "<em>◆ 游牧开局</em><h3>选择建城地点</h3><p>点击平地建立首座城镇中心。右键可先行探索。</p>";
    $("tools").innerHTML =
      '<button onclick="settle(...startingTown)">推荐地点建城</button><button onclick="scoutOrder()">派斥候</button>';
    if (normalMode()) {
      $("quest").querySelector("p").textContent =
        "点击平地建立首座城镇中心，获得四名村民。";
      $("tools").lastElementChild.remove();
    }
    return;
  }
  if (!mode && !heroBuilding() && !g.job && !move && !siege) {
    if (g.options?.fog && !normalMode())
      $("tools").insertAdjacentHTML(
        "beforeend",
        '<button onclick="scoutOrder()">派斥候</button>',
      );
    if (g.map === 8 && !g.ferry)
      $("tools").insertAdjacentHTML(
        "beforeend",
        '<button onclick="buildFerry()">造渡船<small>30 木材</small></button>',
      );
  }
}
let scoutingOrder = false;
function scoutOrder() {
  scoutingOrder = true;
  toast("点击地图派主角以斥候身份探索，Esc 取消");
}
