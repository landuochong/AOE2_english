const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    const check = await p.evaluate(() => {
      rate = 0;
      const active = g.n;
      load((active + 1) % 3);
      g.opening = false;
      g.b.push(
        [1, 400, 421],
        [3, 338, 366],
        [2, 401, 508],
        [4, 514, 553],
        [5, 664, 501],
      );
      save();
      load(g.n);
      const first = g.q;
      g.q = 4;
      finish();
      const next = g.q,
        wood = g.r[0];
      load(g.n);
      const once = wood === g.r[0];
      load(active);
      return [first, next, once];
    });
    assert.deepEqual(check, [2, 8, true]);
    const state = await p.evaluate(() => {
      rate = 0;
      g.q = 0;
      g.laps = 4;
      g.opening = false;
      g.r = [15000, 15000, 15000, 5];
      delete g.campaignVersion;
      g.b.push(
        [1, 415, 421],
        [1, 540, 542],
        [3, 354, 366],
        [3, 372, 479],
        [4, 560, 159],
        [4, 512, 161],
        [6, 410, 359],
        [10, 330, 330],
      );
      g.resources[0].ready = [91, 92, 93];
      save();
      load(g.n);
      return [g.q, g.laps, g.b.length, grove.length, available(0).length];
    });
    console.log("migrated chapter, buildings, trees", state);
    assert.deepEqual(state.slice(0, 3), [10, 1, 9]);
    assert.equal(state[3] - 3, state[4]);
    const xy = await p.evaluate(() => {
      startGather(0);
      if (g.job.node < 3 || g.job.dest.kind !== 3)
        throw Error("no automatic switch");
      tickGather(100);
      const k = forestOrder.find((k) => {
        const [x, y] = treePosition(k);
        return (
          x > 50 && x < 190 && y > 245 && y < 450 && treeAt(x, y - 10) === k
        );
      });
      home();
      const [x, y] = treePosition(k);
      return [640 + (x - cx) * S, 400 + (y - 10 - cy) * S, k];
    });
    await p.mouse.click(xy[0], xy[1]);
    assert.equal(await p.evaluate(() => g.job?.node), xy[2]);
    const east = await p.evaluate(() => {
      tickGather(100);
      let k = forestOrder.find(
        (k) => treePosition(k)[0] > 1300 && treePosition(k)[1] > 280,
      );
      startGather(0, k);
      let ok = g.job.route.legs.some((l) => l.a === 920);
      tickGather(g.job.outTime + 4.5);
      return [ok, g.job.node, g.r[0]];
    });
    assert.ok(east[0]);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        rate = 0;
        const k = g.job.node;
        tickGather(120);
        return [k, g.r[0]];
      }),
      [east[1], east[2] + 30],
    );
    await p.evaluate(() => {
      home();
      toast("");
    });
    await p.waitForTimeout(160);
    await p.screenshot({ path: "chapter-two.png" });
    async function reach(q) {
      await p.evaluate(() => {
        rate = 32;
        action();
        click(M()[4], M()[5] - 22);
      });
      await p.waitForFunction((q) => g.q === q, q);
      await p.evaluate(() => (rate = 0));
    }
    await reach(11);
    await reach(14);
    await p.click("#quest button");
    await p.locator("[data-exchange]").first().click();
    assert.equal(await p.evaluate(() => g.q), 15);
    await p.evaluate(() => {
      action();
      click(sites[3].x, sites[3].y);
      tickBuild(100);
      action();
      tickGather(50);
    });
    assert.equal(await p.evaluate(() => g.q), 17);
    await reach(18);
    await p.evaluate(() => {
      action();
      for (let y = 580; y > 20 && !g.build; y -= 25)
        for (let x = 310; x < 750 && !g.build; x += 25)
          if (valid(x, y)) click(x, y);
      tickBuild(100);
    });
    for (let i = 0; i < 2; i++) {
      await p.click("#quest button");
      await p.click("#upgrade");
    }
    assert.match(await p.textContent("#toast"), /全部 20 项任务已完成/);
    assert.equal(await p.isVisible("#quest"), false);
    await p.reload();
    await ready();
    assert.equal(await p.isVisible("#quest"), false);
    assert.doesNotMatch(await p.textContent("#toast"), /全部 20/);
    await p.evaluate(() => select(1));
    assert.equal(await p.isVisible("#quest"), true);
    assert.doesNotMatch(await p.textContent("#quest"), /自由发展|全部 20/);
    await p.evaluate(() => select(1));
    assert.equal(await p.isVisible("#quest"), false);
    await p.evaluate(() => startGather(3));
    assert.equal(await p.isVisible("#quest"), true);
    await p.evaluate(() => tickGather(200));
    assert.equal(await p.isVisible("#quest"), false);
    assert.deepEqual(
      await p.evaluate(() => [
        g.q,
        g.laps,
        M()[1],
        count(1),
        count(3),
        count(4),
      ]),
      [20, 2, "自由发展", 2, 2, 2],
    );
    console.log(
      "PASS old saves, direct selection, bridge, delivery, chapter two, free play",
    );
  } finally {
    await b.close();
  }
})();
