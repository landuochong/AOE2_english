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
    await p.waitForFunction(() => miniBase.width && idlePeople.length === 4);
    await run(() => {
      rate = 0;
    });
    await p.screenshot({ path: "mini-game.png" });
    const pos = (x, y) =>
      p.evaluate(
        ([x, y]) => {
          const b = miniCanvas.getBoundingClientRect();
          return [
            b.left + ((x - world.left) / land.width) * b.width,
            b.top + ((y - world.top) / land.height) * b.height,
          ];
        },
        [x, y],
      );
    await run(() => council());
    await p.click("#setRally");
    await p.mouse.click(...(await pos(605, 550)));
    assert.ok(await run(() => g.b[0][4].rally && !rallySource));
    await run(() => {
      const r = g.rival;
      r.age = 601;
      r.troops = 1;
      r.quiet = 0;
      tickRival(0.1);
      let warnings = 0;
      const stroke = miniCtx.stroke;
      miniCtx.stroke = function () {
        if (this.strokeStyle === "#ff7357") warnings++;
        return stroke.call(this);
      };
      miniRefresh = 0;
      paintMiniMap(performance.now());
      miniCtx.stroke = stroke;
      if (!warnings) throw Error("no target warning");
      tickRival(90);
      tickRival(r.raid.duration / 2);
      updateBorder();
      toast("");
      miniRefresh = 0;
      paintMiniMap(performance.now());
    });
    await p.screenshot({ path: "mini-raid.png" });
    await run(() => borderPeace(g.rival, ""));
    await p.click("#idleSelect");
    await p.mouse.move(...(await pos(575, 352)));
    await p.mouse.down();
    await p.mouse.move(...(await pos(1850, 390)), { steps: 6 });
    await p.mouse.up();
    assert.ok(
      await run(
        () =>
          Math.abs(cx - 1850) < 35 &&
          chosen.size === 1 &&
          !g.party?.length &&
          !$("modal").open,
      ),
    );
    await p.mouse.click(...(await pos(605, 550)), { button: "right" });
    const len = await run(() => g.party?.[0]?.path.length);
    assert.ok(len > 0, await run(() => $("toast").textContent));
    await p.keyboard.down("Shift");
    await p.mouse.click(...(await pos(545, 490)), { button: "right" });
    await p.keyboard.up("Shift");
    assert.ok((await run(() => g.party[0].path.length)) > len);
    await p.click("#miniToggle");
    assert.ok(!(await p.isVisible("#miniMap")));
    await p.click("#miniToggle");
    await p.click("#fitMap");
    await p.mouse.click(...(await pos(575, 352)));
    assert.ok(
      await run(() => !mapFitted && Math.abs(cx - 575) < 35 && !miniDrag),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForSelector("#miniMap", { state: "hidden" });
    await p.click("#miniToggle");
    await p.screenshot({ path: "mini-mobile.png" });
    assert.ok(
      await run(
        () =>
          $("unitOrders").getBoundingClientRect().top >
          $("border").getBoundingClientRect().bottom,
      ),
    );
    const b = await p.locator("#miniMap").boundingBox();
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= 390);
    await p.setViewportSize({ width: 1366, height: 840 });
    await run(() =>
      startStandard(1, 3, {
        size: 4,
        seed: 8576,
        rich: 1,
        others: 0,
        fog: true,
        nomad: false,
      }),
    );
    await p.waitForFunction(() => miniBase.width && chart && g.rival);
    await run(() => {
      if (explored(g.rival.x, g.rival.y)) throw Error("seed");
      window.enemyMarkers = () => {
        const original = miniCtx.fillRect;
        let n = 0;
        miniCtx.fillRect = function (...args) {
          if (this.fillStyle === "#ff5647") n++;
          return original.apply(this, args);
        };
        try {
          miniRefresh = 0;
          paintMiniMap(performance.now());
        } finally {
          miniCtx.fillRect = original;
        }
        return n;
      };
      if (enemyMarkers()) throw Error("fog leak");
    });
    await p.screenshot({ path: "mini-unexplored.png" });
    await run(() => {
      const x = g.rival.x,
        y = g.rival.y;
      g.party = [
        {
          kind: "villager",
          x,
          y,
          independent: true,
          path: [],
          personId: idlePeople[0].id,
          steps: 0,
          angle: 0,
        },
      ];
      syncPeople();
      survey();
      if (!enemyMarkers()) throw Error("missing enemy");
    });
    await p.screenshot({ path: "mini-fog.png" });
    await run(() => startStandard(0, 0, null, true));
    assert.ok(!(await p.isVisible("#miniMap")));
    console.log(
      "PASS drag, selected offscreen orders, Shift, fit, narrow toggle, fog, new session and ranger",
    );
  } finally {
    await browser.close();
  }
})();
