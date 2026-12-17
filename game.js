const nations = [
  ["大唐", "#c34227", "农田双倍收成"],
  ["法兰克", "#356098", "伐木工双倍作业速度"],
  ["拜占庭", "#874689", "矿工双倍作业速度"],
];
const icons = [8, 5, 52, "farmeridle", "hut", "farm", 4, 51, "tower", 13, 28];
function icon(i) {
  const id = icons[i];
  const path =
    typeof id === "number" ? "art/uh/item" + id + ".png" : sources[id][0];
  return '<img alt="" class="art-icon" src="' + path + '">';
}
const missions = [
  [1, "安家河畔", "营造师", "在村庄附近的空地建一座民居。"],
  [3, "林间作坊", "营造师", "在树林旁建伐木场，派村民伐木，就近交木。"],
  [0, "河东的足迹", "斥候", "越过木桥，调查河东的金色标记。", 1145, 300],
  [0, "带他们回家", "医师", "赶到河东营地，救助两名村民。", 1140, 505],
  [0, "平安归来", "医师", "点击城镇中心前的标记，护送村民回家。", 575, 398],
  [2, "丰收之约", "农夫", "开垦一片农田，供养新来的居民。"],
  [4, "山石之用", "石匠", "建一座采石场，为哨塔储备石料。"],
  [5, "守望河谷", "营造师", "在任一岸建一座哨塔，守护商道。"],
  [0, "夺回商路", "卫队长", "点击河东据点，率卫队夺回商路。", 1195, 237],
  [0, "远山来信", "斥候", "前往西北林间，寻找下一批移民。", 165, 200],
  [0, "山脚炊烟", "斥候", "循着来信中的线索，到西南山脚寻找移民。", 263, 477],
  [0, "同行入城", "医师", "护送两位移民到城镇中心门前。", 575, 398],
  [6, "磨坊开张", "营造师", "为农田配一座风车，把收成磨成面粉。"],
  [10, "河谷赶集", "营造师", "建一座市场，让商队带来短缺的物资。"],
  [0, "第一笔买卖", "商人", "在市场用 50 或 100 份物资完成一次交换。"],
  [20, "水上门户", "营造师", "在捕鱼点扩建渔港，建立水路补给。"],
  [0, "渔港试航", "渔夫", "完成一次捕鱼，并将渔获送回仓库。"],
  [0, "东岸测绘", "斥候", "过桥向南，调查河湾的金色标记。", 1170, 649],
  [17, "河谷学舍", "营造师", "建一座学院，整理两岸的测绘成果。"],
  [0, "两岸之城", "城主", "将主城升至 3 级城镇。之后可继续发展至 6 级帝国。"],
];
const freePlay = [
  0,
  "自由发展",
  "城主",
  "两章任务已完成。可以继续扩建、采集和交易。",
];
const specialActions = {
  14: ["前往市场", () => market()],
  16: ["出发捕鱼", () => startGather(3)],
  19: ["升级城镇", () => council()],
  20: ["查看城镇", () => council()],
};
function creditExisting() {
  while (
    g.q < missions.length &&
    ((M()[0] && count(M()[0])) || (g.q === 19 && g.rank >= 2))
  ) {
    rewardMission();
  }
}
function rewardMission() {
  changeStock("任务奖励", 0, 20);
  changeStock("任务奖励", 1, 15);
  if ([4, 11].includes(g.q)) {
    g.waiting = (g.waiting || 0) + 2;
    settleWaiting();
  }
  g.q++;
  g.laps = Math.floor(g.q / 10);
}
let pointer,
  siege = 0,
  siegeLength = 6;
let g,
  mode = 0,
  rate = 1,
  paused = false,
  z = 1,
  cx = 600,
  cy = 380,
  S,
  drag,
  timer,
  move = null;
function M() {
  if (g.q === 10 && g.meeting)
    return [
      0,
      "接应移民",
      "医师",
      "两名移民在探索点等候。点击金色标记或下方按钮接应他们。",
      ...g.meeting,
    ];
  if ([4, 11].includes(g.q) && g.options)
    return [...missions[g.q].slice(0, 4), g.b[0][1], g.b[0][2] + 46];
  return missions[g.q] ?? freePlay;
}
const N = () => nations[g.n],
  cap = () =>
    g.founding
      ? 1
      : Math.min(
          populationLimit,
          g.b.reduce((sum, b) => sum + housing(b), 0),
        );
