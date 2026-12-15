// Population in r[3] includes all active residents, including trained guards.
// A training order reserves one additional bed until it completes or is cancelled.
const populationLimit = 200;
function soldiers() {
  return g.b.reduce((n, b) => n + (b[0] === 7 ? b[4]?.guards || 0 : 0), 0);
}
function reservedBeds() {
  return g.b.filter((b) => b[0] === 7 && b[4]?.order?.kind === "guard").length;
}
const roomLeft = () => Math.max(0, cap() - g.r[3] - reservedBeds());
function populationInfo() {
  const n = soldiers(),
    r = reservedBeds();
  return `村民 ${g.r[3] - n} · 士兵 ${n}${r ? " · 训练中 " + r : ""} · 空位 ${roomLeft()}${g.waiting ? " · 待安置 " + g.waiting : ""}`;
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
    name: "士兵",
    building: 7,
    level: 1,
    cost: [0, 60, 0],
    time: 25,
    help: "占 1 人口，加入巡逻，协助商路任务。",
  },
  catapult: {
    name: "投石器",
    building: 15,
    level: 2,
    cost: [240, 80, 150],
    time: 60,
    help: "缩短「夺回商路」任务时间，每座城堡限 1 台。",
  },
  cart: {
    name: "工程车",
    building: 15,
    level: 2,
    cost: [180, 60, 80],
    time: 40,
    help: "加快新开工的建筑施工，每座城堡限 1 辆。",
  },
};
function machines(kind) {
  return g.b.filter((b) => b[0] === 15 && b[4]?.[kind]).length;
}
function constructionSeconds(k) {
  const n = machines("cart");
  return duration[k] * (1 - (0.5 * n) / (n + 1));
}
function roadSeconds() {
  const base =
    6 - (count(7) ? 2 : 0) - (count(9) ? 1 : 0) - (count(13) ? 1 : 0);
  const support = machines("catapult") * 2 + Math.min(soldiers(), 4) * 0.25;
  return base / (1 + support * 0.25);
}
function workTime(b, p) {
  return Math.ceil(
    p.time * (b[0] === 7 ? 1 - 0.1 * (tier(b) - 1) : tier(b) === 3 ? 0.75 : 1),
  );
}
function blockedOrder(b, kind) {
  const p = products[kind];
  if (!p || b[0] !== p.building || !g.b.includes(b)) return "无法生产";
  if (tier(b) < p.level) return "本城堡升至 2 级后解锁";
  if (b[4]?.[kind]) return "已配备";
  if (b[4]?.order) return "工位忙碌";
  if (kind === "guard" && !roomLeft())
    return cap() >= populationLimit ? "全国人口已满" : "需增加住房";
  if (p.cost.some((v, i) => v > g.r[i])) return "物资不足";
  return "";
}
function startOrder(b, kind) {
  const reason = blockedOrder(b, kind);
  if (reason) return toast(reason);
  const p = products[kind];
  p.cost.forEach((v, i) =>
    changeStock(p.building === 7 ? "士兵训练" : "城堡制造", i, -v),
  );
  b[3] ??= 0;
  b[4] ??= {};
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
  settleWaiting();
  stock();
  save();
  improvement(b);
}
function tickOrders() {
  let changed = false;
  for (const b of g.b) {
    const state = b[4],
      order = state?.order;
    if (!order || g.time < order.due) continue;
    if (order.kind === "guard") {
      if (g.r[3] >= cap()) continue;
      state.guards = (state.guards || 0) + 1;
      g.r[3]++;
    } else state[order.kind] = true;
    delete state.order;
    changed = true;
    toast(
      products[order.kind].name +
        (order.kind === "guard" ? "训练完成" : "制造完成"),
    );
  }
  if (changed) {
    stock();
    save();
  }
}
function workshopPanel(b) {
  if (![7, 15].includes(b[0])) return "";
  const order = b[4]?.order;
  let body =
    b[0] === 7
      ? `<p>${populationInfo()}</p><small>本兵营已训练 ${b[4]?.guards || 0} 人 · 共用全国人口上限</small>`
      : `<p>本城堡工坊 · ${tier(b) === 1 ? "尚未开放" : tier(b) === 2 ? "标准工期" : "新订单耗时减少 25%"}</p>`;
  if (order)
    body += `<div class="order"><b>${products[order.kind].name} · 剩余 ${Math.ceil(order.due - g.time)} 秒</b><progress max="${order.due - order.start}" value="${g.time - order.start}"></progress><small>返回地图后继续计时</small><button id="cancelOrder">取消并退还物资</button></div>`;
  for (const [kind, p] of Object.entries(products)) {
    if (p.building !== b[0] || order?.kind === kind) continue;
    const reason = blockedOrder(b, kind);
    const cost = p.cost
      .map((v, i) => (v ? v + goods[i] : ""))
      .filter(Boolean)
      .join(" · ");
    body += `<div class="product"><div><b>${p.name}</b><small>${p.help}</small><small>${cost} · ${workTime(b, p)} 秒</small></div><button data-make="${kind}" ${reason ? "disabled" : ""}>${reason || (kind === "guard" ? "训练" : "制造")}</button></div>`;
  }
  if (b[0] === 15 && machines("cart"))
    body += `<small>当前工程车共 ${machines("cart")} 辆，新建筑施工时间减少 ${Math.round(100 * (1 - constructionSeconds(1) / duration[1]))}%，不含运料。</small>`;
  return '<div class="workshop">' + body + "</div>";
}
function drawWorkshop(b, t) {
  const [k, x, y, , state] = b;
  if (k === 7 && state?.guards) {
    for (let i = 0; i < Math.min(3, state.guards); i++) {
      const f = t * 0.72 + i * 2.1;
      villager(
        x + Math.sin(f) * 49,
        y + 19 + i * 8,
        Math.cos(f) > 0 ? 0 : 180,
        t * 30,
        "guard",
        1.05,
      );
    }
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
  if (state?.cart) {
    at(x + 57, y + 24, 0.85, () => {
      shadow(0, 0, 29, 10, 0.55);
      poly("#85542b", -21, -12, 18, -12, 15, 1, -17, 1);
      rect(-19, -18, 35, 5, "#d3ad73");
      rect(-13, -23, 30, 4, "#e5c58c");
      for (const u of [-12, 11]) {
        oval(u, 1, 7, 7, "#3e2717");
        oval(u, 1, 4, 4, "#b78447");
        oval(u, 1, 2, 2, "#ead296");
      }
    });
  }
  const order = state?.order;
  const labels = [];
  if (k === 5 && tier(b) > 1) labels.push(buildingTitle(b));
  if (k === 7 && state?.guards) labels.push("士兵 " + state.guards);
  if (k === 15)
    for (const key of ["catapult", "cart"])
      if (state?.[key]) labels.push(products[key].name);
  if (order)
    labels.push(
      products[order.kind].name + " " + Math.ceil(order.due - t) + "秒",
    );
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
      (w * (t - order.start)) / (order.due - order.start),
      3,
      "#94db9e",
    );
  c.restore();
}
