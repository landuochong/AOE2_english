// Hover and orders share the same hit regions, including the taller roofs.
function buildingAt(x, y) {
  const town = townAt(x, y);
  if (town) return town;
  let hit,
    nearest = Infinity;
  for (const b of g.b) {
    const [k, u, v] = b;
    if (!k) continue;
    const dx = Math.abs(x - u),
      dy = y - v;
    const d = Math.hypot(dx, dy + 30);
    const inside = isTurret(b)
      ? dx < (g.n === 0 ? 58 : 44) && dy > -towerTop(b) && dy < 18
      : k === 19
        ? dx < 60 && dy >= -66 && dy < 52
        : d < 49 ||
          (dx < 40 &&
            dy < 0 &&
            dy >
              -(k === 15 ? 150 : [5, ...trainingSites].includes(k) ? 125 : 90));
    if (inside && d < nearest) {
      nearest = d;
      hit = b;
    }
  }
  return hit;
}
function castleOccupants(b) {
  const id = g.b.indexOf(b);
  return (g.garrison || []).filter((m) => m.castle === id);
}
function castlePanel(b) {
  const units = castleOccupants(b);
  const marching = units.filter((m) => m.path?.length).length;
  const namesHere = troopKinds
    .map((k) => [k, units.filter((m) => m.kind === k).length])
    .filter(([, n]) => n)
    .map(([k, n]) => products[k].name + " × " + n);
  return (
    '<div class="castleOrders"><b>驻军 ' +
    (units.length - marching) +
    (marching ? " · 赶来 " + marching : "") +
    "</b>" +
    (namesHere.length ? "<small>" + namesHere.join("　") + "</small>" : "") +
    (hasPartyTroops()
      ? '<button id="stationParty">随行士兵驻军 · 车辆留队</button>'
      : "") +
    (units.length ? '<button id="recallParty">召回驻军加入队伍</button>' : "") +
    (g.cargo ? '<button id="storeHere">随身物资送到此处</button>' : "") +
    "</div>"
  );
}
function stationParty(b) {
  if (
    !hasPartyTroops() ||
    b[0] !== 15 ||
    !g.b.includes(b) ||
    siege ||
    move ||
    g.build ||
    g.job ||
    paused
  )
    return;
  const soldiers = g.party.filter((m) => troopKinds.includes(m.kind));
  let paths;
  try {
    paths = soldiers.map((m) => heroPath(...entrance(b), m));
  } catch {
    return toast("有士兵无法抵达这座城堡");
  }
  const castle = g.b.indexOf(b);
  g.garrison ??= [];
  soldiers.forEach((m, i) => g.garrison.push({ ...m, castle, path: paths[i] }));
  g.party = g.party.filter((m) => !troopKinds.includes(m.kind));
  partyChanged();
  toast(soldiers.length + " 名士兵前往城堡驻守");
}
function recallParty(b) {
  const units = castleOccupants(b);
  if (!units.length) return;
  g.garrison = g.garrison.filter((m) => !units.includes(m));
  for (const m of units) {
    delete m.castle;
    delete m.path;
    (g.party ??= []).push(m);
  }
  partyChanged();
  toast("驻军已加入队伍");
}
function tickGarrison(dt) {
  for (const m of g.garrison || []) {
    if (!m.path?.length) continue;
    advanceMember(m, ...m.path[0], dt * 118);
  }
}
function drawGarrison() {
  for (const m of g.garrison || []) {
    if (!m.path?.length || aboard(m.x, m.y)) continue;
    patrolSprite(m.kind, m.x, m.y, m.angle, m.steps);
  }
}
function canStore(b) {
  return !!(
    b &&
    g.cargo &&
    accepts(b[0], sites[g.cargo.i].item, g.cargo.i === 3)
  );
}
function buildingOrder(b) {
  if (!b || move || siege || g.job || g.build || paused || mode) return;
  if (b[0] === 15 && hasPartyTroops()) return "驻军";
  if (canStore(b)) return "入库";
}
function contextOrder(x, y) {
  if (siege) return battleOrder(x, y);
  if (!mode && g.q === 8 && Math.hypot(x - M()[4], y - M()[5] + 22) < 65)
    return click(x, y);
  const b = buildingAt(x, y);
  switch (buildingOrder(b)) {
    case "驻军":
      return stationParty(b);
    case "入库":
      return deliverCargo(b);
    default:
      return walkTo(x, y);
  }
}
function enemyAt(x, y) {
  return ridersAt(g.roadPatrol, g.time).find(
    (p) => Math.hypot(x - p.x, y - p.y + 25) < 30,
  );
}
function atRoadPost(x, y) {
  return Math.hypot(x - missions[8][4], y - missions[8][5] + 30) < 65;
}
function setRoadOrder(follow, target) {
  if (follow) g.roadFollow = true;
  else delete g.roadFollow;
  if (g.roadPatrol) {
    if (target == null) delete g.roadPatrol.focus;
    else g.roadPatrol.focus = target;
  }
  for (const m of g.party || [])
    if (troopKinds.includes(m.kind)) {
      delete m.path;
      delete m.retry;
    }
}
function toggleRoadOrder() {
  if (!siege || !hasPartyTroops()) return;
  setRoadOrder(!g.roadFollow);
  ui();
  save();
}
function battleOrder(x, y) {
  if (paused || g.q !== 8 || !siege) return;
  const enemy = enemyAt(x, y);
  if (enemy) {
    if (!hasPartyTroops()) {
      if (combatParty()) return toast("攻城车辆专注据点，需随行士兵迎战");
      siege = 0;
      delete g.roadFollow;
      delete g.roadPatrol;
      g.roamed = true;
      g.walk = heroPath(...townDoor(g.x, g.y));
      ui();
      save();
      toast("已撤离，可重新挑战商路");
      return;
    }
    setRoadOrder(false, enemy.id);
  } else if (atRoadPost(x, y)) {
    setRoadOrder(false);
  } else {
    return walkTo(x, y);
  }
  ui();
  save();
}
function focusedEnemy() {
  const p = g.roadPatrol;
  if (!siege || g.roadFollow || p?.focus == null) return;
  const riders = ridersAt(p, g.time);
  if (!p.hp[p.focus]) setRoadOrder(false, riders[0]?.id);
  return riders.find((m) => m.id === p.focus);
}
function engage(m, target) {
  const ranged = m.kind === "archer" || m.kind === "crossbow";
  if (Math.hypot(m.x - target.x, m.y - target.y) > (ranged ? 110 : 34))
    return false;
  m.angle = facing(target.x - m.x, target.y - m.y);
  m.walking = false;
  if ((m.nextStrike || 0) <= g.time && g.roadPatrol.hp[target.id] > 0) {
    m.nextStrike = g.time + 0.72;
    g.roadPatrol.hp[target.id]--;
    g.roadPatrol.flash = { x: target.x, y: target.y - 24, t: g.time };
    if (!g.roadPatrol.hp[target.id]) focusedEnemy();
  }
  return true;
}
function orderHint() {
  const el = $("orderHint");
  if (
    !pointer ||
    drag ||
    mode ||
    g.founding ||
    scoutingOrder ||
    $("modal").open ||
    $("start").open
  ) {
    el.hidden = true;
    return;
  }
  const [px, py] = pointer,
    x = cx + (px - innerWidth / 2) / S,
    y = cy + (py - innerHeight / 2) / S;
  let label;
  if (siege) {
    if (enemyAt(x, y))
      label = hasPartyTroops()
        ? "敌方骑兵 · 点击迎战"
        : combatParty()
          ? "敌方骑兵 · 需要士兵"
          : "敌方骑兵 · 点击撤离";
    else if (atRoadPost(x, y)) label = "敌方据点 · 集中攻城";
    else if (combatParty() && onLand(x, y))
      label = g.roadFollow ? "移动主角 · 士兵跟随" : "移动主角 · 部队继续进攻";
  } else if (g.q === 8 && Math.hypot(x - M()[4], y - M()[5] + 22) < 65)
    label = "敌方据点 · 夺回商路";
  else if (explored(x, y) && !partyTargetAt(x, y)) {
    const b = buildingAt(x, y);
    if (b) {
      const order = buildingOrder(b);
      label =
        (b[0] === 0 ? townName(b) : buildingTitle(b)) +
        " · " +
        tier(b) +
        " 级" +
        (order ? "　右键" + order : "");
    }
  }
  if (!label) {
    el.hidden = true;
    return;
  }
  if (el.textContent !== label) el.textContent = label;
  el.style.left = Math.max(5, Math.min(innerWidth - 225, px + 14)) + "px";
  el.style.top = Math.max(5, py - 43) + "px";
  el.hidden = false;
}
