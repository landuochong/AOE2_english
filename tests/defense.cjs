const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 820 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (fn) => p.evaluate(fn);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      const r = g.rival;
      const [, x, y] = g.b[0];
      g.b.push([7, x - 125, y + 50, 0, { guards: 3 }]);
      g.r[3] += 3;
      ui();
      joinParty(g.b[1], "guard");
      const m = g.party[0];
      m.independent = true;
      m.path = [[x + 155, y + 80]];
      r.age = 601;
      r.troops = 2;
      r.quiet = 0;
      tickRival(0.1);
      tickRival(90);
      tickRival(r.raid.duration);
      if (!r.raid.battle || g.party.filter((m) => m.watch).length !== 2)
        throw Error("watch");
      tickRival(2.7);
      if (
        !r.raid ||
        !r.defenders.some((d) => d.hp < 10) ||
        !g.people.some((u) => u.kind === "guard" && u.hp < 45)
      )
        throw Error("exchange");
      if (m.responding || m.path[0][0] !== x + 155) throw Error("order stolen");
      focusMap(x, y);
      save();
    });
    await p.waitForTimeout(200);
    await p.screenshot({ path: "defense.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.rival?.raid?.battle,
    );
    await run(() => {
      rate = 0;
      const r = g.rival;
      const food = g.r[1];
      tickRival(20);
      if (
        r.raid ||
        r.troops ||
        g.r[1] !== food ||
        g.party.length !== 1 ||
        stationed(g.b[1], "guard") !== 2
      )
        throw Error("cleanup " + JSON.stringify(r));
      const free = g.party[0];
      free.path = [];
      free.x = r.x;
      free.y = r.y + 64;
      r.troops = 1;
      tickRival(8);
      if (r.troops || free.responding || g.sortie || r.damage)
        throw Error("idle response");
      free.x = g.b[0][1];
      free.y = g.b[0][2];
      joinParty(g.b[1], "guard");
      launchSortie("town");
      const age = r.age;
      r.training = 179;
      r.development = 599;
      r.mineTime = 44;
      const gold = r.gold || 0;
      tickRival(2);
      if (
        !g.sortie ||
        r.age <= age ||
        r.rank !== 1 ||
        r.troops !== 1 ||
        r.gold <= gold
      )
        throw Error("frozen " + JSON.stringify(r));
      r.ruined = { camp: true, town: true };
      r.training = 179;
      g.rank = 2;
      r.development = 599;
      tickRival(2);
      if (r.rank !== 1 || r.troops !== 1) throw Error("ruins");
    });
    assert.equal(await run(() => !!g.sortie), true);
    console.log(
      "PASS live raid, individual HP, saved defense, movement priority, homecoming, growth during sortie and ruins",
    );
  } finally {
    await b.close();
  }
})();
