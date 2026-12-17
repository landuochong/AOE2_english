// Use the same identities as camp patrols and enemy guards. Only soldiers
// temporarily called from camp are released when the raid ends.
function beginDefense(r, a, pos = null) {
  syncDefenders(r);
  syncPeople();
  const [x, gateY] = pos ? [pos.x, pos.y - 2] : raidGate(raidBuilding(a)),
    y = gateY - 62;
  a.battle = { time: 0, support: 1.5 };
  for (const [i, d] of r.defenders.slice(0, a.size).entries()) {
    Object.assign(d, {
      x: x + (i - (a.size - 1) / 2) * 32,
      y: y + 64,
      angle: 90,
      steps: 0,
      cooldown: 1.5,
      moving: false,
      target: null,
    });
    delete d.detour;
  }
  if (pos) {
    a.battle.field = true;
    save();
    toast("我军正在途中拦截巡队");
    return;
  }
  const guards = [];
  for (const [home, people] of patrols) {
    const [, u, v] = g.b[home];
    if (Math.hypot(u - x, v - y) > 450) continue;
    for (const p of people) {
      const spot = partyTargets.find((t) => t.personId === p.id);
      guards.push({
        kind: p.kind,
        home,
        personId: p.id,
        x: spot?.x ?? u,
        y: spot?.y ?? v + 32,
        steps: 0,
        angle: 315,
        path: [],
        independent: true,
        watch: true,
      });
    }
  }
  (g.party ??= []).push(...guards);
  ui();
  save();
  const nearby = g.party.some(
    (m) =>
      troopKinds.includes(m.kind) &&
      !m.path?.length &&
      (m.watch || Math.hypot(m.x - x, m.y - y - 64) < 155),
  );
  toast(
    a.building
      ? "巡队抵达" + structureName(raidBuilding(a)) + " · 请派兵迎战"
      : nearby
        ? "巡队抵达主城 · 附近士兵正在迎战"
        : a.ready
          ? "巡队抵达主城 · 村民正在协防"
          : "巡队抵达主城 · 点击边境召集村民协防",
  );
}
function endDefense(r) {
  if (!r.raid?.battle) return;
  g.party = g.party.filter((m) => !m.watch);
  for (const m of g.party) {
    if (!m.responding) continue;
    resumeMarch(m);
  }
}
function closestOpponent(m, others, limit = Infinity) {
  let match;
  for (const other of others) {
    const d = Math.hypot(m.x - other.x, m.y - other.y);
    if (d < limit) {
      limit = d;
      match = other;
    }
  }
  return match;
}
function intercept(m, target, dt) {
  if (m.march) m.resumeAt ??= [m.x, m.y];
  m.localTarget = target.id;
  m.hurt = Math.max(0, (m.hurt || 0) - dt);
  m.flash = Math.max(0, (m.flash || 0) - dt);
  m.cooldown = Math.max(0, (m.cooldown ?? 0.4) - dt);
  m.angle = facing(target.x - m.x, target.y - m.y);
  m.walking = false;
  if (Math.hypot(target.x - m.x, target.y - m.y) > memberReach(m)) {
    m.moving = false;
    approach(m, target, dt * 85, memberReach(m) - 4);
    m.walking = m.moving;
  } else if (m.cooldown <= 1e-8) {
    m.flash = 0.32;
    m.cooldown = 1;

    return true;
  }
  return false;
}
function freeResponse(r, dt) {
  const nearby = [];
  for (const m of g.party || []) {
    if (
      !m.independent ||
      m.watch ||
      !troopKinds.includes(m.kind) ||
      (m.path?.length && !m.march)
    )
      continue;
    const target =
      r.troops && rivalNear(m.x, m.y, 255) && explored(r.x, r.y)
        ? closestOpponent(
            m,
            enemyGuards(r).filter((p) => inSight(p.x, p.y)),
            135,
          )
        : null;
    if (!target) {
      if (m.responding) resumeMarch(m);
      continue;
    }
    m.responding = true;
    nearby.push({ m });
    if (intercept(m, target, dt)) damageTarget(r, target, memberHit(m));
  }
  return nearby;
}
function tickContact(r, dt) {
  if (
    !r.contact &&
    !g.party?.some(
      (m) =>
        m.independent &&
        troopKinds.includes(m.kind) &&
        rivalNear(m.x, m.y, 255),
    )
  )
    return;
  while (dt > 1e-8) {
    const step = Math.min(dt, 0.1);
    const active = freeResponse(r, step);
    if (!active.length) {
      if (r.contact)
        for (const d of r.defenders || []) {
          delete d.x;
          delete d.y;
          delete d.target;
          delete d.detour;
        }
      delete r.contact;
      return;
    }
    if (!r.contact && r.troops) {
      const guards = enemyGuards(r);
      guards.forEach((d, i) =>
        Object.assign(r.defenders[i], { x: d.x, y: d.y, cooldown: 1.5 }),
      );
    }
    r.contact = true;
    if (r.troops) defendSite(r, step, active);
    dt -= step;
  }
}
function battleStep(r, a, dt) {
  const b = a.battle;
  b.time += dt;
  const active = [];
  for (const m of g.party) {
    if (
      !troopKinds.includes(m.kind) ||
      (m.path?.length && !m.march) ||
      (b.field && !m.march)
    )
      continue;
    const enemies = r.defenders.slice(0, a.size);
    const target = closestOpponent(m, enemies, m.watch ? Infinity : 175);
    if (!target) {
      if (m.responding) resumeMarch(m);
      continue;
    }
    m.responding = true;
    active.push(m);
    if (intercept(m, target, dt)) {
      hitRaider(r, a, target, memberHit(m));
      if (!a.size) return true;
    }
  }
  // Castle occupants and the optional civilian watch provide periodic support.
  b.support -= dt;
  if (!b.field && b.support <= 1e-8) {
    b.support = 1.5;
    const bonus = borderDefense(true) + watchBonus(a);
    if (bonus > 0) hitRaider(r, a, r.defenders[0], Math.min(6, bonus * 2));
    if (!a.size) return true;
  }
  for (const d of r.defenders.slice(0, a.size)) {
    d.moving = false;
    const target = closestOpponent(
      d,
      active.filter((m) => lifeById.has(m.personId)),
      160,
    );
    d.target = target?.personId ?? null;
    if (!target) {
      if (!b.field && normalMode() && !g.standard.won && !g.standard.conquest) {
        const b = raidBuilding(a);
        attackStructure(d, dt, b);
        if (g.standard.defeat || offline(b)) return true;
      }
      continue;
    }
    d.angle = facing(target.x - d.x, target.y - d.y);
    if (Math.hypot(target.x - d.x, target.y - d.y) > 33) {
      approach(d, target, dt * 58, 29);
      continue;
    }
    d.cooldown -= dt;
    if (d.cooldown <= 1e-8) {
      d.cooldown = 1.5;
      const p = changeLife(target.personId, -3);
      target.hurt = 0.3;
      if (!p.hp) {
        ui();
        toast(companionName(p.kind) + " #" + p.id + " 阵亡");
      }
    }
  }
  return false;
}
function hitRaider(r, a, d, amount) {
  damageTarget(r, { ...d, guard: true }, amount);
  if (!d.hp) a.size--;
}
function defendTown(r, a, dt) {
  if (!a.battle) beginDefense(r, a);
  while (dt > 1e-8 && a.battle.time < 18) {
    const step = Math.min(0.1, dt);
    if (battleStep(r, a, step)) {
      r.encounters++;
      if (g.standard?.defeat) {
        borderPeace(r, "主城失守");
        showDefeat();
        return;
      }
      const b = raidBuilding(a);
      if (offline(b))
        return borderPeace(
          r,
          structureName(b) + "已停用，派村民修复后可恢复使用",
        );
      return borderPeace(r, "边境守住了，" + structureName(b) + "安全");
    }
    dt -= step;
  }
  if (a.battle.time >= 18) {
    r.encounters++;
    if (a.building)
      return borderPeace(r, "巡队撤离 · " + buildingStatus(raidBuilding(a)));
    raidLoss(r, a);
  }
}
function drawRaidBattle(r) {
  for (const d of r.defenders.slice(0, r.raid.size)) {
    const reach = d.moving
      ? 0
      : Math.max(0, 1 - Math.min(d.cooldown, 1.5 - d.cooldown) / 0.18) * 7;
    const angle = (d.angle * Math.PI) / 180;
    const x = d.x + reach * Math.cos(angle),
      y = d.y - reach * Math.sin(angle);
    oval(x, y, 15, 6, "#d34632");
    villager(x, y, d.angle, d.moving ? d.steps : null, "guard", 1);
  }
}
function drawRaiderHealth(r) {
  for (const d of r.defenders.slice(0, r.raid.size)) {
    if (showHitBar(d.lastHitAt)) {
      rect(d.x - 16, d.y - 57, 32, 5, "#221914");
      rect(d.x - 15, d.y - 56, 3 * d.hp, 3, "#f17c65");
    }
  }
}
