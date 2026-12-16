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
    assert.equal(await run(() => constructionSeconds(1)), 14);
    assert.match(await p.innerText("#improve"), /攻城车/);
    await p.click("#previewRoad");
    await p.waitForTimeout(790);
    await p.locator("#roadDemo").screenshot({ path: "ram-demo.png" });
    await p.click("#backCastle");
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
    await run(() => improvement(g.b[2]));
    const before = await run(() => [g.time, g.r, g.q]);
    await p.click("#previewRoad");
    await p.waitForTimeout(6660);
    await p.locator("#roadDemo").screenshot({ path: "siege-demo.png" });
    assert.deepEqual(await run(() => [g.time, g.r, g.q]), before);
    await p.click("#backCastle");
    await p.keyboard.press("Escape");
    await run(() => {
      g.q = 8;
      g.x = cx = missions[8][4];
      g.y = cy = missions[8][5];
      z = 1.6;
      zoom(1);
      g.roadStart = g.time - 2.4;
      g.ramHits = ramHitsAt(2.4);
      siegeLength = roadSeconds();
      siege = siegeLength * 0.19;
      survey();
      ui();
    });
    await p.waitForTimeout(250);
    await p.screenshot({
      path: "siege-map.png",
      clip: { x: 261, y: 122, width: 655, height: 455 },
    });
    assert.deepEqual(
      await run(() => [0, 0.25, 0.5, 0.8].map(damageStage)),
      [0, 1, 2, 3],
    );
    await run(() => {
      siege = siegeLength = 6;
      g.roadStart = g.time;
      g.ramHits = 0;
      g.time += 0.6;
      tickRam();
      if (siege !== 6) throw Error("early hit");
      g.time += 0.2;
      tickRam();
      tickRam();
      save();
    });
    assert.equal(await run(() => siege), 5.4);
    await p.reload();
    await p.waitForFunction(() => g?.ramHits === 1);
    await run(() => {
      rate = 0;
      const remaining = siege;
      tickRam();
      if (siege !== remaining) throw Error("duplicate hit after reload");
      g.time += 1.6;
      tickRam();
      if (Math.abs(siege - (remaining - 0.6)) > 0.001)
        throw Error("missing second hit");
    });
    await run(() => {
      // A pre-upgrade save has no ram hit counter.
      delete g.ramHits;
      save();
      load(g.n, activeSlot, JSON.parse(localStorage.getItem(activeSlot)));
      const saved = siege;
      tickRam();
      if (saved !== siege || g.ramHits !== 2)
        throw Error("legacy progress replay");
      siege = 0;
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
