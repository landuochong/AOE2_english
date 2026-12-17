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
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      if (neighbors.length !== 1) throw Error("classic trade post");
      g.b.push([10, 405, 435], [10, 445, 528]);
      ui();
      market(g.b[1]);
    });
    await p.click("#tradeLink");
    await p.click("[data-partner='0']");
    const snapshot = await run(() => {
      const t = g.b[1][4].trip;
      if (!t || t.distance !== 0 || g.r[0] !== 210 || g.standard.gold !== 50)
        throw Error("dispatch");
      openTradeRoute(g.b[2], neighbors[0]);
      if (g.b[2][4]?.trip) throw Error("shared");
      tickCaravans(t.route.length / caravanSpeed() + 1);
      if (!caravanState(t).returning || g.standard.gold !== 50)
        throw Error("early");
      routesPanel(g.b[1]);
      save();
      return [t.distance, caravanReward(t.route), neighbors[0].x];
    });
    await p.screenshot({ path: "trade-routes.png" });
    for (const width of [390, 1366]) {
      await p.setViewportSize({ width, height: 840 });
      await run(() => {
        const box = $("modal").getBoundingClientRect();
        for (const btn of $("tradeRoutes").querySelectorAll("button")) {
          const r = btn.getBoundingClientRect();
          if (
            r.x < box.x ||
            r.right > box.right ||
            r.right > innerWidth ||
            r.y < box.y ||
            r.bottom > box.bottom
          )
            throw Error("route layout");
        }
      });
    }
    await p.click("#locateTrade");
    await p.waitForTimeout(250);
    await p.screenshot({ path: "trade-road.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.b[1]?.[4]?.trip,
    );
    await p.evaluate(([distance, amount, x]) => {
      rate = 0;
      const b = g.b[1],
        t = b[4].trip;
      if (
        neighbors[0].x !== x ||
        t.distance < distance ||
        t.distance > distance + 50
      )
        throw Error("reload");
      b[4].disabledAt = g.time;
      const pausedAt = t.distance;
      tickCaravans(1000);
      if (t.distance !== pausedAt || g.standard.gold !== 50)
        throw Error("offline");
      delete b[4].disabledAt;
      tickCaravans(1000);
      if (
        g.standard.gold !== 50 + amount ||
        t.earned !== amount ||
        g.r[0] !== 210
      )
        throw Error("deposit");
      g.r[0] = 29;
      tickCaravans(21);
      if (t.distance != null || g.r[0] !== 29) throw Error("shortage");
      g.r[0] = 60;
      tickCaravans(0.1);
      if (t.distance !== 0 || g.r[0] !== 30) throw Error("restart");
      g.standard.done.caravans = true;
      tickCaravans(1);
      if (t.distance !== 69) throw Error("technology");
      market(b);
    }, snapshot);
    await p.click("#tradeLink");
    await p.click("#stopTrade");
    await p.click("#stopTrade");
    await p.click("#stopTrade");
    await run(() => {
      const b = g.b[1],
        t = b[4].trip;
      const amount = caravanReward(t.route);
      tickCaravans(1000);
      tickCaravans(1000);
      if (
        b[4].trip ||
        g.standard.gold !== 50 + 2 * amount ||
        g.r[0] !== 30 ||
        g.ledger["商路回款"][3] !== 2 * amount ||
        g.ledger["商路装货"][0] !== -60
      )
        throw Error("settlement");
      $("modal").close();
    });
    await p.click("#nation");
    await p.click("#exitRun");
    await p.check("#rangerMode");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.b.push([10, 405, 435]);
      market(g.b[1]);
      if (neighbors.length || $("tradeLink")) throw Error("mode leak");
      $("modal").close();
    });
    await p.click("#nation");
    await p.click("#exitRun");
    await p.check("#normalMode");
    await p.selectOption("#biome", "3");
    await p.fill("#worldSeed", "12345");
    await p.selectOption("#others", "3");
    await p.selectOption("#fog", "1");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.b.push([10, 405, 435]);
      const b = g.b[1],
        p = neighbors[1];
      if (neighbors.length !== 3) throw Error("options");
      if (!explored(p.x, p.y)) {
        openTradeRoute(b, p);
        if (b[4]?.trip) throw Error("hidden partner");
      }
      g.party = [
        { kind: "villager", independent: true, x: p.x, y: p.y + 60, path: [] },
      ];
      survey();
      openTradeRoute(b, p);
      if (!b[4]?.trip || g.r[1] !== 130) throw Error("generated trade");
    });
    for (const id of [1, 2]) {
      await p.evaluate((id) => {
        startStandard(0, id, null);
        if (
          neighbors.length !== 1 ||
          !caravanPath([10, 405, 435], neighbors[0])
        )
          throw Error("classic map " + id);
      }, id);
    }
    console.log(
      "PASS trade post, route, load, save, pause, cooldown, speed, shortage, cancel, ledger, ranger and random map",
    );
  } finally {
    await browser.close();
  }
})();
