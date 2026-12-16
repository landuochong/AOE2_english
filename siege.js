// River Valley uses the road objective's remaining progress as outpost durability.
// Keep damage overlays independent of the building sprite and of the save format.
function damageStage(loss) {
  return loss >= 0.72 ? 3 : loss >= 0.46 ? 2 : loss >= 0.21 ? 1 : 0;
}
function buildingDamage(x, y, loss, t, scale = 1) {
  const stage = damageStage(loss);
  if (!stage) return;
  at(x, y, scale, () => {
    for (const [i, [u, v]] of [
      [-15, -63],
      [15, -40],
      [8, -85],
      [-9, -23],
    ].entries()) {
      if (i >= stage + 1) break;
      const clock = t + i * 2.71;
      for (let j = 0; j < 7; j++) {
        const f = (clock * 0.77 + j / 7) % 1;
        const a = u + f * (12 + 7 * Math.sin(clock * 2 + j)),
          h = v - 6 - f * (39 + stage * 18);
        const r = (4 + f * 13) * (1 + stage * 0.12);
        const smoke = c.createRadialGradient(a, h, 0, a, h, r);
        smoke.addColorStop(0, `rgba(39,32,29,${(1 - f) * 0.59})`);
        smoke.addColorStop(1, "#463b3600");
        oval(a, h, r, r, smoke);
      }
      if (i >= stage - 1 && stage < 3) continue;
      const glow = c.createRadialGradient(u, v, 1, u, v, 25);
      glow.addColorStop(0, "#ff981fbb");
      glow.addColorStop(1, "#ff4d0000");
      oval(u, v, 25, 25, glow);
      for (let j = 0; j < 5; j++) {
        const f = (clock * 1.75 + j * 0.23) % 1;
        const a = u + Math.sin(j * 7 + clock * 5) * 6 + f * 3,
          h = v - f * (13 + stage * 4);
        const w = (1 - f) * 6 + 1;
        c.fillStyle = f > 0.65 ? "#fa4c0bd9" : f > 0.3 ? "#ff9b16" : "#fff6a4";
        c.beginPath();
        c.moveTo(a - w, h);
        c.quadraticCurveTo(
          a - w,
          h - 4,
          a + 4 * Math.sin(clock * 9 + j),
          h - 2.4 * w,
        );
        c.quadraticCurveTo(a + w * 2, h + 6, a - w, h);
        c.fill();
        oval(a + f * 9, h - f * 14, 1, 1.6, "#ffde75");
      }
    }
  });
}
function siegeStone(x, y, r) {
  const fill = c.createRadialGradient(x - r * 0.38, y - r * 0.48, 0, x, y, r);
  fill.addColorStop(0, "#d1c4a2");
  fill.addColorStop(0.55, "#746c62");
  fill.addColorStop(1, "#322c28");
  oval(x, y, r, r, fill);
}
function siegeCart(x, y, scale, phase = null) {
  const packed = phase === null;
  const image = picture(
    packed ? "art/patrol/wagon.png" : "art/patrol/cart.png",
  );
  if (image.naturalWidth) {
    at(x, y, scale, () => {
      shadow(0, 0, packed ? 65 : 48, 15, 0.67);
      if (packed) {
        c.drawImage(image, -82, -103, 164, 164);
        return;
      }
      const frame =
        phase < 0.17
          ? Math.floor((phase * 4) / 0.17)
          : Math.min(11, 4 + Math.floor(((phase - 0.17) * 8) / 0.83));
      c.drawImage(
        image,
        (frame % 4) * 384,
        Math.floor(frame / 4) * 384,
        384,
        384,
        -66,
        -92,
        132,
        132,
      );
    });
    return true;
  }
  at(x, y, scale, () => {
    shadow(0, 0, 57, 16, 0.8);
    function beam(x1, y1, x2, y2, w) {
      line("#342317", w + 2, x1, y1, x2, y2);
      line("#986036", w, x1, y1, x2, y2);
      line("#ebbf79", w * 0.25, x1, y1 - w * 0.28, x2, y2 - w * 0.28);
    }
    function wheel(x, y) {
      oval(x, y, 11, 12, "#292723");
      oval(x, y, 9, 10, "#b47b42");
      oval(x, y, 7, 8, "#392419");
      for (let j = 0; j < 4; j++) {
        const dx = 7 * Math.cos(j * 0.785),
          dy = 8 * Math.sin(j * 0.785);
        line("#d09b5a", 1.6, x - dx, y - dy, x + dx, y + dy);
      }
      oval(x, y, 3.3, 3.3, "#48352a");
      oval(x - 1, y - 1, 1.8, 1.8, "#d2c4a2");
    }
    wheel(-30, -15);
    wheel(15, -18);
    poly("#5d3d25", -41, -22, 21, -26, 39, -15, -23, -10);
    for (let j = 0; j < 6; j++)
      beam(-40 + j * 11, -22 - j * 0.7, -23 + j * 11, -11 - j * 0.7, 6);
    beam(-39, -21, 26, -26, 6);
    beam(-24, -10, 39, -15, 7);
    beam(-25, -21, 3, -45, 5);
    beam(3, -45, 22, -23, 5);
    const swing =
      Math.min(1, phase / 0.17) *
      Math.min(1, Math.max(0, (0.84 - phase) / 0.4));
    const a = -2.97 + swing * 1.9;
    const u = 6 + 46 * Math.cos(a),
      v = -28 + 46 * Math.sin(a);
    beam(12, -24, u, v, 6);
    oval(u, v, 11, 6, "#46291a");
    oval(u, v - 2, 10, 4, "#cf9251");
    if (phase < 0.17 || phase > 0.91) siegeStone(u, v - 5, 7);
    beam(-12, -11, 12, -40, 6);
    beam(12, -40, 31, -15, 6);
    beam(2, -45, 12, -40, 5);
    oval(12, -39, 4, 4, "#403933");
    oval(11, -40, 2, 2, "#ede0ae");
    poly(N()[1], -10, -15, 4, -16, 4, -7, -2, -2, -10, -6);
    line("#f1ce86", 1, -9, -7, -2, -3, 4, -8);
    wheel(-15, -5);
    wheel(27, -8);
  });
}
// Eight directions, four rolling frames, then five frames for the impact cycle.
function drawRam(x, y, angle = 315, distance = 0, stroke = null) {
  const im = picture("art/ram.png");
  if (!im.naturalWidth) return;
  const row = ((Math.round(angle / 45) % 8) + 8) % 8;
  const col =
    stroke === null ? Math.floor(distance / 3) % 4 : 4 + Math.round(4 * stroke);
  const size = 148;
  shadow(x, y, 38, 12, 0.58);
  c.drawImage(
    im,
    col * 256,
    row * 256,
    256,
    256,
    x - size / 2,
    y - size * (0.5 + 1.1 / 9),
    size,
    size,
  );
}
const ramDelay = 0.72,
  ramPeriod = 1.6;
