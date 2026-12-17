// Generated maps own their list of neighbours. Classic maps share a terrain
// cache, so restore the trading post per match, including on a mode change.
function initTradePost() {
  if (g.options || !normalMode()) return;
  if (!g.standard.post) {
    const trees = forestOrder.filter((i) => isReady(0, i)).map(treePosition);
    const sites = [
      ...g.b.map(([, x, y]) => [x, y]),
      ...worksites().map((b) => [b.x, b.y]),
    ];
    const spots = [...trailGrid.values()].filter(
      ([x, y]) =>
        x < -250 &&
        x > world.left + 175 &&
        y > 80 &&
        y < 830 &&
        !nearGold(x, y, 185) &&
        !rivalNear(x, y, 300) &&
        !sites.some(([a, b]) => Math.hypot(x - a, y - b) < 200) &&
        onLand(x - 90, y + 45) &&
        onLand(x + 90, y + 45) &&
        onLand(x, y - 52),
    );
    const score = ([x, y]) => Math.hypot(x + 770, y - 460);
    spots.sort((a, b) => score(a) - score(b));
    const pos =
      spots.find(
        ([x, y]) =>
          !trees.some(
            ([u, v]) => Math.abs(u - x) < 105 && Math.abs(v - y) < 100,
          ),
      ) || spots[0];
    if (pos)
      g.standard.post = { x: pos[0], y: pos[1], name: "青岚", item: 0, n: 1 };
  }
  if (g.standard.post) neighbors.push(g.standard.post);
}
const tradeLoad = 30;
function caravanPath(b, p) {
  if (!p || !explored(p.x, p.y) || seaLocked(p.x)) return;
  try {
    return landRoute(...entrance(b), p.x, p.y + 45, true);
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
  }
}
function caravanReward(route) {
  return Math.min(35, 24 + Math.floor(route.length / 200));
}
function caravanSpeed() {
  return knows("caravans") ? 69 : 55;
}
function caravanState(trip) {
  const length = trip.route.length;
  const returning = trip.distance >= length;
  const d = returning ? 2 * length - trip.distance : trip.distance;
  const point = routePoint(trip.route, d, returning ? -1 : 1);
  return { ...point, returning };
}
function depart(trip) {
  if (trip.distance != null || g.r[trip.item] < tradeLoad) return false;
  changeStock("商路装货", trip.item, -tradeLoad);
  trip.distance = 0;
  return true;
}
function occupiedPartner(name) {
  return g.b.some((b) => b[0] === 10 && b[4]?.trip?.name === name);
}
function openTradeRoute(b, p) {
  if (
    !normalMode() ||
    !g.b.includes(b) ||
    b[0] !== 10 ||
    offline(b) ||
    b[4]?.trip ||
    !neighbors.includes(p) ||
    occupiedPartner(p.name)
  )
    return;
  const route = caravanPath(b, p);
  if (!route) return;
  const trip = { route, name: p.name, item: p.item, wait: 0 };
  (b[4] ??= {}).trip = trip;
  depart(trip);
  stock();
  save();
}
function endTradeRoute(b) {
  const trip = b[4]?.trip;
  if (!trip) return;
  if (trip.distance == null) delete b[4].trip;
  else trip.stop = !trip.stop;
  save();
}
function tickCaravans(dt) {
  if (!normalMode() || dt <= 0 || g.standard.defeat) return;
  let changed = false;
  for (const b of g.b) {
    const trip = b[0] === 10 && b[4]?.trip;
    if (!trip || offline(b)) continue;
    if (trip.distance == null) {
      trip.wait = Math.max(0, trip.wait - dt);
      if (!trip.wait && depart(trip)) changed = true;
      continue;
    }
    trip.distance += dt * caravanSpeed();
    if (trip.distance < 2 * trip.route.length) continue;
    const reward = caravanReward(trip.route);
    changeStock("商路回款", 3, reward);
    trip.earned = (trip.earned || 0) + reward;
    delete trip.distance;
    trip.wait = 20;
    if (trip.stop) delete b[4].trip;
    changed = true;
  }
  if (changed) {
    stock();
    save();
  }
}
function drawCaravans() {
  if (!normalMode()) return;
  for (const b of g.b) {
    const trip = b[0] === 10 && b[4]?.trip;
    if (trip?.distance == null) continue;
    const { x, y, face, returning } = caravanState(trip);
    if (!explored(x, y)) continue;
    villager(
      x,
      y,
      face,
      offline(b) ? null : trip.distance,
      "male",
      1.23,
      returning ? "gold" : [8, 13, 52][trip.item],
    );
    tag(
      x,
      y - 70,
      offline(b)
        ? "商队暂停"
        : returning
          ? "返程 · 金 " + caravanReward(trip.route)
          : trip.name + "商队",
    );
  }
}
function tradeStatus(t) {
  if (t.distance == null)
    return t.wait > 0 ? "整备 " + Math.ceil(t.wait) + " 秒" : "等待装货";
  return (
    (t.distance < t.route.length ? "去程" : "返程") +
    " · " +
    Math.ceil((2 * t.route.length - t.distance) / caravanSpeed()) +
    " 秒后回款"
  );
}
function routesPanel(b) {
  const active = b[4]?.trip;
  const partners = neighbors.filter((p) => explored(p.x, p.y));
  const rows = partners
    .map((p) => {
      const chosen = active?.name === p.name;
      const route = chosen ? active.route : caravanPath(b, p);
      const reason = chosen
        ? ""
        : occupiedPartner(p.name)
          ? "其他市场已签约"
          : active
            ? "已有商路"
            : seaLocked(p.x)
              ? "需要渡船"
              : !route
                ? "无法通行"
                : "";
      const detail = route
        ? tradeLoad +
          " " +
          goods[p.item] +
          " → " +
          caravanReward(route) +
          " 黄金 · 往返 " +
          Math.ceil((2 * route.length) / caravanSpeed()) +
          " 秒"
        : "";
      return (
        '<div class="castleOrders"><b>' +
        p.name +
        "国</b><small>" +
        detail +
        "</small>" +
        (chosen
          ? "<small>" +
            tradeStatus(active) +
            " · 已赚 " +
            (active.earned || 0) +
            ' 黄金</small><button id="locateTrade">定位商队</button><button id="stopTrade">' +
            (active.distance == null
              ? "结束商路"
              : active.stop
                ? "取消停运"
                : "本趟送达后停运") +
            "</button>"
          : '<button class="gold" data-partner="' +
            neighbors.indexOf(p) +
            '" ' +
            (reason ? "disabled" : "") +
            ">" +
            (reason || "开通商路") +
            "</button>") +
        "</div>"
      );
    })
    .join("");
  const modal = $("modal");
  modal.innerHTML =
    '<article id="tradeRoutes"><b>市场 · 邻邦商路</b><p>' +
    goods.map((v, i) => v + " " + g.r[i]).join("　") +
    "　黄金 " +
    resourceStock(3) +
    "</p><small>每座市场可经营一条独占商路。开通后持续装货，回到市场才结算黄金。每趟整备 20 秒，缺货时等待补给。" +
    (knows("caravans") ? "商队运输已加速。" : "研究商队运输可加快往返。") +
    "</small>" +
    (rows || "<p>探索地图，找到和平邻邦后即可通商。</p>") +
    '<button id="backMarket">返回市场</button></article>';
  for (const btn of modal.querySelectorAll("[data-partner]"))
    btn.onclick = () => {
      openTradeRoute(b, neighbors[+btn.dataset.partner]);
      routesPanel(b);
    };
  if (active) {
    $("stopTrade").onclick = () => {
      endTradeRoute(b);
      routesPanel(b);
    };
    $("locateTrade").onclick = () => {
      const { x, y } =
        active.distance == null ? { x: b[1], y: b[2] } : caravanState(active);
      modal.close();
      focusMap(x, y);
    };
  }
  $("backMarket").onclick = () => market(b);
}
