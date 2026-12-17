const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    p.setDefaultTimeout(6500);
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#rangerMode");
    await p.click("#standardGame");
    await p.click("#borderButton");
    assert.ok(await p.isDisabled("#attackRival"));
    await p.keyboard.press("Escape");
    await run(() => {
      rate = 0;
      g.r = [500, 500, 500, 7];
      g.rival.troops = 2;
      g.b.push([7, 426, 400, 0, { guards: 3 }]);
      ui();
    });
    await p.click("#party");
    for (let i = 0; i < 3; i++) await p.click('[data-join="guard"]');
    await p.click("#partySortie");
    await p.screenshot({ path: "sortie-menu.png" });
    await p.click("#attackRival");
    await run(() => {
      if (
        g.party.length ||
        !g.sortie ||
        stationed(g.b[1], "guard") ||
        borderDefense()
      )
        throw Error("ownership");
      for (let i = 0; i < 50; i++) tickRival(0.1);
      walkTo(575, 470);
      tickWalk(0.25);
      if (!g.walk || g.sortie.phase !== "march") throw Error("hero");
      stopWalk();
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.sortie);
    await run(() => {
      rate = 0;
    });
    await p.click("#borderButton");
    await p.click("#recallSortie");
    await run(() => {
      for (let i = 0; i < 1800 && g.sortie; i++) tickRival(0.1);
      if (g.sortie || stationed(g.b[1], "guard") !== 3) throw Error("return");
      joinParty(g.b[1], "guard");
      contextOrder(g.rival.x, g.rival.y);
      if (!g.sortie) throw Error("rightclick");
      for (let i = 0; i < 2000 && g.sortie; i++) tickRival(0.1);
      if (g.sortie || g.rival.subdued || !g.rival.last.includes("士气"))
        throw Error("defeat");
      for (let i = 0; i < 3; i++) joinParty(g.b[1], "guard");
      launchSortie();
      for (let i = 0; i < 1000 && g.sortie.phase === "march"; i++)
        tickRival(0.1);
      if (g.sortie.phase !== "contest") throw Error("arrival");
      tickRival(0.35);
      locateSortie();
      updateBorder();
      save();
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: "sortie-battle.png" });
    await p.reload();
    await p.waitForFunction(() => g?.sortie?.phase === "contest");
    await run(() => {
      rate = 0;
      for (let i = 0; i < 3000 && !g.rival.subdued; i++) tickRival(0.25);
      tickRival(5000);
      if (
        g.sortie?.phase !== "hold" ||
        g.sortie.units.length !== 3 ||
        soldiers() !== 3 ||
        g.rival.raid ||
        g.rival.troops ||
        !g.standard.conquest ||
        stationed(g.b[1], "guard") !== 0
      )
        throw Error("victory");
      locateSortie();
      updateBorder();
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: "victory.png" });
    await p.reload();
    await p.waitForFunction(() => g?.sortie?.phase === "hold");
    await p.click("#party");
    await p.click("#partySortie");
    await p.click("#rejoinSortie");
    await run(() => {
      if (g.sortie || g.party.length !== 3 || stationed(g.b[1], "guard"))
        throw Error("rejoin");
    });
    for (let id = 0; id < 18; id++) {
      await p.evaluate((id) => {
        startStandard(
          0,
          id,
          {
            seed: 421,
            size: id % 5,
            rich: 1,
            others: 7,
            fog: true,
            nomad: false,
          },
          true,
        );
        rate = 0;
        survey();
        const r = g.rival;
        if (!r) throw Error("rival " + id);
        g.ferry = true;
        if (!explored(r.x, r.y)) {
          borderReport();
          $("scoutRival").click();
          if (!g.walk) throw Error("scout " + id);
          tickWalk(300);
          survey();
        }
        if (!explored(r.x, r.y)) throw Error("fog " + id);
        const [, x, y] = g.b[0];
        g.b.push([7, x, y, 0, { guards: 1 }]);
        joinParty(g.b.at(-1), "guard");
        launchSortie();
        if (!g.sortie) throw Error("march " + id + " " + sortieLock());
        for (let j = 0; j < 3200 && !r.subdued; j++) tickRival(0.5);
        if (g.sortie?.phase !== "hold" || !r.subdued)
          throw Error("arrival " + id);
      }, id);
    }
    console.log("PASS march, ownership, recall, defeat, reload, conquest");
  } finally {
    await b.close();
  }
})();
