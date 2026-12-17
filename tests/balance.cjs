const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#standardGame");
    const times = await page.evaluate(() => {
      rate = 0;
      const r = g.rival;
      g.b.push([7, 426, 400, 0, { guards: 3 }]);
      for (let i = 0; i < 3; i++) joinParty(g.b.at(-1), "guard");
      launchSortie();
      const times = {},
        first = {};
      for (let i = 0; i < 5500 && !r.subdued; i++) {
        const id = g.sortie.target;
        tickRival(0.1);
        if (r.damage?.[id]) first[id] ??= i;
        if (r.ruined?.[id]) times[id] = (i - first[id]) / 10;
      }
      if (g.sortie.phase !== "hold" || g.sortie.spirit !== 36)
        throw Error("undefended");
      return times;
    });
    console.log(
      "Three swordsmen, first hit to destruction (game seconds)",
      times,
    );
    assert.ok(times.house >= 25 && times.house < 35);
    assert.ok(times.camp >= 70 && times.camp < 85);
    assert.ok(times.town >= 230 && times.town < 250);
    await page.click("#borderButton");
    await page.click("#recallSortie");
    await page.evaluate(() => {
      for (let i = 0; i < 900 && g.sortie; i++) tickRival(0.1);
      if (g.sortie || stationed(g.b.at(-1), "guard") !== 3)
        throw Error("recall");
      focusMap(426, 400);
    });
    await page.waitForFunction(
      () =>
        partyTargets.filter((p) => p.b === g.b.at(-1) && p.kind === "guard")
          .length === 3,
    );
    await page.evaluate(() => {
      const r = g.rival;
      delete r.balanceVersion;
      r.subdued = false;
      r.damage = { town: 14, camp: 14, house: 5 };
      r.ruined = { camp: true };
      save();
    });
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await page.waitForFunction(() => g?.rival?.balanceVersion === 2);
      assert.deepEqual(
        await page.evaluate(() => {
          save();
          return enemySites(g.rival).map((p) => p.hp);
        }),
        [1200, 275, 0],
      );
    }
    console.log(
      "PASS post-victory recall, visible patrols, old damage migration",
    );
  } finally {
    await browser.close();
  }
})();
