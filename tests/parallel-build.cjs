const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    const run = (fn) => page.evaluate(fn);
    const ready = () =>
      page.waitForFunction(() => typeof g !== "undefined" && g);
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#newGame");
    await ready();
    await run(() => {
      rate = 0;
      g.opening = false;
      g.r = [2000, 2000, 2000, 5];
      beginBuild(1, 440, 430);
      startGather(1);
      if (g.job || !heroBuilding()) throw Error("ranger should be building");
      cancelBuild();
      g.q = 12;
      g.laps = 1;
      ui();
      const mine = sites[1];
      click(mine.x, mine.y);
      if (g.job?.i !== 1) throw Error("map gathering");
      tickSteward();
      g.time += 6;
      tickSteward();
      if (!g.build?.automatic || !g.job)
        throw Error("automatic start during gathering");
      tickGather((g.job.outTime ?? mine.out[0]) + 1);
      tickBuild(g.build.travel + 2);
      save();
      home();
    });
    await page.reload();
    await ready();
    await run(() => {
      rate = 0;
      home();
    });
    assert.ok(await page.isVisible("#worksite #buildProgress"));
    assert.ok(await page.isVisible("#quest #progress"));
    await page.screenshot({ path: "parallel-build.png" });
    await run(() => {
      tickGather(3.2);
      cancelGather();
      if (!g.cargo || !g.build || buildingOrder(g.b[0]) !== "入库")
        throw Error("carry");
      contextOrder(g.b[0][1], g.b[0][2] - 20);
      if (g.job?.workTime !== 0) throw Error("deposit order");
      const before = g.r[2],
        amount = g.job.amount;
      tickGather(200);
      if (g.r[2] !== before + amount || !g.build) throw Error("deposit");
    });
    await page.locator("#tools button").first().click();
    await page.locator("#tools button").first().click();
    await run(() => {
      if (g.job?.i !== 0) throw Error("toolbar");
      tickGather(1);
      const job = g.job;
      tickBuild(200);
      if (g.job !== job || g.q !== 13 || g.build)
        throw Error("completion interrupted gathering");
      cancelGather();
      g.q = 17;
      ui();
      beginBuild(1, 440, 430);
      click(...M().slice(4));
      if (!move || !g.build) throw Error("story movement");
      cancelBuild();
      if (!move || g.build) throw Error("cancel interrupted movement");
      move = null;
      g.q = 20;
      g.b.push([7, 345, 411, 0, { guards: 2 }], [15, 672, 540, 1, {}]);
      beginBuild(1, 440, 430);
      joinParty(g.b.at(-2), "guard");
      partyChanged();
      contextOrder(672, 480);
      if (!g.garrison?.length || !g.build) throw Error("garrison");
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS concurrent construction, gathering, reload, delivery, quest movement and garrison",
    );
  } finally {
    await browser.close();
  }
})();
