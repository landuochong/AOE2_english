const $ = (id) => document.getElementById(id),
  canvas = $("map"),
  ctx = canvas.getContext("2d"),
  land = document.createElement("canvas");
const world = { left: -1900, top: -400, right: 3750, bottom: 1220 };
land.width = world.right - world.left;
land.height = world.bottom - world.top;
const bounds = [world.left, world.top, land.width, land.height];
// Complete the eastern shore and reflect the outer coast at each cut edge.
// Preserve the original tile iteration order for existing resource IDs.
const frontier = [];
for (const [x, y, t, key, bank] of mapTiles) {
  if (bank !== 1) continue;
  if (x < 215) frontier.push([1850 - x, 822 - y, t, key, -1, -1, -1]);
  if (x > -445) {
    frontier.push([-890 - x, y, t, key, 1, -1, 1]);
    frontier.push([2740 + x, 822 - y, t, key, -1, 1, -1]);
  }
}
let terrain = mapTiles.concat(frontier);
let c = land.getContext("2d"),
  seed = 178,
  rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  R = (n) => rand() * n;
function rect(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function oval(x, y, w, h, f) {
  c.fillStyle = f;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 7);
  c.fill();
}
function poly(f, ...a) {
  c.fillStyle = f;
  c.beginPath();
  for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  c.closePath();
  c.fill();
}
function line(f, w, ...a) {
  c.strokeStyle = f;
  c.lineWidth = w;
  c.beginPath();
  for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  c.stroke();
}
function at(x, y, s, fn) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  fn();
  c.restore();
}
const sprites = {},
  woods = [],
  ground = new Set();
