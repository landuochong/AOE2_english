const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({ channel: "chrome", headless: true }),
    p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    const state = () => p.evaluate(() => g);
    let n = (await state()).n;
    assert.deepEqual((await state()).r, [0, 0, 0, 1]);
    await p.waitForTimeout(350);
    await p.screenshot({ path: "valley.png" });
    await p.mouse.click(615, 325);
    assert.match(await p.locator("#modal").innerText(), /城镇中心/);
    await p.keyboard.press("Escape");
    await p.mouse.click(325, 296);
    await p.waitForFunction(() => g.job?.t > 0);
    await p.click("#play");
    let j = (await state()).job;
    await p.waitForTimeout(150);
    assert.equal((await state()).job.t, j.t);
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    assert.equal((await state()).n, n);
    assert.equal((await state()).job.i, 0);
    await p.evaluate(() => (rate = 40));
    await p.waitForFunction(() => !g.job);
    assert.deepEqual((await state()).r, [30, 0, 0, 1]);
    for (let i of [3, 1]) {
      await p.locator("#tools button").nth(i).click();
      await p.waitForFunction(() => !g.job);
    }
    assert.deepEqual((await state()).r, [30, 16, 15, 1]);
    await p.evaluate(() => (rate = 1));
    async function build() {
      await p.click("#quest button");
      await p.mouse.click(632, 545);
      assert.equal((await state()).b.length, 1);
      assert.ok((await state()).build);
    }
    await build();
    await p.click("#quest .gold");
    assert.deepEqual((await state()).r, [30, 16, 15, 1]);
    await build();
    await p.evaluate(() => (rate = 8));
    await p.waitForFunction(() => g.build.t > g.build.travel + 7);
    await p.click("#play");
    let t = (await state()).build.t;
    await p.waitForTimeout(200);
    assert.equal((await state()).build.t, t);
    assert.equal(await p.locator("#toast").innerText(), "");
    await p.screenshot({ path: "building.png" });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    assert.ok((await state()).build.t >= t);
    assert.deepEqual((await state()).r, [0, 6, 10, 1]);
    await p.evaluate(() => (rate = 35));
    await p.waitForFunction(() => g.q === 1);
    assert.equal((await state()).b.length, 2);
    await p.click("#tools button:first-child");
    await p.locator("#tools button").nth(2).click();
    await p.waitForFunction(() => !g.job);
    assert.deepEqual((await state()).r, [20, 45, 10, 1]);
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    assert.equal((await state()).q, 1);
    await p.evaluate(() => (rate = 38));
    for (let i = 1; i < 10; i++) {
      // Let the default scheduler put rescued villagers to work.
      await p.waitForFunction(
        () => !M()[0] || price[M()[0]].every((cost, j) => cost <= g.r[j]),
        null,
        { timeout: 6000 },
      );
      await p.click("#quest button");
      let xy = await p.evaluate(() => {
        let x = M()[4],
          y = M()[5];
        if (mode) {
          outer: for (let j = 510; j > 150; j -= 30)
            for (let i = 320; i < 770; i += 30)
              if (valid(i, j)) {
                x = i;
                y = j;
                break outer;
              }
        }
        return [640 + (x - cx) * S, 400 + (y - cy) * S];
      });
      console.log(i, xy);
      await p.mouse.click(...xy);
      await p.waitForFunction((i) => g.q !== i, i, { timeout: 7000 });
      if (i === 7) {
        await p.evaluate(() => home());
        await p.waitForTimeout(2750);
        await p.screenshot({ path: "settlement.png" });
      }
    }
    assert.equal((await state()).laps, 1);
    assert.ok(
      await p.evaluate(
        () => g.q === 10 && g.x === missions[9][4] && g.y === missions[9][5],
      ),
    );
    await p.evaluate(() => home());
    await p.evaluate(() => {
      g.r[0] = 120;
      g.r[1] = 100;
      g.r[2] = 50;
      rate = 1;
    });
    await p.mouse.click(615, 325);
    await p.click("#upgrade");
    assert.equal((await state()).rank, 1);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#nation");
    await p.click("#exitRun");
    await p
      .locator("#nations button")
      .nth((n + 1) % 3)
      .click();
    await p.click("#newGame");
    await p.locator("#tools button").nth(3).click();
    await p.waitForFunction(() => g.job?.i === 3);
    console.log("PASS", await state());
  } finally {
    await b.close();
  }
})();
