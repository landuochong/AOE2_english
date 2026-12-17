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
      g.b.push([7, 350, 390, 0, { guards: 8 }], [1, 410, 300]);
      g.r[3] += 8;
      g.rival.troops = 0;
      ui();
      for (let i = 0; i < 8; i++) joinParty(g.b[1], "guard");
      partyChanged();
      for (const m of g.party.slice(0, 4)) chosen.add(m.personId);
      showChoice();
    });
    await p.selectOption("#formation", "line");
    await run(() => {
      const r = g.rival;
      contextOrder(r.x, r.y - 25);
      if (
        g.sortie?.shape !== "line" ||
        !g.sortie.units.every((m) => m.formation?.speed <= 85.001)
      )
        throw Error("shape");
      orderTarget("camp", true);
      for (const m of g.party) chosen.add(m.personId);
      showChoice();
    });
    await p.selectOption("#formation", "column");
    const original = await run(() => {
      const r = g.rival;
      contextOrder(r.x, r.y - 25);
      if (
        g.sortie.shape !== "column" ||
        g.sortie.slot === g.otherSorties[0].slot
      )
        throw Error("slot");
      tickRival(0.5);
      borderReport();
      return g.sortie.units.map((m) => m.path.at(-1));
    });
    await p.click('[data-column="1"]');
    await p.selectOption("#columnShape", "loose");
    await p.screenshot({ path: "column-formation.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.otherSorties?.length,
    );
    assert.deepEqual(
      await run(() => {
        rate = 0;
        const s = g.sortie;
        if (
          s.shape !== "loose" ||
          s.queue[0] !== "camp" ||
          g.otherSorties[0].shape !== "column"
        )
          throw Error("save");
        return g.otherSorties[0].units.map((m) => m.path.at(-1));
      }),
      original,
    );
    await run(() => {
      const s = g.sortie,
        r = g.rival;
      const t = enemySites(r)[0];
      for (const [i, m] of s.units.entries()) {
        m.path = [];
        delete m.formation;
        m.x = t.x + 200;
        m.y = t.y;
        m.cooldown = 0;
      }
      tickCombat(s, r, 0.1);
      if (r.damage?.town || s.units.some((m) => !m.walking))
        throw Error("remote damage");
      for (let i = 0; i < 100 && !r.damage?.town; i++) tickCombat(s, r, 0.1);
      if (
        !r.damage?.town ||
        s.units.some(
          (m) => Math.hypot(t.x - m.x, t.y - m.y) > attackReach(m, t),
        )
      )
        throw Error("range");
      r.damage.town = t.max - 1;
      for (let i = 0; i < 40 && s.target === "town"; i++) tickCombat(s, r, 0.1);
      if (
        s.target !== "camp" ||
        s.shape !== "loose" ||
        !s.units.every((m) => m.formation)
      )
        throw Error("retarget");
      returnSortie("撤回", s);
      if (
        s.units.some((m) => m.formation) ||
        g.otherSorties[0].phase === "return"
      )
        throw Error("recall");
    });
    console.log(
      "PASS two simultaneous formations, route change, save, range, next objective, independent recall",
    );
  } finally {
    await browser.close();
  }
})();
