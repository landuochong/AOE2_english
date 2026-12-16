const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.selectOption("#biome", "8");
    await p.fill("#worldSeed", "12345");
    await p.press("#worldSeed", "Tab");
    await p.selectOption("#nomad", "1");
    await p.selectOption("#others", "7");
    await p.screenshot({ path: "world-setup.png" });
    const run = (fn) => p.evaluate(fn);
    const first = await run(() => [
      woods.length,
      woods.at(-1),
      neighbors.length,
    ]);
    console.log(first);
    await p.click("#newGame");
    await p.screenshot({ path: "world-start.png" });
    assert.ok(await run(() => g.founding && foundable(575, 352)));
    await p.click("#tools button:first-child");
    assert.ok(await run(() => !g.founding && g.b.length === 1));
    await run(() => {
      rate = 0;
      startGather(0);
      tickGather(999);
      buildFerry();
      exploreTo(-445, 411);
      tickWalk(999);
      save();
    });
    assert.ok(await run(() => g.ferry && g.x === -445 && explored(-445, 411)));
    await p.reload();
    await p.waitForFunction(() => g?.ferry);
    assert.deepEqual(
      await run(() => [woods.length, woods.at(-1), neighbors.length]),
      first,
    );
    assert.ok(await run(() => explored(-445, 411) && !explored(2000, 0)));
    await run(() => {
      atlas();
    });
    await p.screenshot({ path: "world-atlas.png" });
    await p.click("#modal button:last-child");
    await run(() => {
      rate = 0;
      const p = neighbors[0];
      g.r[0] = 110;
      exploreTo(p.x, p.y);
      tickWalk(999);
      click(p.x, p.y);
    });
    assert.match(await p.innerText("#barter"), /50 木材 换 62 粮食/);
    await p.click('[data-lot="100"]');
    await p.click("#barter");
    assert.deepEqual(await run(() => g.r.slice(0, 2)), [10, 125]);
    assert.ok(
      await run(() => {
        const [x, y] = ruins[0];
        exploreTo(x, y);
        tickWalk(999);
        exploreTo(x, y);
        tickWalk(999);
        return g.r[2] === 45;
      }),
    );
    await p.reload();
    await p.waitForFunction(() => g?.relics?.[0]);
    assert.ok(await run(() => g.trades[neighbors[0].name] > g.time));
    await p.click("#nation");
    await p.click("#exitRun");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.selectOption("#biome", "4");
    await p.screenshot({ path: "world-mobile.png" });
    for (let id = 3; id < 13; id++) {
      const result = await p.evaluate((id) => {
        const opt = {
          seed: 421,
          size: (id - 3) % 5,
          rich: id % 3,
          others: 7,
          fog: false,
          nomad: true,
        };
        newGame(1, id, opt);
        rate = 0;
        if (!foundable(575, 352)) throw Error("cannot settle " + id);
        const site = terrain.find(([x, y]) => x < 200 && foundable(x, y));
        if (site) settle(site[0], site[1]);
        else settle(575, 352);
        for (const s of sites) landRoute(575, 412, s.x, s.y, true);
        for (const m of missions)
          if (m[4]) landRoute(575, 412, m[4], m[5], true);
        for (const { x, y } of neighbors) landRoute(575, 412, x, y, true);
        for (const i of [0, 1, 2, 3]) {
          startGather(i);
          tickGather(999);
        }
        return [id, neighbors.length, woods.length, g.r, land.width];
      }, id);
      console.log(result);
      assert.equal(result[1], 7);
    }
  } finally {
    await b.close();
  }
})();
