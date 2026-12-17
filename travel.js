// A free walk never invokes mission completion. Keep its path in the save.
function heroPath(x, y, origin = g) {
  let [a, b] = [origin.x, origin.y];
  const points = [];
  // Redirect on a river crossing via the landing on the requested bank.
  if (!coastalMap())
    for (const [west, h, east] of [
      [755, 411, coastalMap() ? 1115 : 1095],
      ...footbridges.slice(recipe ? 0 : 4),
    ]) {
      if (a <= west || a >= east || Math.abs(b - h) > (h === 411 ? 16 : 1))
        continue;
      const landing = x > 925 ? east : west;
      if (h === 411 && (a - 920) * (landing - 920) < 0) points.push([920, 396]);
      points.push([landing, h]);
      a = landing;
      b = h;
      break;
    }
  const sailing = passage(a, b);
  if (sailing) {
    const [l, h, r, k] = sailing;
    [a, b] =
      Math.hypot(l - x, h - y) < Math.hypot(r - x, k - y) ? [l, h] : [r, k];
    points.push([a, b]);
  }
  const route = landRoute(a, b, x, y, true);
  for (const leg of route.legs.slice(1)) points.push([leg.a, leg.b]);
  points.push([x, y]);
  return points;
}
function walkTo(x, y) {
  if (normalMode()) return;
  if (paused || heroBuilding() || move || (siege && !combatParty()) || mode)
    return;
  if (seaLocked(x)) return toast("先造渡船，再去外岛");
  if (!onLand(x, y)) return toast("请选择陆地，过河时会自动走桥");
  if (
    g.b.some(
      ([k, u, v]) =>
        Math.abs(x - u) < (k === 0 ? 85 : 37) &&
        Math.abs(y - v) < (k === 0 ? 36 : 19),
    )
  )
    return toast("请点建筑旁的空地");
  if (g.job) cancelGather(true);
  if (g.returning) {
    const r = g.returning;
    const route = pathTo(r.x, r.y);
    const pos = routePoint(
      route,
      stride(1 - (g.time - r.start) / r.travel) * route.length,
    );
    g.x = pos.x;
    g.y = pos.y;
    g.returning = null;
  }
  try {
    g.walk = heroPath(x, y);
  } catch {
    return toast("主角无法到达，请换一块空地");
  }
  g.scouting = false;
  g.roamed = true;
  toast("");
  save();
}
function stopWalk() {
  if (!g?.walk) return;
  survey();
  g.scouting = false;
  g.walk = null;
  save();
}
function tickWalk(dt) {
  let remaining =
    dt *
    wolfPace() *
    (g.scouting && hasTroop("rider") ? 1.3 : 1) *
    ([4, 11].includes(g.q) ? 51 : 72);
  while (remaining > 0 && g.walk.length) {
    const [x, y] = g.walk[0],
      dx = x - g.x,
      dy = y - g.y,
      d = Math.hypot(dx, dy);
    if (d) g.angle = facing(dx, dy);
    g.steps = (g.steps || 0) + Math.min(d, remaining);
    if (remaining < d) {
      g.x += (dx * remaining) / d;
      g.y += (dy * remaining) / d;
      break;
    }
    g.x = x;
    g.y = y;
    remaining -= d;
    g.walk.shift();
  }
  if (!g.walk.length) {
    collectRelic();
    stopWalk();
  }
}
function walkMarker() {
  const [x, y] = g.walk.at(-1);
  c.save();
  c.strokeStyle = "#aaffe2";
  c.lineWidth = 2 / S;
  c.setLineDash([4 / S, 6 / S]);
  c.beginPath();
  c.moveTo(g.x, g.y);
  for (const [a, b] of g.walk) c.lineTo(a, b);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  c.ellipse(
    x,
    y,
    (13 + 2 * Math.sin(g.time * 5)) / S,
    7 / S,
    0,
    0,
    2 * Math.PI,
  );
  c.stroke();
  oval(x, y, 3 / S, 2 / S, "#ecffcd");
  c.restore();
}
function locateHero() {
  clearChoice();
  if (normalMode()) return home();
  const unit = (heroBuilding() && g.build) || (g.job?.x != null ? g.job : g);
  cx = unit.x;
  cy = unit.y;
  if (mapFitted) z = 1;
  zoom(1);
}
window.addEventListener("keydown", (e) => {
  if (!g || $("modal").open || $("start").open || e.repeat) return;
  if (e.key === "Escape") {
    if (rallySource) {
      rallySource = null;
      return toast("已取消设置");
    }
    if (chosen.size) return clearChoice();
    scoutingOrder = false;
    if (g.job) return cancelGather();
    stopWalk();
  }
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    locateHero();
  }
});
