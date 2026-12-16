// Building indices are stable across saves. The hero and party have separate jobs.
const workerCargo = { 2: 5, 3: 8, 4: 52, 19: 13, 20: 28 };
function idleHands() {
  return Math.max(0, companionCapacity() - villageCompanions().length);
}
function workersAt(b) {
  const site = g.b.indexOf(b);
  return g.workers.filter((w) => w.site === site);
}
function workerSeconds(b) {
  if (b[0] === 3 || b[0] === 4) return (b[0] === 3 ? 36 : 24) / output(b);
  return 6;
}
function farmBonus(b) {
  const staffed = g.b.filter((f) => f[0] === 2 && workersAt(f).length);
  const mills = g.b
    .filter((m) => m[0] === 6)
    .map(output)
    .sort((a, b) => b - a);
  return mills[staffed.indexOf(b)] || 0;
}
function dispatchWorker(b) {
  if (!idleHands() || !g.b.includes(b) || !workerCargo[b[0]]) return;
  const [x, y] = idleSpot(idleHands() - 1) ?? townDoor(b[1], b[2]);
  const w = { site: g.b.indexOf(b), x, y, face: 315 };
  g.workers.push(w);
  seekWork(w);
  return w;
}
function recallWorker(w) {
  if (w.phase === "haul") w.recall = true;
  else g.workers = g.workers.filter((other) => other !== w);
}
function seekWork(w) {
  const b = g.b[w.site],
    [k, x, y] = b;
  w.i = k === 3 ? 0 : k === 4 ? 1 : null;
  w.t = 0;
  w.harvested = false;
  w.node = null;
  let target;
  if (w.i != null) {
    const free = available(w.i, true);
    w.node = w.i === 0 ? nearestTree(free, x, y) : free[0];
    if (w.node == null) {
      w.phase = "waiting";
      return;
    }
    if (w.i === 0) {
      const [u, v] = treePosition(w.node);
      target = [u - 15, v + 8];
    } else {
      const [u, v] = rockSlots[w.node];
      target = [sites[1].x + u - 17, sites[1].y + v + 12];
    }
  } else {
    const slot = workersAt(b).indexOf(w);
    if (k === 20) {
      const [u, v] = entrance(b);
      const candidates = [
        [0, 30],
        [0, -30],
        [-30, 15],
        [-30, -15],
        [30, 15],
        [30, -15],
      ]
        .map(([dx, dy]) => [u + dx, v + dy])
        .filter(([a, b]) => trailGrid.has(a + "," + b));
      target = candidates[slot % candidates.length] ?? [u - 10, v + 6];
    } else
      target = [
        x - 36 + (slot % 3) * 36,
        y + (k === 19 ? 57 : 29) + Math.floor(slot / 3) * 32,
      ];
  }
  w.phase = "out";
  w.route = landRoute(w.x, w.y, ...target, true);
}
function startHaul(w) {
  const b = g.b[w.site],
    k = b[0];
  if (w.i != null) harvest(w);
  w.item = w.i == null ? 1 : sites[w.i].item;
  w.amount =
    w.i == null
      ? output(b) + (k === 2 ? farmBonus(b) : 0)
      : deposits[w.i].units;
  const { dest, route } = delivery(w.x, w.y, w.item, k === 20);
  Object.assign(w, { dest, route, t: 0, phase: "haul" });
}
const workerSpeed = 46;
function tickWorkers(dt) {
  if (dt <= 0) return;
  let changed = false;
  for (const w of [...g.workers]) {
    w.t += dt;
    if (w.phase === "waiting") {
      if (w.t >= 2) seekWork(w);
    } else if (w.phase === "work") {
      if (w.t >= w.work) {
        startHaul(w);
        changed = true;
      }
    } else {
      const distance = Math.min(w.t * workerSpeed, w.route.length);
      Object.assign(w, routePoint(w.route, distance));
      if (distance < w.route.length) continue;
      delete w.route;
      if (w.phase === "out") {
        w.phase = "work";
        w.t = 0;
        w.work = workerSeconds(g.b[w.site]);
      } else {
        changeStock(names[g.b[w.site][0]] + "送达", w.item, w.amount);
        delete w.dest;
        delete w.amount;
        if (w.recall) g.workers.splice(g.workers.indexOf(w), 1);
        else {
          if (w.nextSite != null && w.auto && g.autoLabor.enabled)
            w.site = w.nextSite;
          delete w.nextSite;
          seekWork(w);
        }
        changed = true;
      }
    }
  }
  if (changed) {
    stock();
    updatePartyButton();
    save();
  }
}
// Stable positions across reloads. Spread idle residents around housing and
// town centres, leaving the entrances clear for deliveries.
const villageSpots = new WeakMap();
function idleSpot(index) {
  let cache = villageSpots.get(g);
  if (!cache || cache.size !== g.b.length) {
    cache = {
      size: g.b.length,
      spots: [],
      homes: g.b.filter(([k]) => k === 1 || k === 0),
      step: 0,
    };
    villageSpots.set(g, cache);
  }
  const { homes, spots } = cache;
  if (!homes.length) return;
  while (spots.length <= index && cache.step < 1200) {
    const n = cache.step++,
      [kind, x, y] = homes[n % homes.length];
    const m = Math.floor(n / homes.length),
      ring = Math.floor(m / 10);
    const angle = (m % 10) * 2.4 + ring * 0.45;
    const radius = (kind === 0 ? 110 : 68) + ring * 50;
    const u = Math.round(x + radius * Math.cos(angle)),
      v = Math.round(y + 20 + radius * 0.73 * Math.sin(angle));
    if (
      !onLand(u, v) ||
      !onLand(u - 9, v) ||
      !onLand(u + 9, v) ||
      seaLocked(u) ||
      !explored(u, v) ||
      sites.some(
        (s) => Math.abs(s.x - u) < 70 && v > s.y - 145 && v < s.y + 34,
      ) ||
      treeAt(u, v) != null ||
      treeAt(u, v - 23) != null
    )
      continue;
    if (
      g.b.some(
        ([k, a, b]) =>
          Math.abs(u - a) < (k === 0 ? 98 : 51) &&
          v > b - (k === 0 ? 130 : 74) &&
          v < b + (k === 0 ? 80 : 42),
      )
    )
      continue;
    if (spots.some(([a, b]) => Math.hypot(u - a, v - b) < 48)) continue;
    spots.push([u, v]);
  }
  return spots[index];
}
// Separate sprites sharing a path or doorway without changing the saved
// movement, delivery timing, or reservations. Ease back as the lane clears.
const workerOffsets = new WeakMap();
function workerPosition(w, occupied) {
  let dx = 0,
    dy = 0;
  const overlaps = () =>
    occupied.some(
      ([a, b]) => Math.abs(w.x + dx - a) < 27 && Math.abs(w.y + dy - b) < 34,
    );
  if (overlaps() && !passage(w.x, w.y)) {
    for (let i = 0; i < 32; i++) {
      const angle = (i * Math.PI) / 4,
        radius = 1 + Math.floor(i / 8);
      dx = Math.round(30 * radius * Math.cos(angle));
      dy = Math.round(36 * radius * Math.sin(angle));
      if (onLand(w.x + dx, w.y + dy) && !overlaps()) break;
      dx = dy = 0;
    }
  }
  occupied.push([w.x + dx, w.y + dy]);
  const old = workerOffsets.get(w);
  if (old) {
    const step = Math.min(1, (g.time - old.time) * 7);
    dx = old.dx + (dx - old.dx) * step;
    dy = old.dy + (dy - old.dy) * step;
  }
  workerOffsets.set(w, { dx, dy, time: g.time });
  return [w.x + dx, w.y + dy];
}
function residents(t) {
  const occupied = [
    [g.job?.x ?? g.x, g.job?.y ?? g.y],
    ...(g.party || []).map((m) => [m.x, m.y]),
  ];
  for (let i = 0; i < Math.min(20, idleHands()); i++) {
    const spot = idleSpot(i);
    if (!spot) continue;
    const u = (t / 5 + i * 0.37) % 2;
    const x = spot[0] + 16 * (0.5 - Math.abs(u - 1)),
      y = spot[1];
    occupied.push([x, y]);
    villager(x, y, u < 1 ? 0 : 180, u * 16, i % 2 ? "male" : "female", 1.13);
  }
  for (const w of g.workers) {
    const k = g.b[w.site][0],
      [x, y] = workerPosition(w, occupied);
    const role = k === 3 ? "logger" : k === 4 ? "male" : "farmer";
    if (w.phase !== "work") {
      villager(
        x,
        y,
        w.face,
        w.route ? w.t * workerSpeed : null,
        role,
        1.16,
        w.phase === "haul" && workerCargo[k],
      );
      continue;
    }
    if (k === 20) {
      villager(x, y, 0, null, role, 1.16);
      fishingLine(c, x, y, w.t);
    } else if (k === 19 || k === 2) {
      const sweep = Math.sin((w.t * Math.PI) / 3);
      villager(
        x + sweep * 13,
        y,
        k === 19 ? (Math.cos((w.t * Math.PI) / 3) > 0 ? 0 : 180) : 90,
        w.t * 15,
        "farmer",
        1.16,
      );
      if (k === 2)
        for (let i = 0; i < 4; i++)
          oval(
            x + 13 * sweep + i * 3 - 4,
            y - 14 + 5 * Math.sin(i + w.t * 6),
            1.5,
            1,
            "#eec776",
          );
    } else {
      shadow(x, y, 15, 6);
      actorFrame(
        c,
        k === 3 ? "forester" : "worker",
        x,
        y,
        45,
        (w.t * 1.35) % 1,
        1.26 * 53,
      );
      if (k === 4 && Math.sin(w.t * 8) > 0.5)
        for (let n = 0; n < 4; n++)
          oval(x + 13 + n * 3, y - 10 - n * 4, 2, 1, "#ffe1a9");
    }
    rect(x - 17, y + 5, 34, 5, "#192e29");
    rect(x - 16, y + 6, (32 * w.t) / w.work, 3, "#f3cc75");
  }
}
function workerPanel(b) {
  const k = b[0];
  if (!workerCargo[k]) return "";
  const staff = workersAt(b),
    free = idleHands();
  const action = { 2: "耕种", 3: "伐木", 4: "采石", 19: "放牧", 20: "捕鱼" }[k];
  const rows = staff
    .map((w, i) => {
      const status =
        w.phase === "waiting"
          ? "等待资源"
          : w.phase === "out"
            ? "前往作业点"
            : w.phase === "work"
              ? action + "中"
              : w.amount + goods[w.item] + " → " + destinationName(w);
      return (
        '<div><button data-locate="' +
        i +
        '">定位 · ' +
        status +
        (w.nextSite != null && !w.recall
          ? " · 待转" + names[g.b[w.nextSite][0]]
          : "") +
        '</button><button data-lock="' +
        i +
        '" ' +
        (w.recall ? "disabled" : "") +
        ">" +
        (w.auto ? "锁定" : "解锁") +
        '</button><button data-recall="' +
        i +
        '" ' +
        (w.recall ? "disabled" : "") +
        ">" +
        (w.recall ? "送达后撤回" : "撤回") +
        "</button></div>"
      );
    })
    .join("");
  return (
    '<div id="labor"><div><strong>已派工 ' +
    staff.length +
    "　空闲 " +
    free +
    '</strong><button class="gold" id="dispatch" ' +
    (free ? "" : "disabled") +
    ">派人" +
    action +
    "</button></div>" +
    rows +
    "<small>手动派工默认锁定，解锁后可自动调岗。携货撤回会先送完本趟。" +
    (free ? "" : "可到城镇中心招募村民，或从队伍和其他建筑撤回。") +
    "</small></div>"
  );
}
function bindWorkers(b, refresh) {
  if (!$("dispatch")) return;
  const staff = workersAt(b);
  const update = () => {
    stock();
    updatePartyButton();
    save();
    refresh();
  };
  $("dispatch").onclick = () => {
    dispatchWorker(b);
    update();
  };
  for (const el of $("labor").querySelectorAll("[data-lock]")) {
    el.onclick = () => {
      const w = staff[el.dataset.lock];
      w.auto = !w.auto;
      delete w.nextSite;
      update();
    };
  }
  for (const el of $("labor").querySelectorAll("[data-recall]"))
    el.onclick = () => {
      recallWorker(staff[el.dataset.recall]);
      update();
    };
  for (const el of $("labor").querySelectorAll("[data-locate]"))
    el.onclick = () => {
      const w = staff[el.dataset.locate];
      focusMap(w.x, w.y - 24);
    };
}

