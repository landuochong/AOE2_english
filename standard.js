// Standard matches use a shared age and research, independent of campaign ranks.
const ages = ["村落时代", "封建时代", "城堡时代", "帝国时代"];
const ageCost = [
  [0, 180, 0, 0],
  [0, 350, 0, 80],
  [0, 600, 0, 180],
];
const ageWait = [45, 70, 100];
const ageSites = [
  [3, 4, 6, 7, 20],
  [8, 9, 10, 11],
  [15, 17, 22, 23],
];
const ageBuildings = [
  [1, 2, 3, 4, 6, 7, 12, 20, 24, 25],
  [5, 8, 9, 10, 11, 13, 14, 19],
  [15, 17, 21, 22, 23],
  [26],
];
const prerequisites = {
  2: 6,
  8: 7,
  9: 7,
  10: 6,
  14: 13,
  15: 7,
  17: 11,
  22: 11,
  26: 17,
};
const goldCost = { 15: 45, 17: 30, 22: 40, 23: 30, 26: 260 };
const standardDescriptions = {
  4: "派村民采石或采金，接收两种矿物，研究采矿效率",
  5: "提供视野和守备，由学院统一升级",
  6: "加工谷物，解锁农田和市场",
  7: "训练剑士和长枪兵，解锁马厩、靶场",
  8: "训练斥候骑兵，研究骑术后训练骑兵",
  9: "训练弓箭手，研究弩术后训练弩手",
  10: "交换物资，研究商队运输",
  11: "改良工具，解锁学院和器械工坊",
  13: "围护城镇，解锁城门",
  14: "城镇入口，和城墙一起提供守备",
  15: "驻军、物资入库，增加住房和守备",
  17: "研究建筑技术和哨塔升级",
  20: "派人捕鱼，研究鱼篓增产",
  21: "共享全国时代，可独立招募村民",
};
function planText(k) {
  if (normalMode() && k === 2) return "派村民耕种，收完后消耗木材补种";
  if (normalMode() && k === 6)
    return "加工谷物，解锁农田和市场，管理全国自动补种";
  if (normalMode() && k === 23)
    return "治疗附近待命的伤员，研究草药学可加快恢复和招募";
  if (normalMode() && k === 15) return "驻军休养、物资入库，增加住房和守备";
  return (g.standard && standardDescriptions[k]) || plans[k][5];
}
function normalMode() {
  return !!g?.standard?.normal;
}
function rangerSlots() {
  return normalMode() && !g.founding ? 0 : 1;
}
function startStandard(n, map, options, ranger = false, classicFog = false) {
  newGame(n, map, options, true, ranger, classicFog);
}
function knows(id) {
  return !!g?.standard?.done[id];
}
function standardCost(k) {
  return [...price[k], goldCost[k] || 0];
}
function resourcesForMatch() {
  return g.standard ? [...goods, "黄金"] : goods;
}
function resourceStock(i) {
  return i === 3 ? g.standard.gold : g.r[i];
}
function costText(cost) {
  return cost
    .map((v, i) => (v ? v + resourcesForMatch()[i] : ""))
    .filter(Boolean)
    .join(" · ");
}
function missingStock(cost) {
  return cost.some((v, i) => v > resourceStock(i));
}
function payStandard(cost, reason, sign = -1) {
  cost.forEach((v, i) => {
    if (v) changeStock(reason, i, v * sign);
  });
}
function buildingLock(k) {
  if (!g.standard) return "";
  const age = ageBuildings.findIndex((group) => group.includes(k));
  if (age < 0) return "本局不可建造";
  if (age > g.rank) return ages[age] + "开放";
  if (prerequisites[k] && !count(prerequisites[k]))
    return "先建" + names[prerequisites[k]];
  if ((k === 20 || k === 26) && worksites().some((b) => b.k === k))
    return "已在施工";
  if (k === 20 && g.b.some((b) => b[0] === k)) return "已建渔港";
  if (k === 26 && g.b.some((b) => b[0] === k)) return "已建奇观";
  return "";
}
// One research slot per building. A technology can only be commissioned once nationally.
const studies = {
  wheel: [0, 1, "独轮车", "村民往返速度 +15%", [40, 60, 0], 24],
  axe: [3, 1, "双刃斧", "伐木作业时间减少 20%", [30, 55, 0], 20],
  saw: [3, 2, "弓锯", "伐木作业时间累计减少 35%", [60, 90, 0, 20], 32, "axe"],
  sawmill: [
    3,
    3,
    "双人锯",
    "伐木作业时间累计减少 50%",
    [95, 140, 0, 40],
    44,
    "saw",
  ],
  picks: [4, 1, "采石术", "采石作业时间减少 25%", [45, 65, 0], 25],
  shaft: [4, 1, "矿井支护", "每趟黄金从 10 增至 15", [75, 65, 0], 30],
  collar: [6, 1, "马轭", "农田每趟多产 2 粮", [50, 55, 0], 22],
  plow: [6, 2, "重犁", "农田每趟额外再加 3 粮", [85, 100, 0, 30], 36, "collar"],
  rotation: [
    6,
    3,
    "轮作",
    "农田每趟额外再加 4 粮",
    [125, 140, 0, 50],
    50,
    "plow",
  ],
  baskets: [20, 1, "鱼篓", "渔港每趟多产 3 粮", [60, 35, 0], 22],
  scout: [24, 1, "瞭望术", "所有前哨探索半径从 5 格增至 8 格", [50, 40, 0], 24],
  caravans: [
    10,
    2,
    "商队运输",
    "市场兑换比例增加 10 个百分点",
    [60, 80, 0, 30],
    35,
  ],
  drill: [
    7,
    1,
    "操练",
    "所有兵营、靶场、马厩训练耗时减少 20%",
    [50, 100, 0],
    30,
  ],
  shields: [11, 1, "锻造", "有留守士兵时守备 +1", [0, 75, 50, 15], 30],
  bows: [9, 2, "弩术", "所有靶场可训练弩手", [45, 80, 0, 35], 35],
  horses: [8, 2, "骑术", "所有马厩可训练骑兵", [30, 100, 0, 45], 38],
  tower: [
    17,
    2,
    "箭塔改建",
    "所有哨塔升级为箭塔，探索半径增加 2 格",
    [60, 0, 80, 30],
    36,
  ],
  keep: [
    17,
    3,
    "高塔改建",
    "所有箭塔升级为炮塔，探索半径再增 2 格",
    [100, 0, 160, 60],
    55,
    "tower",
  ],
  crane: [17, 2, "起重机", "新工地施工耗时减少 25%", [100, 60, 0, 35], 45],
  care: [
    23,
    2,
    "草药学",
    "招募村民的耗时从 20 秒降至 15 秒",
    [45, 90, 0, 25],
    35,
  ],
  craft: [22, 3, "工匠协作", "器械工坊制造耗时减少 25%", [90, 0, 55, 40], 45],
};
function ageRequirements() {
  const ids = ageSites[g.rank] || [];
  return ids.filter((k) => count(k)).length;
}
function studySpec(id) {
  if (id === "advance")
    return [
      0,
      g.rank,
      ages[g.rank + 1],
      "全国城镇同步晋级",
      ageCost[g.rank],
      ageWait[g.rank],
    ];
  if (id === "settler")
    return [
      0,
      0,
      "村民",
      "占用 1 个住房名额",
      [0, 50, 0],
      knows("care") ? 15 : 20,
    ];
  if (id === "caravans" && normalMode()) {
    const spec = [...studies[id]];
    spec[3] += "，商队行进速度提高约 25%";
    return spec;
  }
  if (id === "care" && normalMode()) {
    const spec = [...studies[id]];
    spec[3] = "招募村民缩短至 15 秒，修道院和城堡每秒恢复 2 生命";
    return spec;
  }
  return studies[id];
}
function studyLock(b, id) {
  if (offline(b)) return "需修复";
  const spec = studySpec(id);
  if (!spec || !spec[4] || !g.b.includes(b) || b[0] !== spec[0])
    return "不可用";
  if (knows(id)) return "已完成";
  if (id !== "settler" && g.b.some((t) => t[4]?.study?.id === id))
    return "进行中";
  if (g.rank < spec[1]) return ages[spec[1]] + "开放";
  if (spec[6] && !knows(spec[6])) return "先研究" + studies[spec[6]][2];
  if (id === "advance" && ageRequirements() < 2) return "需两类前置建筑";
  if (
    normalMode() &&
    id === "settler" &&
    !b[4]?.order &&
    (!b[4]?.study || b[4].study.id === id)
  ) {
    const reason = trainingLock(b);
    if (reason) return reason;
  } else if (b[4]?.order || b[4]?.study) return "工位忙碌";
  if (id === "settler" && !roomLeft()) return "住房已满";
  return missingStock(spec[4]) ? "物资不足" : "";
}
function startStudy(b, id) {
  if (!g.standard || studyLock(b, id)) return;
  const [, , title, , cost, seconds] = studySpec(id);
  payStandard(cost, title);
  b[3] ??= 0;
  b[4] ??= {};
  if (normalMode() && id === "settler")
    return enqueueTraining(b, { id, title, cost, seconds });
  b[4].study = { id, title, cost, due: g.time + seconds };
  $("modal").close();
  save();
  ui();
  toast(title + " · " + seconds + " 秒后完成");
}
function cancelStudy(b) {
  const s = b[4]?.study;
  if (!s || !g.b.includes(b)) return;
  payStandard(s.cost, "撤销" + s.title, 1);
  delete b[4].study;
  nextTraining(b[4], g.time);
  settleWaiting();
  save();
  ui();
  b[0] === 0 ? council(b) : improvement(b);
}
function tickStudies() {
  for (const b of g.b) {
    if (offline(b)) continue;
    while (b[4]?.study && b[4].study.due <= g.time) {
      const s = b[4].study;
      if (s.id === "settler" && g.r[3] >= cap()) {
        s.needsHousing = true;
        break;
      }
      delete b[4].study;
      if (s.id === "advance") {
        g.rank++;
        for (const town of g.b) if (town[0] === 0) town[3] = g.rank;
      } else if (s.id === "settler") {
        g.r[3]++;
        rallyNewUnit(b, "villager");
        nextTraining(b[4], s.needsHousing ? g.time : s.due);
      } else {
        g.standard.done[s.id] = true;
        if (["tower", "keep"].includes(s.id))
          for (const t of g.b) if (t[0] === 5) t[3] = knows("keep") ? 2 : 1;
      }
      survey();
      save();
      ui();
      toast(s.title + " · 已完成");
    }
  }
  const st = g.standard;
  if (st.deadline && !st.won && g.time >= st.deadline) {
    st.won = true;
    if (normalMode() && g.rival?.raid)
      borderPeace(g.rival, "庆典完成，巡队已撤离");
    save();
    ui();
    toast("奇观庆典完成 · 本局胜利，可继续发展");
  }
  const label = $("studyClock");
  if (label) {
    const tasks = g.b
      .filter((b) => !offline(b))
      .map((b) => b[4]?.study)
      .filter(Boolean);
    if (st.deadline && !st.won)
      tasks.push({ title: "奇观胜利", due: st.deadline });
    const text = tasks
      .map((s) => s.title + " · " + productionTime(s))
      .join("　");
    if (label.textContent !== text) label.textContent = text;
  }
}
function studyPanel(b) {
  const active = b[4]?.study,
    index = g.b.indexOf(b);
  const ids = Object.keys(studies).filter((id) => studies[id][0] === b[0]);
  if (!b[0]) {
    ids.unshift("settler");
    if (g.rank < 3) ids.unshift("advance");
  }
  if (!ids.length) return "";
  return (
    '<div class="studies">' +
    (active
      ? '<button onclick="cancelStudy(g.b[' +
        index +
        '])">取消' +
        active.title +
        " · " +
        productionTime(active) +
        " · 全额退料</button>"
      : "") +
    ids
      .map((id) => {
        const [, , title, desc, cost, seconds] = studySpec(id),
          reason = studyLock(b, id);
        return `<button data-study="${id}" onclick="startStudy(g.b[${index}],'${id}')" ${reason ? "disabled" : ""}><strong>${title}</strong>　${reason || seconds + " 秒"}<small>${desc} · ${costText(cost)}</small></button>`;
      })
      .join("") +
    "</div>"
  );
}
function standardCouncil(town) {
  if (offline(town)) return ruinedPanel(town);
  const m = $("modal");
  m.innerHTML = `<article id="council"><b>${townName(town)} · ${ages[g.rank]}</b><p>${populationInfo()}</p>${repairPanel(town)}${laborSettings()}${ageGuide()}${trainingPanel(town)}${studyPanel(town)}
  <button onclick="technologyTree()">查看全部科技</button><button onclick="modal.close()">返回</button></article>`;
  bindLaborSettings();
  if (!m.open) m.showModal();
}
function ageGuide() {
  if (g.b.some((b) => b[0] === 26 && offline(b)))
    return "奇观停用，请先修复以继续庆典。";
  if (g.rank === 3)
    return g.standard.won
      ? "奇观胜利 · 可以继续发展"
      : g.standard.deadline
        ? "奇观已建成，等待庆典。"
        : "建造学院和奇观，维持 3 分钟取得胜利。";
  return (
    "晋升" +
    ages[g.rank + 1] +
    " · 以下任选两类（" +
    Math.min(2, ageRequirements()) +
    "/2）<small>" +
    ageSites[g.rank].map((k) => (count(k) ? "✓ " : "") + names[k]).join(" · ") +
    "</small>"
  );
}
function standardPanel() {
  $("quest").innerHTML =
    `<em>◆ ${g.standard.conquest ? "征服胜利" : normalMode() ? "普通模式" : "游侠模式"}　·　${ages[g.rank]}</em><p>${ageGuide()}</p>
    ${normalMode() ? `<small id="capitalStatus">${capitalHint()}</small>` : ""}<small id="studyClock"></small><div class="ageActions"><button onclick="council()">城镇中心</button><button onclick="technologyTree()">科技树</button></div>`;
}
function technologyTree() {
  const m = $("modal");
  m.innerHTML =
    '<article id="techBook"><header><b>科技树 · ' +
    ages[g.rank] +
    '</b><button onclick="modal.close()">返回地图</button></header><p>每项研究惠及所有同类建筑。选择已建成的研究地点可直接研究。</p><div class="ages">' +
    ages
      .map((age, i) => {
        const entries = Object.entries(studies).filter(([, s]) => s[1] === i);
        return `<section class="ageColumn ${i === g.rank ? "current" : ""}"><em>0${i + 1} · ${i < g.rank ? "已晋升" : i === g.rank ? "当前" : "待开放"}</em><h3>${age}</h3>
    <small>${ageBuildings[i].map((k) => (count(k === branch ? 0 : k) ? "✓" : "") + names[k]).join(" · ")}</small>${i ? "<small>晋升费用 · " + costText(ageCost[i - 1]) + "</small>" : ""}
    ${entries
      .map(([id]) => {
        const [k, , title, desc, cost] = studySpec(id);
        const b =
          g.b.find(
            (t) => t[0] === k && !offline(t) && !t[4]?.study && !t[4]?.order,
          ) || g.b.find((t) => t[0] === k && !offline(t));
        return `<button ${b ? "" : "disabled"} onclick="${k ? "improvement" : "council"}(g.b[${g.b.indexOf(b)}])"><strong>${title}</strong> · ${names[k]}<small>${desc}</small><small>${b ? studyLock(b, id) || costText(cost) : "待建" + names[k]}</small></button>`;
      })
      .join("")}</section>`;
      })
      .join("") +
    "</div></article>";
  if (!m.open) m.showModal();
}
