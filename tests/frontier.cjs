const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const ready = async () => {
      await p.waitForFunction(() => typeof g !== "undefined" && g);
      await p.evaluate(() => (rate = 0));
    };
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    await p.evaluate(() => {
      g.opening = false;
      g.q = 2;
      g.r = [1000, 1000, 1000, 4];
      g.resources[0].ready = g.resources[0].ready.slice(0, 884);
      g.resources[0].ready[4] = null;
      save();
      load(g.n);
    });
    assert.deepEqual(
      await p.evaluate(() => [isReady(0, 4), grove.length > 884, land.width]),
      [false, true, 5650],
    );
    for (const side of ["east", "west"]) {
      await p.getByText("更多", { exact: true }).click();
      await p.locator("#plans button").filter({ hasText: "城镇中心" }).click();
      if (side === "east") {
        await p.click("#eastLot");
        console.log("east bank", await p.evaluate(() => suggestion));
      }
      await p.click("#" + side + "Edge");
      const lot = await p.evaluate(() => suggestion);
      console.log(side, lot);
      assert.ok(side === "east" ? lot.x > 2000 : lot.x < -300);
      await p.mouse.click(640, 400);
      assert.equal(await p.evaluate(() => g.build?.k), 21);
      await p.evaluate(() => {
        tickBuild(g.build.travel + 8);
        save();
      });
      await p.reload();
      await ready();
      await p.evaluate(() => tickBuild(100));
      assert.deepEqual(
        await p.evaluate(() => [count(0), cap(), g.q]),
        side === "east" ? [2, 16, 2] : [3, 24, 2],
      );
      await p.click("#overview");
      await p.locator("#atlasLinksTowns button").last().click();
      assert.equal(await p.evaluate(() => cx), lot.x);
      if (side === "east") {
        await p.waitForTimeout(350);
        await p.screenshot({ path: "frontier.png" });
        await p.mouse.click(640, 344);
        assert.equal(await p.locator("#modal").isVisible(), true);
        await p.keyboard.press("Escape");
      }
      assert.deepEqual(
        await p.evaluate(({ x, y }) => {
          select(2);
          findLot(x > 925 ? 3 : 2);
          click(suggestion.x, suggestion.y);
          const nearby = g.build.travel < 8;
          tickBuild(100);
          const tree = nearestTree(available(0), x, y);
          startGather(0, tree);
          tickGather(400);
          return [nearby, g.x === x, g.y === y + 60];
        }, lot),
        [true, true, true],
      );
    }
    await p.click("#overview");
    await p.screenshot({ path: "atlas.png" });
    await p.click("#atlas", { position: { x: 130, y: 120 } });
    assert.ok(await p.evaluate(() => cx < -300));
    console.log(
      "PASS both frontiers, reload, towns, local building, timber, atlas",
    );
  } finally {
    await browser.close();
  }
})();
