// Deployed units still belong to their home buildings. Only command changes.
// g.sortie is the focused column, retained for saves from single-column games.
function columns() {
  return g.sortie ? [g.sortie, ...(g.otherSorties || [])] : [];
}
function deployedMembers() {
  return g.otherSorties?.length
    ? columns().flatMap((s) => s.units)
    : g.sortie?.units || [];
}
function selectColumn(s) {
  const all = columns();
  if (!all.includes(s)) return;
  s.id ??= 1;
  g.sortie = s;
  g.otherSorties = all.filter((other) => other !== s);
  clearChoice();
  updateBorder();
  save();
}
function removeColumn(s) {
  const rest = columns().filter((other) => other !== s);
  if (rest.length) g.sortie = rest.shift();
  else delete g.sortie;
  g.otherSorties = rest;
}
function columnTabs() {
  if (!g.otherSorties?.length) return "";
  return (
    '<div class="targetList">' +
    columns()
      .sort((a, b) => a.id - b.id)
      .map(
        (s) =>
          `<button data-column="${s.id}" aria-pressed="${s === g.sortie}">${s === g.sortie ? "▶ " : ""}第 ${s.id} 队 · ${s.units.length} 单位 ${formationName(s)}<br>${sortieState(s)}</button>`,
      )
      .join("") +
    "</div>"
  );
}
function fieldUnits() {
  return (g.party || []).filter(
    (m) =>
      (!m.independent || normalMode()) &&
      (troopKinds.includes(m.kind) ||
        m.kind === "cart" ||
        m.kind === "catapult"),
  );
}
function sortieLock(units = fieldUnits()) {
  const r = g.rival;
  if (!r || r.subdued) return "赤松国已归降";

  if (!g.standard && g.q < 10) return "第一章休战，第二章开放出征";
  if (!g.standard && ([10, 11, 17].includes(g.q) || move || siege || g.meeting))
    return "请先完成当前剧情";
  if (r.raid) return "先处理来袭巡队或请求休战";
  if (seaLocked(r.x)) return "先造渡船前往外岛";
  if (!explored(r.x, r.y))
    return normalMode()
      ? "先选中单位，右键前往赤松国侦察"
      : "先派游侠探索赤松国";
  if (!units.some((m) => troopKinds.includes(m.kind)))
    return soldiers()
      ? "请先将至少一名士兵加入队伍，驻军须先召回"
      : "先建兵营并训练士兵";
  return "";
}
function sortieState(s) {
  if (s.phase === "hold") return "胜利 · 驻守 " + s.units.length;
  if (s.phase === "return") return "返营中";
  return (
    (s.phase === "march" ? "进军 · " : "攻击 · ") +
    (s.label || "城镇中心") +
    (s.queue?.length ? " +" + s.queue.length : "")
  );
}
function sortieOptions(r) {
  const s = g.sortie;
  if (s?.phase === "hold") {
    const n = s.units.filter((m) => troopKinds.includes(m.kind)).length;
    return `<p>征服胜利 · 原地驻守 ${n} 名士兵，${s.units.length - n} 辆车</p>
    <button id="findSortie">定位驻守部队</button>
    <button class="gold" id="rejoinSortie" ${g.job ? "disabled" : ""}>${normalMode() ? "转为独立单位" : "跟随游侠"}${g.job ? "（请先结束采集）" : ""}</button>
    <button id="recallSortie">返回原营地</button>`;
  }
  if (s)
    return `${!sortieLock() ? '<button id="attackRival">随行部队另行出征</button>' : ""}<p>出征 ${s.units.length} 个单位 ${formationName(s)} · ${sortieState(s)} · 士气 ${Math.ceil(s.spirit)}/36 · 阵亡 ${s.losses || 0} 人</p>
 ${columnControls(s)}${targetButtons(r)}<button class="gold" id="findSortie">定位出征部队</button>
 ${s.phase === "return" ? "" : '<button id="recallSortie">撤回部队</button>'}`;
  if (r.subdued) return "<p>赤松国已停止扩张和袭扰，可以继续建设。</p>";
  const lock = sortieLock(),
    units = fieldUnits();
  return `<div class="sortieOptions"><strong>主动进攻 · 赤松国</strong>
  <p>${lock || "可出征 " + units.length + " 个单位 · 选择首个目标，或直接连续进攻"}</p>
  ${targetButtons(r)}
  <small>击败守军并摧毁全部建筑后获胜。守军会反击，生命归零的士兵阵亡。士气耗尽时幸存者自动返营。${normalMode() ? "" : "游侠可继续行动。"}</small>
 ${!normalMode() && !explored(r.x, r.y) && !seaLocked(r.x) ? '<button id="scoutRival">游侠前往侦察</button>' : ""}
 ${!soldiers() && !fieldUnits().length && (g.standard || g.q >= 10) ? '<button id="sortieCamp">' + (count(7) ? "前往兵营训练" : "建造兵营") + "</button>" : ""}
 <button id="sortieParty">调整队伍</button>
 <button class="gold" id="attackRival" ${lock ? "disabled" : ""}>连续进攻赤松国</button></div>`;
}
function bindSortie() {
  bindColumnShape();
  for (const b of $("modal").querySelectorAll("[data-column]"))
    b.onclick = () => {
      selectColumn(columns().find((s) => s.id === Number(b.dataset.column)));
      borderReport();
    };
  for (const button of $("modal").querySelectorAll("[data-enemy]"))
    button.onclick = () => orderTarget(button.dataset.enemy);
  if ($("sortieCamp"))
    $("sortieCamp").onclick = () => {
      const camp = g.b.find((b) => b[0] === 7);
      if (camp) return improvement(camp);
      $("modal").close();
      if (mode === 7) return;
      if (g.job || move || siege || heroBuilding())
        return toast("请先完成当前操作");
      select(7);
    };
  if ($("attackRival")) $("attackRival").onclick = () => launchSortie();
  if ($("sortieParty")) $("sortieParty").onclick = partyMenu;
  if ($("findSortie")) $("findSortie").onclick = locateSortie;
  if ($("rejoinSortie"))
    $("rejoinSortie").onclick = () => {
      if (g.sortie?.phase !== "hold" || g.job) return;
      if (normalMode()) for (const m of g.sortie.units) m.independent = true;
      (g.party ??= []).push(...g.sortie.units);
      removeColumn(g.sortie);
      g.rival.last = normalMode()
        ? "驻守部队可单独指挥"
        : "驻守部队已重新跟随游侠";
      $("modal").close();
      partyChanged();
      toast(g.rival.last);
    };
  if ($("recallSortie"))
    $("recallSortie").onclick = () => {
      $("modal").close();
      returnSortie("已下令撤回，部队正在返营");
    };
  if ($("scoutRival"))
    $("scoutRival").onclick = () => {
      $("modal").close();
      if (paused || mode || g.job || move || siege || heroBuilding())
        return toast("请先恢复游戏并结束当前操作");
      const r = g.rival;
      exploreTo(...trailTile(r.x, r.y + 60));
      if (g.walk) locateHero();
    };
}
let watchingColumn;
function followSortie() {
  const s = g.sortie;
  if (!watchingColumn) return;
  if (
    !s ||
    s !== watchingColumn.unit ||
    drag ||
    mode ||
    g.walk ||
    g.job ||
    move ||
    cx !== watchingColumn.x ||
    cy !== watchingColumn.y
  ) {
    watchingColumn = null;
    return;
  }
  const lead = s.units[0];
  cx = lead.x;
  cy = lead.y - 55;
  zoom(1);
  watchingColumn.x = cx;
  watchingColumn.y = cy;
}
function locateSortie() {
  const s = g.sortie;
  const m = s.units.find((m) => m.path?.length) || s.units[0];
  focusMap(m.x, m.y - 50);
  watchingColumn = { unit: s, x: cx, y: cy };
}
function launchSortie(id, units = fieldUnits()) {
  const lock = sortieLock(units);
  if (lock) {
    toast(lock);
    return borderReport();
  }
  const r = g.rival;
  const targets = knownTargets(r);
  const first = id ? targets.find((t) => t.id === id) : targets[0];
  const column = { units, spirit: 36, queue: [], autoTarget: !id };
  if (normalMode() && units.length > 1)
    column.shape = g.standard.formation || "block";
  if (!first || !directColumn(column, first)) return toast("目标无法到达");
  for (const m of units) {
    delete m.independent;
    delete m.responding;
  }
  clearChoice();
  g.party = (g.party || []).filter((m) => !units.includes(m));
  if (!g.sortie && !r.contact)
    for (const d of r.defenders || []) {
      delete d.x;
      delete d.y;
      delete d.cooldown;
      delete d.target;
    }
  if (g.sortie) {
    g.sortie.id ??= 1;
    (g.otherSorties ??= []).push(g.sortie);
  }
  column.id = Math.max(g.lastColumn || 0, g.sortie?.id || 0) + 1;
  g.lastColumn = column.id;
  delete r.contact;
  g.sortie = column;
  $("modal").close();
  ui();
  save();
  locateSortie();
  toast(
    paused ? "已下令出征，恢复时间后行军" : "部队已出征 · 从边境面板定位或撤回",
  );
}
function returnSortie(message, s = g.sortie) {
  if (!s || s.phase === "return") return;
  s.phase = "return";
  for (const m of s.units) {
    const [, x, y] = g.b[m.home];
    m.hurt = 0;
    delete m.formation;
    delete m.detour;
    m.path = heroPath(...trailTile(x, y + 36), m);
    m.walking = true;
  }
  g.rival.last = message;
  g.rival.quiet = borderRules.peace;
  ui();
  save();
  toast(message);
}
function advanceColumn(s, r, dt) {
  if (s.phase === "hold") return;
  if (s.phase === "return") {
    for (const m of s.units) {
      m.walking = false;
      if (m.path.length) advanceMember(m, ...m.path[0], dt * 85);
    }
    if (!s.units.some((m) => m.path.length)) {
      removeColumn(s);
      ui();
      save();
      toast("第 " + (s.id || 1) + " 队已归营");
    }
    return;
  }
  // Old saves used a single resistance bar. Carry its progress into town damage.
  if (!s.target) {
    const town = enemySites(r)[0];
    if (s.remaining != null && s.strength)
      (r.damage ??= {}).town = Math.floor(
        town.max * (1 - s.remaining / s.strength),
      );
    s.queue = [];
    if (!directColumn(s, town))
      return returnSortie("旧行军路线不可用，部队返营", s);
  }

  if (s.hit) s.hit.life -= dt;
  tickCombat(s, r, dt);
}
function tickSortie(dt) {
  const r = g.rival;
  while (dt > 1e-8 && g.sortie) {
    const all = columns().sort((a, b) => (a.id || 1) - (b.id || 1));
    if (all.every((s) => s.phase === "hold")) break;
    const step = Math.min(0.1, dt);
    for (const s of all) advanceColumn(s, r, step);
    if (r.troops && !r.subdued) defendSite(r, step);
    else if (g.party?.some((m) => m.responding)) freeResponse(r, step);
    dt -= step;
  }
}
