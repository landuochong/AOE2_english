// Keep the terrain separate from live markers and camera motion.
const miniCanvas = $("miniMap"),
  miniCtx = miniCanvas.getContext("2d"),
  miniBase = document.createElement("canvas"),
  miniLandscape = document.createElement("canvas");
const miniSmall = matchMedia("(max-width: 560px), (max-height: 680px)");
let miniDrag = null,
  miniRefresh = 0,
  miniForest = 0;
function toggleMiniMap(open) {
  $("miniDock").hidden = !open;
  $("miniToggle").textContent = open ? "小地图 ▾" : "小地图 ▴";
  $("miniToggle").setAttribute("aria-expanded", String(open));
  miniRefresh = 0;
}
$("miniToggle").onclick = () => toggleMiniMap($("miniDock").hidden);
miniSmall.onchange = () => toggleMiniMap(!miniSmall.matches);
function resetMiniMap() {
  miniDrag = null;
  miniBase.width = 0;
  miniForest = 0;
  toggleMiniMap(normalMode() && !miniSmall.matches);
}
function miniPoint(e) {
  const r = miniCanvas.getBoundingClientRect();
  const clamp = (v) => Math.max(0, Math.min(1, v));
  return [
    world.left + land.width * clamp((e.clientX - r.left) / r.width),
    world.top + land.height * clamp((e.clientY - r.top) / r.height),
  ];
}
function miniPan(e) {
  watchingColumn = null;
  pointer = null;
  [cx, cy] = miniPoint(e);
  if (mapFitted) z = 1;
  zoom(1);
  miniRefresh = 0;
}
miniCanvas.oncontextmenu = (e) => e.preventDefault();
miniCanvas.onpointerdown = (e) => {
  if (!normalMode() || miniDrag != null) return;
  e.preventDefault();
  if (
    e.button === 2 ||
    (e.button === 0 && (choosingDestination || rallySource))
  ) {
    if (mode || g.founding) return toast("请在主地图选址");
    const [x, y] = miniPoint(e);
    if (rallySource) return placeRally(x, y);
    if (!chosen.size) return toast("先选中村民或部队，再右键移动");
    commandChoice(choosingDestination || "move", x, y, e.shiftKey);
    miniRefresh = 0;
  } else if (e.button === 0) {
    miniDrag = e.pointerId;
    miniCanvas.setPointerCapture(e.pointerId);
    miniPan(e);
  }
};
miniCanvas.onpointermove = (e) => {
  if (e.pointerId === miniDrag) miniPan(e);
};
miniCanvas.onlostpointercapture =
  miniCanvas.onpointercancel =
  miniCanvas.onpointerup =
    (e) => {
      if (e.pointerId === miniDrag) miniDrag = null;
    };
