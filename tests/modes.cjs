const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.waitForSelector("#standardGame");
    assert.ok(await p.isChecked("#normalMode"));
    await p.screenshot({ path: "mode-lobby.png" });
    await p.click("#standardGame");
    await p.waitForFunction(
      () => partyTargets.filter((t) => t.kind === "villager").length === 4,
    );
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return [
          normalMode(),
          g.people.length,
          idleHands(),
          $("hero").textContent,
        ];
      }),
      [true, 4, 4, "主城"],
    );
    await p.click("#idleSelect");
    assert.equal(await p.isVisible("#followSelected"), false);
    await run(() => {
      commandChoice("move", 605, 550);
      const unit = g.party?.[0];
      if (!unit?.independent || !unit.path.length)
        throw Error("move " + $("toast").textContent);
      for (let i = 0; i < 160; i++) tickParty(0.1);
      if (
        unit.path.length ||
        Math.hypot(unit.x - 605, unit.y - 550) > 1 ||
        g.walk
      )
        throw Error("destination");
    });
    const wood = await run(() => {
      const [x, y] = treePosition(0);
      return [
        innerWidth / 2 + (x - cx) * S,
        innerHeight / 2 + (y - 16 - cy) * S,
      ];
    });
    await p.mouse.click(...wood, { button: "right" });
    await run(() => {
      if (g.workers[0]?.i !== 0 || g.job)
        throw Error(
          "wood " + JSON.stringify([g.workers, $("toast").textContent]),
        );
      clearChoice();
      for (const [i, kind] of [1, 3, 4].entries()) {
        chooseIdle();
        const f = visibleGold()[0];
        const site = kind === 4 ? f : sites[kind];
        contextOrder(site.x, site.y - 10);
        if (g.workers.length !== i + 2)
          throw Error(
            "assign " +
              kind +
              JSON.stringify([
                g.workers.map((w) => w.direct),
                $("toast").textContent,
              ]),
          );
      }
      clearChoice();
      home();
      for (let i = 0; i < 72; i++) tickWorkers(0.1);
      save();
    });
    await p.waitForTimeout(200);
    await p.screenshot({ path: "normal-play.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.standard?.normal,
    );
    await run(() => {
      rate = 0;
      if (
        g.workers.length !== 4 ||
        new Set(g.workers.map((w) => w.personId)).size !== 4
      )
        throw Error("reload");
      for (let i = 0; i < 700; i++) tickWorkers(0.1);
      if (
        g.r[0] <= 240 ||
        g.r[1] <= 160 ||
        g.r[2] <= 80 ||
        g.standard.gold <= 50 ||
        g.job ||
        g.walk
      )
        throw Error(
          "delivery " +
            JSON.stringify([
              g.r,
              g.standard.gold,
              g.workers.map((w) => w.direct),
            ]),
        );
    });
    await p.click("#nation");
    await p.click("#exitRun");
    await p.goto("file://" + process.cwd() + "/ranger.html");
    await p.waitForSelector("#rangerMode:checked");
    assert.ok(await p.isHidden("#classicVisibility"));
    assert.match(await p.textContent("#standardGame"), /游侠模式/);
    await p.click("#standardGame");
    assert.deepEqual(
      await run(() => {
        rate = 0;
        walkTo(605, 550);
        return [normalMode(), g.people.length, !!g.walk, $("hero").textContent];
      }),
      [false, 3, true, "游侠"],
    );
    await run(() => {
      delete g.standard.normal;
      save();
    });
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.standard);
    assert.equal(await run(() => normalMode()), false);
    await p.click("#nation");
    await p.click("#exitRun");
    assert.ok(await p.isChecked("#normalMode"));
    await p.click("#newGame");
    await p.waitForFunction(() => g && !g.standard);
    assert.equal(await run(() => $("hero").textContent), "游侠");
    console.log(
      "PASS story, independent movement, default, four workers, 4 resources, reload, ranger option, legacy save",
    );
  } finally {
    await b.close();
  }
})();
