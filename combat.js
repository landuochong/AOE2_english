// Enemy structures are persistent map objects, including between expeditions.
// The old border simulation owns the number of guards outside a battle.
function enemySites(r) {
  return [
    {
      id: "town",
      name: "城镇中心",
      kind: branch,
      x: r.x,
      y: r.y,
      max: 2400,
      armor: 3,
      rangedArmor: 5,
    },
    {
      id: "house",
      name: "民居",
      kind: 1,
      x: r.x - 108,
      y: r.y + 38,
      max: 550 + 200 * r.rank,
      armor: -2 + r.rank,
      rangedArmor: 7 + r.rank,
    },
    {
      id: "camp",
      name: "兵营",
      kind: 7,
      x: r.x + 108,
      y: r.y + 38,
      max: 1200 + 300 * r.rank,
      armor: r.rank,
      rangedArmor: 7 + r.rank,
    },
  ].map((p) => ({
    ...p,
    hp: r.ruined?.[p.id] ? 0 : Math.max(0, p.max - (r.damage?.[p.id] || 0)),
  }));
}
function migrateSiteDamage(r) {
  if (r.balanceVersion >= 2) return;
  const old = {
    town: 28 + 8 * r.rank,
    house: 10 + 2 * r.rank,
    camp: 14 + 3 * r.rank,
  };
  for (const p of enemySites(r)) {
    if (r.damage?.[p.id])
      r.damage[p.id] = Math.round((p.max * r.damage[p.id]) / old[p.id]);
  }
  r.balanceVersion = 2;
}
function syncDefenders(r) {
  const guards = (r.defenders ??= []);
  if (guards.length > r.troops) guards.length = r.troops;
  while (guards.length < r.troops) {
    r.nextGuard = (r.nextGuard || 0) + 1;
    guards.push({ id: "guard" + r.nextGuard, hp: 10 });
  }
}
function enemyGuards(r) {
  if (!r.troops) return [];
  syncDefenders(r);
  return r.defenders.slice(r.raid?.route ? r.raid.size : 0).map((guard, i) => {
    const phase = g.time * 0.4 + i * 1.7;
    const engaged = (g.sortie || r.contact) && guard.x != null;
    return {
      ...guard,
      max: 10,
      name: "守军 " + guard.id.slice(5),
      guard: true,
      x: engaged ? guard.x : r.x + Math.sin(phase) * 72,
      y: engaged ? guard.y : r.y + 65 + 13 * (i % 2),
      face: engaged ? (guard.angle ?? 270) : Math.cos(phase) > 0 ? 0 : 180,
    };
  });
}
function enemyTargets(r) {
  const [town, house, camp] = enemySites(r);
  return [...enemyGuards(r), camp, house, town].filter((p) => p.hp > 0);
}
function enemyTargetAt(x, y) {
  const r = g.rival;
  if (!r || r.subdued || !explored(r.x, r.y) || !rivalNear(x, y, 215)) return;
  return knownTargets(r).find((p) => {
    const u = Math.abs(x - p.x),
      v = y - p.y;
    if (p.guard) return u < 17 && v >= -55 && v <= 6;
    const labelY = p.id === "town" ? -151 : -94;
    if (u <= 55 && v >= labelY - 26 && v <= labelY + 5) return true;
    return p.id === "town"
      ? u <= 78 && v >= -145 && v <= 22
      : u <= 53 && v >= -85 && v <= 22;
  });
}
function targetButtons(r) {
  if (!explored(r.x, r.y) || r.subdued || g.sortie?.phase === "return")
    return "";
  const s = g.sortie,
    lock = !s && sortieLock();
  const options = knownTargets(r);
  return (
    '<div class="targetList">' +
    options
      .map(
        (p) =>
          `<button data-enemy="${p.id}" ${lock ? "disabled" : ""} aria-pressed="${s?.target === p.id}">${s?.target === p.id ? "▶ " : ""}${p.name} · ${p.remembered ? "上次所见" : p.hp + "/" + p.max}</button>`,
      )
      .join("") +
    "</div><small>点选或右键攻击，按住 Shift 再右键可排队。目标清除后自动继续，撤回后保留敌方损伤。</small>" +
    (s?.queue?.length
      ? "<p>接下来 · " +
        s.queue
          .map((id) => options.find((p) => p.id === id)?.name)
          .filter(Boolean)
          .join(" → ") +
        "</p>"
      : "")
  );
}
function orderTarget(id, append = false) {
  const s = g.sortie,
    r = g.rival;
  if (!s) return launchSortie(id);
  if (s.phase === "return") return toast("部队正在返营");
  const target = knownTargets(r).find((p) => p.id === id);
  if (!target) return;
  if (append) {
    if (s.target !== id && !s.queue.includes(id)) s.queue.push(id);
    toast("待攻击目标 · " + s.queue.length);
  } else {
    if (s.target !== id && !directColumn(s, target))
      return toast("暂时无法到达");
    s.autoTarget = false;
    s.queue = [];
  }
  $("modal").close();
  updateBorder();
  save();
}
function directColumn(s, target) {
  const paths = [];
  const cols = Math.max(5, Math.ceil(Math.sqrt(s.units.length)));
  const used = columns()
    .filter(
      (other) =>
        other !== s && other.target === target.id && other.phase !== "return",
    )
    .map((other) => other.slot || 0);
  let slot = 0;
  while (used.includes(slot)) slot++;
  const plan = columnFormation(s, target, slot);
  try {
    for (const [i, m] of s.units.entries()) {
      if (plan) {
        paths.push(formationPath(...plan.points[i], m));
        continue;
      }
      const offset =
        ((i % cols) - Math.min(cols - 1, s.units.length - 1) / 2) * 30;
      const x = target.x + offset + (slot % 2 ? 16 : 0),
        y =
          target.y +
          (target.guard ? 32 : 46) +
          Math.floor(i / cols) * 20 +
          slot * 23;
      paths.push(
        onLand(x, y) ? heroPath(x, y, m) : heroPath(...trailTile(x, y), m),
      );
    }
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    return false;
  }
  s.slot = slot;
  s.target = target.id;
  s.label = target.name;
  s.phase = "march";
  for (const [i, m] of s.units.entries()) {
    clearMarch(m);
    delete m.detour;
    delete m.localTarget;
    m.path = paths[i];
    m.steps ??= 0;
    m.walking = true;
    m.cooldown ??= 0.15 + 0.07 * (i % 6);
  }
  if (plan) paceFormation(s.units, plan.face, 85);
  return true;
}
function nextTarget(s, r) {
  const active = enemyTargets(r);
  if (!active.length) {
    r.subdued = true;
    r.encounters++;
    if (g.standard) g.standard.conquest = true;
    let survivors = 0;
    for (const s of columns()) {
      if (s.phase === "return") continue;
      survivors += s.units.length;
      s.phase = "hold";
      s.queue = [];
      s.hit = null;
      for (const m of s.units) {
        m.walking = false;
        m.path = [];
        delete m.formation;
        m.flash = 0;
        m.hurt = 0;
      }
    }
    r.last = "征服胜利 · " + survivors + " 个单位原地驻守，点击部队可下令";
    ui();
    save();
    toast(r.last);
    return;
  }
  const next =
    s.queue.map((id) => active.find((p) => p.id === id)).find(Boolean) ||
    active[0];
  s.autoTarget = !s.queue.includes(next.id);
  s.queue = s.queue.filter(
    (id) => id !== next.id && active.some((p) => p.id === id),
  );
  if (!directColumn(s, next)) return returnSortie("道路不通 · 部队撤回", s);
  updateBorder();
  save();
}
function damageTarget(r, p, amount) {
  p.hp = Math.max(0, p.hp - amount);
  if (p.guard) {
    const defender = r.defenders.find((m) => m.id === p.id);
    defender.hp = p.hp;
    defender.lastHitAt = g.time;
    if (!p.hp) {
      r.defenders = r.defenders.filter((m) => m.id !== p.id);
      r.troops = r.defenders.length;
    }
  } else {
    (r.siteHitAt ??= {})[p.id] = g.time;
    (r.damage ??= {})[p.id] = p.max - p.hp;
    if (!p.hp) (r.ruined ??= {})[p.id] = true;
  }
}
function buildingHit(kind, target) {
  if (kind === "cart") return 90;
  if (kind === "catapult") return 70;
  if (kind === "archer" || kind === "crossbow")
    return Math.max(1, (kind === "archer" ? 6 : 9) - target.rangedArmor);
  return Math.max(1, (kind === "spear" ? 6 : 8) - target.armor);
}

