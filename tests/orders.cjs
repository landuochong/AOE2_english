const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    const run = (fn) => p.evaluate(fn),
      errors = [];
    p.on("pageerror", (err) => {
      console.error(err.message);
      errors.push(err.message);
    });
    p.setDefaultTimeout(5000);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    const pos = await run(() => {
      rate = 0;
      g.opening = false;
      g.q = 20;
      g.r[3] = 5;
      g.b.push(
        [7, 345, 411, 0, { guards: 2 }],
        [15, 672, 540, 1, { cart: true }],
        [11, 360, 560],
        [12, 517, 548],
      );
      joinParty(g.b[1], "guard");
      joinParty(g.b[2], "cart");
      partyChanged();
      cx = 533;
      cy = 430;
      z = 1.15;
      zoom(1);
      return [640 + (672 - cx) * S, 425 + (480 - cy) * S];
    });
    await p.mouse.move(...pos);
    await p.waitForSelector("#orderHint");
    assert.match(await p.innerText("#orderHint"), /城堡.*右键驻军/);
    await p.screenshot({ path: "castle-orders.png" });
    await p.mouse.click(...pos, { button: "right" });
    assert.deepEqual(
      await run(() => [
        g.party.length,
        g.party[0].kind,
        g.garrison.length,
        stationed(g.b[1], "guard"),
        soldiers(),
        g.r[3],
      ]),
      [1, "cart", 1, 1, 2, 5],
    );
    await p.reload();
    await p.waitForFunction(() => g?.garrison?.length === 1);
    await run(() => {
      rate = 0;
      for (let i = 0; i < 200; i++) tickGarrison(0.05);
    });
    assert.deepEqual(
      await run(() => [g.garrison[0].x, g.garrison[0].y]),
      [672, 578],
    );
    await p.mouse.click(...pos);
    await p.click("#recallParty");
    assert.deepEqual(
      await run(() => [g.party.length, g.garrison.length, soldiers()]),
      [2, 0, 2],
    );
    await run(() => {
      g.party = [];
      g.cargo = { i: 0, amount: 30, node: 0 };
      ui();
    });
    const previous = await run(() => g.r[0]);
    await p.mouse.click(...pos, { button: "right" });
    assert.deepEqual(await run(() => [g.job.dest.kind, g.job.dest.x, g.r[0]]), [
      15,
      672,
      previous,
    ]);
    assert.equal(
      await run(() => {
        tickGather(100);
        return g.r[0];
      }),
      previous + 30,
    );
    await run(() => {
      g.q = 8;
      g.x = missions[8][4];
      g.y = missions[8][5];
      siege = siegeLength = 5;
      g.roadStart = g.time;
      g.roadPatrol = {
        x: g.x,
        y: g.y + 100,
        dx: 1,
        dy: 0,
        span: 80,
        start: g.time,
        hp: [3, 3],
      };
      joinParty(g.b[1], "guard");
      const m = g.party[0];
      m.x = g.x;
      m.y = g.y + 89;
      const enemy = ridersAt(g.roadPatrol, g.time)[0];
      click(enemy.x, enemy.y - 22);
      tickParty(0.02);
      tickParty(0.02);
    });
    assert.deepEqual(
      await run(() => [g.roadPatrol.focus, ...g.roadPatrol.hp]),
      [0, 2, 3],
    );
    assert.equal(
      await run(() => {
        click(g.x, g.y - 30);
        return g.roadPatrol.focus;
      }),
      undefined,
    );
    assert.ok(
      await run(() => {
        g.party = [];
        const e = ridersAt(g.roadPatrol, g.time)[0];
        click(e.x, e.y - 20);
        return !siege && g.q === 8 && !!g.walk;
      }),
    );
    await run(() => {
      stopWalk();
      g.q = 20;
      ui();
    });
    await p.click("#party");
    await p.click('[data-join="villager"]');
    await p.click("#partyDone");
    await run(() => {
      if (combatParty() || villageCompanions().length !== 1)
        throw Error("civilian party");
      startGather(1);
      tickGather(g.job.outTime + 0.01);
      for (let i = 0; i < 400; i++) tickParty(0.05);
      const t = g.job.t;
      tickGather(1);
      if (Math.abs(g.job.t - t - 1.25) > 0.001) throw Error("no help");
      joinParty(g.b[1], "guard");
      partyChanged();
      if (!combatParty() || g.job || g.party.length !== 2) throw Error("mixed");
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS hover, station, reload, recall, directed delivery, combat and retreat",
    );
  } finally {
    await browser.close();
  }
})();
