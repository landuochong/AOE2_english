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
      g.r[3] += 2;
      const a = dispatchWorker(g.b[1]),
        b = dispatchWorker(g.b[2]);
      if (a.node === b.node) throw Error("same tree");
      startGather(0, a.node);
      if (g.job) throw Error("already reserved");
      tickWorkers(100);
      tickWorkers(a.work - 0.4);
      return [available(0).length, a.node, b.node, g.r[0]];
    });
    await snap("workers", 0);
    assert.deepEqual(
      await p.evaluate(() => {
        tickWorkers(0.5);
        for (const w of g.workers) recallWorker(w);
        save();
        return [
          available(0).length,
          ...g.workers.map((w) => available(0).includes(w.node)),
          g.r[0],
        ];
      }),
      [before[0] - 2, false, false, before[3]],
    );
    await snap("stumps", 0);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        const ids = g.workers.map((w) => w.node);
        tickWorkers(100);
        tickWorkers(100);
        return [available(0).length, ...ids, g.r[0], g.workers.length];
      }),
      [before[0] - 2, before[1], before[2], before[3] + 60, 0],
    );
    console.log(
      "PASS two workers, two different trees, exactly 60 raw timber after delivery, deer 3 → 2 → 1 → 0, no early respawning and reload",
    );
  } finally {
    await browser.close();
  }
})();
