const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage();
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await p.waitForFunction(() => healthMarks.length > 0);
    const counts = await p.evaluate(() => {
      rate = 0;
      g.rival.troops = 2;
      g.time = 0;
      const r = g.rival,
        route = makePatrol(g.b[0][1], g.b[0][2], 0, true);
      const saved = rect;
      let count;
      rect = (x, y, w, h, f) => {
        if (["#142422", "#221914", "#2e1b17"].includes(f)) count++;
      };
      function bars() {
        count = 0;
        paintLife();
        drawTargetLabels(r);
        drawPatrol(route);
        return count;
      }
      try {
        const result = [bars()];
        changeLife(healthMarks[0].p.id, -3);
        damageTarget(r, enemyGuards(r)[0], 2);
        damageTarget(r, enemySites(r)[0], 3);
        damageRider(route, 0);
        result.push(bars());
        g.time = 2.9;
        changeLife(healthMarks[0].p.id, -3);
        result.push(bars());
        g.time = 3;
        result.push(bars());
        g.time = 6;
        result.push(bars());
        return result;
      } finally {
        rect = saved;
      }
    });
    assert.deepEqual(counts, [0, 4, 4, 1, 0]);
    console.log("PASS hidden, hit, refresh and independent expiry", counts);
  } finally {
    await b.close();
  }
})();
