const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    p.on("pageerror", (err) => {
      throw err;
    });
    await p.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        frame((now) => {
          if (typeof rate !== "undefined") rate = 0;
          cb(now);
        });
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    p.setDefaultTimeout(6000);
    await p.evaluate(() => {
      g.opening = false;
      g.q = 20;
      g.r = [5000, 5000, 5000, 1];
      g.resources[0].ready.fill(null);
      select(1);
      const width = plotSizes[1][0] * 2,
        depth = plotSizes[1][1] * 2;
      const layout = [
        [0, 0],
        [width, 0],
        [0, depth],
        [width, depth],
      ];
      let lots;
      for (let y = 335; y < 760 && !lots; y += 15)
        for (let x = 1200; x < 1800; x += 15) {
          const row = layout.map(([u, v]) => plotPoint(x, y, u, v));
          if (row.every(([a, b]) => valid(a, b))) {
            lots = row;
            break;
          }
        }
      if (!lots) throw Error("missing patch");
      for (const [i, [x, y]] of lots.entries()) {
        if (!mode) select(1);
        if (!valid(x, y)) throw Error("edge blocked " + i);
        if (
          i &&
          valid(
            ...plotPoint(...lots[0], layout[i][0] * 0.85, layout[i][1] * 0.85),
          )
        )
          throw Error("overlap");
        click(x + (i ? 3 : 0), y - (i ? 2 : 0));
        if (!g.build || Math.hypot(g.build.x - x, g.build.y - y) > 0.01)
          throw Error("snap " + i);
        tickBuild(100);
      }
      g.returning = null;
      mode = branch;
      if (valid(g.b[0][1] + 220, g.b[0][2])) throw Error("town buffer");
      mode = 0;
      for (const b of g.b.slice(1))
        if (buildingAt(b[1], b[2] - 30) !== b) throw Error("selection");
      const wolf = wildPose("eastWolf", 0);
      if (g.b.some((b) => Math.hypot(wolf.x - b[1], wolf.y - b[2]) < 50))
        throw Error("wildlife on roof");
      g.x = lots[0][0] - 95;
      g.y = lots[0][1] + 45;
      cx = lots[0][0] + 21;
      cy = lots[0][1];
      z = 1.6;
      zoom(1);
      toast("");
      ui();
      save();
    });
    await p.reload();
    await ready();
    assert.equal(await p.evaluate(() => count(1)), 4);
    await p.waitForTimeout(300);
    await p.screenshot({
      path: "adjacent-houses.png",
      clip: { x: 305, y: 176, width: 490, height: 355 },
    });
    console.log(
      "PASS edge snap on both axes, overlap rejection, center buffer, selection and reload",
    );
  } finally {
    await browser.close();
  }
})();
