const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.autoLabor.enabled = false;
      g.r = [3000, 3000, 3000, 4];
      g.b.push([1, 410, 445]);
      const r = g.rival;
      r.age = 650;
      r.troops = 1;
      r.quiet = 0;
      tickRival(0.1);
      if (r.raid.building !== 0) throw Error("opening target");
      tickRival(90);
      tickRival(r.raid.duration);
      tickRival(19);
      tickRival(600);
      if (r.raid.building !== 1) throw Error("peripheral target");
      borderReport();
    });
    await p.click("#raidGoal");
    await run(() => {
      const r = g.rival,
        h = g.b[1];
      tickRival(90);
      tickRival(r.raid.duration);
      tickRival(4);
      if (damageOf(h) !== 30 || offline(h) || capitalLife() !== 2220)
        throw Error("target damage " + damageOf(h));
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.rival?.raid?.battle,
    );
    await run(() => {
      rate = 0;
      const h = g.b[1],
        r = g.rival;
      tickRival(20);
      if (damageOf(h) !== 180 || cap() !== 12) throw Error("partial");
      for (let i = 0; i < 6; i++) {
        r.encounters += 1;
        r.quiet = 0;
        r.troops = 1;
        tickRival(0.1);
        if (r.raid.building !== i % 2) throw Error("alternating targets");
        tickRival(90);
        tickRival(r.raid.duration);
        tickRival(19);
      }
      if (!offline(h) || cap() !== 8 || count(1) || r.raid || g.r[3] !== 4)
        throw Error("disable house");
      if (damageOf(h) !== 550) throw Error("overdamage");
      ui();
    });
    await p.screenshot({ path: "disabled-house.png" });
    await p.click("#borderButton");
    assert.equal(await p.locator(".damageLine").count(), 2);
    await p.screenshot({ path: "damage-report.png" });
    await p.click('[data-locate="1"]');
    await run(() => click(g.b[1][1], g.b[1][2] - 10));
    await p.click("#repairHome");
    await run(() => {
      if (repairSite(g.b[1])?.repair !== 550) throw Error("repair index");
      tickBuild(12);
      if (!offline(g.b[1]) || cap() !== 8) throw Error("early activation");
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.build?.repairIndex === 1,
    );
    await run(() => {
      rate = 0;
      tickBuild(150);
      if (
        cap() !== 12 ||
        damageOf(g.b[1]) ||
        offline(g.b[1]) ||
        g.b.length !== 2 ||
        capitalLife() !== 1680
      )
        throw Error("house restore");
      const camp = [7, 675, 460];
      g.b.push(camp);
      startOrder(camp, "guard");
      startOrder(camp, "spear");
      g.time += 4;
      const remaining = camp[4].order.due - g.time;
      camp[4].damage = buildingLimit(camp) - 15;
      attackStructure({ x: 675, y: 484, cooldown: 0 }, 0.1, camp);
      g.time += 150;
      tickOrders();
      if (soldiers() || reservedBeds() !== 2 || !offline(camp))
        throw Error("queue not paused");
      chooseIdle();
      contextOrder(camp[1], camp[2] - 10);
      if (!repairSite(camp)) throw Error("right click");
      tickBuild(180);
      if (Math.abs(camp[4].order.due - g.time - remaining) > 0.01)
        throw Error("wrong time");
      g.time += remaining + 0.1;
      tickOrders();
      if (soldiers() !== 1 || camp[4].order.kind !== "spear")
        throw Error("resume");
      const mill = [3, 350, 376, 0, { damage: 885 }];
      g.b.push(mill);
      const w = dispatchWorker(mill);
      Object.assign(w, {
        phase: "haul",
        x: 350,
        y: 407,
        amount: 10,
        item: 0,
        t: 0,
        dest: { x: 350, y: 400, kind: 3 },
      });
      const before = g.r[0];
      attackStructure({ x: 350, y: 400, cooldown: 0 }, 0.1, mill);
      if (
        !offline(mill) ||
        w.dest.kind !== 0 ||
        !w.recall ||
        dispatchWorker(mill)
      )
        throw Error("cargo");
      tickWorkers(200);
      if (g.workers.includes(w) || g.r[0] !== before + 10)
        throw Error("lost cargo");
      const wonder = [26, 455, 520, 0, { damage: 3185 }];
      g.b.push(wonder);
      g.standard.deadline = g.time + 50;
      attackStructure({ x: 455, y: 544, cooldown: 0 }, 0.1, wonder);
      g.time += 100;
      tickStudies();
      if (g.standard.won || g.standard.deadline || !offline(wonder))
        throw Error("ruined wonder won");
      startRepair([], wonder);
      tickBuild(300);
      if (g.standard.deadline !== g.time + 50)
        throw Error("wonder remaining time");
      g.r[3] = 8;
      const town = g.b[0],
        house = g.b[1];
      startOrder(camp, "guard");
      startStudy(town, "settler");
      startStudy(town, "settler");
      if (reservedBeds() !== 4) throw Error("setup reservations");
      house[4].damage = buildingLimit(house) - 15;
      attackStructure(
        { x: house[1], y: house[2] + 24, cooldown: 0 },
        0.1,
        house,
      );
      g.time += 100;
      tickOrders();
      tickStudies();
      if (
        g.r[3] !== 8 ||
        !camp[4].order.needsHousing ||
        !town[4].study.needsHousing ||
        !studyPanel(town).includes("等待住房")
      )
        throw Error("blocked housing");
      startRepair([], house);
      tickBuild(100);
      tickOrders();
      tickStudies();
      if (
        g.r[3] !== 10 ||
        reservedBeds() !== 2 ||
        camp[4].order.due <= g.time ||
        town[4].study.due <= g.time
      )
        throw Error("queue rushed on restore");
      g.time += 40;
      tickOrders();
      tickStudies();
      if (g.r[3] !== 12 || reservedBeds()) throw Error("completion");
    });
    console.log(
      "PASS target preview, raid save, housing, repair reload, mixed training, cargo diversion and wonder timer",
    );
  } finally {
    await browser.close();
  }
})();
