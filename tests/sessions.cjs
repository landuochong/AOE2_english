const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (fn) => p.evaluate(fn),
      exit = async () => {
        await p.click("#nation");
        await p.click("#exitRun");
      };
    const walk = async (x, y, button = "left") =>
      p.mouse.click(
        ...(await p.evaluate(
          ([x, y]) => [640 + (x - cx) * S, 400 + (y - cy) * S],
          [x, y],
        )),
        { button },
      );
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.waitForSelector("#newGame");
    assert.equal(await run(() => saves().length), 0);
    await p.locator("#maps button").nth(2).click();
    await p.locator("#nations button").nth(1).click();
    await p.click("#newGame");
    const first = await run(() => {
      rate = 0;
      return [activeSlot, woods.length, woods.at(-1)];
    });
    assert.deepEqual(await run(() => [g.map, g.n, onLand(-690, 280)]), [
      2,
      1,
      false,
    ]);
    await walk(680, 460);
    assert.ok(await run(() => g.walk));
    await p.keyboard.press("Escape");
    assert.equal(await run(() => g.walk), null);
    await walk(1140, 440, "right");
    assert.ok(await run(() => g.walk.some(([x]) => x === 920)));
    const pos = await run(() => {
      tickWalk(1.2);
      g.r[0] = 99;
      return g.x;
    });
    await exit();
    await p.locator("#maps button").nth(1).click();
    await p.locator("#nations button").nth(1).click();
    await p.screenshot({ path: "lobby.png" });
    await p.click("#newGame");
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return [
          saves().length,
          g.map,
          g.n,
          g.r[0],
          footbridges
            .slice(4)
            .every(
              ([x, y, u, v]) =>
                trailGrid.has(x + "," + y) && trailGrid.has(u + "," + v),
            ),
        ];
      }),
      [2, 1, 1, 0, true],
    );
    assert.ok(
      await run(() => {
        g.x = 700;
        g.y = 607;
        return heroPath(1155, 621).some(([x, y]) => x === 1065 && y === 606);
      }),
    );
    await run(() => {
      g.x = 573;
      g.y = 412;
      startGather(1);
    });
    await exit();
    await p.locator("#slots button").nth(1).click();
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return [activeSlot, woods.length, woods.at(-1)];
      }),
      first,
    );
    assert.ok(
      (await run(() => g.r[0] === 99 && g.walk)) &&
        (await run(() => g.x)) >= pos,
    );
    await run(() => (rate = 6));
    await p.waitForFunction(() => !g.walk);
    assert.ok(await run(() => Math.abs(g.x - 1140) < 2 && g.q === 0 && !siege));
    await p.reload();
    await p.waitForFunction(() => g?.r[0] === 99);
    await exit();
    await p.click("#continueRun");
    assert.equal(await run(() => activeSlot), first[0]);
    await exit();
    await p.locator("#slots button").nth(1).click();
    assert.equal(await run(() => g.job?.i), 1);
    await run(() =>
      localStorage.setItem(
        "homestead1-2",
        JSON.stringify({
          ...g,
          n: 2,
          map: undefined,
          savedAt: undefined,
          job: null,
        }),
      ),
    );
    await exit();
    await p.locator("#slots button").last().click();
    assert.deepEqual(await run(() => [g.map, g.n]), [0, 2]);
    assert.ok(
      await run(() => {
        rate = 0;
        g.x = 975;
        g.y = 402;
        g.q = 8;
        g.opening = false;
        walkTo(680, 460);
        const crossed =
          g.walk.some(([x]) => x === 920) && g.walk.some(([x]) => x === 755);
        tickWalk(100);
        return crossed && g.x === 680 && g.q === 8 && !siege;
      }),
    );
    await exit();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({ path: "/private/tmp/start-mobile.png" });
    await p.click("#newGame");
    await p.click("#hero");
    await p.screenshot({ path: "/private/tmp/play-mobile.png" });
    await exit();
    console.log(
      "PASS walking, bridges, map restore, independent games, gathering, reload, legacy saves",
    );
  } finally {
    await b.close();
  }
})();
