// The rival uses its own game-time clock. Loading an older run grants the same
// grace period as a new settlement, regardless of the age of that save.
const borderRules = {
  growth: 180,
  advance: 600,
  grace: 300,
  warning: 90,
  peace: 600,
};
function initRival() {
  if (g.rival) return migrateSiteDamage(g.rival);
  if (g.founding) return;
  const [, homeX, homeY] = g.b[0];
  // Prefer a dry, open valley beyond the quest sites. Don't displace existing
  // settlements, resource IDs or trade partners when upgrading an old save.
  const candidates = [];
  const landmarks = [...peaks, ...ruins];
  for (const [x, y] of trailGrid.values()) {
    const d = Math.hypot(x - homeX, y - homeY);
    if (
      d < 700 ||
      y < 0 ||
      y > 875 ||
      x < world.left + 160 ||
      x > world.right - 160 ||
      coastalReserve(x, y, 330) ||
      g.b.some(([, a, b]) => Math.hypot(x - a, y - b) < 350) ||
      worksites().some((b) => Math.hypot(x - b.x, y - b.y) < 300) ||
      neighbors.some((p) => Math.hypot(x - p.x, y - p.y) < 290) ||
      landmarks.some(([a, b]) => Math.hypot(x - a, y - b) < 180) ||
      ferries.some(
        ([a, b, u, v]) =>
          Math.min(Math.hypot(x - a, y - b), Math.hypot(x - u, y - v)) < 165,
      ) ||
      ![-90, 0, 90].every((dx) =>
        [-45, 0, 45].every((dy) => onLand(x + dx, y + dy)),
      )
    )
      continue;
    candidates.push({
      x,
      y,
      score: Math.abs(d - 1250) + Math.abs(y - 410) * 0.35,
    });
  }
  candidates.sort((a, b) => a.score - b.score);
  // Score the entire patrol lane as well as the future building footprints.
  const trees = forestOrder.filter((k) => isReady(0, k)).map(treePosition);
  let best,
    score = Infinity;
  for (const p of candidates) {
    if (p.score >= score) break;
    let cost = p.score;
    for (const [x, y] of trees) {
      const dx = Math.abs(x - p.x),
        dy = y - p.y;
      if (dx > 165 || dy < -70 || dy > 180) continue;
      cost += dx + 1.65 * Math.abs(dy) < 135 ? 1000 : dy > 0 ? 70 : 15;
      if (cost >= score) break;
    }
    if (cost < score) {
      best = p;
      score = cost;
    }
  }
  if (!best) return;
  g.rival = {
    x: best.x,
    y: best.y,
    n: (g.n + 1) % 3,
    rank: 0,
    balanceVersion: 2,
    troops: 0,
    age: 0,
    training: 0,
    development: 0,
    quiet: borderRules.grace,
    encounters: 0,
  };
}
function rivalNear(x, y, r = 175) {
  return g.rival && Math.hypot(g.rival.x - x, g.rival.y - y) < r;
}
function borderDefense(local = false) {
  const away = (g.party || []).filter((m) =>
    troopKinds.includes(m.kind),
  ).length;
  const guards = local
    ? (g.garrison || []).filter((m) => !m.path?.length).length
    : Math.max(
        0,
        soldiers() -
          away -
          deployedMembers().filter((m) => troopKinds.includes(m.kind)).length,
      );
  return (
    guards +
    (guards && knows("shields") ? 1 : 0) +
    Math.min(
      2,
      count(5) +
        count(15) +
        Math.floor(count(25) / 3) +
        (g.standard ? Math.floor((count(13) + count(14)) / 2) : 0),
    )
  );
}
function borderPosition(r) {
  const a = r.raid;
  if (!a?.route) return { x: r.x, y: r.y + 50, face: 180 };
  const f = Math.min(1, a.elapsed / a.duration);
  return routePoint(a.route, f * a.route.length);
}
function borderPeace(r, message) {
  const fought = r.raid?.battle;
  endDefense(r);
  releaseWatch(r.raid);
  delete r.raid;
  if (fought && normalMode()) r.patrolCount = (r.patrolCount || 0) + 1;
  if (fought) ui();
  r.quiet = borderRules.peace;
  r.last = message;
  toast(message);
  updateBorder();
  save();
}
function tickRival(dt) {
  const r = g.rival;
  if (!r || g.opening || dt <= 0 || g.standard?.defeat) return;
  tickRefuge(dt);
  if (!r.subdued) developRival(r, dt);
  if (g.sortie) return tickSortie(dt);
  if (r.subdued) return;
  if (normalMode() && g.standard.won) return;
  tickRaid(r, dt);
}
function developRival(r, dt) {
  r.age += dt;
  if (g.standard) tickRivalGold(r, dt);
  // Don't bank unused development while capped. Each new step takes its full time.
  const rankCap = r.ruined?.town
    ? r.rank
    : Math.min(g.standard ? 3 : stages.length - 1, g.rank + 1);
  if (r.rank < rankCap) r.development += dt;
  const goldNeeded = g.standard ? [0, 80, 180][r.rank] : 0;
  if (
    r.rank < rankCap &&
    r.development >= borderRules.advance &&
    (!g.standard || r.gold >= goldNeeded)
  ) {
    if (g.standard) r.gold -= goldNeeded;
    r.rank++;
    r.development = 0;
  }
  const cap = Math.min(8, 1 + soldiers(), 2 + r.rank);
  if (!r.raid?.battle) r.troops = Math.min(r.troops, cap);
  if (r.troops < cap && !r.ruined?.camp) r.training += dt;
  if (r.troops < cap && !r.ruined?.camp && r.training >= borderRules.growth) {
    r.troops++;
    r.training = 0;
  }
}
function tickRaid(r, dt) {
  // The escort, field survey, dialogue and campaign battle own the stage.
  if (
    g.q < 10 ||
    [10, 11, 17].includes(g.q) ||
    move ||
    siege ||
    g.meeting ||
    seaLocked(r.x)
  )
    return;
  if (!r.raid) {
    tickContact(r, dt);
    if (r.contact) return;
    r.quiet = Math.max(0, r.quiet - dt);
    if (r.quiet || !r.troops || r.age < 600) return;
    r.raid = { size: Math.min(3, r.troops), warning: borderRules.warning };
    r.raid.building = chooseRaidBuilding(r);
    toast("赤松国正在集结 · 目标" + structureName(raidBuilding(r.raid)));
    save();
    return;
  }
  const a = r.raid;
  a.size = Math.min(a.size, r.troops);
  if (!a.route) {
    a.warning = Math.max(0, a.warning - dt);
    if (a.warning) return;
    try {
      a.route = landRoute(r.x, r.y + 45, ...raidGate(raidBuilding(a)), true);
    } catch (e) {
      if (!e.message.startsWith("Missing land route")) throw e;
      return borderPeace(r, "道路不通，赤松国已撤回巡队");
    }
    a.duration = Math.max(45, a.route.length / 17);
    a.elapsed = 0;
    save();
    return;
  }
  if (roadEncounter(r, a, dt)) return;
  a.elapsed += dt;
  if (a.elapsed < a.duration) return;
  defendTown(r, a, Math.min(dt, a.elapsed - a.duration));
}
function raidLoss(r, a) {
  // A raid can take only a small part of surplus food, never a quest reserve.
  const floor = Math.max(
    50,
    M()[0] ? price[M()[0]][1] : 0,
    g.q === 19 ? upgradeCost(g.b[0])[1] : 0,
  );
  const loss = Math.min(5, Math.floor(Math.max(0, g.r[1] - floor) * 0.1));
  if (loss) {
    changeStock("边境损失", 1, -loss);
    stock();
  }
  borderPeace(
    r,
    (loss
      ? "赤松国巡队带走 " + loss + " 粮食，已撤离"
      : "粮仓储备未受损，赤松国巡队已撤离") + raidInjury(a.size),
  );
}
function borderState(r) {
  if (g.standard?.defeat) return "主城失守";
  if (g.sortie)
    return (
      (g.otherSorties?.length ? "第 " + g.sortie.id + " 队 · " : "") +
      sortieState(g.sortie)
    );
  if (r.subdued) return "征服胜利";
  if (normalMode() && g.standard.won) return "奇观胜利";
  if (g.q < 10 || g.opening) return "第一章休战";
  if ([10, 11, 17].includes(g.q) || move || siege || g.meeting)
    return "剧情保护";
  if (seaLocked(r.x)) return "隔海观望";
  if (r.raid) {
    const a = r.raid;
    if (a.battle?.field) return "途中拦截 · 敌 " + a.size + " 人";
    if (a.battle)
      return structureName(raidBuilding(a)) + "交战 · 敌 " + a.size + " 人";
    return (
      (a.building ? structureName(raidBuilding(a)) + " · " : "") +
      (a.route ? "抵达" : "出发") +
      "前 " +
      Math.ceil(a.route ? a.duration - a.elapsed : a.warning) +
      " 秒"
    );
  }
  const sec = Math.max(600 - r.age, r.quiet);
  return sec > 0 ? "敌方休整 " + Math.ceil(sec / 60) + " 分钟" : "巡逻中";
}
function updateBorder() {
  const el = $("borderButton"),
    r = g.rival;
  const sheltered = r?.raid?.bell
    ? " · 入城 " + g.refuge.filter(insideTown).length + "/" + g.refuge.length
    : "";
  const label = r
    ? ((g.standard || g.q >= 10) && !r.subdued && !r.raid && !g.sortie
        ? "边境 / 进攻 · "
        : "边境 · ") +
      borderState(r) +
      sheltered
    : "";
  if (el.textContent !== label) el.textContent = label;
  el.classList.toggle("alert", !!r?.raid);
}
function borderReport() {
  const r = g.rival;
  if (!r) return;
  const dialog = $("modal"),
    a = r.raid,
    seen = explored(r.x, r.y);
  const position = borderPosition(r);
  const hiddenPatrol = a?.route && !inSight(position.x, position.y);
  dialog.innerHTML = `<article id="borderReport"><em>边境情报　·　${borderState(r)}</em>
  <h3>赤松国　<span>${r.subdued ? "已归降" : "敌对"}</span></h3>
  ${g.english ? `<p lang="en">${a ? "A patrol is approaching. Call the watch or ask for a truce." : "Scouts are watching the border."}</p>` : ""}
  <p>${rivalReport(r)}<br>我方 · 主城 ${g.rank + 1} 级，士兵 ${soldiers()} 人</p>
  <p>${a?.battle ? "迎战 " + g.party.filter((m) => m.responding).length + " 人 · 剩余 " + Math.ceil(18 - a.battle.time) + " 秒" : "守备 " + (borderDefense() + watchBonus(a))}　·　${a ? (a.bell ? "警钟已响" : a.ready ? "村民已协防" : "敌方来袭 " + a.size + " 人") : "边境暂无来袭"}</p>
  ${normalMode() ? refugePanel(a) : a && !a.ready ? '<button class="gold" id="borderReady">召集村民协防 · 本次守备 +3</button>' : ""}
  ${a ? '<button id="borderTruce">请求休战 · 10 分钟</button>' : ""}
  ${normalMode() ? `<p>${capitalStatus()} · 主城失守即战败。外围建筑停用后可原址修复。选中村民后右键受损建筑即可修复。</p>` : ""}
  ${a?.building ? `<button id="raidGoal">定位目标 · ${buildingStatus(raidBuilding(a))}</button>` : ""}
  ${damageReport()}
  ${columnTabs()}${sortieOptions(r)}
  <small>每名留守士兵提供 1 点守备，${g.standard ? "锻造可为留守部队增加 1 点。每座哨塔、城堡、每三段木栅栏或每两段城墙与城门各加 1 点，建筑合计最多 2 点。" : "哨塔和城堡合计最多提供 2 点。"}目标附近士兵会自动迎战。主城遭袭时，18 秒内未击退巡队最多损失 5 粮，附近一名村民可能受伤或阵亡。敌方等级和兵力最多各领先 1。每次交锋后休整 10 个游戏分钟。</small>
  ${r.last ? `<p>上次 · ${r.last}</p>` : ""}
  <button id="borderLocate">${hiddenPatrol ? "巡队不在视野内 · 查看防守目标" : a?.route ? "查看来袭巡队" : seen ? "查看赤松国" : "查看敌国方向 · 尚未探索"}</button>
  <button onclick="modal.close()">返回</button></article>`;
  bindSortie();
  if ($("raidGoal"))
    $("raidGoal").onclick = () => focusMap(...raidBuilding(a).slice(1, 3));
  $("borderLocate").onclick = () => {
    if (hiddenPatrol) return focusMap(...raidBuilding(a).slice(1, 3));
    if (normalMode() && !seen && !a?.route) {
      const [, x, y] = g.b[0];
      const bearing =
        (Math.round((Math.atan2(r.y - y, r.x - x) * 4) / Math.PI) * Math.PI) /
        4;
      return focusMap(x + 480 * Math.cos(bearing), y + 480 * Math.sin(bearing));
    }
    focusMap(position.x, position.y - 50);
  };
  if ($("borderReady"))
    $("borderReady").onclick = () => {
      if (normalMode()) {
        if (!ringBell(a)) {
          $("borderReady").textContent = "附近暂无可召集的村民";
          return;
        }
        dialog.close();
        return toast(g.refuge.length + " 名村民正在前往城镇中心");
      }
      a.ready = true;
      save();
      borderReport();
    };
  if ($("releaseWatch"))
    $("releaseWatch").onclick = () => {
      releaseWatch(a);
      dialog.close();
      updateBorder();
      save();
      toast("警报解除，村民正沿原路返岗");
    };
  if (a)
    $("borderTruce").onclick = () => {
      dialog.close();
      borderPeace(r, "双方达成休战，巡队已撤离");
    };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function drawRival() {
  const r = g.rival;
  if (!r) return;
  const { x, y, raid } = r;
  if (explored(x, y)) {
    const base = knownBase(r);
    for (const p of enemySites(base))
      scenery(p.y, () => paintEnemySite(base, p));
    if (inSight(x, y) && !r.subdued && !r.ruined?.house)
      villager(
        x + 48 * Math.sin(g.time * 0.5),
        y + 38,
        Math.cos(g.time * 0.5) > 0 ? 0 : 180,
        g.time * 26,
        "female",
        1.1,
      );
    for (const p of enemyGuards(r)) {
      if (!inSight(p.x, p.y)) continue;
      oval(p.x, p.y, 15, 6, "#b83828");
      villager(
        p.x,
        p.y,
        p.face,
        p.moving ? p.steps : g.sortie ? null : g.time * 28,
        "guard",
        1,
      );
    }
  }
  if (raid?.route) {
    const pos = borderPosition(r);
    if (!inSight(pos.x, pos.y)) return;
    if (raid.battle) return drawRaidBattle(r);
    for (let i = 0; i < raid.size; i++) {
      const u = pos.x + (i - (raid.size - 1) / 2) * 22;
      oval(u, pos.y, 15, 6, "#d34632");
      villager(u, pos.y, pos.face, raid.elapsed * 26, "guard", 1);
    }
  }
}
function drawBorderLabels() {
  const r = g.rival;
  if (!r) return;
  if (explored(r.x, r.y)) {
    tag(
      r.x,
      r.y + 106,
      r.subdued ? "赤松国 · 归降" : "赤松国 · 敌对",
      r.subdued ? "#225647" : "#742e28",
    );
    drawTargetLabels(r);
  }
  if (r.raid?.route) {
    const pos = borderPosition(r);
    if (r.raid.battle && inSight(pos.x, pos.y)) drawRaiderHealth(r);
    if (inSight(pos.x, pos.y))
      tag(
        pos.x,
        pos.y - (r.raid.battle ? 100 : 58),
        "赤松巡队 ×" + r.raid.size,
        "#742e28",
      );
  }
}
