// Facing in the source sprites starts at east and advances counterclockwise.
function facing(dx, dy) {
  return ((Math.round((Math.atan2(-dy * 1.4, dx) * 4) / Math.PI) + 8) % 8) * 45;
}
function aboard(x, y) {
  if (!passage(x, y)) return false;
  sprite("boat", x, y + 19, 0.78);
  return true;
}
function woodCarrier(x, y, angle, distance, size) {
  if (aboard(x, y)) return;
  shadow(x, y, 13 * size, 5 * size, 0.58);
  actorFrame(
    c,
    "porter",
    x,
    y,
    angle,
    distance === null ? null : distance / (size * 33),
    size * 53,
  );
}
function villager(
  x,
  y,
  angle,
  distance = null,
  sex = "male",
  size = 1.28,
  cargo = false,
) {
  if (aboard(x, y)) return;
  if (cargo === 8) return woodCarrier(x, y, angle, distance, size);
  const walking = distance !== null;

  const phase = walking ? distance / (size * 29) : 0;
  shadow(x, y, 13 * size, 5 * size, 0.58);
  actorFrame(c, sex, x, y, angle, walking ? phase : null, size * 53);
  if (cargo) {
    const side = Math.cos((angle * Math.PI) / 180);
    const lift = Math.sin(phase * Math.PI * 4) * 1.1;
    c.drawImage(items[cargo], x - 10 - side * 6, y - 31 + lift, 19, 19);
  }
}
const items = {};
function townName(town) {
  const index = g.b.filter((b) => b[0] === 0).indexOf(town);
  return index ? "分城 " + index : "主城";
}
function townCenter(town) {
  const [, x, y, rank = 0] = town;
  const { height, bottom } = centerShape(g.n, rank);
  estate(branch, x, y, g.time, g.n, rank);
  const label = y + bottom - height - 20;
  c.save();
  c.fillStyle = "#182a27ed";
  c.strokeStyle = "#efc979";
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(x - 80, label - 14, 160, 28, 6);
  c.fill();
  c.stroke();
  c.fillStyle = N()[1];
  c.fillRect(x - 74, label - 8, 4, 16);
  c.textAlign = "center";
  c.fillStyle = "#ffe2a5";
  c.font = "bold 14px system-ui";
  c.fillText(
    townName(town) + " · " + (rank + 1) + "级 " + stages[rank],
    x + 3,
    label + 5,
  );
  c.restore();
}
function townDoor(x, y) {
  let best = Infinity,
    door;
  for (const [k, u, v] of g.b) {
    if (k !== 0) continue;
    const d = Math.hypot(x - u, y - v - 60);
    if (d < best) {
      best = d;
      door = [u, v + 60];
    }
  }
  return door;
}
function townAt(x, y) {
  return g.b.find(([k, u, v, rank = 0]) => {
    if (k !== 0) return false;
    const { width, height, bottom } = centerShape(g.n, rank);
    const dx = Math.abs(x - u),
      dy = y - v,
      top = bottom - height;
    if (dy < top) return dx <= 80 && dy >= top - 34;
    return dx <= width / 2 && dy <= bottom - 0.35 * dx;
  });
}
// A short acceleration and braking interval keeps most of the journey at walking speed.
function stride(f) {
  const a = 0.12;
  if (f < a) return (f * f) / (2 * a * (1 - a));
  if (f > 1 - a) return 1 - stride(1 - f);
  return (f - a / 2) / (1 - a);
}
const bridgePaths = new Map();
function pathTo(x, y, origin = townDoor(x, y)) {
  if (coastalMap() || x > 925 || x < -300 || origin[0] !== 575) {
    const key = [...origin, x, y].join(",");
    if (!bridgePaths.has(key)) {
      if (bridgePaths.size > 256) bridgePaths.clear();
      bridgePaths.set(key, landRoute(...origin, x, y, true));
    }
    return bridgePaths.get(key);
  }
  const points = [origin];
  if (y < 355) points.push([x < 575 ? 463 : 687, 387]);
  points.push([x, y]);
  return makeRoute(points);
}
function makeRoute(points) {
  let length = 0;
  const legs = points.slice(1).map(([u, v], i) => {
    const [a, b] = points[i],
      dx = u - a,
      dy = v - b;
    const d = Math.max(0.001, Math.hypot(dx, dy));
    length += d;
    return { a, b, dx, dy, d };
  });
  return { legs, length };
}
function routePoint(route, distance, dir = 1) {
  let left = distance;
  for (const leg of route.legs) {
    const { a, b, dx, dy, d } = leg;
    if (left <= d + 0.0001) {
      return {
        x: a + (dx * left) / d,
        y: b + (dy * left) / d,
        face: facing(dx * dir, dy * dir),
      };
    }
    left -= d;
  }
}
function walkPath(route, f, sex, size, cargo) {
  const back = f > 1;
  const distance = stride(back ? 2 - f : f) * route.length;
  const point = routePoint(route, distance, back ? -1 : 1);
  villager(
    point.x,
    point.y,
    point.face,
    back ? route.length - distance : distance,
    sex,
    size,
    cargo,
  );
}
// One permanent worker per mill. The building index stays stable in the append-only save.
function tickMills(dt) {
  if (dt <= 0) return;
  let changed = false;
  for (const [id, [kind, x, y]] of g.b.entries()) {
    if (kind !== 3) continue;
    let trip = g.millTrips[id];
    if (!trip) {
      const node = nearestTree(available(0, true), x, y);
      if (node == null) continue;
      const route = forestRoute(node, x, y + 24);
      const { a, b } = route.legs[0];
      const { dest, route: haul } = delivery(a, b, 0);
      const back =
        dest.x === x && dest.y === y + 24
          ? null
          : landRoute(dest.x, dest.y, x, y + 24, true);
      trip = g.millTrips[id] = {
        dest,
        haul,
        back,
        haulTime: haul.length / 46 + 0.4,
        i: 0,
        node,
        route,
        travel: route.length / 46 + 0.4,
        t: 0,
      };
    }
    trip.t += dt;
    if (!trip.harvested && trip.t >= trip.travel + 4) {
      harvest(trip);
      changed = true;
    }
    const arrival = trip.travel + 4 + (trip.haulTime ?? trip.travel);
    if (!trip.delivered && trip.t >= arrival) {
      g.resources[0].buffer += deposits[0].units;
      trip.delivered = true;
      changed = true;
    }
    // Allow the mill to process its load before dispatching the next worker.
    const cycle = (5 * deposits[0].units) / output(g.b[id]);
    if (
      trip.delivered &&
      trip.t >= Math.max(cycle, arrival + 2 + (trip.back?.length ?? 0) / 46)
    )
      delete g.millTrips[id];
  }
  if (changed) {
    stock();
    if (!move && !siege) save();
  }
}
function drawMillWorkers() {
  for (const [id, [kind, x, y]] of g.b.entries()) {
    if (kind !== 3) continue;
    const trip = g.millTrips[id];
    if (trip?.delivered && trip.back) {
      const elapsed = trip.t - trip.travel - 4 - trip.haulTime;
      if (elapsed < trip.back.length / 46) {
        walkPath(
          trip.back,
          (Math.max(0, elapsed) * 46) / trip.back.length,
          "logger",
          1.13,
        );
        continue;
      }
    }
    if (!trip || trip.delivered) {
      villager(x - 8, y + 24, 315, null, "logger", 1.13);
      continue;
    }
    const { route, t, travel } = trip;
    if (t < travel) walkPath(route, 1 + t / travel, "logger", 1.13);
    else if (!trip.harvested) {
      const { a, b } = route.legs[0];
      shadow(a, b, 15, 6);
      actorFrame(c, "forester", a, b, 45, ((t - travel) * 1.35) % 1, 1.26 * 53);
    } else
      walkPath(
        trip.haul ?? route,
        (t - travel - 4) / (trip.haulTime ?? travel),
        "logger",
        1.13,
        8,
      );
  }
}
// Production remains on the five-second economy tick. Reuse the same
// receiving doors for transport animations until the building list changes.
const freightCache = new WeakMap();
function freightDoor(source, item) {
  let entry = freightCache.get(source);
  if (entry?.size !== g.b.length) {
    const [kind, x, y] = source;
    const [u, v] = kind === 20 ? entrance(source) : [x, y + 29];
    const { dest } = delivery(u, v, item, kind === 20, source);
    entry = { size: g.b.length, door: [dest.x, dest.y] };
    freightCache.set(source, entry);
  }
  return entry.door;
}
function residents(t) {
  drawMillWorkers();
  for (let i = 0; i < Math.min(20, g.r[3] - soldiers() - 1); i++) {
    const source = g.b[1 + (i % (g.b.length - 1))] || g.b[0];
    const [kind, x, y] = source;
    if (kind === 3) continue;
    if (kind === 4 && !supply(1, 1, false)) {
      villager(x - 12, y + 25, 315, null, "male", 1.13);
      continue;
    }
    const [ox, oy] = townDoor(x, y);
    const cargo = { 2: 5, 4: 52, 19: 13, 20: 28 }[kind];
    const origin = cargo
      ? freightDoor(source, kind === 4 ? 2 : 1)
      : [ox - 37 + (i % 4) * 23, oy - 13 + (i % 3) * 5];
    const [workX, workY] =
      kind === 20 ? entrance(source) : [x + (i % 2 ? 21 : -18), y + 29];
    const route = pathTo(workX, workY, origin);
    const travel = route.length / (38 + (i % 4) * 3) + 0.5;
    const wait = 2.7 + ((i * 1.7) % 4);
    const time = (t + 7.3 * i) % (2 * travel + wait + 3);
    const sex = i % 2 ? "male" : "female";
    if (time < travel) walkPath(route, time / travel, sex, 1.13);
    else if (time < travel + wait)
      villager(workX, workY, i % 2 ? 135 : 45, null, sex, 1.13);
    else if (time < 2 * travel + wait)
      walkPath(route, 1 + (time - travel - wait) / travel, sex, 1.13, cargo);
    else villager(...origin, 225, null, sex, 1.13);
  }
}

