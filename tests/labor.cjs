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
    p.setDefaultTimeout(6000);
    assert.deepEqual(
      await p.evaluate(() => {
        g.q = 20;
        g.opening = false;
        g.r = [0, 0, 0, 1];
        g.b.push(
          [4, 700, 268],
          [3, 345, 343],
          [2, 470, 470],
          [19, 310, 490],
          [20, sites[3].x + 29, sites[3].y + 17],
          [6, 200, 400],
        );
        ui();
        tickWorkers(50);
        improvement(g.b[1]);
        return [g.workers.length, income(), available(1).length];
      }),
      [0, [0, 0, 0], 6],
    );
    assert.ok(await p.isDisabled("#dispatch"));
    await p.evaluate(() => {
      g.r[3]++;
      improvement(g.b[1]);
    });
    await p.click("#dispatch");
    assert.ok(await p.isDisabled("#dispatch"));
    assert.deepEqual(
      await p.evaluate(() => {
        recruitCompanion();
        return [
          idleHands(),
          villageCompanions().length,
          available(1, true).length,
        ];
      }),
      [0, 0, 5],
    );
    await p.click("[data-recall]");
    assert.deepEqual(
      await p.evaluate(() => [idleHands(), available(1, true).length]),
      [1, 6],
    );
    await p.click("#dispatch");
    await p.locator("#labor").screenshot({ path: "labor-panel.png" });
    await p.click("[data-locate]");
    assert.deepEqual(
      await p.evaluate(() => {
        const w = g.workers[0];
        const start = w.x;
        tickWorkers(0.5);
        const moved = w.x !== start || w.y !== townDoor(w.x, w.y)[1];
        for (let i = 0; i < 500 && w.phase === "out"; i++) tickWorkers(0.1);
        tickWorkers(3.35);
        cx = w.x + 10;
        cy = w.y - 36;
        z = 1;
        zoom(2.15);
        toast("");
        return [moved, w.phase, g.r[2], available(1).length];
      }),
      [true, "work", 0, 6],
    );
    await p.waitForTimeout(250);
    await p.screenshot({
      path: "mining-work.png",
      clip: { x: 300, y: 195, width: 500, height: 365 },
    });
    assert.deepEqual(
      await p.evaluate(() => {
        tickWorkers(5);
        improvement(g.b[1]);
        return [available(1).length, g.r[2], g.workers[0].phase];
      }),
      [5, 0, "haul"],
    );
    await p.click("[data-recall]");
    assert.equal(await p.evaluate(() => idleHands()), 0);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        tickWorkers(100);
        tickWorkers(100);
        recruitCompanion();
        const blocked = !dispatchWorker(g.b[1]);
        return [g.r[2], g.workers.length, blocked];
      }),
      [15, 0, true],
    );
    assert.deepEqual(
      await p.evaluate(() => {
        g.party = [];
        g.r[3] = 5;
        openPasture(...g.b[4].slice(1, 3));
        $("dispatch").click();
        $("modal").close();
        for (const i of [2, 3, 5]) dispatchWorker(g.b[i]);
        tickWorkers(100);
        tickWorkers(12);
        const amounts = g.workers.map((w) => w.amount);
        const before = g.r.slice(0, 3);
        for (const w of g.workers) recallWorker(w);
        return [amounts, before, available(0).length];
      }),
      [[3, 30, 9, 4], [0, 0, 15], 1559],
    );
    await p.waitForTimeout(150);
    assert.deepEqual(
      await p.evaluate(() => {
        tickWorkers(100);
        const result = g.r.slice(0, 3);
        g.resources[0].buffer = 5;
        g.resources[1].buffer = 7;
        g.millTrips = {
          1: { harvested: true },
          2: { harvested: true, delivered: true },
        };
        initResources();
        initResources();
        return [result, g.r.slice(0, 3), idleHands()];
      }),
      [[30, 16, 15], [65, 16, 22], 4],
    );
    console.log(
      "PASS no free workers, assignment UI, mining, recall, reload, party exclusion, five workplaces, mill bonus, legacy credit",
    );
  } finally {
    await browser.close();
  }
})();
