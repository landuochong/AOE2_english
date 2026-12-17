const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(7500);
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
    assert.deepEqual(
      await p.evaluate(() =>
        townPopulation.map((pop, rank) => [
          pop,
          ...upgradeCost([0, 0, 0, rank]),
        ]),
      ),
      [
        [3, 120, 100, 50],
        [5, 240, 200, 100],
        [8, 480, 400, 200],
        [12, 960, 800, 400],
        [16, 1920, 1600, 800],
      ],
    );
    await p.evaluate(() => {
      load(0);
      g.opening = false;
      g.q = 20;
      g.r = [119, 100, 50, 4];
      g.b.push([2, 480, 490], [2, 610, 520]);
      ui();
      council();
    });
    assert.ok(await p.isDisabled("#upgrade"));
    await p.keyboard.press("Escape");
    await p.evaluate(() => {
      g.r = [80000, 80000, 80000, 4];
      council();
    });
    await p.click("#upgrade");
    assert.deepEqual(await p.evaluate(() => [g.b.map(tier), income(), g.r]), [
      [2, 1, 1],
      [1, 1, 1],
      [79880, 79900, 79950, 4],
    ]);
    const pos = await p.evaluate(() => [
      640 + (480 - cx) * S,
      400 + (465 - cy) * S,
    ]);
    await p.mouse.click(...pos);
    await p.click("#raise");
    await p.screenshot({ path: "farm-upgrade.png" });
    await p.click("#raise");
    assert.equal(await p.locator("#raise").count(), 0);
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => [g.b.map(tier), income(), g.ledger["建筑升级"]]),
      [
        [2, 3, 1],
        [1, 1, 1],
        [-60, 0, 0],
      ],
    );
    await p.click("#stock");
    assert.match(await p.locator("#ledger").innerText(), /城镇升级/);
    await p.screenshot({ path: "economy.png" });
    await p.keyboard.press("Escape");
    await p.evaluate(() => {
      for (let k = 1; k <= 20; k++) {
        const target = [k, 365, 350],
          other = [k, 180, 120];
        g.b = [g.b[0], target, other];
        g.r = [20000, 20000, 20000, 5];
        g.q = 20;
        click(365, 325);
        if ([10, 19].includes(k))
          $("modal").querySelector(":scope > button:nth-last-child(2)").click();
        if (!$("raise")) throw Error("no control " + k);
        const maxLevel = k === 5 ? 5 : 3;
        let expected = price[k].slice();
        for (let level = 1; level < maxLevel; level++) {
          const before = g.r.slice();
          const displayed = [
            ...$("improve").querySelectorAll(".costs:last-of-type > div"),
          ].slice(-3);
          if (
            displayed.length !== 3 ||
            displayed.some(
              (el, i) => !el.textContent.includes("需 " + expected[i] + "库存"),
            )
          )
            throw Error("display " + k + " level " + level);
          $("raise").click();
          if (
            expected.some((amount, i) => before[i] - g.r[i] !== amount) ||
            before[3] !== g.r[3]
          )
            throw Error("cost " + k + " level " + level);
          expected = expected.map((v) => v * 2);
        }
        if (
          tier(target) !== maxLevel ||
          tier(other) !== 1 ||
          $("raise") ||
          effect(target) === effect(other)
        )
          throw Error("tier " + k);
        $("modal").close();
        if (k === 10) {
          trade(0, 1, 1);
          if (g.r[1] !== 20000 - 3 * price[k][1] + 42) throw Error("trade");
          $("modal").close();
          g.r = [149, 0, 0, 5];
          trade(0, 1, 1, 20);
          if (g.r[0] !== 149) throw Error("old lot accepted");
          market(target);
          $("modal").querySelector('[data-lot="100"]').click();
          const exchange = () =>
            $("modal").querySelector('[data-exchange="0-1"]');
          exchange().click();
          if (g.r[0] !== 49 || g.r[1] !== 85 || !exchange().disabled)
            throw Error("100 lot");
          $("modal").querySelector('[data-lot="50"]').click();
          if (!exchange().disabled) throw Error("below minimum");
          trade(0, 1, 1, 50);
          if (g.r[0] !== 49) throw Error("overdraft");
          $("modal").close();
        }
      }
      stock();
    });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#stock");
    assert.ok(
      await p.evaluate(
        () =>
          $("modal").scrollWidth <= $("modal").clientWidth &&
          $("stock").getBoundingClientRect().left >= 0,
      ),
    );
    console.log(
      "PASS doubling upgrade costs, affordability, separate farm income, save, all 20 upgrade panels and ledger",
    );
  } finally {
    await b.close();
  }
})();
