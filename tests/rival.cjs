const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.setDefaultTimeout(10000);
    const run = (fn) => page.evaluate(fn);
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#newGame");
    await page.waitForFunction(() => typeof g !== "undefined" && g);
    const camp = await run(() => {
      rate = 0;
      g.opening = false;
      g.english = true;
      const r = g.rival;
      if (!r) throw Error("no default rival");
      for (let i = 0; i < 7200; i++) tickRival(1);
      if (r.raid || r.rank !== 1 || r.troops !== 1)
        throw Error("chapter one " + JSON.stringify(r));
      g.q = 12;
      g.laps = 1;
      g.autoBuild = false;
      g.r = [300, 300, 300, 5];
      for (let i = 0; i < 299; i++) tickRival(1);
      if (r.raid) throw Error("no grace");
      tickRival(1);
      if (r.raid?.warning !== 90) throw Error("missing warning");
      g.q = 17;
      tickRival(99);
      if (r.raid.warning !== 90) throw Error("survey interrupted");
      g.q = 12;
      ui();
      focusMap(r.x, r.y);
      zoom(1.8);
      toast("");
      save();
      return [r.x, r.y, blockingTrees(r.x, r.y, branch).length];
    });
    console.log("camp", camp);
    await page.waitForTimeout(350);
    await page.screenshot({ path: "rival-town.png" });
    await page.click("#borderButton");
    assert.match(await page.innerText("#borderReport"), /赤松国/);
    await page.screenshot({ path: "rival-report.png" });
    await page.click("#borderReady");
    await page.keyboard.press("Escape");
    await run(() => {
      tickRival(90);
      tickRival(12);
      save();
    });
    await page.reload();
    await page.waitForFunction(() => typeof g !== "undefined" && g);
    await run(() => {
      rate = 0;
      const r = g.rival;
      if (!r.raid?.ready || r.raid.elapsed < 12) throw Error("reload");
      tickRival(200);
      if (r.raid || r.quiet !== 600 || r.encounters !== 1 || g.r[1] !== 300)
        throw Error("defense");
      for (let i = 0; i < 599; i++) tickRival(1);
      if (r.raid) throw Error("too early");
      tickRival(1);
      tickRival(90);
      tickRival(200);
      if (g.r[1] !== 295 || r.encounters !== 2)
        throw Error("limited loss " + JSON.stringify(r));
      g.b.push([7, 512, 520, 0, { guards: 4 }]);
      g.rank = g.b[0][3] = 2;
      for (let i = 0; i < 6000; i++) tickRival(1);
      if (r.rank !== 3 || r.troops > 5 || g.r[1] !== 295)
        throw Error("balance");
      for (let i = 0; i < 130 && !r.raid; i++) tickRival(5);
      if (r.raid.size > 3) throw Error("patrol cap");
      updateBorder();
    });
    await page.click("#borderButton");
    await page.click("#borderTruce");
    assert.ok(await run(() => !g.rival.raid && g.rival.quiet === 600));
    const maps = await run(() => {
      const results = [];
      for (let map = 0; map < landscapes.length; map++) {
        newGame(
          map % 3,
          map,
          map < 3
            ? null
            : {
                seed: 12345,
                size: 0,
                others: 7,
                rich: 1,
                fog: true,
                nomad: false,
              },
        );
        const r = g.rival;
        if (!r) {
          results.push([map, "missing"]);
          continue;
        }
        try {
          landRoute(r.x, r.y + 45, g.b[0][1], g.b[0][2] + 62, true);
          results.push([map, "ok", blockingTrees(r.x, r.y, branch).length]);
        } catch (e) {
          results.push([map, e.message]);
        }
      }
      return results;
    });
    console.log(maps);
    assert.ok(maps.every((row) => row[1] === "ok"));
    assert.deepEqual(errors, []);
    console.log(
      "PASS growth limits, chapter protection, warning, reload, raid, truce and maps",
    );
  } finally {
    await browser.close();
  }
})();
