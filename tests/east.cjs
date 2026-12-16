const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    await p.evaluate(() => {
      rate = 0;
      g.opening = false;
      g.r = [500, 500, 500, 3];
      ui();
    });
    for (const k of [1, 3, 2]) {
      await p.locator("#tools button").nth(k).click();
      await p.click("#eastLot");
      const lot = await p.evaluate(() => {
        if (!suggestion) return null;
        const { x, y } = suggestion;
        return {
          x,
          y,
          screen: [
            innerWidth / 2 + (x - cx) * S,
            innerHeight / 2 + (y - cy) * S,
          ],
          valid: valid(x, y),
          bridge: pathTo(x - 28, y + 23).legs.some((l) => l.a === 920),
        };
      });
      console.log(k, lot);
      if (k === 1) {
        await p.waitForTimeout(300);
        await p.screenshot({ path: "east.png" });
      }
      assert.ok(lot?.x >= 1100 && lot.valid && lot.bridge);
      await p.mouse.click(...lot.screen);
      assert.equal(await p.evaluate(() => g.build?.k), k);
      await p.evaluate(() => {
        tickBuild(g.build.travel + 1);
        save();
      });
      if (k === 1) {
        await p.reload();
        await ready();
        await p.evaluate(() => (rate = 0));
      }
      await p.evaluate(() => tickBuild(200));
      assert.equal(
        await p.evaluate((k) => g.b.some(([id, x]) => id === k && x > 925), k),
        true,
      );
    }
    await p.evaluate(() => {
      g.q = 5;
      g.returning = null;
      cx = 1210;
      cy = 420;
      z = 1.65;
      zoom(1);
      ui();
      toast("");
      tickWorkers(1);
    });
    await p.waitForTimeout(500);
    await p.screenshot({ path: "east-settlement.png" });
    assert.deepEqual(
      await p.evaluate(() => {
        startGather(0, 0);
        const trip = g.job.route.legs.some((l) => l.a === 920);
        tickGather(200);
        return [trip, g.x > 925];
      }),
      [false, false],
    );
    console.log("PASS east building, bridge routes, reload, avoid unnecessary crossing");
  } finally {
    await browser.close();
  }
})();
