// The initial town is the capital throughout a normal match. Its damage
// survives upgrades, even though its appearance changes with the age.
const capitalMax = 2400;
function capitalLife() {
  return capitalMax - (g.standard.homeDamage || 0);
}
function capitalStatus() {
  return "主城耐久 " + capitalLife() + " / " + capitalMax;
}
function capitalHint() {
  if (g.standard.won || g.standard.conquest) return "";
  return g.standard.homeDamage ? capitalStatus() : "守住主城 · 失守即战败";
}
function updateCapitalStatus() {
  const el = $("capitalStatus");
  if (el) el.textContent = capitalHint();
}
function attackStructure(d, dt, b) {
  const [x, y] = raidGate(b);
  const gate = { x, y: y - 27 };
  d.angle = facing(x - d.x, y - d.y);
  if (Math.hypot(gate.x - d.x, gate.y - d.y) > 42) {
    approach(d, gate, dt * 58, 36);
    return;
  }
  d.cooldown -= dt;
  if (d.cooldown > 1e-8) return;
  d.cooldown = 1.5;
  if (b !== g.b[0]) {
    b[3] ??= 0;
    const state = (b[4] ??= {});
    state.damage = Math.min(buildingLimit(b), damageOf(b) + 15);
    state.hitAt = g.time;
    if (state.damage === buildingLimit(b)) disableSite(b);
    else save();
    return;
  }
  const st = g.standard;
  st.homeDamage = Math.min(capitalMax, (st.homeDamage || 0) + 15);
  st.homeHit = g.time;
  updateCapitalStatus();
  if (!capitalLife()) {
    st.defeat = true;
    return;
  }
  save();
}
function showDefeat() {
  clearChoice();
  rallySource = null;
  const dialog = $("modal");
  dialog.innerHTML = `<article id="defeat"><em>对局结束 · 第 ${Math.floor(g.time / 60) + 1} 天</em>
  <h2>主城失守</h2><p>赤松国巡队攻破了主城。你在${ages[g.rank]}结束了这场对局。</p>
  <p>下次可以在主城附近留守士兵，或在敌军来袭时点「边境」召集村民协防。战后选中村民，右键主城即可修复。</p>
  <button id="returnLobby" class="gold">返回创建游戏</button></article>`;
  dialog.oncancel = (e) => e.preventDefault();
  $("returnLobby").onclick = () => {
    dialog.oncancel = null;
    sessionStorage.removeItem("river-active");
    activeSlot = null;
    g = null;
    dialog.close();
    lobby();
  };
  if (!dialog.open) dialog.showModal();
}
function repairCost(amount) {
  const lots = Math.ceil(amount / 60);
  return [3 * lots, 0, lots];
}
function repairSite(b = g.b[0]) {
  return worksites().find((s) => s.repair && g.b[s.repairIndex ?? 0] === b);
}
function repairPanel(b) {
  if (!normalMode() || (b !== g.b[0] && !damageOf(b))) return "";
  const damage = damageOf(b),
    cost = repairCost(damage),
    index = g.b.indexOf(b);
  const busy = repairSite(b),
    short = missingStock(cost);
  return `<div class="capital"><b>${buildingStatus(b)}</b>
    ${index === 0 ? "<small>主城失守即战败。留守士兵能拦截巡队。</small>" : ""}
    ${damage ? `<button id="repairHome" ${busy || short ? "disabled" : ""} onclick="modal.close();startRepair([],g.b[${index}])">${busy ? "修复中" : (short ? "材料不足" : "修复" + structureName(b)) + " · " + costText(cost)}</button>` : ""}</div>`;
}
function startRepair(ids, b = g.b[0]) {
  if (!normalMode() || g.standard.defeat || !damageOf(b)) return;
  if (paused) return toast("请先恢复时间");
  const current = repairSite(b);
  if (current) return helpSite(current);
  const amount = damageOf(b);
  const cost = repairCost(amount);
  if (missingStock(cost)) return toast("修复需要 " + costText(cost));
  const worker = availableBuilders().find(
    (w) => !ids.length || ids.includes(w.personId),
  );
  if (!worker) return toast("需要一名可用村民修复建筑");
  const [x, doorY] = entrance(b),
    y = doorY - 28;
  let departure;
  try {
    departure = builderRoute(worker, x - 28, y + 23);
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    return toast("无法到达建筑");
  }
  const site = {
    repair: amount,
    repairIndex: g.b.indexOf(b),
    restored: 0,
    k: b[0],
    x,
    y,
    departure,
    travel: departure.length / 55 + 0.45,
    t: 0,
    work: amount / 15,
    delegated: true,
  };
  payStandard(cost, "修复" + structureName(b));
  attachBuilder(site, worker);
  addHelpers(site, ids);
  if (!g.build) g.build = site;
  else (g.extraBuilds ??= []).push(site);
  clearChoice();
  ui();
  save();
  toast("已安排村民修复" + structureName(b));
}
function tickRepair(site) {
  const target =
    site.t >= finishTime(site)
      ? site.repair
      : Math.floor(siteProgress(site) * site.repair);
  const gained = target - site.restored;
  if (gained <= 0) return;
  const b = g.b[site.repairIndex ?? 0];
  if (b === g.b[0])
    g.standard.homeDamage = Math.max(0, g.standard.homeDamage - gained);
  else {
    b[4].damage = Math.max(0, damageOf(b) - gained);
    if (!b[4].damage && offline(b)) restoreSite(b);
  }
  site.restored = target;
  updateCapitalStatus();
}
function stopRepair(site, complete) {
  if (!complete) {
    const used = repairCost(site.restored);
    payStandard(
      repairCost(site.repair).map((n, i) => n - used[i]),
      "退回修复材料",
      1,
    );
  }
  releaseSite(site);
  ui();
  save();
  toast(
    (complete ? "修复完成" : "已停止修复，退回未用材料") +
      " · " +
      buildingStatus(g.b[site.repairIndex ?? 0]),
  );
}
