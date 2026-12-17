// Positions are measured on the ground plane, then projected to the map.
const rankScale = 1.35;
function formationEligible(units) {
  return (
    normalMode() &&
    units.length > 1 &&
    units.every((m) => troopKinds.includes(m.kind))
  );
}
function selectFormation() {
  if (!normalMode()) return;
  g.standard.formation = $("formation").value;
  save();
  toast("下次移动、巡逻或出征时采用" + $("formation").selectedOptions[0].text);
}
function formationWidth(shape, n) {
  return shape === "column"
    ? Math.ceil(n / 10)
    : shape === "line"
      ? Math.min(n, 10)
      : Math.ceil(Math.sqrt(n));
}
function formationPlan(
  units,
  x,
  y,
  append,
  shape = g.standard.formation || "block",
) {
  const origins = units.map((m) =>
    append && m.independent && m.path?.length ? m.path.at(-1) : [m.x, m.y],
  );
  const n = units.length;
  const dx = x - origins.reduce((s, p) => s + p[0], 0) / n;
  const dy = (y - origins.reduce((s, p) => s + p[1], 0) / n) * rankScale;
  const angle = Math.atan2(dy, dx);
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const cols = formationWidth(shape, n);
  const rows = Math.ceil(n / cols);
  const spacing = shape === "loose" ? 65 : 39;
  // Prefer melee troops at the front, then retain left-to-right order.
  const order = units
    .map((m, i) => ({
      i,
      ranged: Number(["archer", "crossbow", "catapult"].includes(m.kind)),
      lateral: -sin * origins[i][0] + cos * origins[i][1] * rankScale,
      forward: cos * origins[i][0] + sin * origins[i][1] * rankScale,
    }))
    .sort((a, b) => a.ranged - b.ranged || b.forward - a.forward);
  const points = [];
  const occupied = new Map();
  function free(u, v) {
    if (!onLand(u, v) || seaLocked(u)) return false;
    const a = Math.floor(u / 24),
      b = Math.floor((v * rankScale) / 24);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        const other = occupied.get(i + "," + j);
        if (
          other &&
          ((i === a && j === b) ||
            Math.hypot(u - other[0], (v - other[1]) * rankScale) < 24)
        )
          return false;
      }
    // Keep every slot on the same bank as the flag.
    const steps = Math.ceil(Math.hypot(u - x, v - y) / 12);
    for (let i = 1; i < steps; i++) {
      if (!onLand(x + ((u - x) * i) / steps, y + ((v - y) * i) / steps))
        return false;
    }
    occupied.set(a + "," + b, [u, v]);
    return true;
  }
  function slot(u, v) {
    if (free(u, v)) return [u, v];
    // Fold a rank back to the closest usable bank instead of stacking it
    // at the click point. Search toward the centre before crossing water.
    for (let ring = 1; ring <= Math.ceil(Math.sqrt(n)) + 8; ring++) {
      const steps = ring * 8;
      const inward = Math.atan2((y - v) * rankScale, x - u);
      for (let j = 0; j < steps; j++) {
        const a = inward + (2 * Math.PI * j) / steps;
        const px = u + Math.cos(a) * ring * 25,
          py = v + (Math.sin(a) * ring * 25) / rankScale;
        if (free(px, py)) return [px, py];
      }
    }
    return null;
  }
  for (let row = 0; row < rows; row++) {
    const line = order
      .slice(row * cols, (row + 1) * cols)
      .sort((a, b) => a.lateral - b.lateral);
    for (const [j, m] of line.entries()) {
      const side = (j - (line.length - 1) / 2) * spacing;
      const front = ((rows - 1) / 2 - row) * spacing;
      const p = slot(
        x + front * cos - side * sin,
        y + (front * sin + side * cos) / rankScale,
      );
      if (!p) return null;
      points[m.i] = p;
    }
  }
  return { points, face: facing(cos, sin / rankScale) };
}
function formationPath(x, y, origin) {
  // Short direct segments preserve parallel ranks on clear ground. Use
  // the regular pathfinder for bridges, islands and blocked approaches.
  const dx = x - origin.x,
    dy = y - origin.y;
  const steps = Math.ceil(Math.hypot(dx, dy) / 10);
  if (steps > 0 && steps <= 70) {
    for (let i = 0; i <= steps; i++) {
      const u = origin.x + (dx * i) / steps,
        v = origin.y + (dy * i) / steps;
      if (!onLand(u, v) || passage(u, v)) return heroPath(x, y, origin);
    }
    return [[x, y]];
  }
  return heroPath(x, y, origin);
}
function paceFormation(units, face, speed = 118) {
  const lengths = units.map((m) => makeRoute([[m.x, m.y], ...m.path]).length);
  const seconds = Math.max(0.01, ...lengths.map((d) => d / speed));
  for (const [i, m] of units.entries()) {
    m.formation = { face, speed: lengths[i] / seconds };
  }
}
function marchFormation(m, dt) {
  let budget = m.formation.speed * dt;
  while (m.path.length && budget > 0) {
    const [x, y] = m.path[0];
    const d = Math.hypot(x - m.x, y - m.y);
    advanceMember(m, x, y, budget + 1e-8);
    budget -= d;
  }
  if (!m.path.length) {
    m.angle = m.formation.face;
    if (m.march !== "patrol") delete m.formation;
  }
}
let appendFormation = false;
window.addEventListener("keydown", (e) => {
  if (e.key === "Shift") appendFormation = true;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "Shift") appendFormation = false;
});
window.addEventListener("blur", () => {
  appendFormation = false;
});
let lastPreview;
function previewFormation() {
  if (
    !normalMode() ||
    !choosingDestination ||
    !pointer ||
    drag ||
    $("modal").open
  )
    return;
  const units = chosenMembers().filter(
    (m) => choosingDestination === "move" || troopKinds.includes(m.kind),
  );
  if (!formationEligible(units)) return;
  const x = cx + (pointer[0] - innerWidth / 2) / S,
    y = cy + (pointer[1] - innerHeight / 2) / S;
  if (!onLand(x, y) || seaLocked(x)) return;
  // Reuse stationary previews. Actual orders always revalidate the terrain.
  const append = appendFormation && choosingDestination !== "patrol";
  const key = [
    x,
    y,
    g.standard.formation,
    ...units.flatMap((m) => [
      m.personId,
      m.kind,
      ...(append && m.path?.length ? m.path.at(-1) : [m.x, m.y]),
    ]),
  ].join(",");
  if (lastPreview?.match !== activeSlot || lastPreview.key !== key)
    lastPreview = {
      match: activeSlot,
      key,
      plan: formationPlan(units, x, y, append),
    };
  const plan = lastPreview.plan;
  if (!plan) return;
  c.save();
  c.lineWidth = 2 / S;
  for (const [u, v] of plan.points) {
    c.beginPath();
    c.ellipse(u, v, 13, 8, 0, 0, 2 * Math.PI);
    c.fillStyle = "#99e4bd66";
    c.fill();
    c.strokeStyle = "#ffe8a1";
    c.stroke();
  }
  c.restore();
}

