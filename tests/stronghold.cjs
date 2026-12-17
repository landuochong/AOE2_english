const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      const r = g.rival;
      r.age = 601;
      r.troops = 1;
      r.quiet = 0;
      tickRival(0.1);
      tickRival(90);
      tickRival(r.raid.duration);
      tickRival(1.4);
      if (capitalLife() !== 2400) throw Error("early hit");
      tickRival(0.2);
      if (capitalLife() !== 2385 || !showHitBar(g.standard.homeHit))
        throw Error("no damage");
      tickRival(12);
      if (capitalLife() !== 2265) throw Error("cadence " + capitalLife());
    });
    await p.waitForFunction(
      () => picture("art/patrol/foot.png").naturalWidth > 0,
    );
    await p.screenshot({ path: "capital-raid.png" });
    await run(() => {
      tickRival(5);
      if (g.rival.raid || capitalLife() !== 2220 || g.standard.defeat)
        throw Error("first raid " + capitalLife());
      g.time += 4;
      if (showHitBar(g.standard.homeHit)) throw Error("stuck bar");
      save();
    });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.standard);
    await run(() => {
      rate = 0;
      if (capitalLife() !== 2220) throw Error("save");
      council();
    });
    await p.screenshot({ path: "capital-repair.png" });
    await p.click("#repairHome");
    await run(() => {
      const b = repairSite();
      if (!b || idleHands() !== 3 || g.r[0] !== 231 || g.r[2] !== 77)
        throw Error("repair purchase");
      tickBuild(b.travel + 3.1);
      if (capitalLife() !== 2266) throw Error("partial " + capitalLife());
      save();
    });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.build?.repair);
    await run(() => {
      rate = 0;
      cancelBuild();
      if (
        g.r[0] !== 237 ||
        g.r[2] !== 79 ||
        idleHands() !== 4 ||
        capitalLife() < 2266
      )
        throw Error("refund");
      const wood = g.r[0];
      g.r[0] = 0;
      startRepair([]);
      if (repairSite()) throw Error("free repair");
      g.r[0] = wood;
    });
    await p.click("#idleSelect");
    const dot = await run(() => [
      innerWidth / 2 + (g.b[0][1] - cx) * S,
      innerHeight / 2 + (g.b[0][2] - cy - 12) * S,
    ]);
    await p.mouse.click(...dot, { button: "right" });
    await run(() => {
      if (!repairSite()) throw Error("right click");
      chooseIdle();
      contextOrder(g.b[0][1], g.b[0][2] - 12);
      if (builders().length !== 2) throw Error("assistance");
      tickBuild(100);
      if (g.b.length !== 1 || capitalLife() !== 2400 || idleHands() !== 4)
        throw Error("restored");
      const r = g.rival;
      r.quiet = 0;
      tickRival(0.1);
      r.raid.ready = true;
      tickRival(90);
      tickRival(r.raid.duration);
      tickRival(19);
      if (r.raid || capitalLife() < 2385) throw Error("civilian watch");
      g.standard.homeDamage = 2385;
      r.quiet = 0;
      r.troops = 1;
      tickRival(0.1);
      tickRival(90);
      tickRival(r.raid.duration);
      tickRival(1.6);
      if (!g.standard.defeat || capitalLife() || r.raid)
        throw Error("no defeat");
    });
    await p.waitForSelector("#defeat");
    await p.keyboard.press("Escape");
    assert.ok(await p.isVisible("#defeat"));
    await p.reload();
    await p.waitForSelector("#defeat");
    await p.click("#returnLobby");
    await p.waitForSelector("#standardGame");
    assert.ok((await p.innerText("#slots")).includes("战败"));
    await p.click("#standardGame");
    assert.ok(await run(() => capitalLife() === 2400 && !g.standard.defeat));
    await run(() => {
      rate = 0;
      g.standard.deadline = g.time + 1;
      g.time += 2;
      tickStudies();
      g.rival.quiet = 0;
      g.rival.age = 700;
      tickRival(800);
      if (!g.standard.won || g.rival.raid) throw Error("post-win raid");
    });
    console.log(
      "PASS raid cadence, persistence, repairs, resource limits, help, civilian watch, defeat and new game, wonder",
    );
  } finally {
    await browser.close();
  }
})();