function beginBuild(k, x, y) {
  const departure = g.roamed
    ? makeRoute([[g.x, g.y], ...heroPath(x - 28, y + 23)])
    : null;
  g.walk = null;
  g.roamed = false;
  toast("");
  for (const id of Object.keys(g.resources[0].stumps)) {
    const [tx, ty] = treePosition(id);
    if (
      Math.abs(tx - x) + 1.65 * Math.abs(ty - y) <
      (k === branch ? 135 : k === 15 ? 84 : 64)
    )
      delete g.resources[0].stumps[id];
  }
  const route = departure || pathTo(x - 28, y + 23);
  g.build = {
    k,
    x,
    y,
    work: constructionSeconds(k),
    departure,
    t: 0,
    travel: route.length / 55 + 0.45,
  };
  mode = 0;
  gatherMenu = false;
  save();
  ui();
}
function cancelBuild() {
  const b = g.build;
  if (!b || paused) return;
  price[b.k].forEach((v, i) => changeStock("撤销建造", i, v));
  g.build = null;
  save();
  ui();
  toast("已撤销施工，材料全部退回");
}
function buildPanel() {
  $("quest").innerHTML =
    "<em>◆ 营造师 · " +
    names[g.build.k] +
    '</em><h3 id="phase"></h3><progress id="progress" max="1" style="width:100%;accent-color:#eaca78"></progress><p id="eta"></p><button class="gold" onclick="cancelBuild()">取消施工 · 退回材料</button>';
  $("tools").innerHTML =
    '<button onclick="cx=g.build.x;cy=g.build.y;zoom(1)">定位工地</button>';
  tickBuild(0);
}
function tickBuild(dt) {
  const b = g.build;
  b.t += dt;
  const p = Math.max(0, (b.t - b.travel) / (b.work ?? duration[b.k]));
  if (p >= 1) {
    g.b.push(b.k === branch ? [0, b.x, b.y, 0] : [b.k, b.x, b.y]);
    g.build = null;
    settleWaiting();
    if (b.k === 3 || b.k === branch) {
      g.x = b.x;
      g.y = b.y + (b.k === branch ? 60 : 24);
      g.angle = 90;
      g.returning = null;
    } else {
      [g.x, g.y] = townDoor(b.x + 26, b.y + 23);
      g.returning = {
        x: b.x + 26,
        y: b.y + 23,
        start: g.time,
        travel: b.departure
          ? pathTo(b.x + 26, b.y + 23).length / 55 + 0.45
          : b.travel,
      };
    }
    if (M()[0] === b.k) finish();
    else {
      save();
      ui();
      toast(names[b.k] + " 已竣工");
    }
    return;
  }
  const phases =
    b.k === 2 ? ["翻土", "整畦", "播种"] : ["打地基", "搭建框架", "铺设屋顶"];
  $("phase").textContent =
    b.t < b.travel
      ? "运送材料"
      : phases[Math.min(2, Math.floor(p * 3))] +
        " · " +
        Math.floor(p * 100) +
        "%";
  $("progress").value = p;
  $("eta").textContent =
    "预计 " +
    Math.ceil(b.travel + (b.work ?? duration[b.k]) - b.t) +
    " 秒后竣工";
}
function drawBuild() {
  const { x, y, k, t, travel } = g.build;
  const p = Math.max(0, (t - travel) / (g.build.work ?? duration[k]));
  const farm = k === 2;
  const h = Math.round(buildingSize(k) * 0.67);
  at(x, y, 1, () => {
    shadow(0, 0, 76, 36, 0.7);
    poly("#8e6a41", -60, 0, 0, -27, 60, 0, 0, 27);
    for (let n = 0; n < 12; n++) {
      const a = n * 5;
      line(
        n % 2 ? "#745438" : "#a88454",
        3,
        -58 + a,
        -a * 0.45,
        a,
        26 - a * 0.45,
      );
    }
    if (p > 0.27) {
      c.save();
      const reveal = (p - 0.27) / 0.73;
      c.beginPath();
      c.rect(-115, 54 - reveal * (h + 54), 230, (h + 54) * reveal);
      c.clip();
      house(k, 0, 0, N()[1], g.time);
      c.restore();
    }
    const height =
      p > 0.89
        ? 0
        : farm
          ? 5
          : 6 + h * Math.min(1, Math.max(0, (p - 0.22) * 2.4));
    if (p < 0.9)
      for (let side of [-1, 1]) {
        const beam = (x1, y1, x2, y2, w = 4) => {
          line("#55371f", w + 1, x1, y1, x2, y2);
          line("#d2a66b", w * 0.6, x1 - 1, y1 - 1, x2 - 1, y2 - 1);
        };
        for (let j = 0; j < 3; j++)
          beam(side * j * 29, 25 - 13 * j, side * j * 29, 25 - 13 * j - height);
        for (let lift = 0; lift < height; lift += 25)
          beam(0, 24 - lift, side * 58, -2 - lift);
        if (height > 25) beam(0, 22, side * 58, -height);
      }
    if (p < 0.85) for (let i = 0; i < 4; i++) beamLog(i);
  });
  function beamLog(i) {
    line("#6c4120", 5, 34, 20 - i * 4, 64, 7 - i * 4);
    line("#cc9a56", 2, 34, 19 - i * 4, 64, 6 - i * 4);
  }
  if (t < travel)
    walkPath(
      g.build.departure || pathTo(x - 28, y + 23),
      t / travel,
      "male",
      1.35,
      4,
    );
  else {
    const beat = ((t - travel) * 1.25) % 1;

    const step = Math.min(1, Math.max(0, (p - 0.39) / 0.18));
    const u = x - 28 + 54 * stride(step);
    const moving = step > 0 && step < 1;
    if (moving) villager(u, y + 23, 0, 54 * stride(step), "male", 1.32);
    else {
      shadow(u, y + 23, 16, 6);
      actorFrame(c, "worker", u, y + 23, 45, beat, 1.32 * 53);
    }
    if (!moving && beat > 0.45)
      for (let n = 0; n < 5; n++)
        oval(
          u + 12 + n * 2,
          y + 7 - (beat - 0.45) * (24 + n * 5),
          2 + beat * 3,
          2 + beat * 2,
          "#ebce9355",
        );
  }
  const top = y - h - 33;
  rect(x - 54, top, 108, 9, "#241e17");
  rect(x - 52, top + 2, 104 * p, 5, "#ffcd74");
  c.fillStyle = "#1c2925";
  rect(x - 54, top - 23, 108, 23, "#1c2925");
  c.fillStyle = "#ffe0a0";
  c.textAlign = "center";
  c.font = "bold 13px system-ui";
  c.fillText(names[k] + " · " + Math.floor(p * 100) + "%", x, top - 7);
}