// Stage a column on the approaching side, leaving room for the rear ranks.
// Other columns with the same objective use alternate sides of the approach.
function columnFormation(s, target, slot) {
  if (!s.shape || s.units.length < 2) return null;
  const n = s.units.length;
  const x = s.units.reduce((v, m) => v + m.x, 0) / n;
  const y = s.units.reduce((v, m) => v + m.y, 0) / n;
  const dx = x - target.x,
    dy = (y - target.y) * rankScale;
  const d = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const depth = Math.ceil(n / formationWidth(s.shape, n));
  const gap = s.shape === "loose" ? 65 : 39;
  const back = Math.min(
    d * 0.65,
    (target.guard ? 35 : 55) + ((depth - 1) * gap) / 2,
  );
  const side = (slot % 2 ? 1 : -1) * Math.ceil(slot / 2) * 62;
  const u = target.x + Math.cos(angle) * back - Math.sin(angle) * side;
  const v =
    target.y + (Math.sin(angle) * back + Math.cos(angle) * side) / rankScale;
  const anchor = onLand(u, v) && !seaLocked(u) ? [u, v] : trailTile(u, v);
  return formationPlan(s.units, ...anchor, false, s.shape);
}
function formationName(s) {
  return s.shape
    ? Array.from($("formation").options).find((o) => o.value === s.shape)
        ?.text || ""
    : "";
}

// Re-form only on the march. Once contact is made, local movement belongs
// to combat until the column receives a new objective.
function columnControls(s) {
  if (!normalMode() || s.phase !== "march" || s.units.length < 2) return "";
  return (
    '<label>行军阵形　<select id="columnShape">' +
    $("formation").innerHTML +
    '</select></label><small id="shapeStatus"></small>'
  );
}
function bindColumnShape() {
  const chooser = $("columnShape"),
    s = g.sortie;
  if (!chooser || !s) return;
  chooser.value = s.shape || "block";
  chooser.onchange = () => {
    if (s !== g.sortie || s.phase !== "march") return;
    const target = knownTargets(g.rival).find((t) => t.id === s.target);
    const original = s.shape;
    s.shape = chooser.value;
    if (!target || !directColumn(s, target)) {
      s.shape = original;
      chooser.value = original || "block";
      $("shapeStatus").textContent = target
        ? "该处无法展开阵形，保留原路线"
        : "目标已离开视野，保留原路线";
      return;
    }
    const scroll = $("modal").scrollTop;
    save();
    borderReport();
    $("modal").scrollTop = scroll;
  };
}
