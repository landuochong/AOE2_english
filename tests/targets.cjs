const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.b.push([7, 490, 400, 0, { guards: 3 }]);
      g.r[3] += 3;
      for (let i = 0; i < 3; i++) joinParty(g.b[1], "guard");
      ui();
      focusMap(g.rival.x, g.rival.y);
    });
    const target = async (id, queue = false) => {
      const coords = await p.evaluate((id) => {
        const t = enemySites(g.rival).find((t) => t.id === id);
        focusMap(g.rival.x, g.rival.y);
        return [
          640 + (t.x - cx) * S,
          410 + (t.y - (id === "house" ? 102 : 24) - cy) * S,
        ];
      }, id);
      if (queue) await p.keyboard.down("Shift");
      await p.mouse.click(...coords, { button: "right" });
      if (queue) await p.keyboard.up("Shift");
    };
    await target("town");
    await run(() => {
      if (g.sortie.target !== "town") throw Error("order");
      for (let i = 0; i < 1500 && !g.rival.damage?.town; i++) tickRival(0.1);
      if (!g.rival.damage?.town) throw Error("no damage");
    });
    await target("camp");
    await target("house", true);
    const snapshot = await run(() => {
      if (g.sortie.target !== "camp" || g.sortie.queue.join() !== "house")
        throw Error("retarget " + JSON.stringify(g.sortie.queue));
      for (let i = 0; i < 500 && !g.rival.damage.camp; i++) tickRival(0.1);
      if (!g.rival.damage.camp) throw Error("camp untouched");
      updateBorder();
      focusMap(g.rival.x, g.rival.y);
      save();
      return g.rival.damage;
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: "targets.png" });
    await p.reload();
    await p.waitForFunction(() => g?.sortie);
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return g.rival.damage;
      }),
      snapshot,
    );
    await run(() => {
      if (g.sortie.queue[0] !== "house") throw Error("queue not saved");
      for (let i = 0; i < 1500 && g.sortie.target === "camp"; i++)
        tickRival(0.1);
      if (g.sortie.target !== "house" || g.rival.subdued)
        throw Error("first transition");
      returnSortie("撤回");
      for (let i = 0; i < 1600 && g.sortie; i++) tickRival(0.1);
      const r = g.rival;
      tickRival(200);
      if (r.troops || enemySites(r)[2].hp !== 0) throw Error("camp respawned");
      for (let i = 0; i < 3; i++) joinParty(g.b[1], "guard");
      borderReport();
    });
    assert.equal(await p.locator('[data-enemy="camp"]').count(), 0);
    await p.click('[data-enemy="house"]');
    await run(() => {
      for (let i = 0; i < 5300 && !g.rival.subdued; i++) tickRival(0.1);
      if (!g.rival.subdued || enemyTargets(g.rival).length)
        throw Error("chain");
    });
    console.log(
      "PASS direct orders, Shift queue, partial damage, no respawn, auto continue",
    );
  } finally {
    await browser.close();
  }
})();