// Resolve the shared defending side once per simulation step. Switching the
// selected column must not change attack frequency or the order of targeting.
function defendSite(r, dt, fighters = freeResponse(r, dt)) {
  const pressure = new Map();
  for (const s of columns().sort((a, b) => (a.id || 1) - (b.id || 1))) {
    if (s.phase !== "contest") continue;
    for (const m of s.units)
      if (m.personId && !m.path.length) fighters.push({ s, m });
  }
  syncDefenders(r);
  const positions = r.defenders.some((d) => d.x == null)
    ? enemyGuards(r)
    : null;
  for (const [i, d] of r.defenders.entries()) {
    d.x ??= positions[i].x;
    d.y ??= positions[i].y;
    d.steps ??= 0;
    d.moving = false;
    d.cooldown ??= 1.5;
    let best,
      dist = Infinity;
    for (const f of fighters) {
      if (!lifeById.has(f.m.personId)) continue;
      const delta = Math.hypot(f.m.x - d.x, f.m.y - d.y);
      if (delta < dist) {
        dist = delta;
        best = f;
      }
    }
    if (d.target !== best?.m.personId) delete d.detour;
    d.target = best?.m.personId ?? null;
    if (!best) continue;
    const { m, s } = best;
    d.angle = facing(m.x - d.x, m.y - d.y);
    if (dist > 33) {
      approach(d, m, dt * 58, 29);
      continue;
    }
    d.cooldown = Math.max(0, d.cooldown - dt);
    if (s) pressure.set(s, (pressure.get(s) || 0) + 1);
    if (d.cooldown <= 1e-8) {
      d.cooldown = 1.5;
      strikeMember(s, m, r);
    }
  }
  for (const [s, n] of pressure) {
    if (!s.units.length || s.phase !== "contest") continue;
    s.spirit = Math.max(0, s.spirit - dt * n * 1.8);
    if (!s.spirit) {
      r.encounters++;
      returnSortie("士气耗尽 · 部队返营，敌方损伤保留", s);
    }
  }
}
function approach(m, target, step, stop) {
  const dx = target.x - m.x,
    dy = target.y - m.y;
  const d = Math.hypot(dx, dy);
  if (d <= stop) return;
  const stride = Math.min(step, d - stop);
  const x = m.x + (dx * stride) / d,
    y = m.y + (dy * stride) / d;
  if (!onLand(x, y)) {
    // A direct step can cross a shoreline. Reuse the existing land route.
    if (!m.detour?.length) {
      try {
        m.detour = heroPath(target.x, target.y, m);
      } catch (e) {
        if (!e.message.startsWith("Missing land route")) throw e;
        return;
      }
    }
    const [u, v] = m.detour[0];
    const distance = Math.hypot(u - m.x, v - m.y);
    const scale = Math.min(1, step / (distance || 1));
    m.angle = facing(u - m.x, v - m.y);
    m.x += (u - m.x) * scale;
    m.y += (v - m.y) * scale;
    m.steps += distance * scale;
    m.moving = true;
    if (distance <= step) m.detour.shift();
    return;
  }
  delete m.detour;
  m.x = x;
  m.y = y;
  m.steps += stride;
  m.angle = facing(dx, dy);
  m.moving = true;
}
function memberReach(m) {
  return ["archer", "crossbow"].includes(m.kind) ? 130 : 42;
}
function attackReach(m, target) {
  if (target.guard) return memberReach(m);
  const footprint = target.id === "town" ? 42 : 23;
  return footprint + (m.kind === "catapult" ? 150 : memberReach(m));
}
function memberHit(m) {
  return ["crossbow", "cavalry"].includes(m.kind) ? 3 : 2;
}
function tickCombat(s, r, dt) {
  const targets = enemyTargets(r);
  const ordered = targets.find((p) => p.id === s.target);
  if (!ordered) return nextTarget(s, r);
  const guards = targets.filter((p) => p.guard);
  let fighting = false;
  for (const m of s.units) {
    m.walking = false;
    m.hurt = Math.max(0, (m.hurt || 0) - dt);
    m.cooldown = Math.max(0, m.cooldown - dt);
    m.flash = Math.max(0, (m.flash || 0) - dt);
    if (m.path.length) {
      if (m.formation) marchFormation(m, dt);
      else advanceMember(m, ...m.path[0], dt * 85);
      continue;
    }
    fighting = true;
    const target =
      s.autoTarget && troopKinds.includes(m.kind)
        ? closestOpponent(
            m,
            guards.filter((p) => p.hp > 0),
            ordered.guard ? Infinity : 110,
          ) || ordered
        : ordered;
    if (m.localTarget !== target.id) delete m.detour;
    m.localTarget = target.id;
    m.angle = facing(target.x - m.x, target.y - m.y);
    const range = attackReach(m, target);
    if (
      (target.guard || normalMode()) &&
      Math.hypot(target.x - m.x, target.y - m.y) > range
    ) {
      m.moving = false;
      approach(m, target, dt * 85, range - 5);
      m.walking = m.moving;
      continue;
    }
    if (m.cooldown > 1e-8) continue;
    const vehicle = ["cart", "catapult"].includes(m.kind);
    const amount = !target.guard
      ? buildingHit(m.kind, target)
      : vehicle
        ? 1
        : memberHit(m);
    m.cooldown = target.guard ? (vehicle ? 1.45 : 1) : vehicle ? 2 : 1.5;
    m.flash = 0.32;
    s.hit = { id: target.id, life: 0.38, amount, x: target.x, y: target.y };
    damageTarget(r, target, amount);
    if (!target.hp && target === ordered) return nextTarget(s, r);
  }
  if (fighting) {
    s.phase = "contest";
  }
}
function paintEnemySite(r, p) {
  if (p.hp > 0) {
    if (p.id === "town") {
      estate(branch, p.x, p.y, g.time, r.n, r.rank);
      flag(p.x + 55, p.y + 8, r.subdued ? N()[1] : "#aa3528", g.time);
    } else estate(p.kind, p.x, p.y, g.time, r.n);
  } else {
    shadow(p.x, p.y, 55, 18, 0.6);
    for (let i = 0; i < 15; i++)
      sprite(
        "rock" + (i % 5),
        p.x + Math.cos(i * 5) * i * 3,
        p.y + Math.sin(i * 5) * i,
        0.28 + 0.1 * (i % 3),
      );
    if (p.id === "town" && r.subdued) flag(p.x, p.y, N()[1], g.time);
  }
}
function drawTargetLabels(r) {
  if (r.subdued) return;
  const s = g.sortie;
  for (const p of knownTargets(r)) {
    const selected = s?.phase !== "return" && s?.target === p.id;
    const number = s?.queue?.indexOf(p.id) ?? -1;
    const y = p.y - (p.guard ? 53 : p.id === "town" ? 151 : 94);
    const visible =
      !p.remembered && showHitBar(p.guard ? p.lastHitAt : r.siteHitAt?.[p.id]);
    const w = p.guard ? 32 : 94;
    if (selected) {
      c.save();
      c.strokeStyle = "#ffbe4d";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(
        p.x,
        p.y,
        p.guard ? 19 : 53,
        p.guard ? 9 : 20,
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
      c.restore();
    }
    if (!p.guard)
      tag(
        p.x,
        y - 8,
        (selected ? "▶ " : number >= 0 ? number + 1 + " · " : "") +
          p.name +
          (visible ? " " + p.hp : ""),
        selected ? "#82421b" : "#632c27",
      );
    if (!visible) continue;
    rect(p.x - w / 2 - 1, y - 1, w + 2, 7, "#221914");
    rect(
      p.x - w / 2,
      y,
      (w * p.hp) / p.max,
      5,
      selected ? "#ffcf65" : "#f17c65",
    );
  }
  if (!s || s.phase === "return") return;
  if (s.hit?.life > 0) {
    const h = s.hit;
    at(h.x, h.y - 50 - (0.38 - h.life) * 65, 1, () => {
      c.fillStyle = "#ffde77";
      c.font = "bold 21px system-ui";
      c.textAlign = "center";
      c.strokeStyle = "#4b251b";
      c.lineWidth = 3;
      c.strokeText("−" + h.amount, 0, 0);
      c.fillText("−" + h.amount, 0, 0);
    });
  }
  tag(r.x, r.y + 151, "士气 " + Math.ceil(s.spirit) + " / 36");
}