function ramHitsAt(elapsed) {
  return elapsed < ramDelay
    ? 0
    : 1 + Math.floor((elapsed - ramDelay) / ramPeriod);
}
// Only the simulation can advance the mission. Replaying the animation is free.
function tickRam() {
  if (g.roadStart == null || g.q !== 8 || !siege) return;
  const hits = ramHitsAt(g.time - g.roadStart);
  if (hits <= (g.ramHits || 0)) return;
  const fresh = hits - (g.ramHits || 0);
  g.ramHits = hits;
  const count = machines("cart");
  if (count)
    siege = Math.max(
      0,
      siege - fresh * siegeLength * Math.min(0.18, 0.1 + 0.04 * (count - 1)),
    );
}
function ramScene(x, y, elapsed) {
  const age = elapsed - ramDelay;
  const phase = ((age % ramPeriod) + ramPeriod) % ramPeriod;
  const approach = Math.max(0, 1 - elapsed / 0.48);
  const stroke =
    phase < 0.52
      ? 1 - stride(phase / 0.52)
      : phase > ramPeriod - 0.24
        ? stride((phase - ramPeriod + 0.24) / 0.24)
        : 0;
  const offset = 30 * approach + 4 * (1 - stroke);
  drawRam(
    x - 60 - offset,
    y + 24 + offset * 0.5,
    45,
    30 * (1 - approach),
    approach ? null : stroke,
  );
  if (age >= 0) burst(x - 11, y - 17, phase, 17);
}

function roadScene(
  x,
  y,
  loss,
  t,
  elapsed,
  withCatapult,
  rehearsal = false,
  withRam = false,
) {
  buildingDamage(x, y, loss, t);
  if (withCatapult) drawCatapultScene(x, y, elapsed, rehearsal);
  if (withRam) ramScene(x, y, elapsed);
}
function drawCatapultScene(x, y, elapsed, rehearsal) {
  const phase = (elapsed % 2) / 2;
  const [dx, dy] = rehearsal
    ? [-154, 14]
    : ([
        [-137, 78],
        [-115, 104],
        [-152, 40],
        [-110, -48],
        [-92, 72],
      ].find(([u, v]) =>
        [-29, 0, 29].every((d) => onLand(x + u + d, y + v)),
      ) ?? [-92, 72]);
  const a = x + dx,
    h = y + dy;
  const rendered = siegeCart(a, h, 1, phase);
  const f = (phase - 0.17) / 0.43;
  if (f >= 0 && f < 1) {
    const startX = a + (rendered ? 4 : 28),
      startY = h - (rendered ? 46 : 73);
    const sx = startX + (x - startX) * f,
      sy = startY + (y - 60 - startY) * f - 205 * f * (1 - f);
    shadow(sx, h - dy * f, 10, 4);
    siegeStone(sx, sy, 7);
  }
  burst(x, y - 60, (phase - 0.6) * 2, 22);
}
function previewRoad(b) {
  const modal = $("modal");
  modal.innerHTML =
    '<article id="improve"><b>攻城演练 · 夺回商路</b><canvas id="roadDemo" width="900" height="540" style="display:block;width:100%;margin:12px auto;border-radius:8px"></canvas><small>循环演示受损、冒烟与起火。演练不消耗资源，不影响任务。</small><button id="backCastle">返回城堡</button></article>';
  $("backCastle").onclick = () => improvement(b);
  const ram = !!b[4]?.cart,
    catapult = !!b[4]?.catapult;
  const screen = $("roadDemo"),
    start = performance.now();
  function draw(now) {
    if (!modal.open || !screen.isConnected) return;
    const prev = c;
    c = screen.getContext("2d");
    c.setTransform(3, 0, 0, 3, 0, 0);
    try {
      const t = ((now - start) / 1000) % 8;
      rect(0, 0, 300, 180, c.createPattern(sprites.grass[0], "repeat"));
      const x = catapult ? 221 : 187;
      const hits =
        (ram ? ramHitsAt(t) : 0) + (catapult ? Math.floor((t + 0.8) / 2) : 0);
      const loss = hits / (Number(ram) * 5 + Number(catapult) * 4);
      house(5, x, 121, "#563636", t);
      roadScene(x, 121, loss, t, t, catapult, true, ram);
    } finally {
      c = prev;
    }
    requestAnimationFrame(draw);
  }
  draw(start);
}
