const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    p.on("pageerror", (err) => {
      throw err;
    });
    await p.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        frame((now) => {
          if (typeof rate !== "undefined") rate = 0;
          cb(now);
        });
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    const snap = async (name, i) => {
      await p.evaluate((i) => {
        toast("");
        cx = sites[i].x;
        cy = sites[i].y - 34;
        z = 1;
        zoom(2.15);
      }, i);
      await p.waitForTimeout(180);
      await p.screenshot({
        path: "/private/tmp/" + name + ".png",
        clip: { x: 345, y: 195, width: 410, height: 335 },
      });
    };
    await snap("deer3", 2);
    assert.deepEqual(
      await p.evaluate(() => {
        const site = sites[2];
        click(site.x, site.y);
        tickGather(site.out[0] + 3.98);
        const before = available(2).length;
        tickGather(0.04);
        return [g.job.node, before, available(2).length, g.r[1]];
      }),
      [1, 3, 2, 0],
    );
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        tickGather(50);
        return [available(2), g.r[1]];
      }),
      [[0, 2], 24],
    );
    await snap("deer2", 2);
    for (const n of [1, 0]) {
      await p.locator("#tools button").nth(2).click();
      assert.deepEqual(
        await p.evaluate(() => {
          tickGather(50);
          return [available(2).length, g.r[1]];
        }),
        [n, (3 - n) * 24],
      );
      await snap("deer" + n, 2);
    }
    assert.equal(await p.locator("#tools button").nth(2).isDisabled(), true);
    assert.deepEqual(
      await p.evaluate(() => {
        startGather(2);
        const blocked = g.job === null;
        g.time += 181;
        updateResourceButtons();
        return [blocked, g.r[1], available(2).length];
      }),
      [true, 72, 0],
    );
    const before = await p.evaluate(() => {
      g.opening = false;
      g.q = 2;
      g.b.push([3, 345, 343], [3, 220, 355]);
      ui();
      tickMills(0.01);
      const a = g.millTrips[1],
        b = g.millTrips[2];
      if (a.node === b.node) throw Error("same tree");
      startGather(0, a.node);
      if (g.job) throw Error("already reserved");
      const dt = Math.min(a.travel, b.travel) + 3.6;
      tickMills(dt);
      if (g.resources[0].buffer !== 0) throw Error("Produced before delivery");
      return [available(0).length, a.node, b.node];
    });
    await snap("workers", 0);
    assert.deepEqual(
      await p.evaluate(() => {
        const trips = Object.values(g.millTrips);
        const latest = Math.max(...trips.map((j) => j.travel + 4 - j.t));
        tickMills(latest + 0.02);
        return [
          available(0).length,
          ...trips.map((j) => available(0).includes(j.node)),
          g.resources[0].buffer -
            30 * trips.filter((j) => j.t >= 2 * j.travel + 4).length,
        ];
      }),
      [before[0] - 2, false, false, 0],
    );
    await snap("stumps", 0);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        const ids = Object.values(g.millTrips).map((j) => j.node);
        tickMills(10);
        tickMills(0.2);
        return [available(0).length, ...ids, g.resources[0].buffer];
      }),
      [before[0] - 2, before[1], before[2], 60],
    );
    console.log(
      "PASS two workers, two different trees, exactly 60 raw timber after delivery, deer 3 → 2 → 1 → 0, no respawning and reload",
    );
  } finally {
    await browser.close();
  }
})();
