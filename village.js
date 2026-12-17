// Facing in the source sprites starts at east and advances counterclockwise.
function facing(dx, dy) {
  return ((Math.round((Math.atan2(-dy * 1.4, dx) * 4) / Math.PI) + 8) % 8) * 45;
}
function aboard(x, y) {
  if (!passage(x, y)) return false;
  sprite("boat", x, y + 19, 0.78);
  return true;
}
// The load and hands share the skeleton, so turning also turns the cargo.
const cargoActors = {
  8: "timber",
  52: "stonehaul",
  13: "meathaul",
  gold: "goldhaul",
};
const tripCargo = [8, 52, 13, 28];
const tripRoles = ["logger", "stonehand", "hunter", "farmer"];
const jobActions = ["forester", "quarry", "tracking"];
function villager(
  x,
  y,
  angle,
  distance = null,
  sex = "male",
  size = 1.28,
  cargo = false,
) {
  if (depthScene)
    return person(
      x,
      y,
      () => villager(x, y, angle, distance, sex, size, cargo),
      size <= 1.2 && sex !== "guard" && !passage(x, y),
    );
  if (aboard(x, y)) return;
  if (cargoActors[cargo]) {
    sex = cargoActors[cargo];
    cargo = false;
  }
  if (
    sex === "guard" &&
    !cargo &&
    patrolSprite(sex, x, y, angle, distance, size)
  )
    return;
  const walking = distance !== null;

  const phase = walking ? distance / (size * 29) : 0;
  shadow(x, y, 13 * size, 5 * size, 0.58);
  actorFrame(c, sex, x, y, angle, walking ? phase : null, size * 53);
  if (cargo) {
    const side = Math.cos((angle * Math.PI) / 180);
    const lift = Math.sin(phase * Math.PI * 4) * 1.1;
    c.drawImage(items[cargo], x - 10 - side * 6, y - 31 + lift, 19, 19);
  }
}
const items = {};
function townName(town) {
  const index = g.b.filter((b) => b[0] === 0).indexOf(town);
  return index ? "分城 " + index : "主城";
}
function townCenter(town) {
  const [, x, y, rank = 0] = town;
  const { height, bottom } = centerShape(g.n, rank);
  estate(branch, x, y, g.time, g.n, rank);
  const label = y + bottom - height - 20;
  if (normalMode() && town === g.b[0] && showHitBar(g.standard.homeHit)) {
    rect(x - 80, label - 24, 160, 8, "#251915");
    rect(x - 78, label - 22, (156 * capitalLife()) / capitalMax, 4, "#e78554");
  }
  c.save();
  c.fillStyle = "#182a27ed";
  c.strokeStyle = "#efc979";
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(x - 80, label - 14, 160, 28, 6);
  c.fill();
  c.stroke();
  c.fillStyle = N()[1];
  c.fillRect(x - 74, label - 8, 4, 16);
  c.textAlign = "center";
  c.fillStyle = "#ffe2a5";
  c.font = "bold 14px system-ui";
  c.fillText(
    townName(town) +
      " · " +
      (rank + 1) +
      "级 " +
      (g.standard ? ages[rank] : stages[rank]),
    x + 3,
    label + 5,
  );
  c.restore();
}
function townDoor(x, y) {
  let best = Infinity,
    door;
  for (const building of g.b) {
    const [k, u, v] = building;
    if (k !== 0 || offline(building)) continue;
    const d = Math.hypot(x - u, y - v - 60);
    if (d < best) {
      best = d;
      door = [u, v + 60];
    }
  }
  return door;
}
function townAt(x, y) {
  return g.b.find(([k, u, v, rank = 0]) => {
    if (k !== 0) return false;
    const { width, height, bottom } = centerShape(g.n, rank);
    const dx = Math.abs(x - u),
      dy = y - v,
      top = bottom - height;
    if (dy < top) return dx <= 80 && dy >= top - 34;
    return dx <= width / 2 && dy <= bottom - 0.35 * dx;
  });
}
// A short acceleration and braking interval keeps most of the journey at walking speed.
function stride(f) {
  const a = 0.12;
  if (f < a) return (f * f) / (2 * a * (1 - a));
  if (f > 1 - a) return 1 - stride(1 - f);
  return (f - a / 2) / (1 - a);
}
const bridgePaths = new Map();
function pathTo(x, y, origin = townDoor(x, y)) {
  if (coastalMap() || x > 925 || x < -300 || origin[0] !== 575) {
    const key = [...origin, x, y].join(",");
    if (!bridgePaths.has(key)) {
      if (bridgePaths.size > 256) bridgePaths.clear();
      bridgePaths.set(key, landRoute(...origin, x, y, true));
    }
    return bridgePaths.get(key);
  }
  const points = [origin];
  if (y < 355) points.push([x < 575 ? 463 : 687, 387]);
  points.push([x, y]);
  return makeRoute(points);
}
function makeRoute(points) {
  let length = 0;
  const legs = points.slice(1).map(([u, v], i) => {
    const [a, b] = points[i],
      dx = u - a,
      dy = v - b;
    const d = Math.max(0.001, Math.hypot(dx, dy));
    length += d;
    return { a, b, dx, dy, d };
  });
  return { legs, length };
}
function routePoint(route, distance, dir = 1) {
  let left = distance;
  for (const leg of route.legs) {
    const { a, b, dx, dy, d } = leg;
    if (left <= d + 0.0001) {
      return {
        x: a + (dx * left) / d,
        y: b + (dy * left) / d,
        face: facing(dx * dir, dy * dir),
      };
    }
    left -= d;
  }
}
function walkPath(route, f, sex, size, cargo, personId) {
  const back = f > 1;
  const distance = stride(back ? 2 - f : f) * route.length;
  const point = routePoint(route, distance, back ? -1 : 1);
  markLife(personId, point.x, point.y, 72);
  villager(
    point.x,
    point.y,
    point.face,
    back ? route.length - distance : distance,
    sex,
    size,
    cargo,
  );
}
// Saves without a delegation flag still have the ranger on site.
function heroBuilding() {
  return !!g.build && !g.build.delegated;
}
// Keep the first site in the legacy slot. Additional sites keep their own
// departure path and worker identity and can finish in any order.
function worksites() {
  return g.build ? [g.build, ...(g.extraBuilds || [])] : [];
}
function releaseSite(b) {
  releaseHelpers(b);
  if (normalMode() && !b.borrowed) {
    const builder = lifeById.get(b.personId);
    if (builder) {
      if (b.t < b.travel && b.departure) {
        const pos = routePoint(
          b.departure,
          stride(b.t / b.travel) * b.departure.length,
        );
        builder.idleAt = [pos.x, pos.y];
      } else {
        const fraction = siteProgress(b);
        const step = Math.max(0, Math.min(1, (fraction - 0.39) / 0.18));
        builder.idleAt = [b.x - 28 + 54 * stride(step), b.y + 23];
      }
    }
  }
  if (b === g.build) g.build = g.extraBuilds?.shift() || null;
  else g.extraBuilds.splice(g.extraBuilds.indexOf(b), 1);
  if (!g.extraBuilds?.length) delete g.extraBuilds;
}
function siteOverlap(x, y, k) {
  return worksites().some((site) =>
    overlapsPlot(x, y, k, [site.k === branch ? 0 : site.k, site.x, site.y]),
  );
}
function beginBuild(k, x, y, automatic = false) {
  if (g.build && !normalMode()) return;
  if (g.build && siteOverlap(x, y, k)) return toast("这里已有工地");
  if (g.standard) {
    if (buildingLock(k)) return toast(buildingLock(k));
    if (missingStock(standardCost(k))) return toast("建材不足");
  }
  const delegated = g.q >= 10;
  const builder = normalMode() ? pickBuilder() : null;
  if (normalMode() && !builder) return toast("需要一名可用村民才能施工");
  let departure = null,
    route;
  try {
    if (builder) departure = builderRoute(builder, x - 28, y + 23);
    if (!delegated && g.roamed)
      departure = makeRoute([[g.x, g.y], ...heroPath(x - 28, y + 23)]);
    route = departure || pathTo(x - 28, y + 23);
  } catch (error) {
    if (!error.message.startsWith("Missing land route")) throw error;
    const message = "无法到达工地，请选择其他位置";
    return automatic ? townStatus(message) : toast(message);
  }
  if (
    delegated &&
    !idleHands() &&
    !g.workers.length &&
    villageCompanions().length &&
    !builder
  ) {
    const warning = "请先将一名随行村民送回城镇施工";
    return automatic ? townStatus(warning) : toast(warning);
  }
  if (g.standard) payStandard(standardCost(k), "建造");
  else price[k].forEach((v, i) => changeStock("建造", i, -v));
  if (!delegated) {
    g.walk = null;
    g.roamed = false;
  }
  toast("");
  for (const id of Object.keys(g.nature.saplings)) {
    const [tx, ty] = treePosition(id);
    if (
      Math.abs(tx - x) + 1.65 * Math.abs(ty - y) <
      (k === branch ? 135 : k === 15 ? 84 : 64)
    ) {
      delete g.nature.saplings[id];
    }
  }
  const site = {
    k,
    x,
    y,
    delegated,
    automatic,
    work: constructionSeconds(k),
    departure,
    t: 0,
    travel: route.length / 55 + 0.45,
  };
  if (builder) {
    attachBuilder(site, builder);
    addHelpers(site, requestedBuilders);
    requestedBuilders = [];
  }
  if (!g.build) g.build = site;
  else (g.extraBuilds ??= []).push(site);
  assignBuilder();
  mode = 0;
  if (!delegated) gatherMenu = false;
  save();
  ui();
}
function cancelBuild(index = 0) {
  const b = worksites()[index];
  if (!b || paused) return;
  if (b.repair) return stopRepair(b, false);
  if (b.automatic) g.autoBuild = false;
  if (g.standard) payStandard(standardCost(b.k), "撤销建造", 1);
  else price[b.k].forEach((v, i) => changeStock("撤销建造", i, v));
  releaseSite(b);
  save();
  ui();
  toast(b.automatic ? "已退回材料，托管已关闭" : "已撤销施工，材料全部退回");
}
function locateWorksite(index = 0) {
  const site = worksites()[typeof index === "number" ? index : 0];
  if (!site) return;
  cx = site.x;
  cy = site.y;
  zoom(1);
}
function buildPanel() {
  if (normalMode()) {
    const jobs = worksites();
    $("worksite").innerHTML =
      `<em>◆ 施工中 · ${jobs.length} 处</em>` +
      jobs
        .map(
          (b, i) => `<div class="siteRow">
    <div><button onclick="locateWorksite(${i})" title="定位工地">⌖ ${i + 1} · ${b.repair ? "修复" + structureName(g.b[b.repairIndex ?? 0]) : names[b.k]}</button><button onclick="cancelBuild(${i})">${b.repair ? "停止修复" : "取消退料"}</button></div>
    ${b.helpers ? `<button class="recallHelpers" onclick="recallHelpers(${i})">撤回帮工 · ${b.helpers.length} 人</button>` : ""}
    <progress max="1"></progress><small></small></div>`,
        )
        .join("");
    updateSites(jobs);
    return;
  }
  const { delegated, automatic, k } = g.build;
  const locate = '<button onclick="locateWorksite()">定位工地</button>';
  const panel = delegated ? $("worksite") : $("quest");
  const cancel = automatic ? "取消并关闭托管" : "取消施工";
  panel.innerHTML = `<em>◆ ${delegated ? "村民施工" : "游侠营造"} · ${names[k]}</em>
    <h3 id="buildPhase"></h3><progress id="buildProgress" max="1"></progress>
    <small id="buildEta"></small>
    <div class="buildActions">${delegated ? locate : ""}<button class="${delegated ? "" : "gold"}" onclick="cancelBuild()">${cancel} · 退料</button></div>`;
  if (!delegated) $("tools").innerHTML = locate;
  else {
    // Only placement is occupied. Leave the ranger's task and orders available.
    $("tools").innerHTML = combatParty() ? locate : "";
    if (M()[0]) {
      const button = $("quest").querySelector("button.gold");
      button.textContent = k === M()[0] ? "查看施工进度" : "等待当前工地竣工";
      button.onclick = locateWorksite;
    }
  }
  updateSites(worksites());
}
function tickBuild(dt) {
  const jobs = worksites();
  for (const b of jobs) {
    b.t += dt;
    if (b.repair) tickRepair(b);
  }
  for (const b of jobs) if (b.t >= finishTime(b)) completeSite(b);
  if (g.build) updateSites(worksites());
}
function completeSite(b) {
  if (b.repair) return stopRepair(b, true);
  const built =
    b.k === branch ? [0, b.x, b.y, g.standard ? g.rank : 0] : [b.k, b.x, b.y];
  if (b.k === 27) built[0] = 4; // Legacy worksite
  if (b.k === 5 && knows("tower")) built[3] = knows("keep") ? 2 : 1;
  g.b.push(built);
  if (b.k === 26) g.standard.deadline = g.time + 180;
  releaseSite(b);
  settleWaiting();
  if (!b.delegated) {
    if (b.k === 3 || b.k === branch) {
      g.x = b.x;
      g.y = b.y + (b.k === branch ? 60 : 24);
      g.angle = 90;
      g.returning = null;
    } else {
      [g.x, g.y] = townDoor(b.x + 26, b.y + 23);
      g.returning = {
        x: b.x + 26,
        y: b.y + 23,
        start: g.time,
        travel: b.departure
          ? pathTo(b.x + 26, b.y + 23).length / 55 + 0.45
          : b.travel,
      };
    }
  }
  if (M()[0] === b.k) finish();
  else {
    save();
    ui();
    toast(names[b.k] + " 已竣工" + (workerCargo[b.k] ? "，点击建筑派工" : ""));
  }
}
function updateSites(jobs) {
  const rows = $("worksite").children;
  jobs.forEach((b, i) => {
    const p = siteProgress(b);
    const phases = b.repair
      ? ["修复", "修复", "修复"]
      : b.k === 2
        ? ["翻土", "整畦", "播种"]
        : ["打地基", "搭建框架", "铺设屋顶"];
    const phase =
      b.t < b.travel && !p
        ? "运送材料"
        : phases[Math.min(2, Math.floor(p * 3))] +
          " · " +
          Math.floor(p * 100) +
          "%";
    if (normalMode()) {
      const row = rows[i + 1];
      const label = row.lastElementChild;
      const text =
        (b.helpers
          ? Number(b.t >= b.travel) +
            b.helpers.filter((h) => b.t >= h.arrival).length +
            "/" +
            (b.helpers.length + 1) +
            " 人 · "
          : "") +
        phase +
        " · " +
        Math.max(0, Math.ceil(finishTime(b) - b.t)) +
        " 秒";
      if (label.textContent !== text) label.textContent = text;
      label.previousElementSibling.value = p;
      return;
    }
    $("buildPhase").textContent = phase;
    $("buildProgress").value = p;
    $("buildEta").textContent =
      "预计 " + Math.ceil(finishTime(b) - b.t) + " 秒后竣工";
  });
}
function drawBuild(site = g.build, number = 0) {
  const { x, y, k, t, travel } = site;
  const p = siteProgress(site);
  const farm = k === 2;
  const h = site.repair ? 0 : Math.round(buildingSize(k) * 0.67);
  if (!site.repair)
    at(x, y, 1, () => {
      shadow(0, 0, 76, 36, 0.7);
      poly("#8e6a41", -60, 0, 0, -27, 60, 0, 0, 27);
      for (let n = 0; n < 12; n++) {
        const a = n * 5;
        line(
          n % 2 ? "#745438" : "#a88454",
          3,
          -58 + a,
          -a * 0.45,
          a,
          26 - a * 0.45,
        );
      }
      if (p > 0.27) {
        c.save();
        const reveal = (p - 0.27) / 0.73;
        c.beginPath();
        c.rect(-115, 54 - reveal * (h + 54), 230, (h + 54) * reveal);
        c.clip();
        house(k, 0, 0, N()[1], g.time);
        c.restore();
      }
      const height =
        p > 0.89
          ? 0
          : farm
            ? 5
            : 6 + h * Math.min(1, Math.max(0, (p - 0.22) * 2.4));
      if (p < 0.9)
        for (let side of [-1, 1]) {
          const beam = (x1, y1, x2, y2, w = 4) => {
            line("#55371f", w + 1, x1, y1, x2, y2);
            line("#d2a66b", w * 0.6, x1 - 1, y1 - 1, x2 - 1, y2 - 1);
          };
          for (let j = 0; j < 3; j++)
            beam(
              side * j * 29,
              25 - 13 * j,
              side * j * 29,
              25 - 13 * j - height,
            );
          for (let lift = 0; lift < height; lift += 25)
            beam(0, 24 - lift, side * 58, -2 - lift);
          if (height > 25) beam(0, 22, side * 58, -height);
        }
      if (p < 0.85) for (let i = 0; i < 4; i++) beamLog(i);
    });
  function beamLog(i) {
    line("#6c4120", 5, 34, 20 - i * 4, 64, 7 - i * 4);
    line("#cc9a56", 2, 34, 19 - i * 4, 64, 6 - i * 4);
  }
  if (t < travel)
    walkPath(
      site.departure || pathTo(x - 28, y + 23),
      t / travel,
      "male",
      1.35,
      4,
      site.personId,
    );
  else {
    const beat = ((t - travel) * 1.25) % 1;

    const step = Math.min(1, Math.max(0, (p - 0.39) / 0.18));
    const u = x - 28 + 54 * stride(step);
    markLife(site.personId, u, y + 23, 72);
    const moving = step > 0 && step < 1;
    if (moving) villager(u, y + 23, 0, 54 * stride(step), "male", 1.32);
    else {
      person(u, y + 23, () => {
        shadow(u, y + 23, 16, 6);
        actorFrame(c, "worker", u, y + 23, 45, beat, 1.32 * 53);
      });
    }
    if (!moving && beat > 0.45)
      for (let n = 0; n < 5; n++)
        oval(
          u + 12 + n * 2,
          y + 7 - (beat - 0.45) * (24 + n * 5),
          2 + beat * 3,
          2 + beat * 2,
          "#ebce9355",
        );
  }
  drawHelpers(site);
  if (site.repair) return;
  const top = y - h - 33;
  rect(x - 54, top, 108, 9, "#241e17");
  rect(x - 52, top + 2, 104 * p, 5, "#ffcd74");
  c.fillStyle = "#1c2925";
  rect(x - 54, top - 23, 108, 23, "#1c2925");
  c.fillStyle = "#ffe0a0";
  c.textAlign = "center";
  c.font = "bold 13px system-ui";
  c.fillText(
    (number ? number + " · " : "") +
      names[k] +
      " · " +
      Math.floor(p * 100) +
      "%",
    x,
    top - 7,
    104,
  );
}
