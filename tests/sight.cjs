const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    assert.ok(!(await p.isChecked("#classicFog")));
    await p.check("#classicFog");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      const r = g.rival;
      if (!sightMask || explored(r.x, r.y) || !inSight(575, 352))
        throw Error("start");
      r.troops = 2;
      r.gold = 77;
      borderReport();
      if ($("borderReport").innerText.includes("黄金 77"))
        throw Error("hidden stats");
      $("borderLocate").click();
      if (Math.hypot(cx - r.x, cy - r.y) < 150) throw Error("unseen location");
      chooseIdle();
      commandChoice("move", r.x, r.y);
      if (!g.party?.[0]?.path.length)
        throw Error("scout " + $("toast").textContent);
      for (let i = 0; i < 600 && g.party[0].path.length; i++) {
        tickParty(0.1);
        survey();
      }
      if (
        !explored(r.x, r.y) ||
        !inSight(r.x, r.y) ||
        !knownTargets(r).some((t) => t.guard) ||
        r.report?.gold !== 77
      )
        throw Error("arrive");
      focusMap(r.x, r.y);
      toast("");
    });
    await p.waitForTimeout(200);
    await p.screenshot({ path: "sight-live.png" });
    await run(() => {
      const r = g.rival;
      commandChoice("move", 575, 420);
      for (let i = 0; i < 600 && g.party[0].path.length; i++) {
        tickParty(0.1);
        survey();
      }
      if (inSight(r.x, r.y) || !explored(r.x, r.y)) throw Error("memory");
      r.gold = 999;
      r.troops = 4;
      r.rank = 2;
      g.time += 42;
      survey();
      const t = enemyTargetAt(r.x, r.y - 30);
      if (
        !t?.remembered ||
        knownBase(r).rank !== 0 ||
        knownTargets(r).some((t) => t.guard)
      )
        throw Error("target leak");
      focusMap(r.x, r.y);
      toast("");
      save();
    });
    await p.waitForTimeout(180);
    await p.screenshot({ path: "sight-memory.png" });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.standard?.fog);
    await run(() => {
      rate = 0;
      const r = g.rival;
      if (!explored(r.x, r.y) || inSight(r.x, r.y) || r.report.gold !== 77)
        throw Error("reload");
      borderReport();
      const text = $("borderReport").innerText;
      if (
        !text.includes("上次侦察") ||
        text.includes("黄金 999") ||
        !text.includes("黄金 77") ||
        $("borderReport").querySelector("[data-enemy^=guard]")
      )
        throw Error("report " + text);
      $("modal").close();
      r.raid = {
        route: makeRoute([
          [r.x, r.y],
          [575, 420],
        ]),
        elapsed: 0,
        duration: 100,
        size: 1,
      };
      borderReport();
      if (!$("borderLocate").innerText.includes("防守目标"))
        throw Error("patrol leak");
      $("borderLocate").click();
      if (Math.abs(cx - 575) > 10) throw Error("tracking " + cx);
      delete r.raid;
      const b = [24, r.x + 120, r.y, 0, {}];
      g.b.push(b);
      survey();
      if (!inSight(r.x, r.y) || r.report.gold !== 999) throw Error("new intel");
      b[4].disabledAt = g.time;
      survey();
      if (inSight(r.x, r.y)) throw Error("ruins");
      startStandard(0, 0, null);
      if (sightMask || chart || !inSight(g.rival.x, g.rival.y))
        throw Error("mode reset");
    });
    console.log(
      "PASS classic fog, movement, live guards, remembered sites, stored intel, hidden raid, outpost, map reset",
    );
  } finally {
    await browser.close();
  }
})();
