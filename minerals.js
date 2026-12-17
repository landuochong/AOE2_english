// Deposits are world objects. Workers keep a stable index even after depletion.
function initGoldFields() {
  names[4] = g.standard ? "采矿场" : plans[4][0];
  if (!g.standard || g.founding || g.standard.fields) return;
  const fields = (g.standard.fields = []);
  const [, hx, hy] = g.b[0],
    rock = sites[1];
  const trees = forestOrder.filter((i) => isReady(0, i)).map(treePosition);
  const candidates = [];
  for (const [x, y] of trailGrid.values()) {
    if (
      (!coastalMap() && x > 650 && x < 1210 && Math.abs(y - 411) < 95) ||
      y < -145 ||
      y > 975 ||
      x < world.left + 75 ||
      x > world.right - 75 ||
      ![
        [-54, 0],
        [54, 0],
        [0, -24],
        [0, 24],
      ].every(([a, b]) => onLand(x + a, y + b)) ||
      sites.some((s) => Math.hypot(x - s.x, y - s.y) < 124) ||
      g.b.some(([, a, b]) => Math.hypot(x - a, y - b) < 152) ||
      worksites().some((b) => Math.hypot(x - b.x, y - b.y) < 145) ||
      neighbors.some((p) => Math.hypot(x - p.x, y - p.y) < 180) ||
      [...peaks, ...ruins].some(([a, b]) => Math.hypot(x - a, y - b) < 94) ||
      rivalNear(x, y, 190) ||
      footbridges.some(
        ([a, b, u]) => x >= a - 65 && x <= u + 65 && Math.abs(y - b) < 68,
      )
    )
      continue;
    candidates.push({ x, y });
  }
  function place(role, ax, ay, distance, amount) {
    const options = [];
    for (const p of candidates) {
      const { x, y } = p,
        d = Math.hypot(x - ax, y - ay);
      if (
        fields.some(
          (f) => Math.hypot(x - f.x, y - f.y) < (role === "wild" ? 415 : 190),
        )
      )
        continue;
      if (role === "home" && seaLocked(x)) continue;
      if (
        role === "wild" &&
        (Math.hypot(x - hx, y - hy) < 465 || rivalNear(x, y, 385))
      )
        continue;
      let score = Math.abs(d - distance);
      if (role === "home")
        score +=
          Math.hypot(x - rock.x, y - rock.y) * 2 +
          Math.abs(y - rock.y) * 1.25 +
          Math.max(0, d - 279) * 20 +
          Math.max(0, hy - y - 200) * 2;
      if (role === "enemy") score += Math.max(0, d - 315) * 10;
      options.push({ x, y, score });
    }
    options.sort((a, b) => a.score - b.score);
    let best,
      low = Infinity;
    for (const p of options) {
      if (p.score >= low) break;
      let cost = p.score;
      for (const [x, y] of trees) {
        if (Math.abs(x - p.x) < 80 && y > p.y - 40 && y < p.y + 88) cost += 90;
        if (cost >= low) break;
      }
      if (cost >= low) continue;
      try {
        landRoute(ax, ay, p.x, p.y, true);
      } catch (e) {
        if (e.message.startsWith("Missing land route")) continue;
        throw e;
      }
      low = cost;
      best = p;
    }
    if (best)
      fields.push({ role, x: best.x, y: best.y, left: amount, total: amount });
  }
  place("home", hx, hy, 225, 360);
  if (g.rival) place("enemy", g.rival.x, g.rival.y, 230, 360);
  for (const d of [650, 1100, 1670, 2300]) place("wild", hx, hy, d, 480);
  // Convert old constructed gold mines without discarding cargo or research.
  for (const w of g.workers)
    if (g.b[w.site][0] === 27) {
      w.gold = true;
      if (w.phase !== "haul") {
        w.phase = "waiting";
        w.t = 2;
        delete w.route;
      }
    }
  for (const b of g.b) if (b[0] === 27) b[0] = 4;
}
function nearGold(x, y, r) {
  return g?.standard?.fields?.some(
    (f) => f.left && Math.hypot(x - f.x, y - f.y) < r,
  );
}
function visibleGold() {
  return (g.standard?.fields || []).filter(
    (f) => f.left && explored(f.x, f.y) && !seaLocked(f.x),
  );
}
function goldTarget(w, b) {
  const mines = visibleGold().sort(
    (a, d) =>
      Math.hypot(a.x - b[1], a.y - b[2]) - Math.hypot(d.x - b[1], d.y - b[2]),
  );
  for (const f of mines) {
    const id = g.standard.fields.indexOf(f);
    if (w.direct && w.direct.field !== id) continue;
    const slot = fieldWorkers().filter(
      (other) =>
        other !== w &&
        other.field === id &&
        ["work", "out"].includes(other.phase),
    ).length;
    if (slot >= Math.min(6, Math.ceil(f.left / 10))) continue;
    const target = [
      f.x - 32 + (slot % 3) * 26,
      f.y + 9 + Math.floor(slot / 3) * 13,
    ];
    try {
      w.route = landRoute(w.x, w.y, ...target, true);
      w.field = id;
      w.phase = "out";
      return;
    } catch (e) {
      if (!e.message.startsWith("Missing land route")) throw e;
    }
  }
  w.phase = "waiting";
}
function extractGold(field, amount) {
  const mined = Math.min(field.left, amount);
  field.left -= mined;
  return mined;
}
function tickRivalGold(r, dt) {
  // Simulate one small crew, with travel and delivery included in the interval.
  r.gold ??= 0;
  r.mineTime = (r.mineTime || 0) + dt;
  while (r.mineTime >= 45) {
    r.mineTime -= 45;
    const f =
      g.standard.fields.find((f) => f.left && f.role === "enemy") ||
      g.standard.fields
        .filter(
          (f) =>
            f.left &&
            f.role === "wild" &&
            Math.hypot(f.x - r.x, f.y - r.y) < 950,
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y),
        )[0];
    if (!f) {
      r.mineTime = 0;
      break;
    }
    r.gold += extractGold(f, 10);
  }
}
function goldInfo(f) {
  const camps = g.b
    .filter((b) => b[0] === 4)
    .sort(
      (a, b) =>
        Math.hypot(a[1] - f.x, a[2] - f.y) - Math.hypot(b[1] - f.x, b[2] - f.y),
    );
  const m = $("modal");
  m.innerHTML = `<article><b>金矿 · 剩余 ${f.left} / ${f.total}</b>
  <p>派村民开采，每趟最多 ${knows("shaft") ? 15 : 10} 黄金。送到就近的采矿场、城镇中心或城堡后入库。矿脉采尽后不会再生。</p>
  ${camps.length ? '<button class="gold" id="manageCamp">管理最近的采矿场</button>' : ""}
  <button id="newCamp">在附近建采矿场</button><button onclick="modal.close()">返回地图</button></article>`;
  if (camps.length) $("manageCamp").onclick = () => improvement(camps[0]);
  $("newCamp").onclick = () => {
    focusMap(f.x, f.y);
    select(4);
  };
  m.showModal();
}
function drawGoldFields() {
  for (const f of g.standard?.fields || []) {
    if (!f.left || !explored(f.x, f.y)) continue;
    scenery(f.y, () =>
      at(f.x, f.y, 1, () => {
        shadow(0, -2, 58, 22, 0.65);
        oval(0, -5, 53, 18, "#675337");
        oval(-4, -7, 45, 14, "#413c30");
        for (let j = 0; j < 38; j++)
          oval(
            Math.cos(j * 7) * 49,
            Math.sin(j * 7) * 17 - 4,
            2.7,
            1.5,
            j % 4 ? "#967953" : "#ffd56a",
          );
        const rocks = [
          [0, -8, 1.25],
          [-23, 0, 0.96],
          [26, 1, 1.08],
          [3, 10, 0.91],
          [-36, 7, 0.65],
          [36, 7, 0.6],
        ];
        rocks
          .slice(0, Math.ceil((rocks.length * f.left) / f.total))
          .forEach(([x, y, s], i) =>
            at(x, y, s, () => {
              // Angular slate faces, with ore embedded along different fissures.
              c.scale(i % 2 ? -1 : 1, 1);
              const h = 19 + ((i * 7) % 11),
                apex = 3 - i * 2;
              poly(
                "#413d37",
                -17,
                -3,
                -13,
                -16,
                apex,
                -h,
                11,
                -h + 5,
                17,
                -6,
                9,
                0,
                -8,
                1,
              );
              poly("#827b6c", -16, -4, -12, -16, apex, -h, 4, -11, -5, -6);
              poly("#aba490", -12, -16, apex, -h, 11, -h + 5, 4, -13);
              poly("#5e5b53", 4, -13, 11, -h + 5, 16, -6, 9, -1, 1, -5);
              poly("#716959", -16, -4, -4, -9, 1, -5, -7, 0);
              for (let j = 0; j < 5; j++) {
                const u = -10 + j * 4.7,
                  v = -9 - ((i * 3 + j * 2) % 7),
                  size = 1.4 + ((i * 5 + j * 3) % 8) * 0.35;
                at(u, v, size, () => {
                  poly(
                    "#895623",
                    -1.2,
                    0,
                    -0.5,
                    -1,
                    0.85,
                    -0.5,
                    1,
                    0.6,
                    -0.6,
                    1,
                  );
                  poly(
                    "#eeb139",
                    -1.2,
                    0,
                    -0.5,
                    -1,
                    0.85,
                    -0.5,
                    0.5,
                    0.4,
                    -0.6,
                    0.7,
                  );
                  poly("#fff0a0", -1.2, 0, -0.5, -1, 0.85, -0.5, -0.2, -0.25);
                });
              }
            }),
          );
        mineralLabel("金矿 · " + f.left, "#ffdd84");
      }),
    );
  }
}

function mineralLabel(text, color) {
  c.fillStyle = "#1c332df5";
  c.strokeStyle = "#ffe399";
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(-54, -81, 108, 31, 8);
  c.fill();
  c.stroke();
  poly("#ffe399", -6, -50, 6, -50, 0, -43);
  c.fillStyle = color;
  c.font = "bold 15px system-ui";
  c.textAlign = "center";
  c.fillText(text, 0, -60);
}
