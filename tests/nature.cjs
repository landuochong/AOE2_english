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
    const snapshot = await p.evaluate(() => {
      g.q = 20;
      g.opening = false;
      ui();
      const forest = g.resources[0];
      const nodes = forest.ready
        .map((_, i) => i)
        .filter((i) => i > 2 && treeHabitat(i));
      const first = nodes.find((i) => treePosition(i)[0] > 1300);
      const [a, b] = treePosition(first);
      const second = nodes.find(
        (i) => Math.hypot(treePosition(i)[0] - a, treePosition(i)[1] - b) > 400,
      );
      for (const node of [first, second]) harvest({ i: 0, node });
      g.b.push([1, ...treePosition(second)]);
      harvest({ i: 2, node: 1 });
      dispatchHunt("eastBear");
      tickGather(1000);
      const food = g.r[1];
      g.time = 479;
      tickNature();
      if (
        !g.hunted.eastBear ||
        available(2).length !== 2 ||
        Object.keys(g.nature.saplings).length
      )
        throw Error("early growth");
      g.time = 599;
      tickNature();
      if (Object.keys(g.nature.saplings).length) throw Error("early sapling");
      g.time = 700;
      tickNature();
      if (
        Object.keys(g.nature.saplings).length !== 1 ||
        g.nature.saplings[first] !== 700 ||
        isReady(0, first)
      )
        throw Error("bad sapling");
      g.time = 730;
      cx = a;
      cy = b;
      z = 1.5;
      zoom(1);
      save();
      return { first, second, food, n: g.nature };
    });
    await p.reload();
    await ready();
    assert.deepEqual(await p.evaluate(() => g.nature), snapshot.n);
    await p.evaluate(({ first, second, food }) => {
      g.time = 759;
      tickNature();
      if (isReady(0, first)) throw Error("premature harvest");
      g.time = 760;
      tickNature();
      if (!isReady(0, first) || isReady(0, second))
        throw Error("tree did not mature or grew on building");
      g.time = 1100;
      tickNature();
      if (g.hunted.eastBear || available(2).length !== 3 || g.r[1] !== food)
        throw Error("wildlife refill");
      if (!g.nature.ranges.eastBear || wildIds().length !== 8)
        throw Error("bear range");
      dispatchHunt("eastBear");
      tickGather(1000);
      if (g.r[1] !== food + 80) throw Error("cannot hunt recovered bear");
      startGather(0, first);
      tickGather(1000);
      if (isReady(0, first) || g.r[0] !== 30)
        throw Error("cannot chop regrown tree");
      g.time += 700;
      tickNature();
      if (g.nature.saplings[first] == null) throw Error("repeat growth");
      beginBuild(1, ...treePosition(first));
      if (g.nature.saplings[first] != null)
        throw Error("sapling in foundation");
      g.time += 180;
      tickNature();
      if (isReady(0, first) || g.nature.saplings[first] != null)
        throw Error("grew into construction");
      tickBuild(200);
      g.b.push([2, sites[2].x, sites[2].y]);
      harvest({ i: 2, node: 0 });
      g.time += 800;
      tickNature();
      if (isReady(2, 0)) throw Error("deer returned to farm");
    }, snapshot);
    for (const map of [0, 3, 13]) {
      const result = await p.evaluate((map) => {
        newGame(
          0,
          map,
          map
            ? {
                seed: 377,
                size: 1,
                rich: 1,
                others: 0,
                fog: false,
                nomad: false,
              }
            : null,
        );
        g.q = 20;
        g.opening = false;
        g.resources[0].ready.fill(null);
        g.resources[2].ready.fill(null);
        for (const id of Object.keys(gameAnimals)) g.hunted[id] = true;
        delete g.nature;
        save();
        load(g.n);
        const before =
          available(0).length + available(2).length + wildIds().length;
        g.time += 800;
        tickNature();
        const animals = wildIds().length + available(2).length;
        const buds = Object.keys(g.nature.saplings).length;
        g.time += 60;
        tickNature();
        return [
          before,
          animals,
          buds >= 1 && buds <= 3,
          available(0).length === buds,
        ];
      }, map);
      assert.deepEqual(result, [0, 1, true, true]);
    }
    console.log(
      "PASS slow regrowth, safe lots, migration, reload, hunt and chop again, three map types",
    );
  } finally {
    await browser.close();
  }
})();
