const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({ channel: "chrome", headless: true }),
    p = await b.newPage({ viewport: { width: 800, height: 570 } });
  try {
    p.on("pageerror", (e) => {
      throw e;
    });
    const url = "file://" + process.cwd() + "/";
    await p.goto(url + "art/people.html");
    await p.waitForSelector("main article:nth-child(9)");
    await p.waitForTimeout(550);
    await p.screenshot({ path: "people.png", fullPage: true });
    await p.goto(url + "index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    for (const i of [0, 1, 2, 3]) {
      const key = await p.evaluate((i) => {
        rate = 0;
        startGather(i);
        tickGather(sites[i].out[0] + 1.5);
        cx = g.job.x;
        cy = g.job.y;
        zoom(2.3);
        return g.job.working;
      }, i);
      assert.ok(key);
      await p.waitForTimeout(180);
      await p.screenshot({
        path: "/tmp/farm" + i + ".png",
        clip: { x: 280, y: 160, width: 320, height: 190 },
      });
      await p.evaluate(() => tickGather(50));
    }
    assert.equal(await p.evaluate(() => g.r[1]), 40);
    console.log("PASS");
  } finally {
    await b.close();
  }
})();