function load(
  n,
  key,
  state,
  map = 0,
  options = null,
  standard = false,
  ranger = false,
  classicFog = false,
) {
  if (!key) {
    const last = saves().find((entry) => entry.state.n === n);
    if (last) return resumeSlot(last.key);
    return newGame(n, 0);
  }
  $("start").close();
  document.body.classList.remove("lobby");
  if (!g) rate = 1;
  activeSlot = key;
  riverMusic.enter();
  g = state;
  if (!g)
    g = {
      n,
      map,
      options,
      founding: !!options?.nomad,
      b: options?.nomad ? [] : [[0, 575, 352]],
      r: [0, 0, 0, 1],
      opening: true,
      job: null,
      q: 0,
      time: 0,
      laps: 0,
      x: 573,
      y: 412,
    };
  if (!state && standard) {
    g.standard = { gold: 50, done: {}, normal: !ranger };
    if (!options && !ranger && classicFog) g.standard.fog = true;
    g.r = [240, 160, 80, g.founding ? 1 : 4];
    g.q = missions.length;
    g.opening = false;
    g.autoBuild = false;
    g.campaignVersion = 2;
  }
  document.body.classList.toggle("normalGame", normalMode());
  $("hero").textContent = normalMode() ? "主城" : "游侠";
  $("hero").title = normalMode() ? "定位主城（空格）" : "定位游侠（空格）";
  g.map ??= 0;
  changeLandscape(g.map, g.options);
  if (!g.options) neighbors = []; // Fixed maps share cached terrain, not trade posts.
  if (!state && coastalMap()) {
    const [x, y] = startingTown;
    g.x = x;
    g.y = y + 60;
    if (!g.founding) g.b = [[0, x, y]];
  }
  rallySource = null;
  resetMiniMap();
  scoutingOrder = false;
  prepareFog();
  // Earlier versions reset q to zero after every ten objectives.
  if (!g.campaignVersion) {
    if (g.laps > 0) {
      g.q = 10;
      g.laps = 1;
    }
    g.campaignVersion = 2;
  }
  // Existing towns shared a rank before levels became local.
  for (const town of g.b) if (town[0] === 0) town[3] ??= g.rank || 0;
  g.rank = g.b[0]?.[3] ?? 0;
  // Recover only untouched saves left at the old forced return coordinate.
  if (
    g.q === 10 &&
    !g.meeting &&
    !g.roamed &&
    !g.walk &&
    !g.job &&
    !heroBuilding() &&
    !g.returning &&
    !g.journey &&
    g.x === g.b[0]?.[1] - 2 &&
    g.y === g.b[0]?.[2] + 60
  ) {
    g.meeting = missions[9].slice(4);
    [g.x, g.y] = g.meeting;
    g.roamed = true;
    g.view = [g.x, g.y, g.view?.[2] ?? 1];
  }
  if (!g.opening) creditExisting();
  g.hunted ??= {};
  g.pastures ??= {};
  initNature();
  initResources();
  assignBuilder();
  initRival();
  initGoldFields();
  initTradePost();
  if (state) scheduleLabor(true);
  suggestion = null;
  toast("");
  gatherMenu = false;
  mode = 0;
  move = g.journey ?? null;
  siege = g.siege || 0;
  siegeLength = g.siegeLength || 6;
  if (siege) {
    g.roadStart ??= g.time - (siegeLength - siege);
    // A legacy save may already be halfway through a battle.
    g.ramHits ??= ramHitsAt(g.time - g.roadStart);
  }
  paused = false;
  $("play").textContent = "Ⅱ";
  $("speed").textContent = rate + "×";
  pointer = null;
  clearChoice();
  requestedBuilders = [];
  drag = null;
  contacts.clear();
  pinch = null;
  home();
  if (g.view) {
    [cx, cy, z] = g.view;
    zoom(1);
  }
  if (combatParty() && g.job && g.job.workTime !== 0) cancelGather(true);
  else {
    ui();
    save();
  }
  if (g.standard?.defeat) showDefeat();
}
function toast(s) {
  $("toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 2600);
}
function pause() {
  paused = !paused;
  $("play").textContent = paused ? "▶" : "Ⅱ";
}
const zoomStep = 1.1,
  maxZoom = 1.6;
let mapFitted = false,
  previousView = null;
function centerHome() {
  cx = (g?.b[0]?.[1] ?? startingTown[0]) + 25;
  cy = (g?.b[0]?.[2] ?? startingTown[1]) + 28;
  zoom(1);
}
function home() {
  z = 1;
  mapFitted = false;
  previousView = null;
  cx = (g?.b[0]?.[1] ?? startingTown[0]) + 25;
  cy = (g?.b[0]?.[2] ?? startingTown[1]) + 28;
  resize();
}
function resize() {
  let d = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * d;
  canvas.height = innerHeight * d;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(d, 0, 0, d, 0, 0);
  if (mapFitted) z = 0;
  zoom(1);
}
function fitMap() {
  if (mapFitted) {
    if (!previousView) return home();
    ({ cx, cy, z } = previousView);
    previousView = null;
  } else {
    previousView = { cx, cy, z };
    z = 0;
  }
  zoom(1);
}
// Keep the whole world centered on axes narrower than the viewport.
function limitAxis(v, min, max, half) {
  return half * 2 >= max - min
    ? (min + max) / 2
    : Math.max(min + half, Math.min(v, max - half));
}
function zoom(k, px = innerWidth / 2, py = innerHeight / 2) {
  const base = Math.max(innerWidth / 1300, innerHeight / 820);
  const minZoom =
    Math.min(innerWidth / land.width, innerHeight / land.height) / base;
  const old = S;
  z = Math.max(minZoom, Math.min(maxZoom, z * k));
  S = base * z;
  if (old) {
    cx += (px - innerWidth / 2) * (1 / old - 1 / S);
    cy += (py - innerHeight / 2) * (1 / old - 1 / S);
  }
  cx = limitAxis(cx, world.left, world.right, innerWidth / 2 / S);
  cy = limitAxis(cy, world.top, world.bottom, innerHeight / 2 / S);
  mapFitted = z === minZoom;
  if (!mapFitted) previousView = null;
  const percent = Math.round(z * 100) + "%";
  if ($("fitMap").textContent !== percent) $("fitMap").textContent = percent;
  $("fitMap").title = mapFitted ? "恢复视野" : "缩至整张地图";
  $("zoomOut").disabled = mapFitted;
  $("zoomIn").disabled = z === maxZoom;
}
window.onresize = resize;
// Gathering shows extra rows. Leave room for the whole toolbar on small screens.
new ResizeObserver(() => {
  document.documentElement.style.setProperty(
    "--tools-height",
    $("tools").offsetHeight + "px",
  );
}).observe($("tools"));
// Population is a national threshold. Only the three materials are spent.
const townPopulation = [3, 5, 8, 12, 16];
function upgradeTown(town) {
  const rank = tier(town) - 1,
    cost = upgradeCost(town),
    title = townName(town);
  cost.forEach((v, i) => changeStock("城镇升级", i, -v));
  town[3] = rank + 1;
  g.rank = g.b[0][3];
  $("modal").close();
  if (g.q === 19 && g.rank >= 2) return finish();
  save();
  ui();
  toast(title + "已升至 " + (rank + 2) + " 级 · " + stages[rank + 1]);
}
function council(town = g.b[0]) {
  if (g.standard) return standardCouncil(town);
  const rank = town[3] ?? 0,
    need = townPopulation[rank],
    next = need != null,
    title = townName(town);
  const cost = next ? upgradeCost(town) : [];
  const missing = next && (g.r[3] < need || cost.some((v, i) => v > g.r[i]));
  const preview = (i) =>
    '<div><img src="' +
    centerPath(g.n, i) +
    '"><strong>' +
    (i + 1) +
    " 级 · " +
    stages[i] +
    "</strong></div>";
  $("modal").innerHTML = `<article id="council">
 <b>${N()[0]} · ${title} · 城镇中心</b>
 <div class="stages">${preview(rank)}${next ? " → " + preview(rank + 1) : ""}</div>
 <p>全国人口 ${g.r[3]} / ${cap()}　·　城镇中心 ${count(0)} 座</p><small>${populationInfo()}<br>${rosterText() ? rosterText() + "<br>" : ""}住房决定容量，全国最多 ${populationLimit} 人。</small>
 ${laborSettings()}
 <em>本城每 5 秒额外产出木材、粮食、石料各 ${rank} 份</em>
 ${
   next
     ? `<h3>升级为${stages[rank + 1]}</h3>
 <p>需人口 ${need} 人　·　每轮三种资源各多 1 份</p>
 ${costRows(cost)}
 <button id="upgrade" class="gold" ${missing ? "disabled" : ""}>${g.r[3] < need ? "还缺 " + (need - g.r[3]) + " 人" : missing ? "物资不足" : "升级城镇"}</button>`
     : "<h3>已达到最高等级 · 帝国</h3>"
 }
 <button id="recruit" ${g.opening || !roomLeft() || g.r[1] < 50 ? "disabled" : ""}>${g.opening ? "完成序章后可招募村民" : !roomLeft() ? (cap() >= populationLimit ? "已达全国人口上限" : "名额已满，建民居扩容") : g.r[1] < 50 ? "招募村民还缺 " + (50 - g.r[1]) + " 粮食" : "招募 1 名村民 · 50 粮食"}</button>
 <small>各城独立升级，升级物资逐级翻倍。人口只作门槛，不会扣除。城镇中心与城堡接收所有物资。</small>
 <button onclick="modal.close()">返回</button></article>`;
  bindLaborSettings();
  $("recruit").onclick = () => {
    if (g.opening || !roomLeft() || g.r[1] < 50) return;
    changeStock("招募", 1, -50);
    g.r[3]++;
    updatePartyButton();
    save();
    stock();
    council(town);
  };
  if (next)
    $("upgrade").onclick = () => {
      if (
        (town[3] ?? 0) !== rank ||
        g.r[3] < need ||
        cost.some((v, i) => v > g.r[i])
      )
        return;
      upgradeTown(town);
    };
  if (!$("modal").open) $("modal").showModal();
}
function stock() {
  let a = income();
  $("stock").innerHTML = g.r
    .map(
      (v, i) =>
        `<div title="${["木材", "粮食", "石料", "人口"][i]}">${icon(i)}${i === 3 ? v + reservedBeds() : v}${i === 3 ? "/" + cap() : g.standard ? "" : "<small title='城镇与学院每 5 秒补给'>+" + a[i] + "</small>"}</div>`,
    )
    .join("");
  $("stock").lastElementChild.title = populationInfo();
  if (g.standard) {
    $("stock").lastElementChild.insertAdjacentHTML(
      "beforebegin",
      `<div id="goldStock" title="黄金 · 点击查看收支"><span>黄金</span> ${g.standard.gold}</div>`,
    );
  }
  $("day").textContent = "☀ 第 " + (1 + Math.floor(g.time / 60)) + " 天";
}
function ui() {
  syncPeople();
  stock();
  updateBorder();
  $("shield").style.background = N()[1];
  $("nameplate").textContent = N()[0];
  $("level").textContent = g.founding
    ? "游牧 · 选择建城地点"
    : g.standard
      ? ages[g.rank] + " · " + N()[2]
      : "主城 " + stages[g.rank || 0] + " · " + N()[2];
  let [k, title, role, desc] = M();
  const complete = g.q >= missions.length;
  $("quest").innerHTML =
    complete && !mode
      ? ""
      : `<em>◆ ${complete ? "河谷纪事" : "第 " + (g.laps + 1) + " 章　" + ((g.q % 10) + 1) + " / 10"}　 ·　${role}</em><h3>${complete ? names[mode] + "选址" : title}</h3><p>${mode ? "点击" + (mode === 20 ? "捕鱼点扩建" : "空地建造") + names[mode] + (mode === 20 ? "。" : "，靠近建筑可贴边对齐。") : desc}</p><small>${mode ? (g.standard ? costText(standardCost(mode)) : price[mode].map((v, i) => v + [" 木材", " 粮食", " 石料"][i]).join(" · ")) : "奖励　木材 +20　粮食 +15"}</small><button class="gold" onclick="action()">${move ? "行进中…" : mode ? "取消选址" : k ? "建造" + names[k] : (specialActions[g.q]?.[0] ?? "定位任务目标")}</button>`;
  $("tools").innerHTML =
    names
      .slice(1, 6)
      .map(
        (n, i) =>
          `<button class="${mode === i + 1 ? "active" : ""}" onclick="select(${i + 1})"><img class="art-icon" src="${estatePath(g.n, i + 1)}">${n}</button>`,
      )
      .join("") +
    '<button onclick="catalogue()"><img class="art-icon" src="' +
    estatePath(g.n, 15) +
    '">更多</button>';
  if (g.q === 10 && g.meeting && !mode && !move) {
    const meet = $("quest").querySelector("button.gold");
    meet.textContent = "接应移民";
    meet.onclick = () => {
      if (
        g.q !== 10 ||
        !g.meeting ||
        move ||
        g.job ||
        heroBuilding() ||
        siege ||
        mode
      )
        return;
      if (paused) return toast("请先恢复时间");
      goToMission(...g.meeting);
    };
  }
  if (mode && mode !== 20)
    $("quest").insertAdjacentHTML(
      "beforeend",
      coastalMap()
        ? '<div class="banks"><button id="locateLot" onclick="findLot(4)">主城附近找地</button><button onclick="findLot(5)">当前区域找地</button></div>'
        : '<div class="banks"><button id="locateLot" onclick="findLot(false)">河西找地</button><button id="eastLot" onclick="findLot(true)">河东找地</button></div><div class="banks"><button id="westEdge" onclick="findLot(2)">西境找地</button><button id="eastEdge" onclick="findLot(3)">东境找地</button></div>',
    );
  if (g.standard && !mode && !g.founding) standardPanel();
  $("worksite").replaceChildren();
  if (g.build) buildPanel();
  if (!heroBuilding()) gatheringPanel();
  expeditionPanel();
  storyHints();
  if (siege && g.q === 8 && combatParty()) {
    $("quest").innerHTML =
      `<em>◆ 夺回商路 · 交战中</em><h3>${g.roadFollow ? "士兵跟随" : hasPartyTroops() ? "部队独立进攻" : "车辆攻城"}</h3><p>点空地移动主角。${hasPartyTroops() ? "点敌骑迎战，点据点集中攻城。" : ""}</p>${hasPartyTroops() ? '<button class="gold" onclick="toggleRoadOrder()">' + (g.roadFollow ? "继续攻城" : "召回士兵") + "</button>" : ""}`;
  }
  updatePartyButton();
  if (g.cargo && !heroBuilding() && !mode && !move && !siege)
    $("quest").insertAdjacentHTML(
      "beforeend",
      '<button class="gold" id="deliverCargo" onclick="deliverCargo()">送回入库 · ' +
        goods[sites[g.cargo.i].item] +
        " " +
        g.cargo.amount +
        "</button>",
    );
}

let suggestion = null;

const regions = [
  ["河西", -300, 754, 575],
  ["河东", 1100, 1999, 1170],
  ["西境", -1650, -301, -1140],
  ["东境", 2000, 3500, 2710],
];
function focusMap(x, y) {
  cx = x;
  cy = y;
  if (mapFitted) z = 1;
  pointer = null;
  suggestion = null;
  zoom(1);
  $("modal").close();
}
function atlas() {
  const towns = g.b.filter(([k]) => k === 0);
  $("modal").innerHTML =
    "<b>河谷全图　·　" +
    N()[0] +
    '</b><p>点击地图前往任意位置。金色标记为城镇中心，红色为敌国，白框为当前视野。</p><canvas id="atlas" width="1130" height="324"></canvas><div id="atlasLinks">' +
    [2, 0, 1, 3]
      .map(
        (i) =>
          '<button onclick="focusMap(' +
          regions[i][3] +
          ',410)">' +
          regions[i][0] +
          "</button>",
      )
      .join("") +
    '</div><div id="atlasLinksTowns">' +
    towns
      .map(
        ([, x, y, rank = 0], i) =>
          '<button onclick="focusMap(' +
          x +
          "," +
          y +
          ')">' +
          (i ? "分城 " + i : "主城") +
          " · " +
          (rank + 1) +
          "级" +
          "</button>",
      )
      .join("") +
    '</div><button onclick="modal.close()">返回</button>';
  const map = $("atlas"),
    a = map.getContext("2d");
  a.drawImage(land, 0, 0, map.width, map.height);
  a.scale(map.width / land.width, map.height / land.height);
  a.translate(-world.left, -world.top);
  for (const i of forestOrder)
    if (isReady(0, i)) {
      const [x, y] = treePosition(i);
      a.fillStyle = "#183e30b3";
      a.fillRect(x - 12, y - 14, 24, 26);
    }
  for (const f of visibleGold()) {
    a.fillStyle = "#ffcc45";
    a.strokeStyle = "#503717";
    a.lineWidth = 6;
    a.fillRect(f.x - 21, f.y - 21, 42, 42);
    a.strokeRect(f.x - 21, f.y - 21, 42, 42);
  }
  for (const [k, x, y] of [...g.b, ...towns]) {
    a.fillStyle = k ? "#faf3da" : "#ffdc69";
    a.strokeStyle = "#4c2d12";
    a.lineWidth = 12;
    a.beginPath();
    a.arc(x, y, k ? 14 : 41, 0, Math.PI * 2);
    a.fill();
    a.stroke();
  }
  for (const p of neighbors) {
    if (!explored(p.x, p.y)) continue;
    a.fillStyle = "#ef9063";
    a.fillRect(p.x - 24, p.y - 24, 48, 48);
  }
  if (g.rival && explored(g.rival.x, g.rival.y)) {
    a.fillStyle = g.rival.subdued ? "#55d3aa" : "#bd3b32";
    a.strokeStyle = "#ffe1b2";
    a.lineWidth = 8;
    a.beginPath();
    a.arc(g.rival.x, g.rival.y, 42, 0, Math.PI * 2);
    a.fill();
    a.stroke();
  }
  fogLayer(a);
  a.lineWidth = 8;
  a.strokeStyle = "white";
  const viewX = Math.max(world.left, cx - innerWidth / 2 / S),
    viewY = Math.max(world.top, cy - innerHeight / 2 / S);
  a.strokeRect(
    viewX,
    viewY,
    Math.min(land.width, innerWidth / S),
    Math.min(land.height, innerHeight / S),
  );
  map.onclick = (e) => {
    const r = map.getBoundingClientRect();
    focusMap(
      world.left + ((e.clientX - r.left) / r.width) * land.width,
      world.top + ((e.clientY - r.top) / r.height) * land.height,
    );
  };
  $("modal").showModal();
}
function nearestLot(min, max, anchorX, anchorY, last, kind) {
  let best = Infinity,
    lot = null;
  for (let y = -210; y < 1040; y += 12)
    for (let x = min; x <= max; x += 10) {
      const score = Math.hypot(x - anchorX, y - anchorY);
      if (score >= best || (last && Math.hypot(x - last.x, y - last.y) < 95))
        continue;
      if (valid(x, y, false, kind)) {
        best = score;
        lot = { x, y };
      }
    }
  return lot;
}
function findLot(region = cx > 925) {
  if (!mode || mode === 20) return;
  const local =
    region === 4 ? g.b[0].slice(1, 3) : region === 5 ? [cx, cy] : null;
  const [name, min, max, center] = local
    ? ["附近空地", local[0] - 650, local[0] + 650, local[0]]
    : regions[Number(region)];
  const here = cx >= min && cx <= max;
  const last =
    suggestion && suggestion.x >= min && suggestion.x <= max
      ? suggestion
      : null;
  const anchorX = local ? local[0] : here ? cx : center,
    anchorY = local ? local[1] : here ? cy : 411;
  let lot = nearestLot(min, max, anchorX, anchorY, last, mode);
  if (!lot && last && valid(last.x, last.y)) lot = last;
  if (!lot) {
    suggestion = null;
    cx = anchorX;
    cy = anchorY;
    zoom(1);
    pointer = null;
    return toast("这边没有整块空地，先砍树腾出建设用地");
  }
  suggestion = lot;
  cx = lot.x;
  cy = lot.y;

  zoom(1);
  pointer = null;
  toast(name + " · 点击绿色地块中心开工");
}
function select(k) {
  rallySource = null;
  if (mode !== k && buildingLock(k)) return toast(buildingLock(k));
  if (g.build && !normalMode())
    return toast("已有工地施工中，请等竣工后再选址");
  if (k === 16) return; // Retired building ID retained for saved settlements.
  suggestion = null;
  if ([3, 4, 11].includes(g.q)) return toast("请先完成救援");
  if (g.opening) return;
  if (move || siege || g.job || heroBuilding()) return;
  scoutingOrder = false;
  if (g.q < 10) stopWalk();
  if (normalMode() && !mode) {
    requestedBuilders = selectedBuilders();
  }
  mode = mode === k ? 0 : k;
  if (mode === 20) {
    cx = sites[3].x;
    cy = sites[3].y;
    zoom(1);
    toast("点击捕鱼点扩建渔港");
  }
  ui();
}
function action() {
  gatherMenu = false;
  if (move || siege || g.job || heroBuilding()) return;
  if (!mode && specialActions[g.q]) return specialActions[g.q][1]();
  if (mode || M()[0]) select(mode || M()[0]);
  else {
    cx = M()[4];
    cy = M()[5];
    zoom(1);
    toast("点击金色标记 · " + M()[2] + " 出发");
  }
}
function finish() {
  if (g.q >= missions.length) return;
  const done = g.q,
    title = M()[1];
  rewardMission();
  creditExisting();
  if ([4, 8, 11].includes(done) && !(done === 8 && g.roamed)) centerHome();
  if (done === 9) g.meeting = [g.x, g.y];
  if (done === 10) delete g.meeting;
  if ([2, 3, 9, 10, 17].includes(done)) {
    g.roamed = true;
    cx = g.x;
    cy = g.y;
    zoom(1);
  }
  const matched = g.q - done - 1;
  toast(
    g.q === missions.length
      ? `全部 ${missions.length} 项任务已完成，进入自由发展`
      : title +
          " 完成 · " +
          (done === 9
            ? "发现两名移民，点击身边的金色标记接应"
            : matched
              ? "已达成后续 " + matched + " 项目标"
              : [4, 11].includes(done)
                ? g.waiting
                  ? "待安置 " + g.waiting + " 人，需增加空位"
                  : "人口 +2"
                : "木材 +20 · 粮食 +15"),
  );
  save();
  ui();
}
// Check living trunks against the ground footprint, not the original forest map.
function blockingTrees(x, y, k = mode) {
  const dx = x - sites[0].x,
    dy = y - sites[0].y;
  const result = [];
  for (const node of forestOrder) {
    const [a, b] = grove[node];
    if (
      Math.abs(dx - a) + 1.65 * Math.abs(dy - b) <
        (k === branch ? 135 : k === 15 ? 84 : 64) &&
      isReady(0, node)
    )
      result.push(node);
  }
  return result;
}
function valid(x, y, ignoreTrees = false, kind = mode) {
  if (
    (g.build && siteOverlap(x, y, kind)) ||
    seaLocked(x) ||
    lostSite(x, y) >= 0 ||
    !explored(x, y) ||
    nearGold(x, y, kind === branch ? 148 : 98) ||
    rivalNear(x, y, 210) ||
    neighbors.some((p) => Math.hypot(x - p.x, y - p.y) < 175) ||
    peaks.some(([a, b]) => Math.hypot(a - x, b - y) < 74)
  )
    return false;
  if (kind === 20)
    return (
      !count(20) && Math.hypot(x - sites[3].x - 29, y - sites[3].y - 17) < 85
    );

  return !(
    sites.some(
      (s, i) => i !== 0 && activeSite(i) && Math.hypot(x - s.x, y - s.y) < 86,
    ) ||
    (x > 754 && x < 1100 && !coastalMap()) ||
    footbridges
      .slice(recipe ? 0 : 4)
      .some(([a, h, b]) => Math.abs(y - h) < 54 && x > a - 65 && x < b + 65) ||
    x > (recipe ? world.right - 40 : 3500) ||
    (g.q <= 8 && Math.hypot(x - missions[8][4], y - missions[8][5]) < 95) ||
    (g.q < 4 && Math.hypot(x - missions[3][4], y - missions[3][5]) < 78) ||
    (kind === branch &&
      ![
        [-110, 0],
        [110, 0],
        [0, -53],
        [0, 60],
        [-78, 32],
        [78, 32],
        [-78, -32],
        [78, -32],
      ].every(([a, b]) => onLand(x + a, y + b))) ||
    ![
      [0, 0],
      [-46, 0],
      [46, 0],
      [0, -26],
      [0, 26],
    ].every(([u, v]) => onLand(x + u, y + v)) ||
    x < (recipe ? world.left + 40 : -1650) ||
    y < -220 ||
    y > 1040 ||
    g.b.some((b) => overlapsPlot(x, y, kind, b)) ||
    (!ignoreTrees && blockingTrees(x, y, kind).length > 0) ||
    (!coastalMap() && Math.hypot(x - 575, y - 398) < 40) ||
    (!coastalMap() && Math.abs(y - 411) < 54 && x > 750 && x < 1145) ||
    Math.hypot(x - missions[9][4], y - missions[9][5]) < 64
  );
}
function click(x, y, extend = false) {
  if (rallySource) return placeRally(x, y);
  if (siege) return battleOrder(x, y);
  if (scoutingOrder) {
    scoutingOrder = false;
    return exploreTo(x, y);
  }
  if (g.founding) return settle(x, y);
  if (!mode && choosingDestination)
    return commandChoice(choosingDestination, x, y, extend);
  if (!mode && g.sortie) {
    const column = columns().find((s) =>
      s.units.some((m) => Math.hypot(x - m.x, y - m.y + 17) < 23),
    );
    if (column) {
      selectColumn(column);
      return borderReport();
    }
  }
  if (!mode && enemyTargetAt(x, y)) return borderReport();
  if (!mode && !siege && pickPartyUnit(x, y, extend)) return;
  if (chosen.size) {
    clearChoice();
    if (!mode) return;
  }
  if (seaLocked(x)) return toast("建造渡船后即可前往外岛");
  if (
    !mode &&
    !explored(x, y) &&
    !(M()[4] != null && Math.hypot(M()[4] - x, M()[5] - 22 - y) < 65)
  )
    return exploreTo(x, y);
  if (!mode && lostSite(x, y) >= 0) return exploreTo(...ruins[lostSite(x, y)]);
  if (!mode && rivalNear(x, y, 135) && explored(g.rival.x, g.rival.y))
    return borderReport();
  if (!mode && g.standard && !combatParty()) {
    const ore = visibleGold().find(
      (f) => Math.abs(f.x - x) < 56 && y > f.y - 82 && y < f.y + 20,
    );
    if (ore) return goldInfo(ore);
  }
  if (!mode && nearby(x, y)) return visit(nearby(x, y));
  const atGoal = M()[4] != null && Math.hypot(M()[4] - x, M()[5] - 22 - y) < 65;
  if (!mode && !move && !siege && !g.job && !heroBuilding() && !atGoal) {
    const target = !combatParty() && wildHit(x, y);
    if (target) return dispatchHunt(target);
  }
  const building = !mode && !atGoal && buildingAt(x, y);
  if (offline(building)) return ruinedPanel(building);
  if (building && building[0] === 0) return council(building);
  if (move || siege || g.job || heroBuilding()) return;
  if (paused) return toast("请先恢复时间");
  if (building) {
    if (building[0] === 19) return openPasture(building[1], building[2]);
    return building[0] === 10 ? market(building) : improvement(building);
  }
  if (normalMode() && !mode) return;
  if (!mode && !atGoal && !combatParty()) {
    const i = sites.findIndex(
      (s, i) =>
        activeSite(i) &&
        x >= s.x - 54 &&
        x <= s.x + (s.id === "Fisher" ? 110 : 54) &&
        y >=
          s.y -
            (s === sites[0] || s === sites[1] || s === sites[2] ? 122 : 105) &&
        y <= s.y + 24,
    );
    if (i === 0 && y > sites[0].y - 72) {
      const tree = treeAt(x, y);
      if (tree != null) return startGather(0, tree);
    }
    if (i === 2 && y > sites[2].y - 72) {
      const dx = x - sites[2].x;
      return startGather(i, dx < -20 ? 0 : dx > 20 ? 2 : 1);
    }
    if (i >= 0) return startGather(i);
    const tree = treeAt(x, y);
    const mission = !M()[0] && Math.hypot(M()[4] - x, M()[5] - 22 - y) < 65;
    if (
      tree != null &&
      !mission &&
      !g.b.some(([, a, b]) => Math.hypot(x - a, y - b + 30) < 49)
    )
      return startGather(0, tree);
  }
  let [k, , , , u, v] = M();
  if (mode) {
    [x, y] = placementPoint(x, y);
    if (mode !== 20 && valid(x, y, true) && !valid(x, y))
      return toast(
        "先砍掉地块内的 " +
          blockingTrees(x, y).length +
          " 棵树，或点下方找地按钮",
      );
    if (!valid(x, y))
      return toast(
        mode === 20
          ? "请点击捕鱼点"
          : mode === branch
            ? "城镇中心需要大片空地，请与其他城镇中心保持距离"
            : "请避开水面、桥头、营地和已有建筑",
      );
    if (mode === 20) {
      x = sites[3].x + 29;
      y = sites[3].y + 17;
    }
    if (g.standard && missingStock(standardCost(mode)))
      return toast("物资不足 · " + costText(standardCost(mode)));
    if (price[mode].some((v, i) => v > g.r[i]))
      return toast("资源不足，点击底部采集补充物资");
    beginBuild(mode, x, y);
    return;
  }
  if (!k && Math.hypot(u - x, v - 22 - y) < 65) {
    return goToMission(u, v);
  }
  walkTo(x, y);
}
function goToMission(u, v) {
  g.scouting = false;
  g.walk = null;
  g.roamed = false;
  if (g.q === 10 && g.meeting && Math.hypot(g.x - u, g.y - v) < 1)
    return finish();
  move = heroPath(u, v);
  save();
  ui();
}
canvas.oncontextmenu = (e) => e.preventDefault();
const contacts = new Map();
let pinch = null,
  ignoreTap = false;
function gesture() {
  const [[x, y], [u, v]] = contacts.values();
  return {
    x: (x + u) / 2,
    y: (y + v) / 2,
    d: Math.max(1, Math.hypot(x - u, y - v)),
  };
}
canvas.onpointerdown = (e) => {
  if (!S) return;
  canvas.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId, [e.clientX, e.clientY]);
  if (contacts.size === 1) {
    ignoreTap = false;
    drag = [e.clientX, e.clientY, cx, cy];
    if (
      e.button === 0 &&
      e.pointerType === "mouse" &&
      !mode &&
      !siege &&
      !scoutingOrder &&
      !g.founding
    )
      boxStart = [e.clientX, e.clientY];
  } else {
    ignoreTap = true;
    boxStart = null;
    pinch = gesture();
  }
};
canvas.onpointermove = (e) => {
  pointer = [e.clientX, e.clientY];
  mouseEdge = e.pointerType === "mouse";
  if (!contacts.has(e.pointerId)) return;
  contacts.set(e.pointerId, pointer);
  if (pinch) {
    const next = gesture();
    cx += (pinch.x - next.x) / S;
    cy += (pinch.y - next.y) / S;
    zoom(next.d / pinch.d, next.x, next.y);
    pinch = next;
  } else if (drag) {
    if (Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) >= 6)
      ignoreTap = true;
    if (boxStart) return;
    cx = drag[2] + (drag[0] - e.clientX) / S;
    cy = drag[3] + (drag[1] - e.clientY) / S;
    zoom(1);
  }
};
function releasePointer(e) {
  if (!contacts.delete(e.pointerId)) return;
  const tap =
    !ignoreTap &&
    e.type === "pointerup" &&
    drag &&
    Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 6;
  pinch = contacts.size >= 2 ? gesture() : null;
  drag = contacts.size ? [...contacts.values().next().value, cx, cy] : null;
  if (boxStart && !tap) return finishBox(e);
  boxStart = null;
  if (tap && e.button !== 1)
    (e.button === 2 ? contextOrder : click)(
      cx + (e.clientX - innerWidth / 2) / S,
      cy + (e.clientY - innerHeight / 2) / S,
      e.shiftKey,
    );
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    releasePointer;
canvas.onpointerleave = () => (pointer = null);
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (!S || drag) return;
    const delta =
      e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    zoom(
      zoomStep ** Math.max(-1, Math.min(1, -delta / (e.ctrlKey ? 24 : 100))),
      e.clientX,
      e.clientY,
    );
  },
  { passive: false },
);
let mouseEdge = false;
window.addEventListener("blur", () => {
  mouseEdge = false;
});
function panAtEdge(seconds) {
  if (
    !pointer ||
    !mouseEdge ||
    drag ||
    mapFitted ||
    $("modal").open ||
    $("start").open ||
    document.hidden
  )
    return;
  const axis = (pos, size) =>
    pos < 16 ? (pos - 16) / 16 : pos > size - 16 ? (pos - size + 16) / 16 : 0;
  const dx = axis(pointer[0], innerWidth),
    dy = axis(pointer[1], innerHeight);
  if (!dx && !dy) return;
  cx += (dx * seconds * 600) / S;
  cy += (dy * seconds * 600) / S;
  zoom(1);
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  let dt = elapsed * rate;
  last = now;
  if (!g) return;
  if (!paused && !$("modal").open && !g.standard?.defeat) {
    let old = g.time;
    g.time += dt;
    if (
      g.returning &&
      (g.time - g.returning.start >= g.returning.travel ||
        g.job ||
        heroBuilding() ||
        move)
    )
      g.returning = null;
    if (g.build) tickBuild(dt);
    if (g.job) {
      tickGather(dt);
      if (
        g.job &&
        !drag &&
        (innerWidth < 980 ||
          z > 1.2 ||
          g.job.wild ||
          (g.job.i === 0 && g.job.node >= 3))
      ) {
        cx = g.job.x;
        cy = g.job.y;
        zoom(1);
      }
    }
    tickTurrets();
    tickOrders();
    if (g.standard) tickStudies();
    if (dt > 0) tickGarrison(dt);
    if (dt > 0) {
      if (Math.floor(old) !== Math.floor(g.time)) autoSeedFields();
      scheduleLabor();
      tickSteward();
      tickRival(dt);
      if (g.standard?.defeat) return;
      if (Math.floor(old) !== Math.floor(g.time)) tickCare();
      updateBorder();
    }
    tickWorkers(dt);
    tickCaravans(dt);
    tickPastures();
    if (Math.floor(old / 5) !== Math.floor(g.time / 5)) {
      tickNature();
      income().forEach((v, i) => changeStock("城镇与学院补给", i, v));
      stock();
      save();
    }
    updateResourceButtons();
    if (siege) {
      if (dt > 0) tickRam();
      siege = Math.max(0, siege - dt);
      if (!siege) {
        setRoadOrder(false);
        delete g.roadPatrol;
        finish();
      }
    }
    if (g.walk) tickWalk(dt);
    if (move) {
      let [x, y] = move[0],
        d = Math.hypot(x - g.x, y - g.y),
        s =
          wolfPace() *
          (g.q === 8 && hasTroop("cavalry") ? 1.25 : 1) *
          dt *
          ([4, 11].includes(g.q)
            ? count(18)
              ? 66.3 + 5.1 * service(18)
              : 51
            : [2, 9, 10, 17].includes(g.q) && count(8)
              ? 100.8 + 7.2 * service(8)
              : 72);
      if (d > 0) g.angle = facing(x - g.x, y - g.y);
      g.steps = (g.steps || 0) + Math.min(s, d);
      if (d <= s) {
        g.x = x;
        g.y = y;
        move.shift();
        if (!move.length) {
          move = null;
          if (g.q === 8) {
            siege = siegeLength = roadSeconds();
            g.roadStart = g.time;
            g.ramHits = 0;
            g.roadPatrol = makePatrol(missions[8][4], missions[8][5], g.time);
            g.towerCredit = 0;
            setRoadOrder(false);
            ui();
            toast("卫队正在夺回商路…");
          } else finish();
        }
      } else {
        g.x += ((x - g.x) * s) / d;
        g.y += ((y - g.y) * s) / d;
      }
      if (!drag) {
        cx = g.x;
        cy = g.y;
        zoom(1);
      }
    }
  }
  if (!paused && !$("modal").open && dt > 0) tickParty(dt);
  panAtEdge(elapsed);
  followSortie();
  survey();
  healthMarks.length = 0;
  partyTargets.length = 0;
  let t = g.time;
  const hasGLTerrain = terrainGL.paint();
  c.save();
  c.translate(innerWidth / 2, innerHeight / 2);
  c.scale(S, S);
  c.translate(-cx, -cy);
  if (innerWidth > land.width * S || innerHeight > land.height * S) {
    rect(
      cx - innerWidth / 2 / S - 1,
      cy - innerHeight / 2 / S - 1,
      innerWidth / S + 2,
      innerHeight / S + 2,
      seaPattern,
    );
  }
  if (!hasGLTerrain) c.drawImage(land, world.left, world.top);
  if (!coastalMap())
    for (let i = 0; i < 110; i++) {
      const x = 924 + 37 * Math.sin(i * 17) + 4 * Math.cos(t + i),
        y = ((i * 123.5 + t * 4) % 1280) - 260;
      oval(x, y, 2.7 + 2 * Math.sin(i + t * 2), 0.7, "#c2e5ec55");
    }
  beginDepth();
  drawGrove();
  drawGoldFields();
  drawNeighbors();
  drawCaravans();
  drawRival();

  if (g.walk && !chart) walkMarker();
  for (const building of g.b)
    scenery(building[2], () => {
      const [k, x, y] = building;
      if (offline(building)) {
        paintEnemySite(g.rival, { x, y, hp: 0 });
        if (trainingSites.includes(k)) drawWorkshop(building, t);
        return;
      }
      if (k === 0) townCenter(building);
      else {
        if (isTurret(building)) turret(x, y, building);
        else house(k, x, y, N()[1], t);
        if (k !== 8 || !building[4]?.troops) occupants(k, x, y, t);
        rankBadge(building);
        if (fallow(building)) tag(x, y - 61, "待补种", "#663418ef");
        if ([5, ...trainingSites, 15, 22].includes(k))
          drawWorkshop(building, t);
      }
    });
  if (g.q <= 8 && g.b.length > 1)
    scenery(missions[8][5], () =>
      house(5, missions[8][4], missions[8][5], "#563636", t),
    );
  if (g.build)
    worksites().forEach((site, i) =>
      scenery(site.y, () => drawBuild(site, normalMode() ? i + 1 : 0)),
    );
  paintScenery();
  highlightTree();
  wildlife(t);
  drawGather(t);
  residents(t);
  if (g.returning) {
    const r = g.returning;
    walkPath(pathTo(r.x, r.y), 1 + (t - r.start) / r.travel, "male", 1.35);
  }
  if (g.q === 10) {
    const [x, y] = M().slice(4);
    villager(x - 31, y + 9, 315, null, "female", 1.1);
    villager(x + 31, y + 9, 225, null, "male", 1.1);
  }
  if (g.q < 4 && g.b.length > 1) {
    sprite("tent2", missions[3][4], missions[3][5] + 10, 1);
    villager(
      missions[3][4] - 16,
      missions[3][5] + 8,
      225,
      null,
      "female",
      1.14,
    );
    villager(missions[3][4] + 9, missions[3][5] + 11, 315, null, "male", 1.14);
  }
  if (siege) {
    // The two escorts take up posts on either side of the outpost.
    const phase = 1 - siege / siegeLength;
    const withRam = machines("cart") > 0;
    roadScene(
      missions[8][4],
      missions[8][5],
      phase,
      t,
      g.roadStart == null ? phase * siegeLength : t - g.roadStart,
      machines("catapult") > 0,
      false,
      withRam,
    );
    const step = stride(Math.min(1, phase * 1.6));
    for (const side of hasPartyTroops() ? [] : [-1, 1]) {
      const clearLane = withRam && side < 0;
      const dx = clearLane ? 36 : 23 + side * 46,
        dy = clearLane ? 55 : 18 - side * 12;
      villager(
        missions[8][4] - 23 + dx * step,
        missions[8][5] + side * 12 + dy * step,
        step < 1 ? facing(dx, dy) : side === 1 ? 135 : 45,
        step < 1 ? Math.hypot(dx, dy) * step : null,
        "guard",
        1.1,
      );
    }
    flag(missions[8][4] + 4, missions[8][5] - 52 * phase, N()[1], t);
  } else if (
    [4, 8, 11].includes(g.q) &&
    !(g.q === 8 && hasPartyTroops()) &&
    !g.job &&
    !heroBuilding()
  )
    for (let i of [-1, 1])
      villager(
        g.x - 23,
        g.y + i * 12,
        g.angle ?? 225,
        move || g.walk ? (g.steps || 0) + i * 6 + 10 : null,
        g.q === 8 ? "guard" : i === 1 ? "female" : "male",
        1.1,
      );
  if (!normalMode() && !g.job && !heroBuilding() && !g.returning) {
    person(g.x, g.y, () => {
      groundDetail(() => {
        oval(g.x, g.y, 16, 7, "#ffdf74");
        oval(g.x, g.y, 13, 5, "#777743");
      });
      villager(
        g.x,
        g.y,
        g.angle ?? 315,
        move || g.walk ? g.steps || 0 : null,
        g.scouting
          ? "scout"
          : {
              2: "scout",
              3: "medic",
              4: "medic",
              8: "captain",
              9: "scout",
              10: "scout",
              11: "medic",
              17: "scout",
            }[g.q] || "male",
        1.38,
        g.cargo ? tripCargo[g.cargo.i] : false,
      );
    });
  }
  let x = M()[4] ?? g.x,
    y =
      (M()[5] ?? g.y) -
      (g.q === 10 && g.meeting ? 73 : 52) +
      4 * Math.sin(t * 3);

  drawGarrison();
  drawRefuge();
  drawParty();
  for (const s of columns()) drawParty(s.units, true);
  finishDepth();
  paintRallies();
  paintLife();
  paintChoice();
  drawBorderLabels();
  drawBuildingDamage();
  drawVolley();
  fogLayer(c);
  previewFormation();
  drawReach();
  if (g.walk && chart) walkMarker();
  if (g.founding && pointer) {
    const ax = cx + (pointer[0] - innerWidth / 2) / S,
      ay = cy + (pointer[1] - innerHeight / 2) / S;
    oval(ax, ay, 105, 53, foundable(ax, ay) ? "#8bef967a" : "#c9534766");
  }
  if (siege) {
    rect(missions[8][4] - 50, missions[8][5] - 129, 100, 10, "#322");
    rect(
      missions[8][4] - 50,
      missions[8][5] - 129,
      100 * (1 - siege / siegeLength),
      10,
      "#ffcf52",
    );
  }
  if (mode === 20) {
    oval(sites[3].x + 29, sites[3].y + 17, 72, 30, "#ffd15e99");
  } else if (mode) {
    if (suggestion) {
      const { x, y } = suggestion;
      plotOutline(mode, x, y, "#78ef9177", "#d5ff99");
      oval(x, y, 12, 10, "#234d30");
      line("#e8ffbd", 3, x - 6, y, x - 1, y + 4, x + 6, y - 5);
    }
    if (pointer) {
      let a = cx + (pointer[0] - innerWidth / 2) / S,
        b = cy + (pointer[1] - innerHeight / 2) / S;
      [a, b] = placementPoint(a, b);
      const ok = valid(a, b);
      plotOutline(
        mode,
        a,
        b,
        ok ? "#b4fa8566" : "#ef342666",
        ok ? "#d5ff99" : "#ff7660",
      );
      if (!ok && valid(a, b, true))
        for (const id of blockingTrees(a, b)) {
          const [tx, ty] = treePosition(id);
          oval(tx, ty, 11, 5, "#ff633edd");
        }
      c.globalAlpha = 0.65;
      house(mode, a, b, N()[1], t);
    }
    c.globalAlpha = 1;
  }
  if (
    M()[4] != null &&
    !move &&
    !siege &&
    !g.job &&
    !g.opening &&
    !heroBuilding() &&
    !g.returning &&
    !mode
  ) {
    poly("#553e20", x - 17, y, x, y - 19, x + 17, y, x, y + 21);
    poly("#ffcf52", x - 14, y, x, y - 16, x + 14, y, x, y + 17);
    c.fillStyle = "#553e20";
    c.textAlign = "center";
    c.font = "bold 21px Georgia";
    c.fillText("!", x, y + 7);
  }
  c.restore();
  orderHint();
  paintMiniMap(now);
}
$("toast").textContent = "正在铺设河谷地图…";
prepare()
  .then(() => {
    $("toast").textContent = "";
    let key;
    try {
      if (performance.getEntriesByType("navigation")[0]?.type === "reload")
        key = sessionStorage.getItem("river-active");
    } catch {}
    if (location.hash === "#ranger") {
      history.replaceState(null, "", location.href.split("#")[0]);
      lobby();
      $("rangerMode").click();
    } else if (readSave(key)) resumeSlot(key);
    else lobby();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) save();
    });
    requestAnimationFrame(frame);
  })
  .catch((err) => {
    console.error(err);
    $("toast").textContent = "素材读取失败，请保留完整 art 目录并刷新";
  });
