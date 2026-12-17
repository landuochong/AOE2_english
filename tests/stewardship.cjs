const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    const run = (f) => p.evaluate(f);
    await run(() => {
      rate = 0;
      g.opening = false;
      g.r = [5000, 5000, 5000, 5];
      ui();
      countries();
    });
    await p.check("#englishHints");
    await p.keyboard.press("Escape");
    assert.match(await p.innerText("#quest [lang=en]"), /house/);
    await run(() => {
      const review = () => {
        tickSteward();
        g.time += 6;
        tickSteward();
      };
      review();
      if (g.build) throw Error("Chapter one must stay manual");
      g.q = 12;
      g.laps = 1;
      g.r[0] = 0;
      ui();
      review();
      if (g.build || !$("townStatus").textContent.includes("木材"))
        throw Error("shortage");
      g.r[0] = 5000;
      walkTo(575, 487);
      const path = JSON.stringify(g.walk);
      if (!g.walk) throw Error("missing route");
      review();
      if (
        !g.build?.delegated ||
        g.build.k !== 6 ||
        JSON.stringify(g.walk) !== path ||
        partyLeader() !== g
      )
        throw Error("interrupted walk");
      if (g.r[0] !== 5000 - price[6][0]) throw Error("cost");
      tickBuild(2);
      save();
    });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    await run(() => {
      rate = 0;
      if (g.build?.t < 2 || !g.english || g.r[0] !== 5000 - price[6][0])
        throw Error("reload");
      cancelBuild();
      g.time += 20;
      tickSteward();
      if (g.build || g.r[0] !== 5000 || g.autoBuild !== false)
        throw Error("cancel");
    });
    await p.click("#stewardToggle");
    await run(() => {
      tickSteward();
      g.time += 6;
      tickSteward();
      click(575, 500);
      if (!g.walk) throw Error("builder blocks explorer");
      tickWalk(20);
      if (g.y !== 500) throw Error("walk did not finish");
      tickBuild(200);
      if (g.q !== 13 || g.y !== 500 || g.returning) throw Error("teleport");
      const review = () => {
        tickSteward();
        g.time += 6;
        tickSteward();
      };
      for (const [q, k] of [
        [13, 10],
        [15, 20],
        [18, 17],
      ]) {
        g.q = q;
        ui();
        review();
        if (g.build?.k !== k)
          throw Error("failed objective " + q + " " + $("quest").innerText);
        tickBuild(200);
        if (g.q !== q + 1 || count(k) !== 1) throw Error("completion");
        if (g.q !== 19) {
          review();
          if (g.build || g.q !== q + 1) throw Error("story skipped");
        }
      }
      g.r[3] = 2;
      review();
      if (g.rank) throw Error("population");
      g.r[3] = 5;
      const before = g.r[0];
      review();
      g.time += 6;
      tickSteward();
      if (g.q !== 20 || g.rank !== 2 || g.r[0] !== before - 360 + 20)
        throw Error("upgrade");
      review();
      if (g.rank !== 2) throw Error("excessive spending");
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS manual chapter, English, shortages, reload, cancellation, roaming, building and upgrades",
    );
  } finally {
    await b.close();
  }
})();
