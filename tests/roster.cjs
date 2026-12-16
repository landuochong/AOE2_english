const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    p.on("pageerror", (err) => {
      throw err;
    });
    p.setDefaultTimeout(6500);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    const run = (fn) => p.evaluate(fn);
    await run(() => {
      rate = 0;
      g.q = 20;
      g.opening = false;
      g.r = [20000, 20000, 20000, 2];
      g.b.push(
        [7, 330, 560, 0, { guards: 1 }],
        [8, 540, 560],
        [9, 740, 560],
        [1, 340, 310, 2],
      );
      ui();
      save();
    });
    const site = async (i) => p.evaluate((i) => improvement(g.b[i]), i);
    const train = async (i, key) => {
      await site(i);
      await p.click("[data-make=" + key + "]");
    };
    await site(2);
    assert.ok(await p.isDisabled("[data-make=cavalry]"));
    await p.click("#raise");
    await p.keyboard.press("Escape");
    await site(3);
    assert.ok(await p.isDisabled("[data-make=crossbow]"));
    await p.click("#raise");
    await p.keyboard.press("Escape");
    const before = await run(() => g.r.slice());
    await train(3, "crossbow");
    await site(3);
    await p.click("#cancelOrder");
    assert.deepEqual(await run(() => g.r.slice()), before);
    await p.keyboard.press("Escape");
    for (const [i, key] of [
      [1, "guard"],
      [2, "rider"],
      [3, "archer"],
    ])
      await train(i, key);
    assert.equal(await run(() => reservedBeds()), 3);
    await p.reload();
    await p.waitForFunction(() => g?.b.length === 5);
    await run(() => {
      rate = 0;
      g.time += 50;
      tickOrders();
      tickOrders();
    });
    assert.deepEqual(
      await run(() => [reservedBeds(), soldiers(), g.r[3]]),
      [0, 4, 5],
    );
    for (const [i, key] of [
      [1, "spear"],
      [2, "cavalry"],
      [3, "crossbow"],
    ])
      await train(i, key);
    await run(() => {
      g.time += 50;
      tickOrders();
      cx = 535;
      cy = 490;
      z = 1.25;
      zoom(1);
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.b.length === 5);
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return roster();
      }),
      { guard: 2, spear: 1, rider: 1, cavalry: 1, archer: 1, crossbow: 1 },
    );
    await p.waitForTimeout(250);
    await p.screenshot({
      path: "army.png",
      clip: { x: 227, y: 294, width: 828, height: 300 },
    });
    await site(3);
    await p.locator(".workshop").screenshot({ path: "army-panel.png" });
    await p.keyboard.press("Escape");
    await run(() => {
      g.r[3] = cap() - 1;
    });
    await train(2, "rider");
    assert.ok(
      await run(
        () =>
          roomLeft() === 0 &&
          blockedOrder(g.b[3], "archer") &&
          blockedOrder(g.b[1], "spear"),
      ),
    );
    const sameBuildings = await run(() => {
      const original = g.b;
      const compare = (state) => {
        g.b = [
          [7, 0, 0, 0, { guards: state.guards }],
          [8, 0, 0],
          [9, 0, 0, 0, { troops: state.troops }],
        ];
        return roadSeconds();
      };
      const empty = compare({}),
        melee = compare({ guards: 2 }),
        mixed = compare({ guards: 1, troops: { archer: 1 } });
      g.b = original;
      return { empty, melee, mixed };
    });
    console.log(sameBuildings);
    assert.ok(
      sameBuildings.mixed < sameBuildings.melee &&
        sameBuildings.melee < sameBuildings.empty,
    );
    const results = await run(() => {
      const troops = g.b.slice(1, 4);
      function timing(n, squad) {
        g.q = 8;
        g.towerCredit = 0;
        g.b = [
          g.b[0],
          ...(squad ? troops : []),
          ...Array.from({ length: n }, () => [
            5,
            missions[8][4] - 90,
            missions[8][5],
            4,
          ]),
        ];
        siege = siegeLength = roadSeconds();
        const start = g.time;
        tickTurrets();
        for (let j = 1; j <= 610 && siege > 1e-8; j++) {
          g.time = start + j * 0.01;
          tickTurrets();
          siege = Math.max(0, siege - 0.01);
        }
        return [
          +(g.time - start).toFixed(2),
          +g.towerCredit.toFixed(4),
          siegeLength,
        ];
      }
      return [
        timing(0, false),
        timing(1, false),
        timing(3, false),
        timing(20, false),
        timing(0, true),
        timing(20, true),
      ];
    });
    console.log(results);
    // The last hit can land within one simulation step of the finish.
    [6, 5.28, 5.1, 5.1].forEach((expected, i) =>
      assert.ok(Math.abs(results[i][0] - expected) < 0.021),
    );
    for (const [seconds, credit, base] of results) {
      assert.ok(
        credit <= base * 0.15 + 0.0001 && seconds >= base * 0.85 - 0.01,
      );
    }
    console.log(
      "PASS six troop types, old guards, refunds, shared cap, reload and tower limit",
    );
  } finally {
    await browser.close();
  }
})();
