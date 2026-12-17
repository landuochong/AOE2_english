// A sheltered resident still owns their old job and its resource claim.
// Keep the suspended object intact, including cargo, path and queued orders.
function fieldWorkers() {
  if (!g.refuge?.length) return g.workers;
  return g.workers.concat(g.refuge.map((v) => v.worker).filter(Boolean));
}
function insideTown(v) {
  return v.distance >= v.route.length && !v.returning;
}
function watchBonus(a) {
  if (!a?.ready) return 0;
  // Older saves and ranger games use the original abstract watch.
  if (!a.bell) return 3;
  return Math.min(3, (g.refuge || []).filter(insideTown).length);
}
function refugePanel(a) {
  if (!normalMode()) return "";
  const list = g.refuge || [];
  if (!list.length && !a) return "";
  const n = list.filter(insideTown).length;
  if (list.length && (!a?.bell || list[0].returning))
    return "<p>正在返回原岗位 · " + list.length + " 人</p>";
  if (!a || (a.ready && !a.bell)) return "";
  if (a.bell)
    return (
      "<p>已入城 " +
      n +
      " 人 · 途中 " +
      (list.length - n) +
      " 人 · 守备 +" +
      watchBonus(a) +
      '</p><button id="releaseWatch">解除警报，返回原岗位</button>'
    );
  return '<button class="gold" id="borderReady">敲响警钟 · 召集附近村民</button><small>目标附近的村民暂停工作，前往最近的城镇中心。每人入城后守备 +1，上限 +3。施工人员留在工地，战后自动复工。</small>';
}
function ringBell(a) {
  if (!a || a.ready || g.refuge?.length) return;
  syncPeople();
  const [, x, y] = raidBuilding(a);
  const towns = g.b.filter((b) => b[0] === 0 && !offline(b));
  const list = [];
  function call(id, u, v, job) {
    if (Math.hypot(u - x, v - y) > 420) return;
    let route, town;
    for (const b of towns) {
      const [dx, dy] = entrance(b);
      if (route && Math.hypot(dx - u, dy - v) >= route.length) continue;
      try {
        const path = landRoute(u, v, dx, dy, true);
        if (!route || path.length < route.length) {
          route = path;
          town = g.b.indexOf(b);
        }
      } catch (e) {
        if (!e.message.startsWith("Missing land route")) throw e;
      }
    }
    if (!route) return;
    list.push({ personId: id, x: u, y: v, route, town, distance: 0, ...job });
  }
  idlePeople.forEach((p, i) => {
    const spot = idleSpot(i);
    if (spot) call(p.id, ...spot, {});
  });
  for (const worker of g.workers)
    if (!buildingWorker(worker))
      call(worker.personId, worker.x, worker.y, { worker });
  for (const unit of villageCompanions())
    call(unit.personId, unit.x, unit.y, { unit });
  if (!list.length) return;
  const ids = new Set(list.map((v) => v.personId));
  g.workers = g.workers.filter((w) => !ids.has(w.personId));
  g.party = (g.party || []).filter((m) => !ids.has(m.personId));
  g.refuge = list;
  a.bell = a.ready = true;
  for (const id of ids) chosen.delete(id);
  ui();
  showChoice();
  save();
  return list.length;
}
function releaseWatch(a) {
  for (const v of g.refuge || []) v.returning = true;
  if (a?.bell) {
    delete a.ready;
    delete a.bell;
  }
}
function resumeResident(v) {
  const w = v.worker;
  if (w && (!w.recall || w.phase === "haul")) {
    g.workers.push(w);
  } else if (v.unit) (g.party ??= []).push(v.unit);
  else {
    const person = lifeById.get(v.personId);
    if (person) person.idleAt = [v.x, v.y];
  }
}
function tickRefuge(dt) {
  if (!g.refuge?.length || dt <= 0) return;
  let changed = false;
  const remaining = [];
  for (const v of g.refuge) {
    if (!g.rival?.raid?.bell || offline(g.b[v.town])) v.returning = true;
    v.distance = Math.min(
      v.route.length,
      v.distance + (v.returning ? -1 : 1) * dt * 80,
    );
    if (v.returning && v.distance <= 0) {
      resumeResident(v);
      changed = true;
      continue;
    }
    remaining.push(v);
  }
  if (changed) {
    g.refuge = remaining;
    ui();
    save();
  }
}
function refugePosition(v) {
  return routePoint(v.route, v.distance, v.returning ? -1 : 1);
}
function drawRefuge() {
  if (!g.refuge?.length) return;
  const totals = new Map();
  for (const v of g.refuge) {
    if (insideTown(v)) {
      totals.set(v.town, (totals.get(v.town) || 0) + 1);
      continue;
    }
    const { x, y, face } = refugePosition(v);
    const w = v.worker;
    const cargo = w?.phase === "haul" ? [8, 13, 52, "gold"][w.item] : false;
    markLife(v.personId, x, y);
    villager(
      x,
      y,
      face,
      v.returning ? v.route.length - v.distance : v.distance,
      "male",
      1.23,
      cargo,
    );
  }
  for (const [i, n] of totals) {
    const [x, y] = entrance(g.b[i]);
    tag(x, y + 15, "避险 " + n + " 人");
  }
}
