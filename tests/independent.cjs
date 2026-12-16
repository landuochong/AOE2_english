const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    p.on("pageerror", (err) => {
      throw err;
    });
    await p.addInitScript(() => {
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        frame((now) => {
          if (typeof rate !== "undefined") rate = 0;
          cb(now);
        });
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    p.setDefaultTimeout(6000);
    const screen = await p.evaluate(() => {
      g.opening = false;
      g.q = 8;
      g.r[3] = 5;
      g.b.push([7, 345, 411, 0, { guards: 2 }]);
      g.x = missions[8][4];
      g.y = missions[8][5];
      for (let i = 0; i < 2; i++) {
        joinParty(g.b[1], "guard");
        Object.assign(g.party[i], { x: g.x + 8 * i, y: g.y + 89 });
      }
      siege = siegeLength = 5;
      g.roadStart = g.time;
      g.roadPatrol = {
        x: g.x,
        y: g.y + 100,
        dx: 1,
        dy: 0,
        span: 80,
        start: g.time,
        hp: [3, 3],
      };
      cx = g.x;
      cy = g.y + 50;
      z = 1;
      zoom(1);
      ui();
      const e = ridersAt(g.roadPatrol, g.time)[0];
      const pos = (x, y) => [550 + (x - cx) * S, 380 + (y - cy) * S];
      const dest = trailTile(g.x + 180, g.y + 80);
      return [pos(e.x, e.y - 22), pos(...dest)];
    });
    await p.mouse.click(...screen[0]);
    await p.mouse.click(...screen[1], { button: "right" });
    assert.deepEqual(
      await p.evaluate(() => {
        tickWalk(1);
        tickParty(0.05);
        save();
        return [
          g.roadPatrol.focus,
          g.roadPatrol.hp[0],
          !!g.walk,
          Math.hypot(g.x - missions[8][4], g.y - missions[8][5]) > 40,
        ];
      }),
      [0, 1, true, true],
    );
    await p.reload();
    await ready();
    assert.deepEqual(
      await p.evaluate(() => {
        const e = focusedEnemy();
        const moving = !!g.walk;
        g.time += 1;
        const target = focusedEnemy();
        Object.assign(g.party[0], { x: target.x, y: target.y });
        tickParty(0.05);
        if (focusedEnemy()?.id !== 1) throw Error("did not switch target");
        tickWalk(10);
        const [x, y] = missions[8].slice(4);
        click(x, y - 30);
        for (let i = 0; i < 80; i++) tickParty(0.05);
        return [
          moving,
          e.id,
          g.roadPatrol.hp[0],
          g.roadPatrol.focus,
          g.party.every((m) => Math.hypot(m.x - x, m.y - y) < 80),
        ];
      }),
      [true, 0, 0, undefined, true],
    );
    await p.click("#quest button");
    assert.ok(
      await p.evaluate(() => {
        for (let i = 0; i < 80; i++) tickParty(0.05);
        return (
          g.roadFollow &&
          g.party.every((m) => Math.hypot(m.x - g.x, m.y - g.y) < 80)
        );
      }),
    );
    await p.click("#quest button");
    assert.ok(await p.evaluate(() => !g.roadFollow && siege > 0));
    console.log(
      "PASS independent walk, target, reload, post, recall and resume",
    );
  } finally {
    await browser.close();
  }
})();
