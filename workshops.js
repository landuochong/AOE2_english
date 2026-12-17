// Keep guard and guards as the old order and inventory keys for swordsmen.
const populationLimit = 200;
const trainingSites = [7, 8, 9];
function troopCount(b, kind) {
  return kind === "guard" ? b[4]?.guards || 0 : b[4]?.troops?.[kind] || 0;
}
function roster() {
  const totals = Object.fromEntries(troopKinds.map((kind) => [kind, 0]));
  for (const b of g.b)
    if (trainingSites.includes(b[0]))
      for (const kind of troopKinds) totals[kind] += troopCount(b, kind);
  return totals;
}
function rosterText() {
  const totals = roster();
  return troopKinds
    .filter((k) => totals[k])
    .map((k) => products[k].name + " " + totals[k])
    .join(" · ");
}
function soldiers() {
  return Object.values(roster()).reduce((a, b) => a + b, 0);
}
function reservedBeds() {
  return g.b.reduce((total, b) => total + trainingCount(b[4]), 0);
}
function hasTroop(kind) {
  return (
    g.b.some((b) => stationed(b, kind) > 0) ||
    !!g.party?.some((m) => m.kind === kind)
  );
}
const roomLeft = () => Math.max(0, cap() - g.r[3] - reservedBeds());
function populationInfo() {
  const n = soldiers(),
    r = reservedBeds();
  return `村民 ${g.r[3] - n} · 空闲 ${idleHands()} · 已派工 ${g.workers.length} · 士兵 ${n}${r ? " · 训练中 " + r : ""} · 空位 ${roomLeft()}${g.waiting ? " · 待安置 " + g.waiting : ""}`;
}
function settleWaiting() {
  const n = Math.min(g.waiting || 0, roomLeft());
  if (n) {
    g.waiting -= n;
    g.r[3] += n;
  }
}
const towerNames = ["哨塔", "箭塔", "1 门炮塔", "2 门炮塔", "4 门炮塔"];
const towerSight = (b) => 6 + 2 * tier(b);
const buildingTitle = (b) =>
  b[0] === 5 ? towerNames[tier(b) - 1] : names[b[0]];
