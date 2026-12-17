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
  const s = towerScale(b),
    [u, v] = towerStyle().foot;
  paintTower(c, im, b, x, y, s);
  coverImage(im, x - u * s, y - v * s, im.width * s, im.height * s, y);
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
// Distances use world coordinates, like the survey grid. A shot stores its
// landing point at launch; the occupants of the circle are sampled at impact.
const towerRange = 12 * 60;
const splashRadius = 42;
const flightSeconds = (distance) => 0.32 + distance / 660;
const towerSupportLimit = 0.15;
const towerHitSeconds = 0.18;
const inReach = (b, p) => Math.hypot(p.x - b[1], p.y - b[2]) <= towerRange;
let rangeView = null;
function showReach(b) {
  $("modal").close();
  rangeView = { b, until: performance.now() + 9000 };
  cx = b[1];
  cy = b[2];
  z =
    Math.min(innerWidth * 0.9, innerHeight * 0.77) /
    (towerRange * 2 * Math.max(innerWidth / 1300, innerHeight / 820));
  zoom(1);
  toast("外圈为射程 12 格 · 小圈为落点范围 0.7 格");
}
function markArea(x, y, r, color, fill) {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 2 / S;
  c.strokeStyle = color;
  c.stroke();
  c.restore();
}
function drawReach() {
  if (!rangeView) return;
  const { b, until } = rangeView;
  if (!g.b.includes(b) || performance.now() > until) {
    rangeView = null;
    return;
  }
  markArea(b[1], b[2], towerRange, "#ffd779", "#ffcf4518");
  markArea(
    b[1] + towerRange * 0.45,
    b[2],
    splashRadius,
    "#ffaf74",
    "#e2553044",
  );
}
// A patrol follows a short strip of dry ground. The two riders move separately.
function makePatrol(x, y, start, demo = false) {
  const centers = demo
    ? [
        [0, 0],
        [0, 40],
        [0, -40],
      ]
    : [
        [0, 94],
        [0, -99],
        [112, 32],
        [-118, 36],
        [0, 62],
      ];
  for (const [u, v] of centers)
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ])
      for (const span of [100, 68, 48]) {
        const clear = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].every(
          (f) => onLand(x + u + dx * f * span, y + v + dy * f * span),
        );
        if (clear)
          return { x: x + u, y: y + v, dx, dy, span, start, hp: [3, 3] };
      }
  return null;
}
function ridersAt(route, time) {
  if (!route) return [];
  const { x, y, dx, dy, span, start, hp } = route;
  return hp.flatMap((life, i) => {
    if (!life) return [];
    const phase = (time - start) * (i ? 0.64 : 1.97) + (i ? 0.28 : 0);
    const along = Math.sin(phase) * span * (i ? 0.53 : 1),
      side = i ? 17 : -10;
    const dir = Math.sign(Math.cos(phase));
    return [
      {
        x: x + along * dx - side * dy,
        y: y + along * dy + side * dx,
        id: i,
        distance: patrolDistance(phase, span * (i ? 0.53 : 1)),
        dir: facing(dx * dir, dy * dir),
      },
    ];
  });
}
function damageRider(route, id) {
  route.hp[id]--;
  (route.lastHitAt ??= {})[id] = g.time;
}
function drawPatrol(route) {
  if (route?.flash)
    burst(route.flash.x, route.flash.y, g.time - route.flash.t, 12);
  for (const p of ridersAt(route, g.time)) {
    if (p.id === route.focus) oval(p.x, p.y, 26, 9, "#ff9c48af");
    drawRider("cavalry", p.x, p.y, p.dir, g.time, p.distance);
    if (!showHitBar(route.lastHitAt?.[p.id])) continue;
    rect(p.x - 16, p.y - 65, 32, 5, "#2e1b17");
    rect(p.x - 15, p.y - 64, 10 * route.hp[p.id], 3, "#ff7251");
  }
}
function demoShot(b, moving = false) {
  if (!g.b.includes(b) || !isTurret(b)) return;
  const active = b[4]?.shot;
  $("modal").close();
  if (paused) pause();
  if (active && g.time - active.start < towerCycle)
    return toast(
      "本轮尚未结束，" +
        Math.ceil(towerCycle - (g.time - active.start)) +
        " 秒后可再次试射",
    );
  let target, patrol;
  for (const dx of [232, -232, 175, -175, 0])
    for (const dy of [54, 0, -74, 145, -145]) {
      if (target) continue;
      const x = b[1] + dx,
        y = b[2] + dy;
      if (
        !onLand(x, y) ||
        nearby(x, y) ||
        Math.hypot(x - g.x, y - g.y) < 78 ||
        g.b.some(([, a, h]) => Math.hypot(a - x, h - y) < 100)
      )
        continue;
      if (moving && !(patrol = makePatrol(x, y, g.time, true))) continue;
      target = { x, y };
    }
  if (!target && moving) return toast("附近没有可供骑兵演练的空地");
  target ??= { x: b[1] + (b[1] + 275 < world.right ? 200 : -200), y: b[2] };
  rangeView = null;
  cx = (b[1] + target.x) / 2;
  cy = (b[2] + target.y) / 2 - 40;
  z = Math.min(
    1.45,
    innerWidth /
      (moving ? 560 : 390) /
      Math.max(innerWidth / 1300, innerHeight / 820),
  );
  zoom(1);
  b[4] ??= {};
  b[4].shot = {
    start: g.time,
    count: gunCount(b),
    ...target,
    demo: true,
    patrol,
  };
  advanceVolley(b, b[4].shot);
}
function volleyTargets(shot, time) {
  if (shot.demo)
    return shot.patrol
      ? ridersAt(shot.patrol, time)
      : [{ x: shot.x, y: shot.y, id: "mark" }];
  const targets = ridersAt(g.roadPatrol, time);
  targets.push({ x: missions[8][4], y: missions[8][5], id: "post" });
  return targets;
}
function impact(shot, ball, time) {
  const victims = volleyTargets(shot, time).filter(
    (p) => Math.hypot(p.x - ball.x, p.y - ball.y) <= splashRadius,
  );
  ball.victims = victims.map((p) => p.id);
  const patrol = shot.demo ? shot.patrol : g.roadPatrol;
  for (const p of victims)
    if (typeof p.id === "number") damageRider(patrol, p.id);
  if (!victims.length) return;
  shot.hits++;
  if (shot.demo || !siege || g.q !== 8) return;
  const spent = g.towerCredit ?? 0;
  const credit = Math.max(
    0,
    Math.min(
      towerHitSeconds,
      siegeLength * towerSupportLimit - spent,
      siege - 0.001,
    ),
  );
  g.towerCredit = spent + credit;
  siege -= credit;
}
function advanceVolley(b, shot) {
  shot.count ??= 1;
  shot.hits ??= shot.hit ? shot.count : 0;
  // Older saves only stored the number of resolved impacts.
  shot.balls ??= Array(shot.hits).fill(null);
  for (let i = 0; i < shot.count; i++) {
    const launch = shot.start + i * shotInterval(shot.count);
    if (g.time < launch) break;
    if (i >= shot.balls.length) {
      const available = volleyTargets(shot, launch).filter((p) =>
        inReach(b, p),
      );
      const target =
        available.find((p) => p.id === (i % 2 ? "post" : 0)) ?? available[0];
      shot.balls.push(
        target
          ? {
              x: target.x,
              y: target.y,
              duration: flightSeconds(
                Math.hypot(target.x - b[1], target.y - b[2]),
              ),
            }
          : null,
      );
    }
    const ball = shot.balls[i];
    if (ball && !ball.victims && g.time >= launch + ball.duration)
      impact(shot, ball, launch + ball.duration);
  }
  shot.hit =
    shot.balls.length === shot.count &&
    shot.balls.every((ball) => !ball || ball.victims);
}
function tickTurrets() {
  for (const b of g.b) {
    if (offline(b) || !isTurret(b)) continue;
    const battle = siege && g.q === 8;
    let shot = b[4]?.shot,
      start = g.time;
    if (shot && !shot.demo && !battle) {
      delete b[4].shot;
      continue;
    }
    if (shot) {
      advanceVolley(b, shot);
      if (g.time + 1e-8 < shot.start + towerCycle) continue;
      start = shot.start + towerCycle;
      delete b[4].shot;
    }
    if (!battle) continue;
    const next = { start, count: gunCount(b) };
    if (!volleyTargets(next, g.time).some((p) => inReach(b, p))) continue;
    b[4] ??= {};
    b[4].shot = next;
    advanceVolley(b, next);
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
  if (siege) drawPatrol(g.roadPatrol);
  for (const b of g.b) {
    const shot = b[4]?.shot;
    if (!isTurret(b) || !shot) continue;
    const { x, y } = shot;
    if (shot.patrol) drawPatrol(shot.patrol);
    if (shot.demo && !shot.patrol && !shot.hit) {
      for (let r of [22, 14, 6])
        oval(x, y, r, r * 0.46, r === 14 ? "#fff1bb" : "#b44326");
    }
    for (const [i, { dx, dy, age }] of volleyLayout(b, shot).entries()) {
      const ball = shot.balls?.[i];
      if (!ball || age < 0 || age >= ball.duration + 1.02) continue;
      const { x, y, duration: flightTime, victims } = ball;
      if (age < flightTime + 0.42)
        markArea(
          x,
          y,
          splashRadius,
          "#ffc576",
          victims?.length ? "#ff873f77" : "#da6c3924",
        );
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
      } else {
        burst(x, y, age - flightTime, splashRadius);
        if (shot.patrol || (g.roadPatrol && !shot.demo))
          tag(
            x,
            y + 62,
            victims?.length ? "命中 " + victims.length + " 个目标" : "落空",
          );
      }
    }
  }
}
