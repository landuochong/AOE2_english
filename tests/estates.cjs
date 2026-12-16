const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1090, height: 870 } });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const base = "file://" + process.cwd() + "/";
    await p.goto(base + "fieldguide.html");
    await p.waitForFunction(
      () =>
        Object.keys(actors).length === 11 &&
        pictures.size === 16 &&
        [...pictures.values()].every((im) => im.naturalWidth),
    );
    await p.waitForTimeout(250);
    await p.screenshot({ path: "fieldguide.png", fullPage: true });
    for (let k = 0; k <= 20; k++) {
      if (k === 16) continue;
      await p.selectOption("select", String(k));
      await p.waitForFunction(
        (k) =>
          [0, 1, 2].every((n) =>
            k === 0
              ? pictures.get(centerPath(n, 0))?.naturalWidth > 1000
              : pictures.get(estatePath(n, k))?.naturalWidth ===
                (k === 15 ? 1024 : 512),
          ),
        k,
      );
    }
    await p.goto(base + "index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.evaluate(() => {
      rate = 0;
      load(0);
      g.opening = false;
      g.q = 2;
      g.r = [5000, 5000, 5000, 5];
      ui();
    });
    await p.getByText("更多", { exact: true }).click();
    assert.equal(await p.locator("#plans div button").count(), 20);
    await p.waitForFunction(() =>
      [...document.querySelectorAll("#plans img")].every(
        (im) => im.naturalWidth,
      ),
    );
    await p.screenshot({ path: "/private/tmp/catalogue.png" });
    await p.locator("#plans button").filter({ hasText: "风车" }).click();
    assert.equal(await p.evaluate(() => mode), 6);
    await p.evaluate(() => {
      mode = 0;
      for (let k = 1; k <= 20; k++) {
        if (k === 16) continue;
        select(k);
        let xy = k === 20 ? [sites[3].x + 29, sites[3].y + 17] : null;
        for (let y = 940; !xy && y > -210; y -= 12)
          for (let x = -288; x < 755; x += 12)
            if (valid(x, y)) {
              xy = [x, y];
              break;
            }
        if (!xy) throw Error("No lot " + k);
        const before = g.r.slice();
        click(...xy);
        if (g.build?.k !== k) throw Error("Start " + k);
        tickBuild(g.build.travel + duration[k] * 0.55);
        drawBuild();
        cancelBuild();
        if (before.some((v, i) => v !== g.r[i])) throw Error("refund " + k);
        select(k);
        click(...xy);
        if (price[k].some((v, i) => g.r[i] !== before[i] - v))
          throw Error("cost " + k);
        tickBuild(g.build.travel + duration[k] + 1);
        if (count(k) !== 1) throw Error("finish " + k);
      }
    });
    assert.equal(await p.evaluate(() => income()[0]), 1); // only the academy until first delivery
    await p.evaluate(() => {
      tickWorkers(30);
      if (g.workers.length) throw Error("building spawned a worker");
    });
    assert.deepEqual(
      await p.evaluate(() => [
        income(),
        cap(),
        sites.map((s) => s.amount),
        g.b.length,
      ]),
      [[1, 1, 1], 20, [35, 20, 28, 20], 20],
    );
    await p.evaluate(() => {
      const [, a, b] = g.b.find(([id]) => id === 10);
      click(a, b - 25);
      if (!$("modal").open) throw Error("market inaccessible");
      const [wood, food] = g.r;
      trade(0, 1);
      if (g.r[0] !== wood - 50 || g.r[1] !== food + 37) throw Error("trade");
      $("modal").close();
      home();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.b.length === 20,
    );
    await p.evaluate(() => {
      rate = 0;
      home();
    });
    await p.waitForTimeout(500);
    await p.screenshot({ path: "/private/tmp/estates.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.getByText("更多", { exact: true }).click();
    await p.getByText("医院", { exact: true }).click();
    assert.equal(await p.evaluate(() => mode), 18);
    await p.evaluate(() => {
      mode = 0;
      select(16);
      if (mode) throw Error("retired plan");
      g.b.push([16, 120, 120, 2]);
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.b.some((b) => b[0] === 16));
    assert.deepEqual(
      await p.evaluate(() => {
        const old = g.b.find((b) => b[0] === 16);
        return [
          buildingTitle(old),
          tier(old),
          housing(old),
          estatePath(g.n, 16) !== estatePath(g.n, 1),
        ];
      }),
      ["安置所", 3, 6, true],
    );
    console.log(
      "PASS 60 building images, 19 placements, costs, refunds, income, reload and mobile menu",
    );
  } finally {
    await browser.close();
  }
})();
