// A direct order belongs to a villager. The town is only the fallback depot,
// never a moving player avatar. Workers share the existing haul and save cycle.
function resourceAt(x, y) {
  if (!explored(x, y) || seaLocked(x)) return;
  const field = visibleGold().find(
    (f) => Math.abs(f.x - x) < 54 && y > f.y - 78 && y < f.y + 17,
  );
  if (field)
    return {
      kind: 4,
      x: field.x,
      y: field.y,
      field: g.standard.fields.indexOf(field),
    };
  const wild = wildHit(x, y);
  if (wild) return { kind: 2, x, y, wild };
  const tree = treeAt(x, y);
  if (tree != null) return { kind: 0, x, y, node: tree };
  const kind = sites.findIndex(
    (s, i) =>
      Math.abs(x - s.x) < (i === 3 ? 96 : 56) && y > s.y - 107 && y < s.y + 24,
  );
  if (kind >= 0) return { kind, x: sites[kind].x, y: sites[kind].y };
  const b = buildingAt(x, y);
  if (b && !offline(b) && workerCargo[b[0]]) return { site: g.b.indexOf(b) };
}
function scheduledVillagers() {
  return [...g.workers, ...(g.party || [])].filter(
    (m) => chosen.has(m.personId) && m.jobs?.length,
  );
}
function cancelSelectedJobs() {
  for (const m of scheduledVillagers()) delete m.jobs;
  showChoice();
  save();
  toast("已清除后续安排，继续当前任务");
}
function jobName(job) {
  if (job.move) return job.move.length ? "移动" : "停止";
  if (job.site != null) return names[g.b[job.site][0]];
  return job.kind === 4 ? "采金" : sites[job.kind].name;
}
// A queued resource means one complete trip. Only the last job repeats.
// Keep cargo and active routes intact until the current leg is finished.
function queueJob(unit, order, append) {
  if (!append) delete unit.jobs;
  (unit.jobs ??= []).push({ ...order });
  delete unit.recall;
  delete unit.nextSite;
  delete unit.nextGold;
  delete unit.auto;
}
function continueJobs(unit) {
  const jobs = unit.jobs;
  delete unit.jobs;
  const worker = g.workers.includes(unit);
  if (worker) unit.phase = "waiting";
  while (jobs.length) {
    const job = jobs.shift();
    if (job.move) {
      const m = worker
        ? {
            kind: "villager",
            personId: unit.personId,
            x: unit.x,
            y: unit.y,
            angle: unit.face,
            steps: 0,
            sex: "male",
            independent: true,
          }
        : unit;
      try {
        m.path = job.move.length ? heroPath(...job.move, m) : [];
      } catch (e) {
        if (!e.message.startsWith("Missing land route")) throw e;
        continue;
      }
      if (!m.path.length && jobs.length) continue;
      if (worker) {
        g.workers.splice(g.workers.indexOf(unit), 1);
        (g.party ??= []).push(m);
      }
      if (jobs.length) m.jobs = jobs;
      return;
    }
    if (dispatchResource(job, [unit])) {
      if (jobs.length) g.workers.at(-1).jobs = jobs;
      return;
    }
  }
  if (worker) recallWorker(unit);
  toast("后续任务已失效，村民待命");
}
function assignResource(order, append = false) {
  if (order.site != null && fallow(g.b[order.site]))
    return toast("请点击农田补种后再派工");
  const selected = chosenMembers().filter((m) => m.kind === "villager");
  if (!selected.length) return toast("请先选择村民");
  const now = [];
  for (const m of selected) {
    const w = g.workers.find((w) => w.personId === m.personId);
    if (
      w?.phase === "haul" ||
      (append && (w ? w.phase !== "waiting" : m.path?.length))
    )
      queueJob(w || m, order, append);
    else now.push(m);
  }
  const queued = selected.length - now.length;
  const assigned = dispatchResource(order, now);
  showChoice();
  ui();
  save();
  toast(
    queued
      ? (assigned ? assigned + " 人出发，" : "") + queued + " 人已安排后续采集"
      : assigned
        ? assigned + " 名村民已出发"
        : "暂时无法派工，请检查运货状态或资源余量",
  );
}
function dispatchResource(order, selected) {
  if (order.site != null && (!g.b[order.site] || offline(g.b[order.site])))
    return 0;
  let assigned = 0;
  for (const m of selected) {
    const old = g.workers.find((w) => w.personId === m.personId);
    if (old?.phase === "haul" || buildingWorker(old || {})) continue;
    if (
      order.wild &&
      fieldWorkers().some((w) => w.wild === order.wild && w !== old)
    )
      continue;
    const w = {
      personId: m.personId,
      x: m.x,
      y: m.y,
      site: order.site ?? 0,
      face: 315,
    };
    if (order.site == null) w.direct = { ...order };
    if (old) g.workers.splice(g.workers.indexOf(old), 1);
    g.workers.push(w);
    try {
      seekWork(w);
    } catch (e) {
      if (!e.message.startsWith("Missing land route")) throw e;
      w.phase = "waiting";
    }
    if (w.phase === "waiting") {
      g.workers.pop();
      if (old) g.workers.push(old);
      continue;
    }
    if (g.party)
      g.party = g.party.filter((unit) => unit.personId !== w.personId);
    assigned++;
  }
  return assigned;
}
function directWork(w) {
  const d = w.direct,
    i = d.kind;
  w.i = i < 3 ? i : null;
  w.gold = i === 4;
  w.node = null;
  w.harvested = false;
  w.t = 0;
  w.phase = "waiting";
  let point;
  if (w.gold) {
    const f = g.standard.fields[d.field];
    if (f?.left) goldTarget(w, [4, f.x, f.y]);
    return;
  }
  if (d.wild) {
    if (g.hunted[d.wild]) return;
    w.wild = d.wild;
    const [, x, y] = wildHome(w.wild);
    point = trailTile(x, y);
  } else if (i < 3) {
    const free = available(i, true);
    w.node = free.includes(d.node)
      ? d.node
      : i === 0
        ? nearestTree(free, d.x, d.y)
        : free[0];
    if (w.node == null) return;
    if (i === 0) {
      const [x, y] = treePosition(w.node);
      if (Math.hypot(x - d.x, y - d.y) > 350) {
        w.node = null;
        return;
      }
      point = [x - 15, y + 8];
    } else if (i === 1) {
      const [u, v] = rockSlots[w.node];
      point = [d.x + u - 17, d.y + v + 12];
    } else point = trailTile(d.x + (w.node - 1) * 27, d.y + 12);
  } else point = trailTile(d.x, d.y);
  w.route = landRoute(w.x, w.y, ...point, true);
  w.phase = "out";
}
function directHaul(w) {
  const i = w.direct.kind;
  if (w.wild) {
    g.hunted[w.wild] = true;
    g.nature.huntedAt[w.wild] = g.time;
    w.harvested = true;
  } else if (i < 3) harvest(w);
  const item = w.gold ? 3 : sites[i].item;
  const amount = w.gold
    ? extractGold(g.standard.fields[w.field], knows("shaft") ? 15 : 10)
    : w.wild
      ? preyAmount(gameAnimals[w.wild][0])
      : sites[i].amount;
  const { dest, route } = delivery(w.x, w.y, item, i === 3);
  Object.assign(w, { dest, route, t: 0, item, amount, phase: "haul" });
}
function chooseIdle() {
  syncPeople();
  const idle = [
    ...idlePeople,
    ...villageCompanions()
      .filter((m) => !m.path?.length && !m.responding)
      .map((m) => ({ id: m.personId, x: m.x, y: m.y })),
  ];
  if (!idle.length) return toast("暂无空闲村民");
  const current =
    chosen.size === 1 ? idle.findIndex((p) => chosen.has(p.id)) : -1;
  const index = (current + 1) % idle.length;
  const p = idle[index];
  clearChoice();
  chosen.add(p.id);
  showChoice();
  focusMap(...(p.x != null ? [p.x, p.y] : idleSpot(index) || entrance(g.b[0])));
}
function normalTools() {
  if (mode || g.founding) return;
  $("tools").insertAdjacentHTML(
    "afterbegin",
    '<button id="idleSelect" onclick="chooseIdle()">' +
      icon(0) +
      "空闲村民<small>选中并定位</small></button>",
  );
}
let requestedBuilders = [];
function availableBuilders() {
  syncPeople();
  const idle = idlePeople.map((p, i) => {
    const [x, y] = idleSpot(i) || entrance(g.b[0]);
    return { personId: p.id, x, y };
  });
  return [
    ...idle,
    ...villageCompanions(),
    ...g.workers.filter((w) => !buildingWorker(w) && w.phase !== "haul"),
    ...g.workers.filter((w) => !buildingWorker(w) && w.phase === "haul"),
  ];
}
function pickBuilder() {
  const candidates = availableBuilders();
  return requestedBuilders.length
    ? candidates.find((m) => requestedBuilders.includes(m.personId))
    : candidates[0];
}
