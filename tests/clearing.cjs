const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1260, height: 800 } });
    p.on("pageerror", (err) => {
      throw err;
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    const result = await p.evaluate(() => {
      rate = 0;
      g.opening = false;
      g.r = [500, 500, 500, 3];
      g.q = 2;
      const s = sites[0];
      select(1);
      const blocked = valid(s.x, s.y);
      for (let i = 0; i < 3; i++) {
        startGather(0, i);
        tickGather(60);
      }
      select(1);
      const clear = valid(s.x, s.y);
      click(s.x, s.y);
      if (!g.build) throw Error("unable to build on original grove");
      tickBuild(100);
      for (let i = 0; i < 3; i++) {
        startGather(2, i);
        tickGather(60);
      }
      select(2);
      const h = sites[2];
      const hunt = valid(h.x, h.y);
      g.time += 10000;
      save();
      return [
        blocked,
        clear,
        hunt,
        count(1),
        grove.length - available(0).length,
        available(2).length,
      ];
    });
    assert.deepEqual(result, [false, true, true, 1, 3, 0]);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        rate = 0;
        const old = g.resources[0].ready.findIndex((t, i) => i > 3 && t === 0);
        g.resources[0].ready[old] = g.time + 70;
        g.resources[2].ready = [g.time + 80, g.time - 1, null];
        save();
        load(g.n);
        g.time += 800;
        const k = forestOrder.find((k) => {
          const [x, y] = treePosition(k);
          return (
            k > 3 && isReady(0, k) && valid(x, y, true) && x > 0 && y > 120
          );
        });
        const [x, y] = treePosition(k);
        const before = valid(x, y);
        const ids = blockingTrees(x, y);
        for (const i of ids) {
          startGather(0, i);
          tickGather(200);
        }
        select(1);
        return [
          before,
          valid(x, y),
          isReady(0, old),
          available(2),
          count(1),
          isReady(0, 0),
        ];
      }),
      [false, true, false, [1], 1, false],
    );
    await p.click("#locateLot");
    await p.waitForTimeout(200);
    await p.screenshot({ path: "/private/tmp/findlot.png" });
    await p.mouse.click(630, 400);
    assert.equal(await p.evaluate(() => g.build?.k), 1);
    console.log(
      "PASS grove, hunt site, forest clearance, old timers, permanent development, lot finder",
    );
  } finally {
    await browser.close();
  }
})();
