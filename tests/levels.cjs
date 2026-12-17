const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    const ready = async () => {
      await p.waitForFunction(() => typeof g !== "undefined" && g);
      await p.evaluate(() => (rate = 0));
    };
    await ready();
    const open = async (i = 0) => {
      const pos = await p.evaluate((i) => {
        const [, x, y] = g.b.filter((a) => a[0] === 0)[i];
        cx = x;
        cy = y;
        z = 1.6;
        zoom(1);
        return [640 + (x - cx) * S, 400 + (y - 35 - cy) * S];
      }, i);
      await p.mouse.click(...pos);
      await p.waitForSelector("#council");
    };
    for (let n = 0; n < 3; n++) {
      await p.evaluate((n) => {
        load(n);
        g.opening = false;
        g.q = 19;
        g.laps = 1;
        g.r = [80000, 80000, 80000, 1];
        select(branch);
        findLot(3);
        click(suggestion.x, suggestion.y);
        tickBuild(200);
        save();
      }, n);
      await open(1);
      assert.ok(await p.isDisabled("#upgrade"));
      for (let i = 1; i < 16; i++) await p.click("#recruit");
      assert.ok(await p.isDisabled("#recruit"));
      assert.equal(await p.evaluate(() => g.r[1]), 79190);
      await p.click("#upgrade");
      await open(1);
      await p.click("#upgrade");
      assert.deepEqual(
        await p.evaluate(() => [g.q, g.rank, g.b[1][3], income()]),
        [19, 0, 2, [2, 2, 2]],
      );
      for (let i = 0; i < 5; i++) {
        await open();
        await p.evaluate(() =>
          Promise.all(
            [...document.querySelectorAll("#council img")].map((im) =>
              im.decode(),
            ),
          ),
        );
        if (n === 0 && i === 4) await p.screenshot({ path: "level-up.png" });
        const before = await p.evaluate(() => g.r);
        await p.click("#upgrade");
        const after = await p.evaluate(() => [g.r, g.rank, g.b[1][3], g.q]);
        assert.deepEqual(after.slice(1), [i + 1, 2, i === 0 ? 19 : 20]);
        const costs = await p.evaluate((i) => upgradeCost([0, 0, 0, i]), i);
        assert.deepEqual(
          after[0].slice(0, 3),
          costs.map((c, j) => before[j] - c + (i === 1 ? [20, 15, 0][j] : 0)),
        );
      }
      await p.reload();
      await ready();
      assert.deepEqual(
        await p.evaluate(() => [g.n, g.b[0][3], g.b[1][3], income()]),
        [n, 5, 2, [7, 7, 7]],
      );
      await open();
      assert.equal(await p.locator("#upgrade").count(), 0);
      await p.keyboard.press("Escape");
      await p.evaluate(() => {
        toast("");
        z = 2;
        zoom(1);
      });
      await p.waitForFunction(
        () => picture(centerPath(g.n, 5)).naturalWidth > 0,
      );
      await p.waitForTimeout(200);
      await p.screenshot({ path: "empire-" + n + ".png" });
      await p.evaluate(() => {
        select(branch);
        findLot(2);
        click(suggestion.x, suggestion.y);
        tickBuild(200);
      });
      assert.equal(await p.evaluate(() => g.b.at(-1)[3]), 0);
    }
    await p.evaluate(() => {
      g.rank = 2;
      g.b.forEach((t) => (t.length = 3));
      save();
      load(g.n);
    });
    assert.deepEqual(await p.evaluate(() => g.b.map((t) => t[3])), [2, 2, 2]);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => council(g.b[1]));
    assert.ok(
      await p.evaluate(() => $("modal").scrollWidth <= $("modal").clientWidth),
    );
    console.log(
      "PASS three nations, five upgrades, local ranks, bonuses, recruitment, missions, migration and mobile",
    );
  } finally {
    await b.close();
  }
})();
