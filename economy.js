// Buildings keep their own zero-based rank in slot 3. Old saves omit it.
const tier = (b) => 1 + (b[3] ?? 0);
const capacityGain = { 1: 4, 5: 1, 7: 2, 9: 1, 13: 1, 14: 1, 15: 8, 16: 2 };
function housing(b) {
  if (offline(b)) return 0;
  const k = b[0];
  if (k === 0) return 8;
  const base = [1, 15, 16].includes(k) ? capacityGain[k] : 0;
  return base + (capacityGain[k] || 0) * (tier(b) - 1);
}
function service(k) {
  return g.b.reduce((sum, b) => sum + (b[0] === k ? tier(b) - 1 : 0), 0);
}
function output(b) {
  const k = b[0];
  if (k === 27) return knows("shaft") ? 15 : 10;
  if (k === 2 && g.standard)
    return (
      (g.n === 0 ? 6 : 3) +
      (knows("collar") ? 2 : 0) +
      (knows("plow") ? 3 : 0) +
      (knows("rotation") ? 4 : 0)
    );
  if (k === 20) return 4 * tier(b) + (knows("baskets") ? 3 : 0);
  if (k === 2 && recipe)
    return (
      (3 * (g.n === 0 ? 2 : 1) +
        (g.map === 3 ? 2 : [9, 10].includes(g.map) ? -1 : 0)) *
      tier(b)
    );
  return 3 * tier(b) * (k === [2, 3, 4][g.n] ? 2 : 1);
}
function income() {
  if (g.standard) return [0, 0, 0];
  const bonus = service(0) + service(17) + count(17);
  return [bonus, bonus, bonus];
}
function changeStock(reason, i, amount) {
  if (!amount) return;
  if (i === 3 && g.standard) g.standard.gold += amount;
  else g.r[i] += amount;
  g.ledger ??= {};
  const row = (g.ledger[reason] ??= resourcesForMatch().map(() => 0));
  row[i] = (row[i] || 0) + amount;
}
function ledger() {
  const goods = resourcesForMatch();
  const items = Object.entries(g.ledger || {}).map(([name, r]) => [
    name,
    goods.map((_, i) => r[i] || 0),
  ]);
  const row = (title, values) =>
    "<tr><th>" +
    title +
    "</th>" +
    values.map((v) => "<td>" + v + "</td>").join("") +
    "</tr>";
  const total = goods.map((_, i) => items.reduce((s, [, r]) => s + r[i], 0));
  const signed = (vs) => vs.map((v) => (v > 0 ? "+" + v : v));
  $("modal").innerHTML =
    "<b>物资收支 · " +
    N()[0] +
    '</b><table id="ledger">' +
    row("项目", goods) +
    row(
      "库存",
      goods.map((_, i) => resourceStock(i)),
    ) +
    (g.standard ? "" : row("每轮补给", signed(income()))) +
    items.map(([title, r]) => row(title, signed(r))).join("") +
    row("累计净变化", signed(total)) +
    "</table><small>从本版开始累计，旧库存不计入净变化。村民送达后入库。" +
    (g.standard
      ? "标准对局没有定时补给。"
      : "城镇升级和学院每 5 秒另发补给。") +
    '</small><button onclick="modal.close()">返回</button>';
  $("modal").showModal();
}
function upgradeCost(b) {
  const base = b[0] === 0 ? [120, 100, 50] : price[b[0]];
  return base.map((amount) => amount * 2 ** (tier(b) - 1));
}
function effect(b) {
  const k = b[0],
    l = tier(b);
  if (g.standard && [13, 14, 25].includes(k))
    return k === 25 ? "每三段增加 1 点守备" : "城墙与城门每两段增加 1 点守备";
  if (g.standard && k === 26)
    return g.standard.won ? "已取得奇观胜利" : "庆典进行中";
  if (g.standard && [11, 12].includes(k)) return planText(k);
  if (g.standard && (k >= 22 || [15, 17].includes(k)))
    return k === 27
      ? "每趟黄金 +" + output(b)
      : k === 15
        ? "人口容量 +" + housing(b)
        : k === 24
          ? "探索半径 " + (knows("scout") ? 8 : 5) + " 格"
          : "全国共享研究成果";
  if (k === 5)
    return (
      buildingTitle(b) +
      " · 探索半径 " +
      towerSight(b) +
      " 格 · 人口容量 +" +
      housing(b) +
      (l >= 3 ? " · 每 " + shotInterval(gunCount(b)) + " 秒 1 发" : "")
    );
  if (k === 15)
    return (
      "人口容量 +" +
      housing(b) +
      " · " +
      ["升级开放制造", "开放两种制造", "新订单耗时减少 25%"][l - 1]
    );
  if (trainingSites.includes(k)) {
    const list = troopKinds
      .filter(
        (id) => !g.standard || !unitResearch[id] || knows(unitResearch[id]),
      )
      .map((id) => products[id])
      .filter((p) => p.building === k && (g.standard || p.level <= l));
    return (
      list.map((p) => p.name + " " + workTime(b, p) + " 秒").join(" · ") +
      (housing(b) ? " · 人口容量 +" + housing(b) : "") +
      (k === 8 ? " · 斥候额外提速 " + (l - 1) * 10 + "%" : "")
    );
  }
  if (capacityGain[k]) return "人口容量 +" + housing(b);
  if (k === 3 || k === 4)
    return (
      "每趟 " +
      (k === 3 ? "30 木材" : "15 石料") +
      " · 作业 " +
      Number(workerSeconds(b).toFixed(1)) +
      " 秒"
    );
  if (normalMode() && k === 2) {
    const bonus = farmBonus(b);
    return fallow(b)
      ? "收获完毕 · 等待补种"
      : "每趟粮食 +" +
          (output(b) + bonus) +
          (bonus ? "（含风车 +" + bonus + "）" : "");
  }
  if ([2, 19, 20].includes(k)) return "每人每趟粮食 +" + output(b);
  if (k === 6) return "配套农田每趟粮食 +" + output(b);
  if (k === 10)
    return (
      "50 份可换 " +
      tradeYield(50, marketRate(l)) +
      " 份，100 份可换 " +
      marketRate(l) +
      " 份"
    );
  if (k === 17) return "每轮三种资源各 +" + l;
  const benefit = {
    8: "斥候速度",
    11: "伐木、采矿每趟收益",
    12: "狩猎、捕鱼每趟收益",
    18: "护送速度",
  };
  return (
    benefit[k] +
    "额外 +" +
    ([8, 18].includes(k) ? (l - 1) * 10 + "%" : (l - 1) * 2)
  );
}
function improvement(b) {
  if (offline(b)) return ruinedPanel(b);
  const k = b[0],
    l = tier(b),
    canRaise = !g.standard && l < (k === 5 ? towerNames.length : 3),
    cost = canRaise ? upgradeCost(b) : [];
  const next = [k, b[1], b[2], l];
  const short = cost.some((v, i) => v > g.r[i]);
  const modal = $("modal");
  modal.innerHTML =
    '<article id="improve"><b>' +
    buildingTitle(b) +
    " · " +
    l +
    " 级</b>" +
    repairPanel(b) +
    (isTurret(b)
      ? '<canvas id="towerCard" width="420" height="420"></canvas>'
      : '<img src="' + estatePath(g.n, k) + '">') +
    "<p>" +
    (isTurret(b)
      ? `射程 12 格，落点半径 0.7 格。距离越远，飞行越久。骑兵能躲开。每发命中最多缩短 ${towerHitSeconds} 秒，所有炮塔合计最多缩短 ${towerSupportLimit * 100}%。试射不消耗物资。`
      : planText(k)) +
    "</p><em>当前效果　" +
    effect(b) +
    "</em>" +
    (isTurret(b)
      ? '<button class="gold" id="demoShot">试射一轮</button><button id="movingDemo">骑兵演练</button><button id="showReach">查看射程</button>'
      : "") +
    (k === 15 ? castlePanel(b) : "") +
    farmPanel(b) +
    carePanel(b) +
    workerPanel(b) +
    workshopPanel(b) +
    (g.standard
      ? studyPanel(b)
      : canRaise
        ? "<h3>升至 " +
          (l + 1) +
          " 级</h3><p>" +
          effect(next) +
          "</p>" +
          costRows(cost) +
          '<button class="gold" id="raise" ' +
          (short ? "disabled" : "") +
          ">" +
          (short
            ? "物资不足"
            : k === 5
              ? "升级为" + buildingTitle(next)
              : "升级这座" + names[k]) +
          "</button>"
        : "<p>已达到最高等级</p>") +
    (g.standard
      ? ""
      : "<small>各建筑独立升级。首次升级与建造费用相同，之后每级翻倍。</small>") +
    (k === 20 && !combatParty()
      ? '<button onclick="modal.close();startGather(3)">出发捕鱼</button>'
      : "") +
    '<button id="leaveBuilding">返回</button></article>';
  if (isTurret(b)) towerPreview(b);
  if ($("stationParty"))
    $("stationParty").onclick = () => {
      modal.close();
      stationParty(b);
    };
  if ($("recallParty"))
    $("recallParty").onclick = () => {
      modal.close();
      recallParty(b);
    };
  if ($("storeHere"))
    $("storeHere").onclick = () => {
      modal.close();
      deliverCargo(b);
    };
  if ($("previewRoad")) $("previewRoad").onclick = () => previewRoad(b);
  if ($("movingDemo")) $("movingDemo").onclick = () => demoShot(b, true);
  if ($("showReach")) $("showReach").onclick = () => showReach(b);
  if ($("demoShot")) $("demoShot").onclick = () => demoShot(b);
  for (const button of modal.querySelectorAll("[data-make]"))
    button.onclick = () => startOrder(b, button.dataset.make);
  if ($("cancelOrder")) $("cancelOrder").onclick = () => cancelOrder(b);
  bindFarms(b);
  bindWorkers(b, () => improvement(b));
  $("leaveBuilding").onclick = () =>
    k === 10 ? market(b) : k === 19 ? openPasture(b[1], b[2]) : modal.close();
  if (canRaise)
    $("raise").onclick = () => {
      if (!g.b.includes(b) || tier(b) !== l || cost.some((v, i) => v > g.r[i]))
        return;
      cost.forEach((v, i) => changeStock("建筑升级", i, -v));
      b[3] = l;
      settleWaiting();
      survey();
      save();
      stock();
      improvement(b);
    };
  if (!modal.open) modal.showModal();
}
function costRows(cost) {
  return (
    '<div class="costs">' +
    cost
      .map(
        (v, i) =>
          '<div class="' +
          (g.r[i] < v ? "lack" : "") +
          '"><strong>' +
          goods[i] +
          "</strong>需 " +
          v +
          "<small>库存 " +
          g.r[i] +
          "</small>" +
          "<small>" +
          (g.r[i] < v ? "还缺 " + (v - g.r[i]) : "已备齐") +
          "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
function rankBadge(b) {
  if (tier(b) === 1) return;
  const [, x, y] = b;
  c.save();
  c.fillStyle = "#16352e";
  c.strokeStyle = "#f8d881";
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(x + 22, y + 4, 28, 18, 4);
  c.fill();
  c.stroke();
  c.fillStyle = "#ffe9aa";
  c.textAlign = "center";
  c.font = "bold 13px Georgia";
  c.fillText(["", "I", "II", "III", "IV", "V"][tier(b)], x + 36, y + 18);
  c.restore();
}
