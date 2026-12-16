const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (fn) => p.evaluate(fn);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await run(() => {
      rate = 0;
      g.opening = false;
      g.q = 20;
      g.r = [2500, 2000, 1200, 1];
      g.b.push([5, 227, 349]);
      ui();
      improvement(g.b[1]);
    });
    assert.equal(await p.locator("#demoShot").count(), 0);
    assert.match(await p.textContent("#improve b"), /哨塔/);
    await p.click("#raise");
    assert.match(await p.textContent("#improve b"), /箭塔/);
    await p.click("#raise");
    await p.click("#demoShot");
    const frame = async (age) => {
      await p.evaluate((age) => {
        g.time = g.b[1][4].shot.start + age;
        tickTurrets();
      }, age);
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
    };
    await frame(0.37);
    await p.screenshot({
      path: "turret-shot.png",
      clip: { x: 335, y: 102, width: 610, height: 505 },
    });
    await frame(1.07);
    await p.screenshot({
      path: "turret-impact.png",
      clip: { x: 335, y: 102, width: 610, height: 505 },
    });
    assert.equal(await run(() => g.q), 20);
    await run(() => {
      g.time += 5;
      tickTurrets();
      g.q = 8;
      g.b.push([5, 1330, 400, 2]);
      siege = siegeLength = 6;
      tickTurrets();
      save();
    });
    assert.ok(await run(() => !g.b[1][4].shot && !!g.b[2][4].shot));
    await p.reload();
    await p.waitForFunction(() => g?.q === 8);
    assert.ok(
      await run(() => {
        rate = 0;
        const old = siege;
        g.time += 0.95;
        tickTurrets();
        tickTurrets();
        return Math.abs(old - siege - 0.18) < 0.001;
      }),
    );
    await run(() => {
      g.r = [20000, 20000, 20000, 1];
      g.time += 1;
      siege = 0;
      tickTurrets();
      improvement(g.b[2]);
    });
    for (const count of [2, 4]) {
      await p.click("#raise");
      assert.ok(
        (await p.textContent("#improve b")).includes(count + " 门炮塔"),
      );
      assert.equal(await run(() => tier(g.b[1])), 3);
      assert.equal(await run(() => volleyLayout(g.b[2]).length), count);
      assert.equal(await p.locator("#raise").count(), count === 2 ? 1 : 0);
    }
    await p.click("#demoShot");
    await run(() => {
      g.time += 0.58;
      tickTurrets();
    });
    await p.screenshot({
      path: "turret-four.png",
      clip: { x: 335, y: 102, width: 610, height: 505 },
    });
    await run(() => {
      g.time += 5.5;
      tickTurrets();
      siege = siegeLength = 8;
      g.towerCredit = 0;
      tickTurrets();
      g.time += 2.65;
      tickTurrets();
      save();
    });
    assert.equal(await run(() => g.b[2][4].shot.hits), 2);
    await p.reload();
    await p.waitForFunction(() => g?.q === 8);
    assert.ok(
      await run(() => {
        rate = 0;
        const old = siege,
          prior = g.b[2][4].shot.hits;
        g.time += 2.9;
        tickTurrets();
        tickTurrets();
        return (
          tier(g.b[2]) === 5 &&
          g.b[2][4].shot.hits === 4 &&
          Math.abs(old - siege - (4 - prior) * 0.18) < 0.001
        );
      }),
    );
    for (const [rank, interval] of [
      [2, 6],
      [3, 3],
      [4, 1.5],
    ]) {
      const events = await p.evaluate(
        ({ rank }) => {
          const tower = g.b[2];
          tower[3] = rank;
          tower[4] = {};
          siege = 30;
          const start = g.time;
          const events = [];
          for (let step = 0; step <= 1200; step++) {
            g.time = start + step / 100;
            tickTurrets();
            const layout = volleyLayout(tower, tower[4].shot);
            if (
              layout.filter(
                (p, i) =>
                  p.age >= 0 && p.age < tower[4].shot.balls[i]?.duration,
              ).length > 1
            )
              throw Error("overlap");
            layout.forEach(({ age }, i) => {
              if (Math.abs(age) < 1e-7) events.push([step / 100, i]);
            });
          }
          siege = 0;
          tickTurrets();
          if (tower[4].shot) throw Error("support after mission");
          return events;
        },
        { rank },
      );
      assert.deepEqual(
        events,
        Array.from({ length: 12 / interval + 1 }, (_, i) => [
          interval * i,
          i % (6 / interval),
        ]),
      );
    }
    await run(async () => {
      const nation = g.n;
      const strip = document.createElement("canvas");
      strip.width = 660;
      strip.height = 460;
      strip.id = "towerStyles";
      document.body.append(strip);
      strip.style.cssText =
        "position:fixed;inset:0;z-index:99999;background:#34473a;width:660px;height:460px";
      const ctx = strip.getContext("2d");
      for (const n of [0, 1, 2]) {
        g.n = n;
        const im = picture(towerStyle().path);
        await im.decode();
        for (const rank of [2, 3, 4]) {
          const tower = [5, 0, 0, rank];
          if (volleyLayout(tower).length !== 2 ** (rank - 2))
            throw Error("port count");
          if (n < 2)
            paintTower(
              ctx,
              im,
              tower,
              110 + (rank - 2) * 220,
              195 + n * 230,
              towerScale(tower),
            );
        }
      }
      g.n = nation;
    });
    await p.locator("#towerStyles").screenshot({ path: "tower-styles.png" });
    await run(() => document.querySelector("#towerStyles").remove());
    console.log(
      "PASS upgrade, preview, demo, distance, mission impact once, reload",
    );
  } finally {
    await b.close();
  }
})();