const products = {
  guard: {
    name: "剑士",
    building: 7,
    level: 1,
    cost: [0, 60, 0],
    time: 25,
    help: "近战巡逻，稳定推进商路任务。",
  },
  spear: {
    name: "长枪兵",
    building: 7,
    level: 1,
    cost: [25, 45, 0],
    time: 22,
    help: "防守商路，前两名长枪兵额外加快任务。",
  },
  archer: {
    name: "弓箭手",
    building: 9,
    level: 1,
    cost: [45, 40, 0],
    time: 26,
    help: "远程支援，与近战兵配合有加成。",
  },
  crossbow: {
    name: "弩手",
    building: 9,
    level: 2,
    cost: [70, 50, 15],
    time: 34,
    help: "重型远程支援，单人推进效果最强。",
  },
  cavalry: {
    name: "骑兵",
    building: 8,
    level: 2,
    cost: [35, 95, 20],
    time: 38,
    help: "支援商路，卫队前往据点提速 25%。",
  },
  rider: {
    name: "斥候骑兵",
    building: 8,
    level: 1,
    cost: [15, 65, 0],
    time: 24,
    help: "派斥候时移速 +30%，探索半径从 7 格增至 9 格。",
  },
  catapult: {
    name: "投石车",
    building: 15,
    level: 2,
    cost: [240, 80, 150],
    time: 60,
    help: "支援「夺回商路」，每座城堡限 1 辆。",
  },
  cart: {
    name: "攻城车",
    building: 15,
    level: 2,
    cost: [180, 60, 80],
    time: 40,
    help: "贴近敌方据点撞击破城，支援「夺回商路」，每座城堡限 1 辆。",
  },
};
const troopKinds = Object.keys(products).filter((k) =>
  trainingSites.includes(products[k].building),
);
function factory(kind) {
  const k = products[kind].building;
  return g.standard && k === 15 ? 22 : k;
}
function machines(kind) {
  return g.b.filter((b) => b[0] === factory(kind) && b[4]?.[kind]).length;
}
function constructionSeconds(k) {
  return Math.ceil(duration[k] * (knows("crane") ? 0.75 : 1));
}
function roadSeconds() {
  const base =
    6 - (count(7) ? 2 : 0) - (count(9) ? 1 : 0) - (count(13) ? 1 : 0);
  const a = roster();
  for (const m of g.garrison || []) a[m.kind]--;
  const melee =
    a.guard * 0.25 +
    a.spear * 0.2 +
    Math.min(2, a.spear) * 0.14 +
    a.cavalry * 0.32;
  const ranged = a.archer * 0.24 + a.crossbow * 0.4;
  const combined = melee && ranged ? 0.25 : 0;
  const support =
    machines("catapult") * 2 + Math.min(2.4, melee + ranged + combined);
  return base / (1 + support * 0.25);
}
function workTime(b, p) {
  if (g.standard)
    return Math.ceil(
      p.time *
        (b[0] === 22 ? (knows("craft") ? 0.75 : 1) : knows("drill") ? 0.8 : 1),
    );
  return Math.ceil(
    p.time *
      (trainingSites.includes(b[0])
        ? 1 - 0.1 * (tier(b) - 1)
        : tier(b) === 3
          ? 0.75
          : 1),
  );
}
const unitResearch = { crossbow: "bows", cavalry: "horses" };
function blockedOrder(b, kind) {
  if (offline(b)) return "需修复";
  const p = products[kind];
  if (!p || b[0] !== factory(kind) || !g.b.includes(b)) return "无法生产";
  if (b[4]?.study) return "研究中";
  const tech = unitResearch[kind];
  if (g.standard && tech && !knows(tech)) return "需" + studies[tech][2];
  if (!g.standard && tier(b) < p.level)
    return names[b[0]] + "升至 " + p.level + " 级解锁";
  if (b[4]?.[kind]) return "已配备";
  if (normalMode() && troopKinds.includes(kind)) {
    const reason = trainingLock(b);
    if (reason) return reason;
  } else if (b[4]?.order) return "工位忙碌";
  if (troopKinds.includes(kind) && !roomLeft())
    return cap() >= populationLimit ? "全国人口已满" : "需增加住房";
  if (p.cost.some((v, i) => v > g.r[i])) return "物资不足";
  return "";
}
function startOrder(b, kind) {
  const reason = blockedOrder(b, kind);
  if (reason) return toast(reason);
  const p = products[kind];
  p.cost.forEach((v, i) =>
    changeStock(
      trainingSites.includes(p.building) ? "士兵训练" : "器械制造",
      i,
      -v,
    ),
  );
  b[3] ??= 0;
  b[4] ??= {};
  if (normalMode() && troopKinds.includes(kind))
    return enqueueTraining(b, { kind, seconds: workTime(b, p) });
  b[4].order = { kind, start: g.time, due: g.time + workTime(b, p) };
  $("modal").close();
  stock();
  save();
  toast(p.name + " · " + workTime(b, p) + " 秒后完成");
}
function cancelOrder(b) {
  const order = b[4]?.order;
  if (!order || !g.b.includes(b)) return;
  products[order.kind].cost.forEach((v, i) => changeStock("取消生产", i, v));
  delete b[4].order;
  nextTraining(b[4], g.time);
  settleWaiting();
  stock();
  save();
  improvement(b);
}
function tickOrders() {
  let changed = false;
  for (const b of g.b) {
    if (offline(b)) continue;
    const state = b[4];
    while (state?.order && g.time >= state.order.due) {
      const order = state.order;
      if (troopKinds.includes(order.kind)) {
        if (g.r[3] >= cap()) {
          order.needsHousing = true;
          break;
        }
        if (order.kind === "guard") state.guards = (state.guards || 0) + 1;
        else {
          state.troops ??= {};
          state.troops[order.kind] = troopCount(b, order.kind) + 1;
        }
        g.r[3]++;
        rallyNewUnit(b, order.kind);
      } else state[order.kind] = true;
      delete state.order;
      nextTraining(state, order.needsHousing ? g.time : order.due);
      changed = true;
      toast(
        products[order.kind].name +
          (troopKinds.includes(order.kind) ? "训练完成" : "制造完成"),
      );
    }
  }
  if (changed) {
    updatePartyButton();
    stock();
    save();
  }
}
function workshopPanel(b) {
  if (![...trainingSites, factory("cart")].includes(b[0])) return "";
  const order = b[4]?.order;
  let body = trainingSites.includes(b[0])
    ? `<p>${populationInfo()}</p><small>每人占 1 人口 · 全国上限 200</small>`
    : g.standard
      ? "<p>器械工坊 · 每种限一辆</p>"
      : `<p>本城堡工坊 · ${tier(b) === 1 ? "尚未开放" : tier(b) === 2 ? "标准工期" : "新订单耗时减少 25%"}</p>`;
  if (order)
    body += `<div class="order"><b>${products[order.kind].name} · ${productionTime(order)}</b><progress max="${order.due - order.start}" value="${g.time - order.start}"></progress><small>返回地图后继续计时</small><button id="cancelOrder">取消并退还物资</button></div>`;
  for (const [kind, p] of Object.entries(products)) {
    if (
      factory(kind) !== b[0] ||
      (order?.kind === kind && !(normalMode() && troopKinds.includes(kind)))
    )
      continue;
    const reason = blockedOrder(b, kind);
    const cost = p.cost
      .map((v, i) => (v ? v + goods[i] : ""))
      .filter(Boolean)
      .join(" · ");
    body += `<div class="product"><div><b>${p.name}${troopKinds.includes(kind) ? " · 本地 " + troopCount(b, kind) : ""}</b><small>${g.standard ? (troopKinds.includes(kind) ? "可组队或留守城镇" : "可随队出行或演练") : p.help}</small><small>${cost} · ${workTime(b, p)} 秒</small></div><button data-make="${kind}" ${reason ? "disabled" : ""}>${reason || (troopKinds.includes(kind) ? "训练" : "制造")}</button></div>`;
  }
  if (b[0] === factory("cart") && (b[4]?.cart || b[4]?.catapult))
    body += '<button class="gold" id="previewRoad">攻城演练</button>';
  return trainingPanel(b) + '<div class="workshop">' + body + "</div>";
}
function drawWorkshop(b, t) {
  const [k, x, y, , state] = b;
  const rows = trainingSites.includes(k)
    ? patrols.get(g.b.indexOf(b)) || []
    : [];
  const cols = Math.max(k === 8 ? 3 : 4, Math.ceil(Math.sqrt(rows.length)));
  for (const [i, { kind, id }] of rows.entries()) {
    const mounted = k === 8;
    const f = t * (mounted ? 1.12 : 0.72) + i * Math.PI;
    const span = rows.length > 1 ? (mounted ? 10 : 13) : 49;
    const offset = Math.sin(f) * span;
    const width = Math.min(cols, rows.length - Math.floor(i / cols) * cols);
    const u = x + ((i % cols) - (width - 1) / 2) * (mounted ? 68 : 44) + offset;
    const slope = (i ? -1 : 1) * 0.44;
    const v =
      y + 39 + Math.floor(i / cols) * (mounted ? 38 : 28) + offset * slope;
    const direction = Math.cos(f) > 0 ? 1 : -1;
    const angle = facing(direction, direction * slope);
    const distance = patrolDistance(f, span * Math.hypot(1, slope));
    markLife(id, u, v, mounted ? 78 : 62);
    partyTargets.push({ b, kind, personId: id, x: u, y: v });
    if (mounted) drawRider(kind, u, v, angle, t, distance);
    else if (!patrolSprite(kind, u, v, angle, distance))
      villager(
        u,
        v,
        angle,
        t * 30,
        kind === "archer"
          ? "scout"
          : kind === "crossbow" || kind === "spear"
            ? "captain"
            : "guard",
        1.05,
      );
  }
  if (k === 5 && tier(b) === 2) {
    for (const dx of [-26, 26]) {
      const a = x + dx,
        h = y - 78;
      line("#52341f", 2, a, h + 16, a, h - 16);
      poly(
        N()[1],
        a - 6,
        h - 14,
        a + 6,
        h - 14,
        a + 6,
        h + 8,
        a,
        h + 15,
        a - 6,
        h + 8,
      );
      poly("#ffda87", a, h - 9, a + 4, h - 3, a, h + 3, a - 4, h - 3);
    }
  }
  if (k === factory("cart")) {
    if (!siege && stationed(b, "catapult")) {
      partyTargets.push({ b, kind: "catapult", x: x - 61, y: y + 32 });
      siegeCart(x - 61, y + 32, 0.88);
    }
    if (!siege && stationed(b, "cart")) {
      partyTargets.push({ b, kind: "cart", x: x + 57, y: y + 24 });
      drawRam(x + 57, y + 24);
    }
  }
  if (offline(b)) return;
  const order = state?.order;
  const labels = [];
  if (k === 15) {
    const n = castleOccupants(b).filter((m) => !m.path?.length).length;
    if (n) labels.push("驻军 " + n);
  }
  if (k === 5 && tier(b) > 1) labels.push(buildingTitle(b));
  if (rows.length && !order) labels.push(names[k] + " " + rows.length);
  if (k === factory("cart"))
    for (const key of ["catapult", "cart"])
      if (stationed(b, key)) labels.push(products[key].name);
  if (order)
    labels.push(products[order.kind].name + " " + productionTime(order));
  if (!labels.length) return;
  const label = labels.join(" · "),
    h = y - (k === 15 ? 138 : isTurret(b) ? towerTop(b) + 21 : 110);
  c.save();
  c.font = "bold 13px system-ui";
  c.textAlign = "center";
  const w = c.measureText(label).width + 18;
  c.fillStyle = "#102a26eb";
  c.strokeStyle = "#ebc47b";
  c.beginPath();
  c.roundRect(x - w / 2, h - 16, w, 23, 5);
  c.fill();
  c.stroke();
  c.fillStyle = "#ffe3a0";
  c.fillText(label, x, h);
  if (order)
    rect(
      x - w / 2,
      h + 6,
      w * Math.min(1, (t - order.start) / (order.due - order.start)),
      3,
      "#94db9e",
    );
  c.restore();
}

function drawRider(kind, x, y, angle, t, distance) {
  if (patrolSprite(kind, x, y, angle, distance)) return;
  animal("horse", x, y, angle, 90, t, true);
  c.save();
  c.beginPath();
  c.rect(x - 21, y - 61, 42, 40);
  c.clip();
  actorFrame(
    c,
    kind === "rider" ? "scout" : "captain",
    x,
    y - 10 + Math.sin(t * 8) * 1.2,
    angle,
    null,
    50,
  );
  c.restore();
}
