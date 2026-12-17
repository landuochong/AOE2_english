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
      g.b.push([7, 345, 445, 0, { guards: 1 }]);
      g.r[3]++;
      ui();
      joinParty(g.b[1], "guard");
      partyChanged();
      const m = g.party[0];
      Object.assign(m, { x: 450, y: 490, path: [], independent: true });
      chosen.add(m.personId);
      chosen.add(idlePeople[0].id);
      showChoice();
    });
    await p.click("#patrolSelected");
    const dest = await run(() => [
      innerWidth / 2 + (635 - cx) * S,
      innerHeight / 2 + (525 - cy) * S,
    ]);
    await p.mouse.click(...dest);
    await run(() => {
      if (
        g.party.length !== 1 ||
        chosen.size !== 1 ||
        g.party[0].march !== "patrol"
      )
        throw Error("mixed order " + $("toast").textContent);
      const m = g.party[0];
      let turns = 0;
      for (let i = 0; i < 300; i++) {
        const ends = m.patrolEnds;
        tickParty(0.1);
        if (m.patrolEnds !== ends && ++turns === 2) break;
      }
      if (turns !== 2 || Math.hypot(m.x - 450, m.y - 490) > 1)
        throw Error("no return");
      const r = g.rival;
      r.troops = 1;
      r.age = 601;
      r.quiet = 0;
      tickRival(0.1);
      tickRival(90);
      r.raid.route = makeRoute([
        [525, 535],
        [575, 414],
      ]);
      tickRival(0.1);
      if (!r.raid.battle?.field || !m.responding || !m.resumeAt)
        throw Error("no intercept");
      updateBorder();
      if (!borderState(r).includes("途中拦截")) throw Error("border state");
      save();
    });
    await p.screenshot({ path: "march.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.party?.[0]?.march,
    );
    await run(() => {
      rate = 0;
      const m = g.party[0],
        r = g.rival;
      tickRival(6);
      if (
        r.raid ||
        r.troops ||
        m.responding ||
        m.march !== "patrol" ||
        capitalLife() !== 2400
      )
        throw Error("battle cleanup");
      const old = m.patrolEnds;
      for (let i = 0; i < 100 && m.patrolEnds === old; i++) tickParty(0.1);
      if (old === m.patrolEnds) throw Error("not resumed");
      chosen.add(m.personId);
      showChoice();
    });
    await p.click("#unitOrders button:has-text('停止')");
    assert.ok(await run(() => !g.party[0].march && !g.party[0].path.length));
    await p.click("#advanceSelected");
    const point = await run(() => {
      const b = miniCanvas.getBoundingClientRect();
      return [
        b.x + (b.width * (490 - world.left)) / land.width,
        b.y + (b.height * (485 - world.top)) / land.height,
      ];
    });
    await p.mouse.click(...point);
    await run(() => {
      const m = g.party[0],
        r = g.rival;
      if (m.march !== "advance") throw Error("advance");
      const end = m.path.at(-1);
      r.troops = 1;
      r.quiet = 0;
      tickRival(0.1);
      tickRival(90);
      r.raid.route = makeRoute([
        [m.x + 10, m.y],
        [575, 414],
      ]);
      tickRival(0.1);
      if (!m.responding) throw Error("missed contact");
      tickRival(7);
      for (let i = 0; i < 200; i++) tickParty(0.1);
      if (
        m.march ||
        m.path.length ||
        Math.hypot(m.x - end[0], m.y - end[1]) > 1
      )
        throw Error("end");
      commandChoice("patrol", 620, 525);
      commandChoice("move", 550, 490);
      if (m.march || m.patrolEnds) throw Error("replace");
      r.troops = 1;
      r.quiet = 0;
      tickRival(0.1);
      tickRival(90);
      r.raid.route = makeRoute([
        [m.x, m.y],
        [575, 414],
      ]);
      tickRival(0.2);
      if (r.raid.battle || m.responding)
        throw Error("ordinary move intercepted");
      commandChoice("patrol", 620, 525);
      tickRival(0.1);
      commandChoice("stop");
      tickRival(0.1);
      if (r.raid.battle || !r.raid.intercepted || m.responding || m.march)
        throw Error("break contact");
    });
    console.log(
      "PASS mixed selection, patrol loop, interception, saved engagement, return, stop, mini advance, override",
    );
  } finally {
    await browser.close();
  }
})();
