const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage();
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    const rows = await p.evaluate(() => {
      rate = 0;
      g.opening = false;
      g.q = 2;
      const results = [];
      for (const [i, k, x, y] of [
        [0, 15, 330, 355],
        [1, 15, 700, 268],
        [2, 15, 354, 470],
        [3, 15, 678, 508],
        [1, 4, 700, 268],
        [2, 12, 354, 470],
        [3, 20, 826, 529],
        [1, 0, 694, 50],
        [2, 0, 260, 515],
      ]) {
        g.b = [g.b[0], [k, x, y], [3, 1240, 440]];
        if (i === 2) g.resources[2].ready.fill(0);
        const item = sites[i].item,
          before = g.r[item];
        startGather(i);
        const j = g.job;
        if (k === 20 && !onLand(j.dest.x, j.dest.y))
          throw Error("dock off shore");
        tickGather(j.total - j.t - 0.01);
        if (g.r[item] !== before) throw Error("early delivery");
        save();
        load(g.n);
        tickGather(0.02);
        results.push([
          i,
          k,
          j.dest.kind,
          g.x === j.dest.x && g.y === j.dest.y,
          g.r[item] - before,
          $("toast").textContent,
        ]);
      }
      g.b = [g.b[0], [3, 1220, 440], [15, 348, 353]];
      g.resources[0].ready.fill(null);
      g.resources[0].ready[0] = 0;
      g.r[3]++;
      const before = g.r[0],
        trip = dispatchWorker(g.b[1]);
      tickWorkers(100);
      tickWorkers(trip.work);
      tickWorkers(trip.route.length / workerSpeed - 0.01);
      const pending = g.r[0] - before;
      save();
      load(g.n);
      tickWorkers(0.02);
      tickWorkers(0.01);
      return {
        results,
        auto: [
          trip.dest.kind,
          pending,
          g.r[0] - before,
          g.workers[0].phase === "waiting",
        ],
      };
    });
    console.log(rows);
    for (const [i, k, kind, arrived, amount, label] of rows.results) {
      assert.equal(kind, k);
      assert.ok(arrived);
      assert.equal(amount, [30, 15, k === 12 ? 28 : 24, 16][i]);
      assert.match(label, /入库/);
    }
    assert.deepEqual(rows.auto, [15, 0, 30, true]);
  } finally {
    await browser.close();
  }
})();