function miniTerrain(now) {
  const w = miniCanvas.width,
    h = miniCanvas.height;
  if (!miniBase.width) {
    for (const layer of [miniBase, miniLandscape]) {
      layer.width = w;
      layer.height = h;
    }
    const a = miniBase.getContext("2d");
    a.imageSmoothingQuality = "high";
    a.drawImage(land, 0, 0, w, h);
  }
  if (now >= miniForest) {
    const a = miniLandscape.getContext("2d");
    a.drawImage(miniBase, 0, 0);
    a.fillStyle = "#153e30ba";
    for (const i of forestOrder)
      if (isReady(0, i)) {
        const [x, y] = treePosition(i);
        a.fillRect(
          ((x - world.left) * w) / land.width - 1,
          ((y - world.top) * h) / land.height - 1,
          3,
          3,
        );
      }
    miniForest = now + 3000;
  }
}
function paintMiniMap(now) {
  if (!normalMode() || $("miniDock").hidden || now < miniRefresh) return;
  miniRefresh = now + 100;
  miniTerrain(now);
  const a = miniCtx,
    w = miniCanvas.width,
    h = miniCanvas.height;
  const X = (x) => ((x - world.left) * w) / land.width,
    Y = (y) => ((y - world.top) * h) / land.height;
  a.drawImage(miniLandscape, 0, 0);
  if (chart) {
    a.save();
    a.scale(w / land.width, h / land.height);
    a.translate(-world.left, -world.top);
    fogLayer(a);
    a.restore();
  }
  function dot(x, y, color, r = 3) {
    a.fillStyle = "#0b2120";
    a.fillRect(X(x) - r - 1, Y(y) - r - 1, r * 2 + 2, r * 2 + 2);
    a.fillStyle = color;
    a.fillRect(X(x) - r, Y(y) - r, r * 2, r * 2);
  }
  function ring(x, y, color, r) {
    a.strokeStyle = color;
    a.lineWidth = color === "#ff7357" ? 4 : 2;
    a.beginPath();
    a.arc(X(x), Y(y), r, 0, 2 * Math.PI);
    a.stroke();
  }
  for (const p of neighbors)
    if (explored(p.x, p.y)) dot(p.x, p.y, "#e9a5ef", 5);
  for (const b of g.b) {
    const trip = b[0] === 10 && b[4]?.trip;
    if (trip?.distance == null) continue;
    const { x, y } = caravanState(trip);
    if (explored(x, y)) ring(x, y, "#e9a5ef", 5);
  }
  for (const f of visibleGold()) dot(f.x, f.y, "#ffb836", 3);
  for (const b of g.b)
    dot(
      b[1],
      b[2],
      offline(b) ? "#b6a09a" : b[0] ? "#f0ead1" : "#ffdb74",
      b[0] ? 4 : 7,
    );
  for (const b of worksites()) dot(b.x, b.y, "#f6ad5b", 4);
  // The primary view culls offscreen villagers. Read them from the simulation.
  const people = partyTargets.filter((m) => m.kind !== "villager" || m.unit);
  for (let i = 0; i < idlePeople.length; i++) {
    const pos = idleSpot(i);
    if (pos)
      people.push({
        x: pos[0],
        y: pos[1],
        kind: "villager",
        personId: idlePeople[i].id,
      });
  }
  for (const v of g.refuge || []) {
    if (insideTown(v)) continue;
    const { x, y } = refugePosition(v);
    dot(x, y, "#a9e985", 3);
  }
  for (const worker of g.workers)
    if (!buildingWorker(worker))
      people.push({
        kind: "villager",
        personId: worker.personId,
        x: worker.x,
        y: worker.y,
      });
  for (const m of [...people, ...deployedMembers()]) {
    const selected = chosen.has(commandKey(m));
    dot(
      m.x,
      m.y,
      m.kind === "villager" ? "#91efa3" : "#75d9ff",
      selected ? 5 : 3,
    );
    if (selected) {
      ring(m.x, m.y, "#fff", 8);
      if (m.unit?.patrolEnds) ring(...m.unit.patrolEnds[0], "#ffdf72", 6);
      const destination = m.unit?.path?.at(-1);
      if (destination) ring(...destination, "#fff", 6);
    }
  }
  const r = g.rival;
  if (r) {
    if (explored(r.x, r.y)) dot(r.x, r.y, r.subdued ? "#55d3aa" : "#ff5647", 7);
    if (r.raid) {
      const b = raidBuilding(r.raid);
      ring(b[1], b[2], "#ff7357", 17 + 3 * Math.sin(now / 160));
      if (r.raid.route) {
        const pos = borderPosition(r);
        if (inSight(pos.x, pos.y)) dot(pos.x, pos.y, "#ff5647", 5);
      }
    }
  }
  const dx = innerWidth / S / 2,
    dy = innerHeight / S / 2;
  const left = Math.max(2, X(cx - dx)),
    top = Math.max(2, Y(cy - dy));
  for (const [color, width] of [
    ["#11231fbb", 5],
    ["#fff", 2],
  ]) {
    a.strokeStyle = color;
    a.lineWidth = width;
    a.strokeRect(
      left,
      top,
      Math.min(w - 2, X(cx + dx)) - left,
      Math.min(h - 2, Y(cy + dy)) - top,
    );
  }
}
