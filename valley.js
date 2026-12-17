// The first six IDs are also used in original saves and chapter objectives.
const branch = 21;
const plans = [
  ["城镇中心", 0, 0, 0, 0, "管理村落"],
  ["民居", 30, 10, 5, 14, "安置居民，增加人口容量"],
  ["农田", 20, 0, 0, 10, "派村民耕种，送粮入库"],
  ["伐木场", 20, 10, 0, 18, "接收木材，派村民每趟砍一棵树"],
  ["采石场", 25, 15, 0, 20, "接收石料，派村民到矿床挖矿"],
  ["哨塔", 40, 20, 25, 24, "哨塔 → 箭塔 → 1 门炮塔 → 2 门炮塔 → 4 门炮塔"],
  ["风车", 45, 15, 10, 20, "每座加工一块农田的谷物，优先使用高级风车"],
  ["兵营", 65, 35, 30, 26, "训练剑士和长枪兵，夺回商路用时减少 2 秒"],
  ["马厩", 50, 35, 10, 21, "训练斥候骑兵，二级解锁骑兵。斥候任务赶路提速 40%"],
  ["靶场", 40, 25, 10, 18, "训练弓箭手，二级解锁弩手。夺回商路用时减少 1 秒"],
  ["市场", 55, 25, 15, 22, "点击市场兑换物资，升级可改善兑换比例"],
  ["铁匠铺", 45, 25, 35, 25, "改良工具，手动伐木和采矿每趟 +5"],
  ["粮仓", 35, 10, 5, 17, "储存食物，打猎和捕鱼每趟 +4"],
  ["城墙", 10, 0, 20, 12, "石墙围护，缩短夺回商路所需时间"],
  ["城门", 35, 0, 30, 18, "守卫通道，升级增加人口容量"],
  ["城堡", 125, 65, 100, 42, "接收全部物资，二级解锁投石车和攻城车"],
  ["安置所", 40, 25, 40, 25, "安置居民，增加人口容量"],
  ["学院", 70, 55, 40, 28, "每轮提供木材、粮食和石料"],
  ["医院", 55, 40, 25, 26, "派驻医师，护送队赶路提速 30%"],
  ["牧场", 40, 25, 5, 18, "点击投喂、繁殖和出栏，派村民放牧送粮"],
  ["渔港", 45, 15, 10, 21, "在捕鱼点扩建，派村民在岸边捕鱼送粮"],
  [
    "城镇中心",
    120,
    60,
    80,
    40,
    "新分城从 1 级独立发展，人口上限 +8，接收所有物资",
  ],
  ["器械工坊", 95, 45, 60, 34, "制造投石车与攻城车，每类可驻放一辆"],
  ["修道院", 80, 40, 50, 32, "研究草药学，缩短村民招募时间"],
  ["前哨", 25, 0, 10, 12, "观察周边地形，研究瞭望术"],
  ["木栅栏", 12, 0, 0, 7, "低成本外围防御，三段提供 1 点守备"],
  ["奇观", 550, 300, 450, 110, "建成后守候 180 秒，取得本局胜利"],
  ["金矿", 45, 15, 5, 20, "派村民采金，送回主城或城堡"],
];
const names = plans.map((p) => p[0]),
  price = plans.map((p) => p.slice(1, 4)),
  duration = plans.map((p) => p[4]);
const count = (k) => g.b.filter((b) => b[0] === k && !offline(b)).length;
const animals = {
  deer: "鹿",
  fish: "鱼",
  horse: "马",
  donkey: "驴",
  cow: "牛",
  sheep: "羊",
  pig: "猪",
  hen: "鸡",
  boar: "野猪",
  wolf: "狼",
  bear: "熊",
  rabbit: "野兔",
  bird: "飞鸟",
};
const stages = ["村落", "集镇", "城镇", "城市", "王都", "帝国"];
const centerPath = (n, rank) =>
  "art/" +
  ["tang", "franks", "byzantium"][n] +
  "/sprite-" +
  (rank + 1) +
  ".png";
function centerShape(n, rank) {
  const im = picture(centerPath(n, rank));
  const width = [158, 175, 194, 213, 234, 254][rank];
  const height = (width * (im.naturalHeight || 2)) / (im.naturalWidth || 3);
  return { im, width, height, bottom: width * 0.19 };
}
const estatePath = (n, k) =>
  k === branch ? centerPath(n, 0) : "art/estates/" + n + "-" + k + ".png";
const pictures = new Map();
function picture(path) {
  if (!pictures.has(path)) {
    const im = new Image();
    im.src = path;
    pictures.set(path, im);
  }
  return pictures.get(path);
}
const faunaPath = (kind) => "art/fauna/" + kind + ".png";
const buildingSize = (k) =>
  k === 0 || k === branch
    ? 260
    : k === 26
      ? 236
      : k === 15
        ? 209
        : [5, 6, 16, 23, 24].includes(k)
          ? 177
          : 146;
