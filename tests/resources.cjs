const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1050, height: 700 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await ready();
    const snap = async (name) => {
      await p.evaluate(() => {
        rate = 0;
        toast("");
        cx = 495;
        cy = 187;
        z = 1;
        zoom(1.86);
      });
      await p.waitForTimeout(130);
      await p.screenshot({
        path: "/private/tmp/" + name + ".png",
        clip: { x: 40, y: 56, width: 970, height: 456 },
      });
    };
    await snap("full");
    const trees = await p.evaluate(() => grove.length);
    assert.ok(trees > 3);
    for (const i of [0, 1]) {
      const max = i === 0 ? trees : 6;
      const before = await p.evaluate((i) => {
        rate = 0;
        startGather(i);
        tickGather(sites[i].out[0] + 3.8);
        return available(i).length;
      }, i);
      assert.equal(before, max);
      assert.deepEqual(
        await p.evaluate((i) => {
          tickGather(0.4);
          return [available(i).length, g.r[sites[i].item], g.job.harvested];
        }, i),
        [max - 1, 0, true],
      );
      await p.reload();
      await ready();
      assert.deepEqual(
        await p.evaluate((i) => {
          rate = 0;
          tickGather(50);
          return [available(i).length, g.r[sites[i].item]];
        }, i),
        [max - 1, i === 0 ? 30 : 15],
      );
    }
    await snap("partial");
    await p.evaluate(() => {
      g.resources[0].ready.fill(null, 3);
      for (const i of [0, 1])
        for (let left = available(i).length; left; left--) {
          startGather(i);
          tickGather(50);
        }
    });
    await snap("empty");
    assert.deepEqual(
      await p.evaluate(() => {
        startGather(0);
        startGather(1);
        return [
          g.job,
          g.r[0],
          g.r[2],
          available(0).length,
          available(1).length,
        ];
      }),
      [null, 90, 90, 0, 0],
    );
    assert.deepEqual(
      await p.evaluate(() => {
        g.b.push([3, 300, 350], [4, 500, 110]);
        let result = [income()];
        g.time += 91;
        result.push(income());
        result.push(available(0).length); // no regrowth
        g.resources[0].ready.fill(0, 3); // restore other forest for concurrency check
        g.time += 30;
        result.push(available(1).length);
        startGather(0);
        let id = g.job.node;
        g.r[3] += 2;
        const trip = dispatchWorker(g.b.find((b) => b[0] === 3));
        dispatchWorker(g.b.find((b) => b[0] === 4));
        if (trip.node === id) throw Error("claimed the same tree");
        tickWorkers(100);
        tickWorkers(12);
        result.push(
          available(0).includes(id),
          available(0).length,
          available(1).length,
        );
        tickGather(50);
        result.push(available(0).length);
        return result;
      }),
      [[0, 0, 0], [0, 0, 0], 0, 6, true, trees - 4, 5, trees - 5],
    );
    console.log(
      "PASS depletion, reload, delivery, pause in production, recovery and simultaneous reservations",
    );
  } finally {
    await browser.close();
  }
})();
