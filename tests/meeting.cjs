const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const ready = () => p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await ready();
    for (const map of [0, 13]) {
      const dest = await p.evaluate((map) => {
        if (map)
          newGame(0, map, {
            size: 1,
            seed: 377,
            rich: 1,
            others: 0,
            fog: true,
            nomad: false,
          });
        g.opening = false;
        g.q = 9;
        rate = 36;
        ui();
        const target = M().slice(4);
        click(target[0], target[1] - 22);
        return target;
      }, map);
      await p.waitForFunction(() => g.q === 10);
      assert.deepEqual(
        await p.evaluate(() => [g.x, g.y, g.meeting, M().slice(4), g.r[3]]),
        [...dest, dest, dest, 1],
      );
      await p.reload();
      await ready();
      assert.deepEqual(
        await p.evaluate(() => [g.x, g.y, M().slice(4), g.r[3]]),
        [...dest, dest, 1],
      );
      const screen = await p.evaluate(() => {
        rate = 0;
        cx = g.x;
        cy = g.y;
        z = 1.55;
        zoom(1);
        return [640 + (g.x - cx) * S, 400 + (g.y - cy - 73) * S];
      });
      if (!map) {
        await p.waitForTimeout(200);
        await p.screenshot({
          path: "meeting.png",
          clip: { x: 395, y: 215, width: 490, height: 350 },
        });
      }
      if (map) await p.getByRole("button", { name: "接应移民" }).click();
      else await p.mouse.click(...screen);
      assert.deepEqual(
        await p.evaluate(() => [g.q, g.x, g.y, g.r[3], !!move]),
        [11, ...dest, 1, false],
      );
      await p.evaluate(() => {
        rate = 36;
        click(M()[4], M()[5] - 22);
      });
      await p.waitForFunction(() => g.q === 12);
      assert.deepEqual(
        await p.evaluate(() => [
          g.r[3],
          g.x === g.b[0][1],
          g.y === g.b[0][2] + 46,
        ]),
        [3, true, true],
      );
      const surveyPoint = await p.evaluate(() => {
        g.q = 17;
        ui();
        const target = M().slice(4);
        click(target[0], target[1] - 22);
        return target;
      });
      await p.waitForFunction(() => g.q === 18);
      assert.deepEqual(await p.evaluate(() => [g.x, g.y, g.roamed]), [
        ...surveyPoint,
        true,
      ]);
    }
    assert.deepEqual(
      await p.evaluate(() => {
        g.q = 10;
        g.roamed = false;
        g.x = g.b[0][1] - 2;
        g.y = g.b[0][2] + 60;
        const before = g.r.slice();
        save();
        load(g.n);
        const target = missions[9].slice(4);
        const restored =
          g.meeting?.every((v, i) => v === target[i]) &&
          g.x === target[0] &&
          g.y === target[1];
        const [x, y] = trailTile(g.x + 140, g.y + 84);
        walkTo(x, y);
        tickWalk(100);
        save();
        load(g.n);
        return [
          restored,
          g.x === x && g.y === y,
          M()[4] === target[0] && M()[5] === target[1],
          JSON.stringify(g.r) === JSON.stringify(before),
        ];
      }),
      [true, true, true, true],
    );
    console.log(
      "PASS classic and fog coast discovery, reload, local meeting, escorted population and survey position",
    );
  } finally {
    await b.close();
  }
})();
