// Keys identify individuals across saves. Deer keep their original resource indices.
const gameAnimals = {
  westHare: ["rabbit", 224, 468, 43, "西林"],
  northHare: ["rabbit", 661, 155, 43, "北坡"],
  southBoar: ["boar", 367, 697, 82, "南林"],
  eastWolf: ["wolf", 1160, 356, 79, "东桥"],
  eastBear: ["bear", 1300, 583, 110, "东岭"],
  westBird: ["bird", 333, 164, 56, "西林"],
  southBird: ["bird", 553, 669, 56, "南岸"],
  eastBird: ["bird", 1190, 549, 56, "东岸"],
};
const huntTypes = {
  rabbit: [8, 5, "受惊后快速逃跑"],
  deer: [24, 4, "成群活动"],
  boar: [50, 9, "会冲撞猎人"],
  bear: [80, 14, "危险高，猎人需要休整"],
  wolf: [15, 7, "追赶并拖慢过桥队伍"],
  bird: [5, 4, "受惊后起飞"],
};
// Keep roaming animals and their click/approach points clear of new rows of buildings.
const wildlifeHomes = new WeakMap();
function wildHome(id) {
  const range = g.nature?.ranges[id];
  const original = range ? [...gameAnimals[id]] : gameAnimals[id];
  if (range) [original[1], original[2]] = range;
  if (original[0] === "bird") return original;
  let cache = wildlifeHomes.get(g.b);
  if (cache?.count !== g.b.length) {
    cache = { count: g.b.length, homes: new Map() };
    wildlifeHomes.set(g.b, cache);
  }
  if (cache.homes.has(id)) return cache.homes.get(id);
  const [, x, y] = original;
  const clear = (u, v) =>
    !g.b.some(
      ([k, a, b]) =>
        Math.abs(u - a) < plotSizes[k][0] + 52 &&
        v > b - (k === 0 || k === 15 ? 150 : 95) &&
        v < b + 58,
    );
  let home = original;
  if (!clear(x, y)) {
    let best = Infinity;
    for (const [u, v] of trailGrid.values()) {
      const d = (u - x) ** 2 + 2 * (v - y) ** 2;
      if (
        d >= best ||
        seaLocked(u) ||
        !onLand(u - 21, v - 7) ||
        !onLand(u + 21, v + 7) ||
        !clear(u, v)
      )
        continue;
      best = d;
      home = [...original];
      home[1] = u;
      home[2] = v;
    }
  }
  cache.homes.set(id, home);
  return home;
}
function wildIds() {
  return Object.keys(gameAnimals).filter(
    (id) =>
      !g.hunted[id] &&
      !seaLocked(gameAnimals[id][1]) &&
      explored(wildHome(id)[1], wildHome(id)[2]),
  );
}
function preyAmount(kind) {
  return huntTypes[kind][0] + (count(12) ? 4 + service(12) * 2 : 0);
}
function huntDuration(kind) {
  const base = huntTypes[kind][1];
  return (
    base +
    (kind === "bear" ? 12 : kind === "boar" ? 6 : kind === "wolf" ? 4 : 0) /
      (count(18) ? 2 : 1)
  );
}
function huntInfo(j) {
  if (j?.i !== 2) return "";
  return (
    animals[j.prey || "deer"] +
    " · " +
    (j.wild ? gameAnimals[j.wild][4] : "河西")
  );
}
function dispatchHunt(id) {
  if (!gameAnimals[id] || g.hunted[id]) return;
  startGather(2, undefined, id);
}
function prepareHunt(j) {
  const [kind] = gameAnimals[j.wild];
  j.prey = kind;
  j.amount = preyAmount(kind);
  j.workTime = huntDuration(kind);
}
function wolfPace() {
  if (g.hunted.eastWolf || g.q === 8 || count(7)) return 1;
  const [, x, y] = wildHome("eastWolf");
  if (Math.hypot(g.x - x, g.y - y) > 105) return 1;
  if (!g.wolfWarning) {
    g.wolfWarning = true;
    toast("东桥有狼 · 队伍减速，兵营可护送");
  }
  return 0.58;
}
function wildPose(id, t) {
  const [kind, homeX, homeY, size] = wildHome(id);
  const bird = kind === "bird",
    rabbit = kind === "rabbit";
  const time = t + (homeX % 11);
  const phase = time % 12,
    back = phase >= 6;
  const step = Math.min(1, (phase % 6) / (rabbit ? 1.45 : 2.5));
  const offset = (back ? -1 : 1) * (stride(step) * 2 - 1);
  let x = homeX + (bird ? Math.sin(time * 0.72) * 61 : offset * 21),
    y = homeY + (bird ? Math.sin(time * 1.44) * 12 - 20 : offset * 7);
  let face = bird ? (Math.cos(time * 0.72) > 0 ? 0 : 180) : back ? 135 : 315;
  let walking = bird || step < 1;
  const j = g.job;
  if (j?.wild === id) {
    const e = j.t - j.outTime;
    const approach = stride(Math.max(0, Math.min(1, 1 + e / 1.6)));
    const p = Math.max(0, e) / huntTypes[kind][1];
    const flee = rabbit || bird;
    const lunge = Math.max(0, Math.sin(p * Math.PI * 4));
    x +=
      approach *
      (homeX - x + (flee ? Math.sin(p * Math.PI) * 45 : 19 - 22 * lunge));
    y +=
      approach *
      (homeY -
        y -
        (bird
          ? 45 * Math.sin(p * Math.PI)
          : flee
            ? 18 * Math.sin(p * Math.PI)
            : 0));
    if (e >= 0) {
      walking = true;
      face = flee ? (p < 0.5 ? 45 : 225) : 180;
    }
  } else if (kind === "wolf") {
    const u = j?.x ?? g.x,
      v = j?.y ?? g.y;
    if (
      (move || g.walk || j) &&
      u > 1030 &&
      Math.hypot(u - homeX, v - homeY) < 130 &&
      !count(7) &&
      g.q !== 8
    ) {
      const d = Math.hypot(u - x, v - y);
      face = facing(u - x, v - y);
      const chase =
        0.82 *
        stride(Math.min(1, (130 - Math.hypot(u - homeX, v - homeY)) / 54));
      x += (u - x) * chase;
      y += (v - y) * chase;
      walking = d > 8;
    }
  }
  return { kind, x, y, face, size, walking };
}
function drawHunter(j, e) {
  if (j.harvested) {
    villager(j.x, j.y, 315, null, "hunter", 1.4, 13);
    return;
  }
  const p = e / huntTypes[j.prey][1];
  const chase = j.prey === "rabbit" || j.prey === "bird";
  const offset = chase
    ? 36 * Math.sin(Math.PI * p)
    : -9 * Math.max(0, Math.sin(4 * Math.PI * p));
  const x = j.x + offset,
    y = j.y - offset * 0.36;
  const target = wildPose(j.wild, g.time);
  villager(
    x,
    y,
    facing(target.x - x, target.y - y),
    chase ? p * 83 : offset ? e * 29 : null,
    "hunter",
    1.4,
  );
}
function wildHit(x, y) {
  let hit,
    score = 1;
  for (const id of wildIds()) {
    const a = wildPose(id, g.time),
      r = Math.max(16 / S, a.size * 0.36);
    const d = ((x - a.x) / r) ** 2 + ((y - a.y + 0.25 * a.size) / r) ** 2;
    if (d <= score) {
      hit = id;
      score = d;
    }
  }
  return hit;
}
function wildlife(t) {
  const hover =
    pointer &&
    !combatParty() &&
    !mode &&
    !g.job &&
    !heroBuilding() &&
    !move &&
    !drag &&
    !siege
      ? wildHit(
          cx + (pointer[0] - innerWidth / 2) / S,
          cy + (pointer[1] - innerHeight / 2) / S,
        )
      : null;
  for (const id of wildIds()) {
    const { kind, x, y, face, size, walking } = wildPose(id, t);
    const chosen = g.job?.wild === id;
    if (chosen || id === hover) oval(x, y, size * 0.31, 6, "#f8cd68aa");
    animal(
      kind,
      x,
      y,
      face,
      size,
      t * (chosen || kind === "rabbit" ? 1.7 : 1),
      walking,
    );
    if (id === hover || chosen) {
      const label = animals[kind] + "  +" + preyAmount(kind);
      const top = y - size * 0.78 - 14;
      rect(x - 42, top - 12, 84, 24, "#142d27ef");
      c.fillStyle = "#ffe5a2";
      c.font = "bold 13px system-ui";
      c.textAlign = "center";
      c.fillText(label, x, top + 5);
    }
  }
}
function faunaIcon(kind) {
  const icon = document.createElement("canvas");
  icon.width = 94;
  icon.height = 80;
  const im = picture(faunaPath(kind));
  im.decode().then(() =>
    icon
      .getContext("2d")
      .drawImage(im, 0, 7 * 192, 192, 192, -8, -10, 110, 110),
  );
  return icon;
}
function showHunts() {
  const modal = $("modal");
  const rows = Object.keys(huntTypes)
    .map((kind) => {
      const ids =
        kind === "deer"
          ? available(2)
          : wildIds().filter((id) => gameAnimals[id][0] === kind);
      return (
        '<div class="species"><span data-kind="' +
        kind +
        '"></span><div><strong>' +
        animals[kind] +
        " × " +
        ids.length +
        "</strong>　粮食 +" +
        preyAmount(kind) +
        "<small>" +
        huntTypes[kind][2] +
        " · " +
        huntDuration(kind) +
        ' 秒</small></div><div class="choices">' +
        (ids.length
          ? kind === "deer"
            ? '<button onclick="modal.close();startGather(2)">河西</button>'
            : ids
                .map(
                  (id) =>
                    '<button data-hunt="' +
                    id +
                    '">' +
                    gameAnimals[id][4] +
                    "</button>",
                )
                .join("")
          : "无猎物") +
        "</div></div>"
      );
    })
    .join("");
  modal.innerHTML =
    "<b>河谷猎场</b><p>点击地区派出猎人。每趟带回一只。猎物至少间隔 8 个游戏日才可能重新出现，每次只回归一只。时间不含往返。医院可缩短遇袭后的休整时间。</p>" +
    rows +
    '<button onclick="modal.close()">返回河谷</button>';
  for (const el of modal.querySelectorAll("[data-kind]"))
    el.append(faunaIcon(el.dataset.kind));
  for (const el of modal.querySelectorAll("[data-hunt]"))
    el.onclick = () => {
      modal.close();
      dispatchHunt(el.dataset.hunt);
    };
  modal.showModal();
}
const livestock = {
  cow: [12, 120, 34],
  sheep: [8, 80, 22],
  pig: [7, 65, 18],
  hen: [3, 35, 8],
};
function ranchKey(x, y) {
  return x + "," + y;
}
function pastureStock(key) {
  return (g.pastures[key] ??= Object.fromEntries(
    Object.keys(livestock).map((kind) => [kind, { number: 2, due: null }]),
  ));
}
function tickPastures() {
  for (const [key, herd] of Object.entries(g.pastures)) {
    if (
      g.b.some(
        (b) =>
          b[0] === 19 && offline(b) && String(ranchKey(b[1], b[2])) === key,
      )
    )
      continue;
    for (const [kind, group] of Object.entries(herd)) {
      if (group.due == null || group.due > g.time) continue;
      group.number++;
      group.due = null;
      toast("牧场添丁 · " + animals[kind] + " +1");
      if (!move && !siege) save();
    }
  }
}
function openPasture(x, y) {
  const ranch = g.b.find(([k, u, v]) => k === 19 && u === x && v === y);
  if (!ranch) return;
  if (offline(ranch)) return ruinedPanel(ranch);
  const key = ranchKey(x, y),
    herd = pastureStock(key);
  const modal = $("modal");
  modal.innerHTML =
    "<b>牧场 · 粮食 " +
    g.r[1] +
    "</b><p>每种保留一对种畜，最多 6 只。投喂后繁殖一只，关闭面板后继续计时。多余的可出栏换取粮食。</p>" +
    repairPanel(ranch) +
    workerPanel(ranch) +
    Object.entries(herd)
      .map(([kind, { number, due }]) => {
        const [feed, wait, food] = livestock[kind];
        return (
          '<div class="species"><span data-kind="' +
          kind +
          '"></span><div><strong>' +
          animals[kind] +
          "　" +
          number +
          " / 6</strong><small>" +
          (due != null
            ? "繁殖中 · 还需 " + Math.ceil(due - g.time) + " 秒"
            : number >= 6
              ? "已满栏"
              : wait + " 秒后添一只") +
          '</small></div><div class="choices"><button data-feed="' +
          kind +
          '" ' +
          (due != null || number >= 6 || g.r[1] < feed ? "disabled" : "") +
          ">投喂 −" +
          feed +
          '</button><button data-sell="' +
          kind +
          '" ' +
          (number <= 2 ? "disabled" : "") +
          ">出栏 +" +
          food +
          "</button></div></div>"
        );
      })
      .join("") +
    '<button onclick="modal.close()">返回河谷</button>';
  for (const el of modal.querySelectorAll("[data-kind]"))
    el.append(faunaIcon(el.dataset.kind));
  bindWorkers(ranch, () => openPasture(x, y));
  addImprove(ranch);
  for (const el of modal.querySelectorAll("[data-feed],[data-sell]"))
    el.onclick = () => {
      const kind = el.dataset.feed || el.dataset.sell,
        [feed, wait, food] = livestock[kind],
        group = herd[kind];
      if (el.dataset.feed) {
        if (group.due != null || group.number >= 6 || g.r[1] < feed) return;
        group.due = g.time + wait;
        changeStock("投喂", 1, -feed);
      } else {
        if (group.number <= 2) return;
        group.number--;
        changeStock("出栏", 1, food);
      }
      stock();
      save();
      openPasture(x, y);
    };
  if (!modal.open) modal.showModal();
}
function drawPasture(x, y, t) {
  const herd = g.pastures[ranchKey(x, y)];
  Object.keys(livestock).forEach((kind, i) => {
    const size = [59, 48, 43, 30][i];
    const u = x - 46 + i * 31,
      v = y + 21 + (i % 2) * 10;
    wander(kind, u, v, size, t + i, 5);
    wander(kind, u + 7, v + 18, size * 0.81, t + i + 4, 6);
    if (herd?.[kind].number > 2)
      wander(kind, u - 7, v + 27, size * 0.56, t + i + 1, 5);
  });
}
