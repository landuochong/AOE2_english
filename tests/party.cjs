const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 820 },
    });
    const run = (fn) => page.evaluate(fn);
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#newGame");
    const tree = await run(() => {
      rate = 0;
      const [x, y] = treePosition(0);
      cx = x;
      cy = y;
      z = 1;
      zoom(1);
      return [640 + (x - cx) * S, 410 + (y - cy - 15) * S];
    });
    await page.mouse.click(...tree);
    await page.waitForSelector("#cancelGather");
    const before = await run(() => {
      tickGather(0.6);
      return [g.job.x, g.job.y, g.r[0], g.job.node];
    });
    await page.click("#cancelGather");
    assert.deepEqual(await run(() => [g.x, g.y, g.r[0], g.job]), [
      ...before.slice(0, 3),
      null,
    ]);
    assert.ok(await page.evaluate((n) => isReady(0, n), before[3]));
    await run(() => {
      startGather(0);
      tickGather(g.job.outTime + 1);
    });
    await page.keyboard.press("Escape");
    assert.equal(await run(() => g.job), null);
    await run(() => {
      startGather(0);
      tickGather(g.job.outTime + 4.1);
    });
    await page.keyboard.press("Escape");
    assert.deepEqual(
      await run(() => [g.cargo.amount, g.r[0], isReady(0, g.cargo.node)]),
      [30, before[2], false],
    );
    await page.reload();
    await page.waitForSelector("#deliverCargo");
    await run(() => {
      rate = 0;
    });
    await page.click("#deliverCargo");
    await page.click("#cancelGather");
    await page.click("#deliverCargo");
    assert.equal(
      await run(() => {
        tickGather(100);
        return g.r[0];
      }),
      before[2] + 30,
    );
    const destination = await run(() => {
      startGather(1);
      tickGather(0.2);
      cx = 575;
      cy = 412;
      zoom(1);
      return [640 + (680 - cx) * S, 410 + (460 - cy) * S];
    });
    await page.mouse.click(...destination, { button: "right" });
    assert.ok(await run(() => !g.job && g.walk?.length > 0));
    await run(() => {
      stopWalk();
      g.opening = false;
      g.q = 20;
      g.x = cx = 545;
      g.y = cy = 487;
      z = 1.2;
      zoom(1);
      g.b.push(
        [7, 328, 420, 0, { guards: 2, troops: { spear: 1 } }],
        [15, 744, 410, 1, { cart: true, catapult: true }],
      );
      ui();
    });
    async function pick(kind, joined = false) {
      await page.waitForFunction(
        ([k, j]) => partyTargets.some((p) => p.kind === k && !!p.unit === j),
        [kind, joined],
      );
      const xy = await page.evaluate(
        ([k, j]) => {
          const p = partyTargets.find((p) => p.kind === k && !!p.unit === j);
          return [
            640 + (p.x - cx) * S,
            410 + (p.y - cy - (k === "cart" ? 10 : 20)) * S,
          ];
        },
        [kind, joined],
      );
      await page.mouse.click(...xy);
      await page.click(
        joined
          ? "#unitOrders button:has-text('归营')"
          : "#unitOrders button:has-text('跟随游侠')",
      );
    }
    await run(() => {
      startGather(1);
      tickGather(0.2);
    });
    await pick("guard");
    assert.ok(await run(() => !g.job && combatParty()));
    assert.equal(
      await page.locator('#tools [onclick*="gatherMenu"]').count(),
      0,
    );
    await pick("catapult");
    await pick("cart");
    assert.deepEqual(await run(() => g.party?.map((m) => m.kind)), [
      "guard",
      "catapult",
      "cart",
    ]);
    await page.click("#party");
    await page.click('[data-join="spear"]');
    await page.click("#partyDone");
    assert.deepEqual(
      await run(() => [
        stationed(g.b[1], "guard"),
        stationed(g.b[1], "spear"),
        stationed(g.b[2], "catapult"),
        soldiers(),
        machines("catapult"),
      ]),
      [1, 0, 0, 3, 1],
    );
    await run(() => {
      walkTo(605, 550);
      for (let i = 0; i < 150; i++) {
        if (g.walk) tickWalk(0.05);
        tickParty(0.05);
      }
      save();
    });
    assert.ok(
      await run(() =>
        g.party.every(
          (m) => m.steps > 0 && Math.hypot(m.x - g.x, m.y - g.y) < 130,
        ),
      ),
    );
    await page.reload();
    await page.waitForFunction(() => g?.party?.length === 4);
    await run(() => {
      rate = 0;
    });
    await page.waitForTimeout(350);
    await page.screenshot({ path: "party.png" });
    await run(() => {
      if (!combatParty()) throw Error("lost party");
      const [x, y] = treePosition(1);
      click(x, y - 15);
      if (g.job || !g.walk) throw Error("tree should be a move order");
      for (const s of sites) {
        click(s.x, s.y);
        if (g.job) throw Error("resource order " + s.name);
      }
      const a = wildPose(wildIds()[0], g.time);
      click(a.x, a.y);
      if (g.job) throw Error("party hunted");
      for (let i = 0; i < 4; i++) startGather(i);
      if (g.job) throw Error("menu bypass");
      stopWalk();
      g.q = 8;
      click(missions[8][4], missions[8][5] - 22);
      if (!move || g.job) throw Error("mission unavailable");
      move = null;
      g.q = 20;
      ui();
    });
    await pick("guard", true);
    assert.equal(await run(() => g.party.length), 3);
    await page.click("#party");
    await page.click("#partyDone");
    const crossing = await run(() => {
      walkTo(1200, 441);
      for (let i = 0; i < 500; i++) {
        if (g.walk) tickWalk(0.05);
        tickParty(0.05);
      }
      return [g.x, ...g.party.map((m) => m.x)];
    });
    assert.ok(
      crossing.every((x) => x > 1090),
      JSON.stringify(crossing),
    );
    await page.click("#party");
    await page.click("#dismissParty");
    await page.click("#partyDone");
    assert.deepEqual(
      await run(() => [
        g.party.length,
        stationed(g.b[1], "guard"),
        stationed(g.b[2], "cart"),
      ]),
      [0, 2, 1],
    );
    await run(() => {
      startGather(1);
      if (!g.job) throw Error("solo gathering blocked");
      tickGather(g.job.outTime + 4.1);
      joinParty(g.b[2], "cart");
      partyChanged();
      if (!combatParty() || g.job || g.cargo?.i !== 1)
        throw Error("vehicle or cargo");
      startGather(3);
      if (g.job) throw Error("vehicle started fishing");
      deliverCargo();
      tickGather(100);
      if (g.cargo || g.job) throw Error("delivery interrupted");
      g.q = 16;
      ui();
      if (!$("quest").textContent.includes("归营后可捕鱼"))
        throw Error("fishing task");
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS cancel, interrupted cargo, selection, following, save and disband",
    );
  } finally {
    await browser.close();
  }
})();
