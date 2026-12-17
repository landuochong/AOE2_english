// Selection is transient. Orders live on the member, so changing selection
// never replaces another group's route or the ranger's current task.
const chosen = new Set();
let boxStart = null,
  choosingDestination = false;
function armDestination(action = "move") {
  choosingDestination = action === choosingDestination ? false : action;
  for (const [id, label] of Object.entries(marchLabels)) {
    const button = $(id + "Selected");
    button.textContent =
      choosingDestination === id
        ? "取消" + (id === "move" ? "移动" : label)
        : label;
    button.setAttribute("aria-pressed", String(choosingDestination === id));
  }
  if (choosingDestination)
    toast(marchLabels[action] + " · 点击地图或小地图选择终点");
}
function commandKey(p) {
  return (
    p.personId ??
    p.unit?.personId ??
    (p.unit?.home ?? g.b.indexOf(p.b)) + "-" + p.kind
  );
}
function clearChoice() {
  chosen.clear();
  if (choosingDestination) armDestination(choosingDestination);
  boxStart = null;
  $("unitOrders").hidden = true;
}
function showChoice() {
  const selectedTroops = normalMode()
    ? chosenMembers().filter((m) => troopKinds.includes(m.kind))
    : [];
  const troops = selectedTroops.length > 0;
  $("formation").hidden = selectedTroops.length < 2;
  if (troops) $("formation").value = g.standard.formation || "block";
  $("advanceSelected").hidden = $("patrolSelected").hidden = !troops;
  if (!troops && choosingDestination && choosingDestination !== "move")
    armDestination(choosingDestination);
  $("unitOrders").hidden = !chosen.size;
  const marches = troops ? new Set(chosenMembers().map((m) => m.march)) : null;
  const label = marches?.size === 1 && marchLabels[[...marches][0]];
  const scheduled = normalMode() ? scheduledVillagers() : [];
  const queued = scheduled.reduce((n, m) => n + m.jobs.length, 0);
  const cancel = $("cancelJobs");
  cancel.hidden = !queued;
  let nextLabel = "";
  if (queued) {
    const next = new Set(scheduled.map((m) => jobName(m.jobs[0])));
    if (next.size === 1) nextLabel = " · 下项 " + [...next][0];
    cancel.title =
      (scheduled.length === 1
        ? scheduled[0].jobs.map(jobName).join(" → ") + "\n"
        : "") + "清除后续安排，保留当前任务";
  }
  $("choiceCount").textContent =
    "选中 " +
    chosen.size +
    (label ? " · " + label : "") +
    (queued ? " · 待办 " + queued + nextLabel : "");
}
function pickPartyUnit(x, y, extend) {
  const p = partyTargetAt(x, y);
  if (!p) return false;
  const key = commandKey(p);
  if (!extend) chosen.clear();
  if (extend && chosen.has(key)) chosen.delete(key);
  else chosen.add(key);
  showChoice();
  return true;
}
function finishBox(e) {
  const [x, y] = boxStart;
  boxStart = null;
  if (e.type !== "pointerup") return;
  if (!e.shiftKey) chosen.clear();
  for (const p of partyTargets) {
    const u = innerWidth / 2 + (p.x - cx) * S,
      v = innerHeight / 2 + (p.y - 20 - cy) * S;
    if ((u - x) * (u - e.clientX) <= 0 && (v - y) * (v - e.clientY) <= 0)
      chosen.add(commandKey(p));
  }
  showChoice();
}
function paintChoice() {
  if (boxStart && pointer && ignoreTap) {
    const [x, y] = boxStart;
    $("selectBox").style.cssText =
      "left:" +
      Math.min(x, pointer[0]) +
      "px;top:" +
      Math.min(y, pointer[1]) +
      "px;width:" +
      Math.abs(x - pointer[0]) +
      "px;height:" +
      Math.abs(y - pointer[1]) +
      "px";
    $("selectBox").hidden = false;
  } else $("selectBox").hidden = true;
  if (!chosen.size) return;
  if (mode || siege || scoutingOrder) return clearChoice();
  c.save();
  c.strokeStyle = "#ffdf72";
  c.lineWidth = 2 / S;
  for (const p of partyTargets) {
    if (!chosen.has(commandKey(p))) continue;
    c.beginPath();
    c.ellipse(p.x, p.y, 24, 11, 0, 0, Math.PI * 2);
    c.stroke();
    const path = p.unit?.independent && p.unit.path;
    if (!path?.length) continue;
    c.beginPath();
    c.moveTo(p.x, p.y);
    for (const [x, y] of path) c.lineTo(x, y);
    c.setLineDash([5, 6]);
    c.stroke();
    c.setLineDash([]);
    const [x, y] = path.at(-1);
    c.beginPath();
    c.arc(x, y, 6, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
function chosenMembers() {
  // Include units outside the viewport when recalling a numbered group.
  const targets = new Map(partyTargets.map((p) => [commandKey(p), p]));
  if (normalMode())
    idlePeople.forEach((p, i) => {
      if (!chosen.has(p.id) || targets.has(p.id)) return;
      const [x, y] = idleSpot(i) || entrance(g.b[0]);
      targets.set(p.id, { kind: "villager", personId: p.id, x, y });
    });
  for (const w of g.workers || [])
    if (!buildingWorker(w) && w.personId)
      targets.set(w.personId, {
        kind: "villager",
        personId: w.personId,
        x: w.x,
        y: w.y,
        worker: w,
      });
  for (const m of g.party || [])
    targets.set(commandKey({ unit: m, kind: m.kind }), {
      unit: m,
      kind: m.kind,
    });
  const members = [];
  for (const id of chosen) {
    const p = targets.get(id);
    if (!p) continue;
    if (p.unit) {
      if (g.party?.includes(p.unit)) members.push(p.unit);
      continue;
    }
    const home = g.b.indexOf(p.b);
    if (p.kind === "villager") {
      if (!p.worker && !idlePeople.some((v) => v.id === id)) continue;
    } else if (
      !stationed(p.b, p.kind) ||
      (p.personId && !patrols.get(home)?.some((u) => u.id === id))
    )
      continue;
    members.push({
      kind: p.kind,
      personId: p.personId,
      home,
      x: p.x,
      y: p.y,
      angle: 315,
      steps: 0,
      ...(p.kind === "villager" ? { sex: "male" } : {}),
    });
  }
  return members;
}
function commandChoice(action, x, y, append = false, forCare = false) {
  if (normalMode() && action === "follow") return;
  const tactical = action === "patrol" || action === "advance";
  if (tactical && !normalMode()) return;
  const members = chosenMembers().filter((m) =>
    forCare ? woundedMember(m) : !tactical || troopKinds.includes(m.kind),
  );
  if (!members.length) {
    clearChoice();
    return toast("所选单位已调离");
  }
  const party = (g.party ??= []);
  const selectedIds = new Set(members.map((m) => m.personId).filter(Boolean));
  const workers = g.workers.filter((w) => selectedIds.has(w.personId));
  if (
    !normalMode() &&
    action !== "home" &&
    workers.some((w) => w.phase === "haul")
  )
    return toast("有村民正在运货，请等送达后再下令");
  if (action === "home") {
    for (const w of workers) recallWorker(w);
    g.party = party.filter((m) => !members.includes(m));
    clearChoice();
    partyChanged();
    return toast("所选单位已归营");
  }
  const pending = new Map();
  if (normalMode()) {
    for (const m of members) {
      const w = workers.find((w) => w.personId === m.personId);
      if (
        w?.phase === "haul" ||
        (append &&
          action === "move" &&
          (w ? w.phase !== "waiting" : m.jobs?.length))
      )
        pending.set(m, w || m);
    }
  }
  if (action === "move" || tactical) {
    if (seaLocked(x)) return toast("先造渡船前往外岛");
    if (!onLand(x, y)) return toast("请选择陆地");
    const useFormation = !forCare && formationEligible(members);
    const plan =
      useFormation &&
      formationPlan(members, x, y, append && action !== "patrol");
    if (useFormation && !plan) return toast("附近空地不足，请换一个阵形或地点");
    const cols = Math.ceil(Math.sqrt(members.length));
    const spacing = forCare ? Math.min(32, 100 / cols) : 36;
    const paths = [];
    try {
      for (const [i, m] of members.entries()) {
        const old =
          append && m.independent && action !== "patrol" ? m.path || [] : [];
        const [a, b] = old.at(-1) || [m.x, m.y];
        const u = x + ((i % cols) - (cols - 1) / 2) * spacing,
          v = y + Math.floor(i / cols) * (forCare ? spacing : 28);
        const dest = plan
          ? plan.points[i]
          : onLand(u, v) && !seaLocked(u)
            ? [u, v]
            : [x, y];
        if (pending.has(m)) paths.push(dest);
        else
          paths.push([
            ...old,
            ...(plan ? formationPath : heroPath)(...dest, { x: a, y: b }),
          ]);
      }
    } catch (err) {
      if (!err.message.startsWith("Missing land route")) throw err;
      return toast("所选单位无法到达该位置");
    }
    members.forEach((m, i) => {
      if (pending.has(m))
        return queueJob(pending.get(m), { move: paths[i] }, append);
      delete m.jobs;
      beginMarch(m, action, paths[i]);
    });
    if (plan) paceFormation(members, plan.face);
  } else {
    for (const m of members) {
      if (pending.has(m)) {
        queueJob(pending.get(m), { move: [] }, false);
        continue;
      }
      delete m.jobs;
      clearMarch(m);
      m.path = [];
      m.walking = false;
      m.independent = action === "stop";
      delete m.retry;
    }
  }
  for (const m of members) {
    delete m.watch;
    delete m.responding;
    delete m.localTarget;
    delete m.detour;
    m.hurt = m.flash = 0;
  }
  if (choosingDestination) armDestination(choosingDestination);
  const deferred = new Set(pending.values());
  for (const w of workers) if (!deferred.has(w)) recallWorker(w);
  for (const m of members)
    if (!pending.has(m) && !party.includes(m)) party.push(m);
  if (action === "follow") clearChoice();
  else {
    if (tactical) {
      chosen.clear();
      for (const m of members) chosen.add(m.personId);
    }
    showChoice();
  }
  partyChanged();
  if (forCare)
    return toast(
      members.length +
        " 名伤员前往修道院" +
        (pending.size ? "，运货村民先送货" : ""),
    );
  if (pending.size)
    return toast(pending.size + " 名村民将在当前任务后执行指令");
  if (tactical)
    return toast(members.length + " 名士兵 · " + marchLabels[action]);
  toast(
    action === "follow"
      ? "已跟随游侠"
      : action === "stop"
        ? "原地待命"
        : append
          ? "已追加路线"
          : "已下达移动命令",
  );
}
function sendChoice(target) {
  const units = chosenMembers().filter((m) => m.kind !== "villager");
  if (!units.some((m) => troopKinds.includes(m.kind)))
    return toast("请选中至少一名士兵");
  const reason = sortieLock(units);
  if (reason) return toast(reason);
  launchSortie(target.id, units);
  if (g.sortie) clearChoice();
}
window.addEventListener("keydown", (e) => {
  if (
    !g ||
    mode ||
    siege ||
    e.repeat ||
    $("modal").open ||
    $("start").open ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  if (!/^[1-9]$/.test(e.key)) return;
  if (e.shiftKey) return;
  const ids = g.groups?.[e.key];
  if (!ids) return;
  clearChoice();
  if (normalMode()) {
    $("groupNumber").value = e.key;
    g.standard.formation = g.standard.groupShapes?.[e.key] || "block";
  }
  ids.forEach((id) => chosen.add(id));
  const members = chosenMembers();
  chosen.clear();
  for (const m of members) chosen.add(commandKey({ unit: m, kind: m.kind }));
  showChoice();
  if (!members.length) {
    const present = columns().filter((s) =>
      s.units.some((m) => ids.includes(commandKey({ unit: m, kind: m.kind }))),
    );
    if (present.length !== 1)
      return toast(
        present.length
          ? "成员分属多支出征队，请从边境面板选择"
          : "该编队暂无可用单位",
      );
    selectColumn(present[0]);
    locateSortie();
    return toast("已定位出征队 " + g.sortie.id);
  }
  focusMap(members[0].x, members[0].y);
});
function saveGroup() {
  const key = $("groupNumber").value;
  (g.groups ??= {})[key] = [...chosen];
  if (normalMode())
    (g.standard.groupShapes ??= {})[key] = g.standard.formation || "block";
  save();
  toast("已保存编队 " + key + " · 按数字 " + key + " 选中");
}
