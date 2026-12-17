const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.rank = 2;
      g.b.push(
        [7, 345, 445, 0, { guards: 1 }],
        [23, 560, 555, 0, {}],
        [15, 360, 330, 0, {}],
      );
      g.r[3]++;
      ui();
      joinParty(g.b[1], "guard");
      partyChanged();
      const m = g.party[0];
      Object.assign(m, { x: 450, y: 440, path: [], independent: true });
      changeLife(m.personId, -12);
      changeLife(idlePeople[0].id, -6);
      for (const id of [m.personId, idlePeople[0].id, idlePeople[1].id])
        chosen.add(id);
      showChoice();
      home();
    });
    const point = await run(() => [
      innerWidth / 2 + (560 - cx) * S,
      innerHeight / 2 + (520 - cy) * S,
    ]);
    await p.mouse.click(...point, { button: "right" });
    await run(() => {
      if (g.party.length !== 2 || g.party.some((m) => !m.path?.length))
        throw Error("dispatch " + $("toast").textContent);
      const [soldier, villager] = g.party;
      const hp = (m) => lifeById.get(m.personId).hp;
      g.time += 4;
      tickCare();
      if (hp(soldier) !== 33 || hp(villager) !== 19)
        throw Error("healed while moving");
      for (let i = 0; i < 180; i++) tickParty(0.1);
      g.b.push([23, 625, 563, 0, {}]);
      tickCare();
      if (hp(soldier) !== 34 || hp(villager) !== 20) throw Error("stack");
      changeLife(soldier.personId, -1);
      tickCare();
      if (hp(soldier) !== 33 || hp(villager) !== 21) throw Error("cooldown");
      g.time += 3;
      soldier.responding = true;
      tickCare();
      delete soldier.responding;
      if (hp(soldier) !== 33) throw Error("fighting");
      g.b.pop();
      save();
      improvement(g.b[2]);
    });
    assert.match(await p.textContent("#careReport"), /休养中 2 人/);
    await p.screenshot({ path: "care.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.party?.length === 2,
    );
    await run(() => {
      rate = 0;
      const [s, v] = g.party;
      const hp = (m) => lifeById.get(m.personId).hp;
      if (hp(s) !== 33 || hp(v) !== 22) throw Error("reload");
      g.b[2][4].disabledAt = g.time;
      tickCare();
      if (hp(s) !== 33) throw Error("offline");
      delete g.b[2][4].disabledAt;
      g.standard.done.care = true;
      tickCare();
      tickCare();
      if (hp(v) !== 25 || hp(s) !== 37) throw Error("care");
      stationParty(g.b[3], [s]);
      tickCare();
      if (hp(s) !== 37) throw Error("en route");
      for (let i = 0; i < 160; i++) tickGarrison(0.1);
      tickCare();
      if (hp(s) !== 39) throw Error("castle");
      g.rival.raid = { building: 3, battle: {} };
      tickCare();
      delete g.rival.raid;
      if (hp(s) !== 39) throw Error("siege");
      recallParty(g.b[3]);
      tickCare();
      if (hp(s) !== 39) throw Error("withdraw");
      g.standard.normal = false;
      changeLife(v.personId, -4);
      g.time += 5;
      tickCare();
      if (hp(v) !== 21) throw Error("ranger");
      g.standard.normal = true;
      paused = true;
      rate = 2;
    });
    await p.waitForTimeout(700);
    assert.equal(
      await run(
        () =>
          lifeById.get(g.party.find((m) => m.kind === "villager").personId).hp,
      ),
      21,
    );
    await run(() => {
      paused = false;
    });
    await p.waitForFunction(
      () =>
        lifeById.get(g.party.find((m) => m.kind === "villager").personId).hp ===
        25,
    );
    await run(() => {
      rate = 0;
      const v = g.party.find((m) => m.kind === "villager");
      clearChoice();
      chosen.add(v.personId);
      contextOrder(sites[3].x, sites[3].y - 10);
      tickWorkers(60);
      tickWorkers(10);
      const w = g.workers[0];
      if (w.phase !== "haul") throw Error("setup");
      changeLife(w.personId, -4);
      const total = resourceStock(1) + w.amount;
      contextOrder(560, 520);
      tickWorkers(60);
      if (resourceStock(1) !== total || g.workers.length) throw Error("cargo");
      for (let i = 0; i < 200; i++) tickParty(0.1);
      g.time += 4;
      tickCare();
      if (lifeById.get(w.personId).hp !== 23) throw Error("worker recovery");
    });
    console.log(
      "PASS mixed wounded, travel, cooldown, combat, overlap, save, disabled, herbs, castle, withdrawal, ranger",
    );
  } finally {
    await browser.close();
  }
})();
