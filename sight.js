// Explored terrain persists in g.seen. Live sight is recomputed from the
// current map, never trusted from a previous save or another match.
let sightMask, sightSources, sightCells;
const sightGrid = 60;
function fogEnabled() {
  return !!(g.options?.fog || (normalMode() && g.standard.fog));
}
function resetSight() {
  sightMask = null;
  sightSources = null;
  sightCells = new Set();
  if (!normalMode() || !fogEnabled()) return;
  sightMask = document.createElement("canvas");
  sightMask.width = Math.ceil(land.width / sightGrid) + 2;
  sightMask.height = Math.ceil(land.height / sightGrid) + 2;
}
function inSight(x, y) {
  if (!sightMask) return explored(x, y);
  return sightCells.has(
    Math.round(x / sightGrid) + "," + Math.round(y / sightGrid),
  );
}
function updateSight(sources, reveal) {
  const changed =
    !sightSources ||
    sources.size !== sightSources.size ||
    [...sources].some(([key, r]) => sightSources.get(key) !== r);
  if (changed) {
    sightSources = sources;
    const ctx = sightMask.getContext("2d");
    ctx.fillStyle = "rgba(10,27,42,.48)";
    ctx.clearRect(0, 0, sightMask.width, sightMask.height);
    ctx.fillRect(0, 0, sightMask.width, sightMask.height);
    sightCells.clear();
    for (const [key, radius] of sources) {
      const [u, v] = key.split(",").map(Number);
      reveal(u * sightGrid, v * sightGrid, radius);
    }
    for (const key of sightCells) {
      const [u, v] = key.split(",").map(Number);
      ctx.clearRect(
        u - Math.floor(world.left / sightGrid) + 1,
        v - Math.floor(world.top / sightGrid) + 1,
        1,
        1,
      );
    }
  }
  const r = g.rival;
  if (r && inSight(r.x, r.y)) {
    const old = r.report;
    const now = Math.floor(g.time);
    if (
      !old ||
      old.at !== now ||
      old.rank !== r.rank ||
      old.troops !== r.troops ||
      old.gold !== r.gold ||
      old.away !== (r.raid?.size || 0) ||
      ["house", "town", "camp"].some(
        (id) =>
          old.damage[id] !== r.damage?.[id] ||
          old.ruined[id] !== r.ruined?.[id],
      )
    )
      r.report = {
        at: now,
        rank: r.rank,
        troops: r.troops,
        gold: r.gold,
        away: r.raid?.size || 0,
        damage: { ...r.damage },
        ruined: { ...r.ruined },
      };
  }
}
function paintSight(a) {
  if (!sightMask) return;
  a.drawImage(
    sightMask,
    (Math.floor(world.left / sightGrid) - 1.5) * sightGrid,
    (Math.floor(world.top / sightGrid) - 1.5) * sightGrid,
    sightMask.width * sightGrid,
    sightMask.height * sightGrid,
  );
}
function knownBase(r) {
  if (inSight(r.x, r.y) || r.subdued) return r;
  return { x: r.x, y: r.y, n: r.n, rank: 0, ...r.report };
}
function knownTargets(r) {
  if (!explored(r.x, r.y)) return [];
  const base = knownBase(r);
  if (base === r)
    return enemyTargets(r).filter((p) => !p.guard || inSight(p.x, p.y));
  const visibleGuards = enemyGuards(r).filter((p) => inSight(p.x, p.y));
  return visibleGuards.concat(
    enemySites(base)
      .filter((p) => p.hp > 0)
      .reverse()
      .map((p) => ({ ...p, remembered: true })),
  );
}
function rivalReport(r) {
  const live = inSight(r.x, r.y),
    info = live ? r : r.report;
  if (!info) return "敌方 · 暂无侦察情报";
  const away = live ? r.raid?.size || 0 : info.away;
  return (
    (live
      ? "敌方"
      : "上次侦察 · " + Math.max(0, Math.floor(g.time) - info.at) + " 秒前") +
    " · " +
    (info.rank + 1) +
    " 级" +
    (g.standard ? ages[info.rank] : stages[info.rank]) +
    "，驻军 " +
    (info.troops - away) +
    " 人" +
    (away ? "，出动 " + away + " 人" : "") +
    (g.standard ? "<br>赤松国黄金 " + (info.gold ?? 0) : "")
  );
}