function laborItem(site) {
  const k = g.b[site][0];
  return k === 3 ? 0 : k === 4 ? 2 : 1;
}
function scheduleLabor(resuming = false) {
  const policy = g.autoLabor;
  if (!policy.enabled || g.founding || (!resuming && g.time < policy.next))
    return;
  // Resume idle hands immediately without resetting the regular review clock
  // or redirecting a saved trip, including its planned transfer.
  if (!resuming) policy.next = g.time + 30;
  const idle = idleHands();
  const flexible = g.workers.filter(
    (w) => w.auto && !w.recall && (!resuming || w.phase === "waiting"),
  );
  if (!idle && !flexible.length) return;
  const sitesByItem = [[], [], []],
    load = g.b.map(() => 0);
  g.b.forEach(([kind], site) => {
    if (workerCargo[kind]) sitesByItem[laborItem(site)].push(site);
  });
  // Count claimed nodes as usable by their current worker, not by a second worker.
  const capacity = [
    available(0, true).length,
    Infinity,
    available(1, true).length,
  ];
  const assigned = [0, 0, 0];
  for (const w of g.workers) {
    const item = laborItem(w.site);
    load[w.site]++;
    if (w.node != null && !w.harvested && isReady(w.i, w.node))
      capacity[item]++;
    if (!flexible.includes(w)) assigned[item]++;
    else delete w.nextSite;
  }
  const weights = policy.reserves.map((min, i) => {
    const shortage = min > 0 ? Math.max(0, 1 - g.r[i] / min) : 0;
    return [2, 2, 1][i] * (1 + 3 * shortage);
  });
  // Allocate one place at a time, allowing for workers already locked into jobs.
  const needed = [0, 0, 0];
  for (let n = 0; n < idle + flexible.length; n++) {
    let best = -1,
      score = 0;
    for (let i = 0; i < 3; i++) {
      if (!sitesByItem[i].length || assigned[i] >= capacity[i]) continue;
      const priority = weights[i] / (2 * assigned[i] + 1);
      if (priority > score) {
        best = i;
        score = priority;
      }
    }
    if (best < 0) break;
    assigned[best]++;
    needed[best]++;
  }
  // Keep the most advanced trips first. Move only surplus workers.
  const progress = { waiting: 0, out: 1, work: 2, haul: 3 };
  const surplus = [];
  for (const w of flexible.sort(
    (a, b) => progress[b.phase] - progress[a.phase],
  )) {
    const i = laborItem(w.site);
    if (needed[i] > 0) {
      needed[i]--;
      if (w.phase === "waiting") seekWork(w);
    } else surplus.push(w);
  }
  let free = idle;
  for (let i = 0; i < 3; i++) {
    for (let n = 0; n < needed[i]; n++) {
      const site = sitesByItem[i].reduce((a, b) =>
        load[a] <= load[b] ? a : b,
      );
      if (free) {
        const w = dispatchWorker(g.b[site]);
        w.auto = true;
        free--;
      } else {
        const w = surplus.pop();
        load[w.site]--;
        if (w.phase === "haul" || w.phase === "work") w.nextSite = site;
        else {
          w.site = site;
          seekWork(w);
        }
      }
      load[site]++;
    }
  }
  if (free !== idle) {
    stock();
    updatePartyButton();
  }
}
function laborSettings() {
  const { enabled, reserves } = g.autoLabor;
  return (
    '<details id="laborSettings"><summary>智能派工 · <span id="laborState">' +
    (enabled ? "已开启" : "已关闭") +
    "</span>　调整最低储备</summary>" +
    '<p><label><input type="checkbox" id="autoLabor" ' +
    (enabled ? "checked" : "") +
    "> 自动分配空闲村民，按库存调岗</label></p>" +
    '<div id="reserves">' +
    goods
      .map(
        (name, i) =>
          "<label>" +
          name +
          '<input type="number" min="0" max="999999" step="1" value="' +
          reserves[i] +
          '"></label>',
      )
      .join("") +
    "</div><small>读档时立即派工，之后每 30 个游戏秒检查一次。低于储备时优先补充，达到后继续生产。手动锁定和已组队的村民不参与。关闭后保留现有工作。</small></details>"
  );
}
function bindLaborSettings() {
  const policy = g.autoLabor;
  $("autoLabor").onchange = (e) => {
    policy.enabled = e.target.checked;
    $("laborState").textContent = policy.enabled ? "已开启" : "已关闭";
    for (const w of g.workers) delete w.nextSite;
    policy.next = g.time;
    save();
  };
  $("reserves")
    .querySelectorAll("input")
    .forEach((el, i) => {
      el.onchange = () => {
        if (el.value && el.validity.valid)
          policy.reserves[i] = el.valueAsNumber;
        el.value = policy.reserves[i];
        save();
      };
    });
}
