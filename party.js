// Buildings are append-only. Keep ownership there for population and production,
// and save only the detached units and their positions with the current game.
const partyTargets = [];
function stationed(b, kind) {
  const total = troopKinds.includes(kind)
    ? troopCount(b, kind)
    : Number(!!b[4]?.[kind]);
  if (!total) return 0;
  return (
    total -
    [...(g.party || []), ...(g.garrison || [])].filter(
      (m) => m.kind === kind && g.b[m.home] === b,
    ).length
  );
}
function hasPartyTroops() {
  return g.party?.some((m) => troopKinds.includes(m.kind));
}
// Only deployed units matter. Soldiers stationed in town don't block gathering.
function combatParty() {
  return !!g.party?.some(
    ({ kind }) =>
      troopKinds.includes(kind) || kind === "cart" || kind === "catapult",
  );
}
function villageCompanions() {
  return (g.party || []).filter((m) => m.kind === "villager");
}
function companionCapacity() {
  return Math.max(0, g.r[3] - soldiers() - 1 - (g.workers?.length ?? 0));
}
function companionName(kind) {
  return kind === "villager" ? "村民" : products[kind].name;
}
function recruitCompanion() {
  const helpers = villageCompanions();
  if (helpers.length >= companionCapacity()) return;
  const [x, y] = townDoor(g.x, g.y);
  (g.party ??= []).push({
    kind: "villager",
    sex: helpers.length % 2 ? "male" : "female",
    x,
    y,
    steps: 0,
    angle: 315,
  });
}
function assisting(m, j) {
  return (
    m.kind === "villager" && j?.working && Math.hypot(m.x - j.x, m.y - j.y) < 86
  );
}
function updatePartyButton() {
  const count = g.party?.length || 0;
  $("party").hidden = !(
    count ||
    companionCapacity() ||
    soldiers() ||
    machines("cart") ||
    machines("catapult")
  );
  $("party").textContent = count ? "队伍 " + count : "组队";
}
function joinParty(b, kind) {
  if (!b || !stationed(b, kind)) return;
  const spot = partyTargets.find((p) => p.b === b && p.kind === kind);
  (g.party ??= []).push({
    home: g.b.indexOf(b),
    kind,
    x: spot?.x ?? b[1],
    y: spot?.y ?? b[2] + 36,
    angle: 315,
    steps: 0,
  });
}
function partyChanged() {
  if (combatParty()) gatherMenu = false;
  if (combatParty() && g.job && g.job.workTime !== 0) cancelGather(true);
  else {
    ui();
    save();
  }
  if ($("partyList") && $("modal").open) partyMenu();
}
function partyTargetAt(x, y) {
  let best,
    score = 1;
  for (const p of partyTargets) {
    const [w, h] =
      p.kind === "catapult"
        ? [61, 33]
        : p.kind === "cart"
          ? [42, 24]
          : ["rider", "cavalry"].includes(p.kind)
            ? [34, 30]
            : [16, 25];
    const d = Math.hypot((x - p.x) / w, (y - p.y + h * 0.8) / h);
    if (d < score) {
      score = d;
      best = p;
    }
  }
  return best;
}
function pickPartyUnit(x, y) {
  const best = partyTargetAt(x, y);
  if (!best) return false;
  const { unit, b, kind } = best;
  if (unit) g.party = g.party.filter((m) => m !== unit);
  else joinParty(b, kind);
  partyChanged();
  toast(companionName(kind) + (unit ? "已归营" : "已加入队伍"));
  return true;
}
function partyMenu() {
  const dialog = $("modal"),
    totals = {
      villager: companionCapacity(),
      ...roster(),
      catapult: machines("catapult"),
      cart: machines("cart"),
    };
  for (const m of g.garrison || []) totals[m.kind]--;
  const keys = Object.keys(totals).filter((k) => totals[k]);
  const stationedCount = g.garrison?.length || 0;
  dialog.innerHTML =
    '<article id="partyList"><em>主角随行 · ' +
    (g.party?.length || 0) +
    "</em><h3>组建队伍</h3><p>纯村民队到场后加快采集。士兵或车辆随行时，点击资源只移动。点绿圈队员可单独归营。</p>" +
    (stationedCount
      ? "<small>驻军及前往城堡途中 " +
        stationedCount +
        " 人，点击对应城堡可召回。</small>"
      : "") +
    keys
      .map((k) => {
        const n = (g.party || []).filter((m) => m.kind === k).length;
        return (
          '<div class="member"><span>' +
          companionName(k) +
          "　" +
          n +
          " / " +
          totals[k] +
          '</span><button data-leave="' +
          k +
          '" ' +
          (!n ? "disabled" : "") +
          '>归营</button><button data-join="' +
          k +
          '" ' +
          (n >= totals[k] ? "disabled" : "") +
          ">加入</button></div>"
        );
      })
      .join("") +
    '<footer><button id="dismissParty">全部归营</button><button class="gold" id="partyDone">返回地图</button></footer></article>';
  $("partyList").onclick = (e) => {
    const { join, leave } = e.target.dataset;
    if (join === "villager") recruitCompanion();
    else if (join)
      joinParty(
        g.b.find((b) => b[0] === products[join].building && stationed(b, join)),
        join,
      );
    else if (leave)
      g.party.splice(
        g.party.findLastIndex((m) => m.kind === leave),
        1,
      );
    else if (e.target.id === "dismissParty") g.party = [];
    else if (e.target.id === "partyDone") return dialog.close();
    else return;
    partyChanged();
  };
  if (!dialog.open) dialog.showModal();
}
function partyLeader() {
  if (g.job) return g.job;
  if (g.build) {
    const b = g.build;
    const path = b.departure || pathTo(b.x - 28, b.y + 23);
    return routePoint(path, stride(Math.min(1, b.t / b.travel)) * path.length);
  }
  if (g.returning) {
    const r = g.returning,
      path = pathTo(r.x, r.y);
    return routePoint(
      path,
      stride(1 - (g.time - r.start) / r.travel) * path.length,
    );
  }
  return g;
}
function tickParty(dt) {
  if (!g.party?.length) return;
  const hero = partyLeader();
  if (!hero || hero.x == null) return;
  const post = siege && { x: missions[8][4], y: missions[8][5] };
  const enemy = focusedEnemy();
  let troops = 0,
    vehicles = 0;
  for (const m of g.party) {
    const vehicle = m.kind === "cart" || m.kind === "catapult";
    const leader =
      post && (vehicle || (!g.roadFollow && troopKinds.includes(m.kind)))
        ? post
        : hero;
    const index = vehicle ? vehicles++ : troops++;
    const side = index % 2 ? 1 : -1;
    const row = Math.floor(index / 2);
    let x = leader.x + side * (vehicle ? 101 : 43 + Math.floor(row / 4) * 69);
    let y = leader.y + (vehicle ? 56 + row * 67 : 16 + (row % 4) * 35);
    if (leader === post && !vehicle && side < 0 && machines("cart")) {
      x = leader.x + 12;
      y = leader.y + 46 + row * 35;
    }
    // Collapse the formation on narrow bridges and at the shoreline.
    if (!onLand(x, y) || !onLand((x + leader.x) / 2, (y + leader.y) / 2)) {
      x = leader.x;
      y = leader.y;
    }
    if (enemy && troopKinds.includes(m.kind) && g.roadPatrol.hp[enemy.id]) {
      if (engage(m, enemy)) continue;
      x = enemy.x;
      y = enemy.y;
    }
    m.walking = false;
    if (!m.path?.length) {
      const d = Math.hypot(x - m.x, y - m.y);
      if (d < 4 || !onLand(x, y)) continue;
      if (d > 125 || !onLand((x + m.x) / 2, (y + m.y) / 2)) {
        if (m.retry > g.time) continue;
        try {
          m.path = heroPath(x, y, m);
        } catch {
          m.retry = g.time + 1;
          continue;
        }
      }
    }
    const [u, v] = m.path?.[0] || [x, y];
    advanceMember(m, u, v, dt * (vehicle ? 92 : 118));
  }
}
function advanceMember(m, u, v, speedStep) {
  const dx = u - m.x,
    dy = v - m.y,
    d = Math.hypot(dx, dy);
  const step = Math.min(speedStep, d);
  if (d) {
    m.angle = facing(dx, dy);
    m.x += (dx * step) / d;
    m.y += (dy * step) / d;
    m.steps += step;
    m.walking = true;
  }
  if (step === d) m.path?.shift();
}
function drawParty() {
  for (const unit of g.party || []) {
    const { kind, x, y, angle } = unit;
    if (siege && (kind === "catapult" || kind === "cart")) continue;
    partyTargets.push({ unit, kind, x, y });
    c.save();
    c.strokeStyle = "#93ffb0";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(
      x,
      y,
      kind === "catapult" ? 53 : kind === "cart" ? 41 : 21,
      troopKinds.includes(kind) ? 8 : 14,
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
    c.restore();
    if (aboard(x, y)) continue;
    if (kind === "villager") {
      if (assisting(unit, g.job) && !unit.walking && g.job.i < 2) {
        shadow(x, y, 13, 5, 0.58);
        actorFrame(
          c,
          g.job.i === 0 ? "forester" : "worker",
          x,
          y,
          facing(g.job.x - x, g.job.y - y),
          ((g.time * 4.3) / Math.PI + 0.4) % 1,
          62,
        );
      } else
        villager(x, y, angle, unit.walking ? unit.steps : null, unit.sex, 1.14);
    } else if (kind === "cart") drawRam(x, y, angle, unit.steps);
    else if (kind === "catapult")
      at(x, y, 1, () => {
        if (Math.cos((angle * Math.PI) / 180) > 0.1) c.scale(-1, 1);
        siegeCart(0, 0, 0.88);
      });
    else patrolSprite(kind, x, y, angle, unit.walking ? unit.steps : null);
  }
}
