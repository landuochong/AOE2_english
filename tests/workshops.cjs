const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (fn) => p.evaluate(fn);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await run(() => {
      rate = 0;
      g.r = [30000, 30000, 30000, 23];
      g.opening = false;
      g.q = 20;
      g.b.push(
        [5, 420, 385],
        [15, 601, 541],
        [15, 416, 590],
        [7, 688, 275],
        [7, 340, 270],
      );
      ui();
      improvement(g.b[4]);
    });
    await p.click("[data-make=guard]");
    assert.equal(await run(() => roomLeft()), 0);
    await run(() => improvement(g.b[5]));
    assert.ok(await p.isDisabled("[data-make=guard]"));
    await p.keyboard.press("Escape");
    await run(() => council());
    assert.ok(await p.isDisabled("#recruit"));
    await p.keyboard.press("Escape");
    await run(() => {
      g.time += 25;
      tickOrders();
      improvement(g.b[1]);
    });
    assert.deepEqual(await run(() => [soldiers(), g.r[3], cap()]), [1, 24, 24]);
    await p.click("#raise");
    await p.click("#raise");
    assert.match(await p.textContent("#improve b"), /炮塔/);
    assert.deepEqual(await run(() => [towerSight(g.b[1]), cap()]), [12, 26]);
    await p.keyboard.press("Escape");
    await run(() => improvement(g.b[2]));
    assert.ok(await p.isDisabled("[data-make=cart]"));
    assert.ok(await p.isDisabled("[data-make=catapult]"));
    await p.click("#raise");
    await p.screenshot({ path: "castle-workshop.png" });
    await p.click("[data-make=cart]");
    await run(() => {
      g.time += 10;
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.b.length === 6);
    await run(() => {
      rate = 0;
      improvement(g.b[2]);
    });
    assert.ok(await p.isDisabled("[data-make=catapult]"));
    await p.click("#cancelOrder");
    assert.deepEqual(await run(() => g.r.slice(0, 3)), [28575, 29215, 29000]);
    await p.click("#raise");
    await p.click("[data-make=cart]");
    assert.equal(
      await run(() => Math.round(g.b[2][4].order.due - g.b[2][4].order.start)),
      30,
    );
    await run(() => {
      g.time += 30;
      tickOrders();
      improvement(g.b[2]);
    });
    assert.equal(await run(() => constructionSeconds(1)), 10.5);
    assert.ok(await p.isDisabled("[data-make=cart]"));
    const seconds = await run(() => roadSeconds());
    await p.click("[data-make=catapult]");
    await run(() => {
      g.time += 46;
      tickOrders();
      improvement(g.b[3]);
    });
    assert.ok((await run(() => roadSeconds())) < seconds);
    assert.ok(await p.isDisabled("[data-make=cart]"));
    assert.deepEqual(
      await run(() => [
        tier(g.b[3]),
        machines("catapult"),
        machines("cart"),
        soldiers(),
      ]),
      [1, 1, 1, 1],
    );
    await p.keyboard.press("Escape");
    await run(() => {
      g.b.push(...Array.from({ length: 50 }, (_, i) => [1, 100 + i, 240]));
      g.r[3] = 199;
      g.q = 4;
      rewardMission();
    });
    assert.deepEqual(
      await run(() => [cap(), g.r[3], g.waiting, roomLeft()]),
      [200, 200, 1, 0],
    );
    console.log(
      "PASS towers, production lock, timed orders, reload, cancellation, guard and villager cap",
    );
  } finally {
    await browser.close();
  }
})();
