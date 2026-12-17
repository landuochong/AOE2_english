// Keep damaged structures in their original slots. Workers, soldiers, and
// pending orders refer to those slots even while the building is offline.
function offline(b) {
  return b?.[4]?.disabledAt != null;
}
function damageOf(b) {
  if (!b) return 0;
  return b === g.b[0] ? g.standard?.homeDamage || 0 : b[4]?.damage || 0;
}
function buildingLimit(b) {
  switch (b[0]) {
    case 0:
      return capitalMax;
    case 1:
      return 550 + 200 * g.rank;
    case 2:
      return 360;
    case 7:
    case 8:
    case 9:
      return 1200 + 300 * g.rank;
    case 13:
    case 14:
    case 5:
      return 1400;
    case 15:
    case 26:
      return 3200;
    case 25:
      return 650;
    default:
      return 900;
  }
}
function structureName(b) {
  return b[0] === 0 ? townName(b) : buildingTitle(b);
}
function buildingStatus(b) {
  const max = buildingLimit(b);
  return structureName(b) + "耐久 " + (max - damageOf(b)) + " / " + max;
}
function raidBuilding(a) {
  return g.b[a?.building || 0] || g.b[0];
}
function chooseRaidBuilding(r) {
  if (!normalMode() || (r.patrolCount || 0) % 2 !== 1) return 0;
  // Attack the most exposed accessible site on alternate visits.
  const sites = g.b
    .map((b, i) => ({ b, i, d: Math.hypot(b[1] - r.x, b[2] - r.y) }))
    .filter(({ b, i }) => i && !offline(b) && !seaLocked(b[1]))
    .sort((a, b) => a.d - b.d);
  for (const { b, i } of sites) {
    try {
      landRoute(r.x, r.y + 45, ...raidGate(b), true);
      return i;
    } catch (e) {
      if (!e.message.startsWith("Missing land route")) throw e;
    }
  }
  return 0;
}
function raidGate(b) {
  if (b[0] === 0) return [b[1], b[2] + 62];
  return entrance(b);
}
function disableSite(b) {
  const state = b[4];
  state.disabledAt = g.time;
  villageSpots.delete(g);
  delete state.shot;
  if (b[0] === 26 && !g.standard.won && g.standard.deadline != null) {
    state.celebration = Math.max(0, g.standard.deadline - g.time);
    delete g.standard.deadline;
  }
  for (const w of [...fieldWorkers()]) {
    if (g.b[w.nextSite] === b) {
      delete w.nextSite;
      delete w.nextGold;
    }
    if (w.phase === "haul" && w.dest) {
      const [x, y] = entrance(b);
      if (w.dest.x === x && w.dest.y === y) {
        const { dest, route } = delivery(
          w.x,
          w.y,
          w.item,
          w.direct?.kind === 3 || g.b[w.site][0] === 20,
        );
        Object.assign(w, { dest, route, t: 0 });
      }
    }
    if (g.b[w.site] === b) {
      if (g.workers.includes(w)) recallWorker(w);
      else {
        delete w.jobs;
        w.recall = true;
      }
    }
  }
  if (b[0] === 15) {
    const id = g.b.indexOf(b);
    for (const m of g.garrison || [])
      if (m.castle === id) {
        delete m.castle;
        m.independent = true;
        m.path = [];
        (g.party ??= []).push(m);
      }
    g.garrison = (g.garrison || []).filter((m) => m.castle != null);
  }
}
function restoreSite(b) {
  const state = b[4],
    delay = g.time - state.disabledAt;
  for (const task of [state.study, state.order]) {
    if (!task) continue;
    task.due += delay;
    if (task.start != null) task.start += delay;
  }
  if (state.celebration != null) {
    g.standard.deadline = g.time + state.celebration;
    delete state.celebration;
  }
  if (b[0] === 19)
    for (const group of Object.values(g.pastures[ranchKey(b[1], b[2])] || {}))
      if (group.due != null) group.due += delay;
  delete state.disabledAt;
  villageSpots.delete(g);
  settleWaiting();
}
function damagedAt(x, y) {
  const b = buildingAt(x, y);
  return damageOf(b) ? b : null;
}
function repairHint(x, y) {
  const b = damagedAt(x, y);
  return repairSite(b)
    ? "右键协助修复"
    : "右键修复" + structureName(b) + " · " + costText(repairCost(damageOf(b)));
}
function ruinedPanel(b) {
  const dialog = $("modal");
  dialog.innerHTML = `<article><h3>${structureName(b)} · 已停用</h3>${repairPanel(b)}
  <p>完全修复后重新启用。${b[4]?.order || b[4]?.study ? "队列已暂停，修复后接着计时。" : ""}</p>
  <button onclick="modal.close()">返回地图</button></article>`;
  if (!dialog.open) dialog.showModal();
}
function drawBuildingDamage() {
  if (!normalMode()) return;
  for (const b of g.b) {
    if (b === g.b[0] || !damageOf(b)) continue;
    const [, x, y] = b;
    if (offline(b)) tag(x, y - 49, structureName(b) + " · 停用", "#792f21");
    if (showHitBar(b[4].hitAt)) {
      const top =
        y -
        (offline(b) ? 72 : b[0] === 0 ? 148 : buildingSize(b[0]) * 0.75 + 22);
      rect(x - 47, top, 94, 7, "#251915");
      rect(
        x - 45,
        top + 2,
        90 * (1 - damageOf(b) / buildingLimit(b)),
        3,
        "#ed995d",
      );
    }
  }
}
function damageReport() {
  if (!normalMode()) return "";
  const damaged = g.b.filter((b) => damageOf(b));
  if (!damaged.length) return "";
  return `<details id="damageReport" ${g.rival.raid ? "" : "open"}><summary>受损建筑 · ${damaged.length} 处</summary>
  ${damaged
    .map((b) => {
      const id = g.b.indexOf(b),
        cost = repairCost(damageOf(b));
      return `<div class="damageLine"><div><b>${buildingStatus(b)}</b><small>${offline(b) ? "停用" : "可用"} · ${repairSite(b) ? "修复中" : costText(cost)}</small></div>
    <button data-locate="${id}" onclick="focusMap(...g.b[${id}].slice(1,3))">定位</button>
    <button data-repair="${id}" ${repairSite(b) || missingStock(cost) ? "disabled" : ""} onclick="modal.close();startRepair([],g.b[${id}])">修复</button></div>`;
    })
    .join("")}</details>`;
}
