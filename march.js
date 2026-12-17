// Tactical orders live on individual soldiers and survive selection changes.
const marchLabels = {
  move: "点地移动",
  advance: "沿途迎战",
  patrol: "往返巡逻",
};
function clearMarch(m) {
  delete m.formation;
  delete m.march;
  delete m.patrolEnds;
  delete m.resumeAt;
}
function beginMarch(m, action, path) {
  clearMarch(m);
  m.independent = true;
  m.path = path;
  if (action === "move") return;
  m.march = action;
  if (action === "patrol") m.patrolEnds = [[m.x, m.y], path.at(-1)];
}
function turnPatrol(m) {
  if (!m.patrolEnds) {
    clearMarch(m);
    if (chosen.has(m.personId)) showChoice();
    return;
  }
  const [next, last] = m.patrolEnds;
  if (Math.hypot(next[0] - last[0], next[1] - last[1]) < 1) {
    clearMarch(m);
    return;
  }
  try {
    m.path = (m.formation ? formationPath : heroPath)(...next, m);
    if (m.formation) m.formation.face = (m.formation.face + 180) % 360;
    m.patrolEnds = [last, next];
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    clearMarch(m);
    toast("巡逻路线不通，士兵原地待命");
  }
}
function resumeMarch(m) {
  delete m.responding;
  delete m.localTarget;
  delete m.detour;
  m.flash = m.hurt = 0;
  m.walking = false;
  if (!m.resumeAt) return;
  const point = m.resumeAt;
  delete m.resumeAt;
  if (!m.march || Math.hypot(m.x - point[0], m.y - point[1]) < 2) return;
  try {
    if (m.formation) m.formation.speed = 118;
    m.path = [...heroPath(...point, m), ...m.path];
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    m.path = [];
    clearMarch(m);
    toast("无法返回原路线，士兵原地待命");
  }
}
// Resolve a roadside encounter once per patrol. No distant towers, town
// watch or stationed units can contribute until the attackers reach town.
function roadEncounter(r, a, dt) {
  if (
    !normalMode() ||
    a.intercepted ||
    a.elapsed >= a.duration ||
    (a.battle && !a.battle.field)
  )
    return false;
  if (!a.battle?.field) {
    const pos = borderPosition(r);
    if (
      !inSight(pos.x, pos.y) ||
      !g.party?.some(
        (m) =>
          m.march &&
          troopKinds.includes(m.kind) &&
          Math.hypot(m.x - pos.x, m.y - pos.y) < 135,
      )
    )
      return false;
    beginDefense(r, a, pos);
  }
  while (dt > 1e-8 && a.battle.time < 18) {
    const step = Math.min(0.1, dt);
    if (battleStep(r, a, step)) {
      r.encounters++;
      borderPeace(r, "途中拦截成功，敌方巡队已被击退");
      return true;
    }
    dt -= step;
    if (!g.party.some((m) => m.responding && m.march)) break;
  }
  if (a.battle.time >= 18 || !g.party.some((m) => m.responding && m.march)) {
    endDefense(r);
    delete a.battle;
    a.intercepted = true;
    save();
    toast("敌方巡队继续前进");
  }
  return true;
}
