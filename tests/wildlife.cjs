const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1180, height: 850 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    p.setDefaultTimeout(15000);
    const ready = async () => {
      await p.waitForFunction(() => typeof g !== "undefined" && g);
      await p.evaluate(() => (rate = 0));
    };
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    await p.click("#huntList");
    await p.waitForTimeout(350);
    const modal = p.locator("#modal");
    await modal.screenshot({ path: "hunting.png" });
    assert.equal(await modal.locator("[data-hunt]").count(), 8);
    await p.click('[data-hunt="eastBear"]');
    assert.match(await p.locator("#tools .active").innerText(), /80/);
    assert.deepEqual(
      await p.evaluate(() => {
        const j = g.job;
        tickGather(j.outTime + 6);
        return [
          j.working,
          j.wild,
          j.amount,
          j.route.legs.some((l) => l.a === 920),
          g.r[1],
          j.workTime,
        ];
      }),
      [true, "eastBear", 80, true, 0, 26],
    );
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        const j = g.job;
        tickGather(j.workTime + j.outTime - j.t + 0.3);
        return [j.harvested, g.r[1], wildIds().length, available(2).length];
      }),
      [true, 0, 7, 3],
    );
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        tickGather(300);
        dispatchHunt("eastBear");
        return [g.job, g.r[1], available(2).length];
      }),
      [null, 80, 3],
    );
    let food = 80;
    for (const [id, value] of Object.entries({
      northHare: 8,
      westHare: 8,
      southBoar: 50,
      eastWolf: 15,
      eastBird: 5,
      westBird: 5,
      southBird: 5,
    })) {
      const xy = await p.evaluate((id) => {
        const a = wildPose(id, g.time);
        cx = a.x;
        cy = a.y;
        z = 1;
        zoom(1.4);
        return [
          innerWidth / 2 + (a.x - cx) * S,
          innerHeight / 2 + (a.y - 0.25 * a.size - cy) * S,
        ];
      }, id);
      await p.mouse.click(...xy);
      assert.equal(await p.evaluate(() => g.job?.wild), id);
      food += value;
      assert.equal(
        await p.evaluate(() => {
          tickGather(300);
          return g.r[1];
        }),
        food,
      );
    }
    await p.evaluate(() => {
      g.time += 10000;
      save();
    });
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => [wildIds().length, available(2).length, g.r[1]]),
      [0, 3, food],
    );
    await p.evaluate(() => {
      g.b.push([19, 620, 543]);
      g.r[1] = 100;
      g.opening = false;
      g.q = 2;
      ui();
      home();
    });
    await p.mouse.click(590 + (20 * 850) / 820, 425 + (142 * 850) / 820);
    for (const kind of ["hen", "cow", "pig", "sheep"])
      await p.click('[data-feed="' + kind + '"]');
    assert.equal(await p.evaluate(() => g.r[1]), 70);
    await p.waitForTimeout(300);
    await modal.screenshot({ path: "pasture.png" });
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        const state = () =>
          Object.values(g.pastures["620,543"]).map((g) => g.number);
        g.time += 36;
        tickPastures();
        const one = state();
        g.time += 90;
        tickPastures();
        tickPastures();
        return [one, state()];
      }),
      [
        [2, 2, 2, 3],
        [3, 3, 3, 3],
      ],
    );
    await p.evaluate(() => openPasture(620, 543));
    await p.click('[data-sell="cow"]');
    assert.equal(await p.evaluate(() => g.r[1]), 104);
    assert.ok(await p.locator('[data-sell="cow"]').isDisabled());
    await p.keyboard.press("Escape");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => openPasture(620, 543));
    assert.ok(
      await p.evaluate(() => $("modal").scrollWidth <= $("modal").clientWidth),
    );
    console.log(
      "PASS all 8 additional wild animals, yields, saved trips, no deer lost, pasture feed, birth, sale and mobile width",
    );
  } finally {
    await browser.close();
  }
})();
