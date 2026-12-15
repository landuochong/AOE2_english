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
    assert.deepEqual(await p.evaluate(() => upgrades), [
      [3, 2400, 2000, 1000],
      [5, 6000, 4400, 3000],
      [8, 9600, 7200, 4800],
      [12, 14400, 10800, 7200],
      [16, 20000, 16000, 11000],
    ]);
    await p.evaluate(() => {
      load(0);
      g.opening = false;
      g.q = 20;
      g.r = [2399, 2000, 1000, 4];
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
      [1, 13, 1],
      [77600, 78000, 79000, 4],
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
        [1, 25, 1],
        [-400, 0, 0],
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
        $("raise").click();
        $("raise").click();
        if (
          tier(target) !== 3 ||
          tier(other) !== 1 ||
          $("raise") ||
          effect(target) === effect(other)
        )
          throw Error("tier " + k);
        $("modal").close();
        if (k === 10) {
          trade(0, 1, 1);
          if (g.r[1] !== 20000 - 20 * price[k][1] + 17) throw Error("trade");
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
      "PASS x20 upgrade fees, affordability, separate farm income, save, all 20 upgrade panels and ledger",
    );
  } finally {
    await b.close();
  }
})();
