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
    await p.evaluate(() => {
      g.q = 20;
      g.opening = false;
      g.r = [400, 400, 400, 11];
      g.b.push(
        [3, 345, 343],
        [4, 700, 268],
        [2, 470, 500],
        [1, 665, 525],
        [1, 342, 483],
        [1, 500, 190],
      );
      ui();
      save();
    });
    await p.reload();
    await ready();
    const spots = await p.evaluate(() => {
      const starts = g.workers.map((w) => [w.x, w.y]);
      if (g.time !== 0 || g.autoLabor.next !== 30 || idleHands() !== 0)
        throw Error("delayed assignment");
      tickWorkers(0.1);
      if (
        g.workers.some(
          (w, i) => Math.hypot(w.x - starts[i][0], w.y - starts[i][1]) < 1,
        )
      )
        throw Error("stationary worker");
      return starts;
    });
    assert.equal(spots.length, 10);
    for (const [i, [x, y]] of spots.entries())
      for (const [u, v] of spots.slice(i + 1))
        assert.ok(Math.hypot(x - u, y - v) >= 48);
    await p.waitForTimeout(200);
    await p.screenshot({ path: "idle-village.png" });
    await p.evaluate(() => council());
    await p.click("#laborSettings summary");
    assert.ok(await p.isChecked("#autoLabor"));
    await p.locator("#reserves input").first().fill("300");
    await p.keyboard.press("Tab");
    await p.locator("#laborSettings").screenshot({ path: "smart-labor.png" });
    await p.uncheck("#autoLabor");
    await p.evaluate(() => {
      for (const w of g.workers) recallWorker(w);
      save();
    });
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        g.time += 31;
        scheduleLabor();
        council();
        return [g.autoLabor.enabled, g.autoLabor.reserves, g.workers.length];
      }),
      [false, [300, 200, 100], 0],
    );
    await p.click("#laborSettings summary");
    await p.check("#autoLabor");
    await p.keyboard.press("Escape");
    assert.deepEqual(
      await p.evaluate(() => {
        scheduleLabor();
        const counts = goods.map(
          (_, i) => g.workers.filter((w) => laborItem(w.site) === i).length,
        );
        tickWorkers(100);
        tickWorkers(12);
        g.r[0] = 0;
        g.time += 29;
        scheduleLabor();
        return [counts, g.workers.filter((w) => w.nextSite != null).length];
      }),
      [[4, 4, 2], 0],
    );
    assert.ok(
      await p.evaluate(() => {
        g.time++;
        scheduleLabor();
        save();
        return g.workers.some(
          (w) => w.nextSite === 1 && w.phase === "haul" && w.site !== 1,
        );
      }),
    );
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        tickWorkers(100);
        const lumber = workersAt(g.b[1]).length;
        improvement(g.b[1]);
        return [lumber > 4, g.r.slice(0, 3), idleHands()];
      }),
      [true, [120, 424, 430], 0],
    );
    await p.locator("[data-lock]").first().click();
    assert.deepEqual(
      await p.evaluate(() => {
        const locked = workersAt(g.b[1])[0];
        g.resources[1].ready.fill(g.time + 120);
        g.r[0] = 999;
        g.r[1] = 0;
        g.time += 30;
        scheduleLabor();
        return [locked.auto, locked.site, workersAt(g.b[2]).length];
      }),
      [false, 1, 0],
    );
    assert.deepEqual(
      await p.evaluate(() => {
        g.workers = [];
        g.r[3] = 4;
        g.party = [];
        recruitCompanion();
        const manual = dispatchWorker(g.b[1]);
        delete g.autoLabor;
        initResources();
        g.time += 30;
        scheduleLabor();
        const occupied = crowdGrid();
        const positions = Array.from({ length: 8 }, () =>
          workerPosition({ x: 575, y: 412 }, occupied),
        );
        return [
          g.autoLabor.enabled,
          g.workers.length,
          manual.site,
          villageCompanions().length,
          new Set(positions.map(String)).size,
        ];
      }),
      [true, 2, 1, 1, 8],
    );
    // Compare the accelerated exclusion check with the previous full scan,
    // including negative map coordinates and exact edges of the exclusion box.
    await p.evaluate(() => {
      const grid = crowdGrid(),
        points = [];
      for (let i = 0; i < 200; i++) {
        const x = ((i * 97) % 820) - 410,
          y = ((i * 47) % 480) - 240;
        grid.add(x, y);
        points.push([x, y]);
        for (const dx of [-27, -26.9, 0, 26.9, 27])
          for (const dy of [-34, -33.9, 0, 33.9, 34]) {
            const u = x + dx,
              v = y + dy;
            const match = points.some(
              ([a, b]) => Math.abs(u - a) < 27 && Math.abs(v - b) < 34,
            );
            if (grid.overlaps(u, v) !== match) throw Error("crowd cell edge");
          }
      }
    });
    console.log(
      "PASS default, toggle, reserves, priorities, timing, delivery, depleted mine, lock, party, old saves and spacing",
    );
  } finally {
    await browser.close();
  }
})();
