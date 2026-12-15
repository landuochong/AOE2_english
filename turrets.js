// The supplied sprites have asymmetric transparent margins. Coordinates below
// are in the source image, shared by map, inspection card and volley effects.
const towerStyles = [
  {
    path: "art/towers/east.png",
    width: 462,
    height: 464,
    foot: [309, 414],
    ports: [
      [249, 209],
      [376, 207],
    ],
    extras: [
      [213, 191],
      [413, 189],
    ],
  },
  {
    path: "art/towers/west.png",
    width: 395,
    height: 445,
    foot: [287, 394],
    ports: [
      [287, 152],
      [350, 138],
      [224, 139],
    ],
    extras: [[372, 109]],
  },
];
function towerStyle() {
  return towerStyles[g.n === 0 ? 0 : 1];
}
function towerScale(b) {
  return [172, 190, 209][tier(b) - 3] / towerStyle().height;
}
function towerTop(b) {
  return towerStyle().foot[1] * towerScale(b);
}
const towerCycle = 6;
const flightTime = 0.94;
const shotInterval = (count) => towerCycle / count;
const gunCount = (b) => (isTurret(b) ? 2 ** (tier(b) - 3) : 0);
function volleyLayout(b, shot) {
  const { foot, ports, extras } = towerStyle();
  const scale = towerScale(b);
  return ports
    .concat(extras)
    .slice(0, shot?.count ?? gunCount(b))
    .map(([x, y], i) => ({
      dx: (x - foot[0]) * scale,
      dy: (y - foot[1]) * scale,
      age: shot
        ? g.time - shot.start - i * shotInterval(shot.count ?? 1)
        : Infinity,
    }));
}
function paintTower(ctx, im, b, x, y, scale) {
  const { foot, ports, extras } = towerStyle();
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-foot[0], -foot[1]);
  ctx.drawImage(im, 0, 0);
  const count = gunCount(b);
  // Draped pennants close the unused gallery openings.
  for (const [u, v] of ports.slice(count)) {
    ctx.save();
    ctx.translate(u, v);
    ctx.transform(1, u < foot[0] ? 0.32 : -0.32, 0, 1, 0, 0);
    ctx.fillStyle = nations[g.n][1];
    ctx.strokeStyle = "#e6b465";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-21, -27);
    ctx.lineTo(21, -27);
    ctx.lineTo(21, 23);
    ctx.lineTo(0, 40);
    ctx.lineTo(-21, 23);
    ctx.closePath();
    ctx.fill();
    const folds = ctx.createLinearGradient(-21, 0, 21, 0);
    ["#190e06a8", "#ffc87520", "#160a0755", "#edd39c20", "#160a0777"].forEach(
      (color, i) => folds.addColorStop(i / 4, color),
    );
    ctx.fillStyle = folds;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fac975";
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
  for (const [u, v] of extras.slice(0, Math.max(0, count - ports.length))) {
    const [sx, sy] = ports[u < foot[0] ? 0 : 1];
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(u, v, 17, 14, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(im, sx - 17, sy - 14, 34, 28, u - 17, v - 14, 34, 28);
    ctx.restore();
  }
  ctx.restore();
}
function turret(x, y, b) {
  const im = picture(towerStyle().path);
  if (!im.naturalWidth) return;
  shadow(x, y + 3, 46, 18, 0.58);
  paintTower(c, im, b, x, y, towerScale(b));
}
function towerPreview(b) {
  const canvas = $("towerCard"),
    style = towerStyle(),
    im = picture(style.path);
  const draw = () =>
    paintTower(canvas.getContext("2d"), im, b, 210, 368, 408 / style.height);
  if (im.naturalWidth) draw();
  else
    im.addEventListener(
      "load",
      () => {
        if (canvas.isConnected) draw();
      },
      { once: true },
    );
}
function isTurret(b) {
  return b[0] === 5 && tier(b) >= 3;
}
function demoShot(b) {
  if (!g.b.includes(b) || !isTurret(b)) return;
  const active = b[4]?.shot;
  if (active && g.time - active.start < towerCycle) {
    $("modal").close();
    if (paused) pause();
    return toast(
      "本轮尚未结束，" +
        Math.ceil(towerCycle - (g.time - active.start)) +
        " 秒后可再次试射",
    );
  }
  $("modal").close();
  if (paused) pause();
  const direction = b[1] + 275 < world.right ? 1 : -1;
  const target = [232, -232, 175, -175]
    .flatMap((dx) => [54, 0, -74].map((dy) => [b[1] + dx, b[2] + dy]))
    .find(
      ([x, y]) =>
        onLand(x, y) &&
        !nearby(x, y) &&
        Math.hypot(x - g.x, y - g.y) > 78 &&
        g.b.every(([, a, h]) => Math.hypot(a - x, h - y) > 100),
    ) ?? [b[1] + direction * 200, b[2]];

  cx = (b[1] + target[0]) / 2;
  cy = b[2] - 40;
  z = Math.min(
    1.45,
    innerWidth / 390 / Math.max(innerWidth / 1300, innerHeight / 820),
  );
  zoom(1);
  b[4] ??= {};
  b[4].shot = {
    start: g.time,
    count: gunCount(b),
    x: target[0],
    y: target[1],
    demo: true,
  };
}
function tickTurrets() {
  for (const b of g.b) {
    if (!isTurret(b)) continue;
    const supporting =
      siege &&
      g.q === 8 &&
      Math.hypot(b[1] - missions[8][4], b[2] - missions[8][5]) <= 720;
    let shot = b[4]?.shot;
    if (shot && !shot.demo && !supporting) {
      delete b[4].shot;
      continue;
    }
    let start = g.time;
    if (shot) {
      const count = shot.count ?? 1;
      const age = g.time - shot.start;
      shot.hits ??= shot.hit ? count : 0;
      while (
        shot.hits < count &&
        age >= flightTime + shot.hits * shotInterval(count)
      ) {
        shot.hits++;
        if (!shot.demo && siege && g.q === 8)
          siege = Math.max(0.001, siege - 0.65);
      }
      shot.hit = shot.hits === count;
      if (age >= towerCycle) {
        // Preserve the cycle boundary even when a frame runs slightly late.
        start = shot.start + towerCycle;
        delete b[4].shot;
        shot = null;
      }
    }
    if (!shot && supporting) {
      b[4] ??= {};
      b[4].shot = {
        start,
        count: gunCount(b),
        x: missions[8][4],
        y: missions[8][5] - 58,
      };
    }
  }
}
function burst(x, y, t, size) {
  if (t < 0 || t >= 0.68) return;
  const p = t / 0.68;
  c.save();
  c.globalAlpha = 1 - p;
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      d = size * (0.2 + p) * (0.55 + (i % 4) * 0.21);
    oval(
      x + d * Math.cos(a),
      y + d * Math.sin(a) * 0.64 - p * 30,
      size * (0.15 + p * 0.23),
      size * (0.15 + p * 0.23),
      i % 2 ? "#756259b0" : "#c7b699b0",
    );
  }
  const r = size * (0.4 + Math.sin(p * Math.PI));
  const glow = c.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, "#ffffe7");
  glow.addColorStop(0.25, "#ffe470");
  glow.addColorStop(0.52, "#ff8120c9");
  glow.addColorStop(1, "#ff440000");
  oval(x, y, r, r, glow);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      d = size * (0.2 + p * 1.8) * (0.45 + (i % 4) * 0.18);
    line(
      "#ffd76a",
      2,
      x + d * Math.cos(a),
      y + d * Math.sin(a),
      x + d * 1.16 * Math.cos(a),
      y + d * 1.16 * Math.sin(a),
    );
  }
  c.restore();
}
function drawVolley() {
  for (const b of g.b) {
    const shot = b[4]?.shot;
    if (!isTurret(b) || !shot) continue;
    const { x, y } = shot;
    if (shot.demo && !shot.hit) {
      for (let r of [22, 14, 6])
        oval(x, y, r, r * 0.46, r === 14 ? "#fff1bb" : "#b44326");
    }
    for (const { dx, dy, age } of volleyLayout(b, shot)) {
      if (age < 0 || age >= flightTime + 0.68) continue;
      const u = b[1] + dx,
        v = b[2] + dy;
      burst(u, v, age, 24);
      if (age < flightTime) {
        const p = age / flightTime;
        const point = (f) => [
          u + (x - u) * f,
          v + (y - v) * f - 4 * f * (1 - f) * 62,
        ];
        for (let i = 10; i > 0; i--) {
          const [a, h] = point(Math.max(0, p - i * 0.011));
          oval(
            a,
            h,
            6 - i * 0.38,
            6 - i * 0.38,
            "rgba(255,179,54," + (1 - i / 11) + ")",
          );
        }
        const [a, h] = point(p);
        shadow(a, b[2] + (y - b[2]) * p, 12, 6, 0.5);
        oval(a, h, 7, 7, "#ffcf5e");
        oval(a, h, 5.8, 5.8, "#252028");
        oval(a - 2, h - 2, 2, 2, "#ada296");
      } else burst(x, y, age - flightTime, 39);
    }
  }
}
