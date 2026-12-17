const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1180, height: 840 } });
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const root = "file://" + process.cwd() + "/";
    await p.goto(root + "art/people.html");
    await p.waitForSelector("article:nth-child(18)");
    await p.evaluate(() => {
      paused = true;
      turn = 0;
    });
    const end = await p.locator("article:nth-child(12)").boundingBox();
    await p.screenshot({
      path: "occupations.png",
      fullPage: true,
      clip: {
        x: 100,
        y: 0,
        width: 980,
        height: Math.ceil(end.y + end.height + 10),
      },
    });
    await p.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.Audio = function (src) {
        return (window.track = new NativeAudio(src));
      };
    });
    await p.goto(root + "index.html");
    await p.click("#standardGame");
    await p.waitForFunction(() => track.currentTime > 0.15);
    assert.ok(
      await p.evaluate(
        () => track.loop && track.duration > 100 && !track.paused,
      ),
    );
    await p.screenshot({ path: "music-hud.png" });
    await p.click("#music");
    assert.ok(await p.evaluate(() => track.paused));
    await p.reload();
    await p.waitForFunction(() => g?.standard);
    assert.ok(await p.evaluate(() => track.paused));
    await p.click("#music");
    await p.waitForFunction(() => !track.paused);
    await p.click("#nation");
    await p.locator("#musicVolume").fill("19");
    assert.equal(await p.evaluate(() => track.volume), 0.19);
    await p.click("#exitRun");
    assert.ok(await p.evaluate(() => track.paused));
    await p.click("#newGame");
    await p.waitForFunction(() => !track.paused);
    const seen = await p.evaluate(() => {
      rate = 0;
      const record = new Set(),
        draw = actorFrame;
      actorFrame = (ctx, name, ...args) => {
        record.add(name);
        draw(ctx, name, ...args);
      };
      for (let i = 0; i < 3; i++) {
        startGather(i);
        tickGather(sites[i].out[0] + 1);
        drawGather(g.time);
        tickGather(3.3);
        drawGather(g.time);
        tickGather(90);
      }
      return [...record];
    });
    for (const role of [
      "forester",
      "timber",
      "quarry",
      "stonehaul",
      "tracking",
      "meathaul",
    ])
      assert.ok(seen.includes(role), role + JSON.stringify(seen));
    console.log("PASS", seen);
  } finally {
    await b.close();
  }
})();
