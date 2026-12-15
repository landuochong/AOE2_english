const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 800 },
      hasTouch: true,
    });
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    const state = () => p.evaluate(() => [cx, cy, z, S]);
    const fits = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            Math.abs(cx - 925) < 0.01 &&
            Math.abs(cy - 410) < 0.01 &&
            land.width * S <= innerWidth + 0.01 &&
            land.height * S <= innerHeight + 0.01,
        ),
      );
    await p.click("#zoomIn");
    assert.equal((await state())[2], 1.1);
    await p.click("#zoomOut");
    const start = await state();
    await p.click("#fitMap");
    await fits();
    assert.ok(await p.isDisabled("#zoomOut"));
    await p.screenshot({ path: "zoom-wide.png" });
    await p.click("#fitMap");
    assert.deepEqual(await state(), start);
    const loc = () => p.evaluate(() => [cx + 124 / S, cy + 55 / S]);
    await p.mouse.move(764, 455);
    const before = await loc();
    await p.mouse.wheel(0, -600);
    await p.waitForFunction(() => z > 1);
    const after = await loc();
    assert.ok(after.every((v, i) => Math.abs(v - before[i]) < 0.001));
    assert.ok((await state())[2] <= 1.1);
    for (let i = 0; i < 6; i++)
      if (await p.isEnabled("#zoomIn")) await p.click("#zoomIn");
    assert.equal((await state())[2], 1.6);
    for (let i = 0; i < 26; i++)
      if (await p.isEnabled("#zoomOut")) await p.click("#zoomOut");
    await fits();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForFunction(() => innerWidth === 390 && S < 0.1);
    await fits();
    await p.waitForFunction(() =>
      ["zoom", "quest"].every(
        (id) =>
          $(id).getBoundingClientRect().bottom <
          $("tools").getBoundingClientRect().top,
      ),
    );
    await p.screenshot({ path: "/private/tmp/zoom-mobile.png" });
    await p.locator("#zoom button").last().click();
    const cdp = await p.context().newCDPSession(p);
    const send = (type, points) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((x, id) => ({ x, y: 380, id })),
      });
    await send("touchStart", [65, 325]);
    await send("touchMove", [120, 270]);
    await send("touchEnd", []);
    assert.ok(
      await p.evaluate(() => z < 0.7 && !g.job && !$("modal").open && !drag),
    );
    await p.evaluate(() => {
      g.opening = false;
      g.r = [1000, 1000, 1000, 3];
      ui();
      select(1);
      findLot(3);
    });
    assert.ok((await state())[2] < 0.7);
    console.log(
      "PASS fit, button bounds, cursor anchor, mobile resize and pinch, lot zoom",
    );
  } finally {
    await b.close();
  }
})();