sources.grass = ["art/15009_normal_grass.png"];
sources.dry = ["art/15007_dry_grass.png"];
async function prepare() {
  await terrainGL.setup();
  await loadActors("art/valley/");
  await Promise.all(
    Object.entries(sources)
      .filter(
        ([, paths]) =>
          !paths[0].startsWith("art/uh/units/") || paths[0].includes("/ships/"),
      )
      .map(async ([key, paths]) => {
        sprites[key] = await Promise.all(
          paths.map(async (path) => {
            const img = new Image();
            img.src = window.localTerrain?.[path] || path;
            await img.decode();
            return img;
          }),
        );
      }),
  );
  await Promise.all(
    [4, 5, 8, 52, 13, 28].map(async (id) => {
      const img = new Image();
      img.src = "art/uh/item" + id + ".png";
      await img.decode();
      items[id] = img;
    }),
  );
  paintMap();
}
function sprite(key, x, y, s = 1, frame = 0) {
  const list = sprites[key],
    img = list[Math.floor(frame) % list.length];
  if (key.startsWith("tree") && typeof coverImage === "function")
    coverImage(
      img,
      x - (img.width * s) / 2,
      y - img.height * s,
      img.width * s,
      img.height * s,
      y,
    );
  const smooth = c.imageSmoothingEnabled;
  if (img.width <= 48 && img.height <= 52 && s * c.getTransform().a >= 1)
    c.imageSmoothingEnabled = false;
  c.drawImage(
    img,
    x - (img.width * s) / 2,
    y - img.height * s,
    img.width * s,
    img.height * s,
  );
  c.imageSmoothingEnabled = smooth;
}
function tile(x, y) {
  const a = (x - 815) / 30,
    b = (y - 411) / 15;
  return Math.round((a - b) / 2) + "," + Math.round((a + b) / 2);
}
const onLand = (x, y) => ground.has(tile(x, y));
function shadow(x, y, w, h, opacity = 0.35) {
  groundDetail(() => paintShadow(x, y, w, h, opacity));
}
function groundDetail(draw) {
  if (typeof drawingBody !== "undefined" && drawingBody) {
    const layer = depthLayers[2];
    layer.save();
    layer.setTransform(c.getTransform());
    const body = c;
    c = layer;
    try {
      draw();
    } finally {
      c = body;
      layer.restore();
    }
    return;
  }
  draw();
}
function paintShadow(x, y, w, h, opacity) {
  at(x, y, 1, () => {
    c.scale(w, h);
    const f = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    f.addColorStop(0, "rgba(28,24,8," + opacity + ")");
    f.addColorStop(1, "rgba(26,25,8,0)");
    rect(-1, -1, 2, 2, f);
  });
}
let seaPattern;
function paintMap() {
  terrainGL.invalidate();
  land.width = land.width;
  c = land.getContext("2d");
  c.translate(-world.left, -world.top);
  rect(...bounds, "#285976");
  for (let i = -4; i <= 8; i++)
    for (let j = -4; j <= 7; j++)
      sprite("ocean", j * 640 + (i % 2) * 320, i * 160 + 320, 1.01);
  // Repeat the same staggered ocean tiles beyond the shores at wide zoom.
  const main = c,
    sea = document.createElement("canvas");
  sea.width = 640;
  sea.height = 320;
  c = sea.getContext("2d");
  rect(0, 0, 640, 320, "#285976");
  for (let i = -1; i <= 4; i++)
    for (let j = -1; j <= 2; j++)
      sprite("ocean", j * 640 + (i % 2) * 320, i * 160, 1.01);
  seaPattern = ctx.createPattern(sea, "repeat");
  c = main;
  if (recipe) paintGenerated();
  else {
    for (const bank of [1, -1]) {
      const layer = document.createElement("canvas");
      layer.width = land.width;
      layer.height = land.height;
      c = layer.getContext("2d");
      c.translate(-world.left, -world.top);
      for (const [x, y, t, key, side, sx = 1, sy = 1] of terrain) {
        if (side !== bank || (t === 3 && !trailGrid.has(x + "," + y))) continue;
        c.save();
        c.translate(x, y - 15);
        c.scale(sx, sy);
        c.drawImage(sprites[key][0], -31, -31, 62, 62);
        c.restore();
        if (t === 3) ground.add(tile(x, y));
      }
      const fade = c.createLinearGradient(
        925 - bank * 49,
        0,
        925 + bank * 49,
        0,
      );
      fade.addColorStop(0, "black");
      fade.addColorStop(1, "transparent");
      c.globalCompositeOperation = "destination-in";
      rect(...bounds, fade);
      main.drawImage(layer, world.left, world.top);
      layer.width = 0;
    }
    c = main;
    c.save();
    c.beginPath();
    for (const [x, y, t] of terrain)
      if (t === 3 && trailGrid.has(x + "," + y)) {
        c.moveTo(x - 31, y);
        c.lineTo(x, y - 16);
        c.lineTo(x + 31, y);
        c.lineTo(x, y + 16);
        c.closePath();
      }
    c.clip();
    c.globalAlpha = 0.54;
    rect(...bounds, c.createPattern(sprites.grass[0], "repeat"));
    c.globalAlpha = 1;
    if (landscape) rect(...bounds, landscape === 1 ? "#edb83d4d" : "#12514b38");
    for (let i = 0; i < 2000; i++)
      shadow(R(2000) - 400, R(1400) - 320, 60 + R(50), 25 + R(32), R(0.19));
    c.lineCap = c.lineJoin = "round";
    function trail(...points) {
      for (const [w, a] of [
        [38, 0.18],
        [29, 0.27],
        [21, 0.4],
        [13, 0.45],
      ]) {
        c.globalAlpha = a;
        line(c.createPattern(sprites.dry[0], "repeat"), w, ...points);
      }
      c.globalAlpha = 1;
      for (let j = 2; j < points.length; j += 2)
        for (let i = 0; i < 600; i++) {
          let t = rand(),
            x = points[j - 2] * (1 - t) + points[j] * t + R(44) - 22,
            y = points[j - 1] * (1 - t) + points[j + 1] * t + R(32) - 16;
          oval(x, y, R(3), R(1.8), rand() > 0.35 ? "#e3bf7b57" : "#442d1444");
        }
    }
    trail(265, 262, 351, 286, 462, 365, 575, 412, 669, 399, 746, 417, 815, 411);
    trail(575, 412, 624, 352, 648, 268, 723, 162);
    trail(420, 573, 445, 519, 523, 477, 575, 412, 695, 479, 800, 510);
    trail(1030, 411, 1100, 394, 1160, 263, 1115, 174);
    c.restore();
  }
  if (!coastalMap())
    for (let x = 770; x < 1070; x += 10) {
      const y = 412 - 16 * Math.sin(((x - 770) / 300) * Math.PI);
      shadow(x, y + 18, 35, 35, 0.25);
      rect(x, y - 19, 11, 48, "#432b1c");
      rect(
        x,
        y - 19,
        9,
        41,
        ["#96643b", "#805638", "#b58353"][Math.floor(R(3))],
      );
      for (let j = 0; j < 24; j++)
        rect(x + R(9), y + R(36) - 19, 1, R(6), "#432b1c55");
      for (const v of [y - 19, y + 21]) {
        rect(x, v - 7, 11, 5, "#57361f");
        rect(x, v - 7, 11, 2, "#be905b");
        if (x % 40 === 10) {
          rect(x, v - 12, 7, 16, "#60391f");
          oval(x + 3, v - 12, 4, 2, "#d4b07e");
        }
      }
    }
  drawFootbridges();
  if (recipe) {
    registerForest();
    c = ctx;
    return;
  }
  let props = [];
  for (const [x, y, t] of mapTiles) {
    if (t !== 3 || !trailGrid.has(x + "," + y)) continue;
    if (rand() < 0.045)
      props.push(["rock" + Math.floor(R(5)), x, y, 0.5 + R(0.35)]);
    let forest =
      x < 180 + 42 * Math.sin(y / 54) ||
      y < 78 + 39 * Math.cos(x / 73) ||
      y > 675 + 46 * Math.sin(x / 67) ||
      x > 1250 + 45 * Math.sin(y / 85) ||
      Math.hypot(x - 151, y - 621) < 167 ||
      Math.hypot(x - 74, y - 140) < 230 ||
      Math.hypot(x - 440, y - 70) < 128;
    if (
      Math.hypot(x - 427, y - 562) < 94 ||
      Math.hypot(x - 279, y - 262) < 72 ||
      !forest ||
      Math.hypot(x - 165, y - 200) < 56 ||
      (Math.abs(x - 723) < 77 && y > 60) ||
      rand() < [0.19, 0.67, 0.06][landscape]
    )
      continue;
    let u = x + R(24) - 12,
      v = y + R(20) - 10;
    const key = "tree" + Math.floor(R(10)),
      size = 0.76 + R(0.68);
    if (u >= -400 && u < 1600 && v >= -320 && v < 1080)
      woods.push([u, v, key, size]);
  }
  for (const [x, y, t] of frontier) {
    if (t !== 3 || !trailGrid.has(x + "," + y)) continue;
    const a = x < 0 ? -1140 : 2710;
    const d = Math.hypot(x - a, (y - 410) * 1.35);
    const density =
      Math.sin(x / 125) + Math.cos(y / 77) + 0.55 * Math.sin((x + y) / 48);
    if (
      d > 275 &&
      (density > [0.68, 1.3, 0.1][landscape] || y < 120 || y > 735) &&
      rand() < [0.61, 0.34, 0.83][landscape]
    )
      woods.push([
        x + R(18) - 9,
        y + R(14) - 7,
        "tree" + Math.floor(R(10)),
        0.85 + R(0.55),
      ]);
    else if (d > 200 && rand() < 0.035)
      props.push(["rock" + Math.floor(R(5)), x, y, 0.48 + R(0.4)]);
  }
  registerForest();
  for (const [key, x, y, s] of props.sort((a, b) => a[2] - b[2])) {
    shadow(x, y - 6, 42 * s, 20 * s, 0.56);
    sprite(key, x, y, s);
  }
  c = ctx;
}
function house(k, x, y, color, t) {
  estate(k, x, y, t, color === "#563636" ? (g.n + 1) % 3 : g.n);
}
function flag(x, y, color, t) {
  line("#502e1b", 3, x, y, x, y - 65);
  line("#e6b976", 1, x - 1, y, x - 1, y - 65);
  oval(x, y - 66, 3, 3, "#efc581");
  poly(
    color,
    x,
    y - 64,
    x + 17,
    y - 62,
    x + 33,
    y - 65 + 3 * Math.sin(t * 4),
    x + 26,
    y - 54,
    x + 33,
    y - 46,
    x + 17,
    y - 44,
    x,
    y - 46,
  );
  poly(
    "#efcb7b",
    x + 5,
    y - 54,
    x + 10,
    y - 59,
    x + 15,
    y - 54,
    x + 10,
    y - 49,
  );
}