function estate(k, x, y, t, n = g.n, rank = 0) {
  if (k === branch) {
    const { im, width, height, bottom } = centerShape(n, rank);
    if (!im.naturalWidth) return;
    shadow(x, y + 5, width * 0.56, width * 0.22, 0.64);
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.drawImage(im, x - width / 2, y + bottom - height, width, height);
    if (typeof coverImage === "function")
      coverImage(im, x - width / 2, y + bottom - height, width, height, y);
    c.restore();
    return;
  }
  const size = buildingSize(k);
  const im = picture(estatePath(n, k));
  if (!im.naturalWidth) return;
  shadow(x, y, size * 0.37, size * 0.158, 0.55);
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(im, x - size / 2, y - size * 0.73, size, size);
  if (typeof coverImage === "function" && k !== 2)
    coverImage(im, x - size / 2, y - size * 0.73, size, size, y);
  c.restore();
  if (k === 6)
    at(x - size * 0.069, y - size * 0.215, 1, () => {
      c.scale(0.866, 1);
      c.transform(1, 0.289, 0, 1, 0, 0);
      c.rotate(t * 0.77);
      for (let a = 0; a < 4; a++) {
        c.rotate(Math.PI / 2);
        rect(-1, -48, 2, 48, "#603c24");
        rect(1, -47, 10, 33, "#e7d4a1");
        for (let j = 0; j < 5; j++) rect(0, -46 + j * 7, 11, 1, "#967044");
      }
      oval(0, 0, 4, 4, "#704327");
    });
}
function animal(kind, x, y, dir, size, t, walk) {
  const im = picture(faunaPath(kind));
  if (!im.naturalWidth) return;
  const frame = walk
    ? 4 + (Math.floor(t * 10) % 8)
    : [0, 1, 2, 3, 3, 3, 2, 1][Math.floor(t * 3) % 8];
  const row = ((Math.round(dir / 45) % 8) + 8) % 8;
  if (!["bird", "fish"].includes(kind))
    shadow(x, y, size * 0.23, size * 0.08, 0.49);
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.drawImage(
    im,
    frame * 192,
    row * 192,
    192,
    192,
    x - size / 2,
    y - size * 0.761,
    size,
    size,
  );
  c.restore();
}
function wander(kind, x, y, size, time, radius = 16) {
  const phase = time % 12,
    back = phase >= 6,
    step = Math.min(1, (phase % 6) / 2.5);
  const offset = (back ? -1 : 1) * (2 * stride(step) - 1);
  animal(
    kind,
    x + radius * offset,
    y + offset * radius * 0.32,
    back ? 135 : 315,
    size,
    time,
    step < 1,
  );
}
function herd(t) {
  const j = g.job;
  const e = j?.i === 2 && !j.wild ? j.t - sites[2].out[0] : -1;
  const run = e < 0 ? 0 : Math.max(0, Math.min(e, 1, (4 - e) / 1.35));
  for (const [i, x, y, d] of [
    [0, -42, 7, -1],
    [1, 0, -14, 1],
    [2, 44, 9, 1],
  ]) {
    if (!isReady(2, i)) continue;
    const phase = (t + i * 2.6) % 10,
      sign = phase < 5 ? 1 : -1;
    const offset = sign * (stride(Math.min(1, (phase % 5) / 2)) - 0.5) * 20;
    const away = e < 2.65;
    animal(
      "deer",
      x + offset + d * run * 38,
      y + offset * 0.32 - run * (i === 1 ? 30 : 13),
      run > 0 ? (d > 0 ? 45 : 135) + (away ? 0 : 180) : sign > 0 ? 315 : 135,
      84,
      t * (run > 0 ? 1.85 : 1) + i,
      run > 0 || phase % 5 < 2,
    );
  }
}
function occupants(k, x, y, t) {
  if (k === 19) drawPasture(x, y, t);
  const stock = { 8: ["horse", "donkey"] }[k];
  if (stock)
    stock.forEach((type, i) =>
      wander(
        type,
        x - 31 + (i * 64) / (stock.length - 1),
        y + 22 + (i % 2) * 14,
        { horse: 93, donkey: 73, cow: 72, sheep: 56, pig: 48, hen: 33 }[type],
        t + 2 * i,
        9,
      ),
    );
  const role = {
    18: "medic",
  }[k];
  if (role) {
    const u = t % 8,
      dist = 68 * stride((u % 4) / 4);
    villager(
      x + (u < 4 ? dist - 34 : 34 - dist),
      y + 25,
      u < 4 ? 0 : 180,
      dist,
      role,
      1.14,
    );
  }
}
function addImprove(b) {
  const el = document.createElement("button");
  el.textContent = g.standard
    ? buildingTitle(b) + " · 管理与研究"
    : buildingTitle(b) + " · " + tier(b) + " 级 · 查看升级";
  el.onclick = () => improvement(b);
  $("modal").lastElementChild.before(el);
}
const tradeLots = [50, 100];
function tradeYield(amount, percent) {
  return Math.floor((amount * percent) / 100);
}
function marketRate(level) {
  return 70 + 5 * level + (knows("caravans") ? 10 : 0);
}
function lotPicker(amount, onSelect) {
  const row = document.createElement("div");
  row.className = "tradeLots";
  for (const n of tradeLots) {
    const button = document.createElement("button");
    button.textContent = n + " 份";
    button.dataset.lot = n;
    button.setAttribute("aria-pressed", String(n === amount));
    button.onclick = () => onSelect(n);
    row.append(button);
  }
  $("modal").querySelector("p").after(row);
}
function market(
  b = g.b.find((b) => b[0] === 10 && !offline(b)),
  amount = tradeLots[0],
) {
  if (offline(b)) return ruinedPanel(b);
  if (!b) return;
  const id = g.b.indexOf(b),
    goods = resourcesForMatch();
  const received = tradeYield(amount, marketRate(tier(b)));
  $("modal").innerHTML =
    "<b>市场 · 物资交换</b>" +
    repairPanel(b) +
    "<p>" +
    goods.map((s, i) => s + " " + resourceStock(i)).join("　") +
    "</p>" +
    (normalMode() && neighbors.length
      ? '<button class="gold" id="tradeLink">邻邦商路 · ' +
        (b[4]?.trip
          ? b[4].trip.name + "国 · " + tradeStatus(b[4].trip)
          : "持续赚取黄金") +
        "</button>"
      : "") +
    goods
      .map((s, i) =>
        goods
          .map((v, j) =>
            i === j
              ? ""
              : `<button data-exchange="${i}-${j}" ${resourceStock(i) < amount ? "disabled" : ""} onclick="trade(${i},${j},${id},${amount})">${amount} ${s} → ${received} ${v}</button>`,
          )
          .join(""),
      )
      .join("") +
    '<button onclick="modal.close()">返回</button>';
  if ($("tradeLink")) $("tradeLink").onclick = () => routesPanel(b);
  lotPicker(amount, (n) => market(b, n));
  addImprove(b);
  if (!$("modal").open) $("modal").showModal();
}
function trade(
  i,
  j,
  id = g.b.findIndex((b) => b[0] === 10 && !offline(b)),
  amount = tradeLots[0],
) {
  const b = g.b[id],
    goods = resourcesForMatch();
  if (
    b?.[0] !== 10 ||
    offline(b) ||
    !tradeLots.includes(amount) ||
    i === j ||
    !goods[i] ||
    !goods[j] ||
    resourceStock(i) < amount
  )
    return;
  changeStock("交易付出", i, -amount);
  changeStock("交易收入", j, tradeYield(amount, marketRate(tier(b))));
  if (g.q === 14) {
    $("modal").close();
    finish();
    return;
  }
  save();
  stock();
  market(b, amount);
}
function catalogue() {
  const groups = g.standard
    ? ages.map((a, i) => [a, ageBuildings[i]])
    : [
        ["村庄与生产", [branch, 1, 2, 3, 4, 6, 10, 11, 12, 19, 20]],
        ["守卫与交通", [5, 7, 8, 9, 13, 14, 15]],
        ["公共设施", [17, 18]],
      ];
  $("modal").innerHTML =
    '<article id="plans"><header><b>' +
    N()[0] +
    ' · 建造目录</b><button onclick="modal.close()">关闭</button></header><small>' +
    (g.standard
      ? "按时代解锁，村民负责施工。灰色项目下方列出开放条件。"
      : "费用依次为木材、粮食、石料　·　每轮为 5 秒") +
    "</small>" +
    groups
      .map(
        ([title, ids]) =>
          "<h3>" +
          title +
          "</h3><div>" +
          ids
            .map(
              (k) =>
                "<button " +
                (buildingLock(k) || (k === 20 && count(20)) ? "disabled" : "") +
                ' onclick="modal.close();mode=0;select(' +
                k +
                ')"><img src="' +
                estatePath(g.n, k) +
                '"><strong>' +
                names[k] +
                "</strong>　" +
                (g.standard
                  ? costText(standardCost(k))
                  : price[k].join(" / ")) +
                "<small>" +
                (buildingLock(k) || planText(k)) +
                "</small></button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    "</article>";
  $("modal").showModal();
}
