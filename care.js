// Only rested units recover. One patient can benefit from one site per second.
const careRadius = 120;
function woundedMember(m) {
  const p = lifeById.get(m.personId);
  return p && p.hp > 0 && p.hp < maxLife[p.kind];
}
function careOpen(b) {
  const raid = g.rival?.raid;
  return (
    !offline(b) &&
    !(raid?.battle && !raid.battle.field && raidBuilding(raid) === b)
  );
}
function carePatients() {
  const bySite = new Map();
  const monasteries = g.b.filter((b) => b[0] === 23 && careOpen(b));
  function add(b, p) {
    if (!b || !p?.hp || p.hp >= maxLife[p.kind] || showHitBar(p.lastHitAt))
      return;
    if (!bySite.has(b)) bySite.set(b, []);
    bySite.get(b).push(p);
  }
  for (const m of g.garrison || []) {
    const b = g.b[m.castle];
    if (b?.[0] === 15 && !m.path?.length && careOpen(b))
      add(b, lifeById.get(m.personId));
  }
  if (!monasteries.length) return bySite;
  function rest(p, x, y) {
    if (!p || p.hp >= maxLife[p.kind]) return;
    let closest,
      distance = careRadius;
    for (const b of monasteries) {
      const [u, v] = entrance(b);
      const d = Math.hypot(x - u, y - v);
      if (d <= distance) {
        distance = d;
        closest = b;
      }
    }
    add(closest, p);
  }
  for (const m of g.party || []) {
    if (m.path?.length || m.responding || m.march || m.watch) continue;
    rest(lifeById.get(m.personId), m.x, m.y);
  }
  idlePeople.forEach((p, i) => {
    if (p.hp < maxLife.villager) {
      const at = idleSpot(i);
      if (at) rest(p, ...at);
    }
  });
  return bySite;
}
function recoveryRate() {
  return knows("care") ? 2 : 1;
}
function tickCare() {
  if (!normalMode() || g.standard.defeat) return;
  for (const patients of carePatients().values())
    for (const p of patients) changeLife(p.id, recoveryRate());
}
function carePanel(b) {
  if (!normalMode() || ![15, 23].includes(b[0]) || offline(b)) return "";
  if (!careOpen(b)) return "<p>建筑正在交战，暂停治疗</p>";
  const patients = carePatients().get(b) || [];
  const rule =
    b[0] === 15
      ? "驻军抵达后自动休养"
      : "选中伤员，右键修道院。士兵和村民在门前附近待命即可休养";
  const list = patients
    .map(
      (p) =>
        companionName(p.kind) +
        " #" +
        p.id +
        " · " +
        p.hp +
        "/" +
        maxLife[p.kind],
    )
    .join("　");
  return (
    '<div class="castleOrders" id="careReport"><b>休养中 ' +
    patients.length +
    " 人 · 每人每秒恢复 " +
    recoveryRate() +
    " 生命</b><small>" +
    rule +
    "。受伤后需等 3 秒，多座建筑效果不叠加。</small>" +
    (list ? "<small>" + list + "</small>" : "") +
    "</div>"
  );
}
function sendToCare(b) {
  if (!careOpen(b)) return toast("修道院暂时无法治疗");
  if (!chosenMembers().some(woundedMember)) return toast("所选单位无需治疗");
  commandChoice("move", ...entrance(b), false, true);
}
