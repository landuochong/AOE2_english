const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    p.setDefaultTimeout(7000);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    const run = (f) => p.evaluate(f);
    await run(() => {
      rate = 0;
      g.opening = false;
      g.q = 20;
      g.b.push([5, 227, 349, 4]);
      ui();
      improvement(g.b[1]);
    });
    await p.click("#showReach");
    await p.waitForTimeout(260);
    await p.screenshot({ path: "tower-range.png" });
    await run(() => improvement(g.b[1]));
    await p.click("#movingDemo");
    const init = await run(() => g.b[1][4].shot);
    assert.ok(init.patrol);
    const frame = async (time) => {
      await p.evaluate((time) => {
        g.time = g.b[1][4].shot.start + time;
        tickTurrets();
      }, time);
      await p.waitForTimeout(100);
    };
    await frame(0.37);
    const clip = { x: 300, y: 145, width: 708, height: 476 };
    await p.screenshot({ path: "tower-flight.png", clip });
    await frame(0.94);
    await p.screenshot({ path: "tower-dodge.png", clip });
    console.log(await run(() => g.b[1][4].shot));
    await frame(5.95);
    assert.deepEqual(
      await run(() => [g.q, g.towerCredit ?? 0, g.b[1][4].shot.balls.length]),
      [20, 0, 4],
    );
    const result = await run(() => {
      const x = missions[8][4],
        y = missions[8][5];
      const tower = [5, x - 721, y, 4];
      g.b = [g.b[0], tower];
      g.q = 8;
      g.time = 0;
      siege = siegeLength = 6;
      tickTurrets();
      if (tower[4]?.shot) throw Error("outside range");
      tower[1] += 1;
      tickTurrets();
      const far = tower[4].shot.balls[0].duration;
      tower[4] = {};
      tower[1] = x - 100;
      tickTurrets();
      const near = tower[4].shot.balls[0].duration;
      tower[4] = {};
      g.roadPatrol = {
        x,
        y: y + 110,
        dx: 1,
        dy: 0,
        span: 100,
        start: 0,
        hp: [3, 0],
      };
      tickTurrets();
      const ball = tower[4].shot.balls[0];
      g.time = ball.duration + 0.01;
      tickTurrets();
      if (siege !== 6 || ball.victims.length || ball.x !== x)
        throw Error("miss awarded");
      tower[4] = {};
      g.roadPatrol = {
        x,
        y: y + 110,
        dx: 1,
        dy: 0,
        span: 12,
        start: g.time,
        hp: [3, 3],
      };
      tickTurrets();
      save();
      return [far, near];
    });
    assert.ok(result[0] > result[1]);
    await p.reload();
    await p.waitForFunction(() => g?.q === 8);
    assert.deepEqual(
      await run(() => {
        rate = 0;
        g.time += 0.8;
        tickTurrets();
        tickTurrets();
        save();
        return [
          g.roadPatrol.hp,
          g.towerCredit,
          g.b[1][4].shot.balls[0].victims,
        ];
      }),
      [[2, 2], 0.18, [0, 1]],
    );
    await p.reload();
    await p.waitForFunction(() => g?.q === 8);
    assert.deepEqual(
      await run(() => {
        rate = 0;
        tickTurrets();
        return [g.roadPatrol.hp, g.towerCredit];
      }),
      [[2, 2], 0.18],
    );
    console.log(
      "PASS range, travel time, splash, dodge, single credit, save/load",
    );
  } finally {
    await browser.close();
  }
})();
