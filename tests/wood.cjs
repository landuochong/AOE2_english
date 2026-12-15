const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 800, height: 565 } });
    const url = "file://" + process.cwd() + "/";
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto(url + "art/people.html");
    await p.waitForTimeout(400);
    await p.screenshot({ path: "people.png", fullPage: true });
    await p.goto(url + "index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.evaluate(() => {
      rate = 0;
      startGather(0);
      tickGather(30);
      g.opening = false;
      g.q = 2;
      g.b.push([3, 680, 530], [3, 360, 365]);
      startGather(0);
      tickGather(g.job.outTime + 4.3);
      save();
    });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    const result = await p.evaluate(() => {
      rate = 0;
      const j = g.job,
        start = g.r[0];
      tickGather(j.total - j.t - 0.01);
      const before = g.r[0];
      tickGather(0.02);
      const after = g.r[0],
        stop = [g.x, g.y];
      startGather(0);
      const origin = [g.job.x, g.job.y];
      tickGather(50);
      return {
        before,
        start,
        after,
        stop,
        origin,
        second: g.r[0],
        label: $("toast").textContent,
      };
    });
    console.log(result);
    assert.equal(result.start, result.before);
    assert.equal(result.after, result.start + 30);
    assert.equal(result.second, result.after + 30);
    assert.deepEqual(result.stop, [360, 389]);
    assert.deepEqual(result.origin, result.stop);
    assert.match(result.label, /伐木场/);
  } finally {
    await browser.close();
  }
})();
