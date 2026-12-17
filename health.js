// The population counter includes the ranger. Only villagers and soldiers
// get records here. Jobs and army orders reference them by persistent ID.
const maxLife = {
  villager: 25,
  guard: 45,
  spear: 35,
  archer: 30,
  crossbow: 35,
  rider: 55,
  cavalry: 100,
};
let lifeById = new Map(),
  idlePeople = [],
  patrols = new Map();
const healthMarks = [];
function syncPeople() {
  const groups = new Map(),
    assigned = new Set();
  const key = (home, kind) => home + "-" + kind;
  const old = g.people || [];
  g.nextPerson ??= 1;
  for (const p of old) {
    const k = key(p.home, p.kind);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const next = [];
  function ensure(home, kind, n) {
    const k = key(home, kind),
      list = groups.get(k) || [];
    while (list.length < n)
      list.push({ id: g.nextPerson++, kind, home, hp: maxLife[kind] });
    list.length = n;
    next.push(...list);
  }
  ensure(-1, "villager", Math.max(0, g.r[3] - rangerSlots() - soldiers()));
  g.b.forEach((b, i) => {
    if (trainingSites.includes(b[0]))
      for (const kind of troopKinds) ensure(i, kind, troopCount(b, kind));
  });
  g.people = next;
  lifeById = new Map(next.map((p) => [p.id, p]));
  const links = [];
  for (const m of [
    ...(g.party || []),
    ...deployedMembers(),
    ...(g.garrison || []),
  ]) {
    if (maxLife[m.kind])
      links.push([m, m.kind, m.kind === "villager" ? -1 : m.home]);
  }
  for (const v of g.refuge || []) links.push([v, "villager", -1]);
  for (const w of g.workers || []) links.push([w, "villager", -1]);
  for (const site of worksites())
    if (site.delegated) {
      if (!site.borrowed) links.push([site, "villager", -1]);
      for (const h of site.helpers || [])
        if (!h.borrowed) links.push([h, "villager", -1]);
    }
  // Reserve all saved identities before assigning new jobs or migrating old saves.
  const missing = [];
  for (const [m, kind, home] of links) {
    const p = lifeById.get(m.personId);
    if (p && p.kind === kind && p.home === home && !assigned.has(p.id))
      assigned.add(p.id);
    else {
      delete m.personId;
      missing.push([m, kind, home]);
    }
  }
  idlePeople = [];
  patrols = new Map();
  for (const p of next) {
    if (assigned.has(p.id)) {
      delete p.idleAt;
      continue;
    }
    if (p.home === -1) idlePeople.push(p);
    else {
      if (!patrols.has(p.home)) patrols.set(p.home, []);
      patrols.get(p.home).push(p);
    }
  }
  for (const [m, kind, home] of missing) {
    const list = home === -1 ? idlePeople : patrols.get(home);
    const index = list?.findIndex((p) => p.kind === kind);
    if (index >= 0) {
      delete list[index].idleAt;
      m.personId = list.splice(index, 1)[0].id;
    }
  }
}
function showHitBar(lastHitAt) {
  return lastHitAt != null && g.time - lastHitAt < 3;
}
function changeLife(id, delta) {
  const p = lifeById.get(id);
  if (!p) return;
  if (delta < 0) p.lastHitAt = g.time;
  p.hp = Math.max(0, Math.min(maxLife[p.kind], p.hp + delta));
  if (p.hp) return p;
  if (p.home !== -1) {
    const state = g.b[p.home][4];
    if (p.kind === "guard") state.guards--;
    else state.troops[p.kind]--;
  }
  for (const list of [
    g.party,
    g.garrison,
    g.refuge,
    ...columns().map((s) => s.units),
    g.workers,
  ]) {
    const i = list?.findIndex((m) => m.personId === id);
    if (i >= 0) list.splice(i, 1);
  }
  g.people = g.people.filter((u) => u !== p);
  g.r[3]--;
  syncPeople();
  return p;
}
function raidInjury(size) {
  syncPeople();
  const [, x, y] = g.b[0];
  const local = (normalMode() ? idlePeople : idlePeople.slice(0, 20)).map(
    (p, i) => {
      const [a, b] = idleSpot(i) || [x, y];
      return { personId: p.id, x: a, y: b };
    },
  );
  local.push(
    ...g.workers.filter((w) => !buildingWorker(w)),
    ...villageCompanions(),
    ...(g.refuge || [])
      .filter((v) => !insideTown(v))
      .map((v) => ({ personId: v.personId, ...refugePosition(v) })),
  );
  const victim = local.find(
    (m) => m.personId && Math.hypot(m.x - x, m.y - y) < 165,
  );
  if (!victim) return "";
  const p = changeLife(victim.personId, -3 * size);
  if (!p.hp) ui();
  return (
    " · 村民 #" +
    p.id +
    (p.hp ? " 受伤，生命 " + p.hp + "/" + maxLife.villager : " 阵亡")
  );
}
function strikeMember(s, m, r) {
  const p = changeLife(m.personId, -3);
  m.hurt = 0.3;
  if (!p || p.hp) return;
  const loss = companionName(p.kind) + " #" + p.id + " 阵亡";
  if (!s) {
    ui();
    save();
    toast(loss);
    return;
  }
  s.losses = (s.losses || 0) + 1;
  if (!s.units.some((u) => troopKinds.includes(u.kind))) {
    r.encounters++;
    if (s.units.length) return returnSortie(loss + " · 车辆返营", s);
    removeColumn(s);
    r.last = "第 " + (s.id || 1) + " 队士兵全部阵亡 · 共 " + s.losses + " 人";
    r.quiet = borderRules.peace;
    ui();
    save();
    toast(r.last);
    return;
  }
  ui();
  save();
  toast(loss);
}
function markLife(id, x, y, offset = 62) {
  const p = lifeById.get(id);
  if (p) healthMarks.push({ p, x, y, offset });
}
function paintLife() {
  let hover;
  for (const { p, x, y, offset } of healthMarks) {
    const max = maxLife[p.kind],
      frac = p.hp / max;
    const top = y - offset;
    if (showHitBar(p.lastHitAt)) {
      rect(x - 15, top - 1, 30, 5, "#142422");
      rect(
        x - 14,
        top,
        28 * frac,
        3,
        frac > 0.6 ? "#83e99b" : frac > 0.3 ? "#ffd769" : "#fa7561",
      );
    }
    if (
      pointer &&
      Math.abs((pointer[0] - innerWidth / 2) / S + cx - x) < 16 &&
      Math.abs((pointer[1] - innerHeight / 2) / S + cy - y + offset / 2) <
        offset / 2 + 5
    )
      hover = { p, x, top };
  }
  if (hover) {
    const { p, x, top } = hover;
    tag(
      x,
      top - 11,
      companionName(p.kind) +
        " #" +
        p.id +
        " · " +
        p.hp +
        "/" +
        maxLife[p.kind],
    );
  }
}
function healthReport() {
  syncPeople();
  const wounded = g.people.filter((p) => p.hp < maxLife[p.kind]);
  return (
    "<details><summary>个人生命 · " +
    g.people.length +
    " 人，受伤 " +
    wounded.length +
    ' 人</summary><div style="max-height:155px;overflow:auto">' +
    [...wounded, ...g.people.filter((p) => p.hp === maxLife[p.kind])]
      .map(
        (p) =>
          "<div>" +
          companionName(p.kind) +
          " #" +
          p.id +
          "　" +
          p.hp +
          " / " +
          maxLife[p.kind] +
          "</div>",
      )
      .join("") +
    "</div></details>"
  );
}

// When everyone is employed, pause a worker in place in the job list.
// This preserves their cargo, assigned resource and recall order.
function buildingWorker(w) {
  if (!g.build) return false;
  const assigned = (m) => m.borrowed && m.personId === w.personId;
  const busy = (site) => assigned(site) || site.helpers?.some(assigned);
  return busy(g.build) || !!g.extraBuilds?.some(busy);
}
function assignBuilder() {
  const b = g.build;
  if (!b?.delegated || b.personId) return;
  syncPeople();
  if (!b.personId && g.workers.length) {
    const worker = g.workers.find((w) => w.phase !== "haul") || g.workers[0];
    if (worker.personId) {
      b.borrowed = true;
      b.personId = worker.personId;
    }
  }
}
