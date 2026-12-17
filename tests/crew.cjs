const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(7500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await p.waitForFunction(
      () => partyTargets.filter((t) => t.kind === "villager").length === 4,
    );
    await run(() => {
      rate = 0;
      g.autoLabor.enabled = false;
    });
    const dots = await run(() =>
      partyTargets
        .filter((t) => t.kind === "villager")
        .map((t) => [
          innerWidth / 2 + (t.x - cx) * S,
          innerHeight / 2 + (t.y - cy - 18) * S,
        ]),
    );
    await p.mouse.click(...dots[0]);
    await p.keyboard.down("Shift");
    await p.mouse.click(...dots[1]);
    await p.keyboard.up("Shift");
    assert.equal(await run(() => chosen.size), 2);
    await p
      .locator("#tools button")
      .filter({ hasText: "民居" })
      .first()
      .click();
    await p.click("#locateLot");
    await p.mouse.click(
      ...(await run(() => [
        innerWidth / 2 + (suggestion.x - cx) * S,
        innerHeight / 2 + (suggestion.y - cy) * S,
      ])),
    );
    const state = await run(() => {
      const b = g.build;
      if (!b || builders().length !== 2 || idleHands() !== 2)
        throw Error("pair " + JSON.stringify([requestedBuilders, idleHands()]));
      const a = Math.min(b.travel, b.helpers[0].arrival);
      tickBuild(a - 0.01);
      if (siteProgress(b) !== 0) throw Error("travel credited");
      tickBuild(1.01);
      return [siteProgress(b), finishTime(b), g.r.join()];
    });
    await p.click("#idleSelect");
    const pt = await run(() => [
      innerWidth / 2 + (g.build.x - cx) * S,
      innerHeight / 2 + (g.build.y - cy) * S,
    ]);
    await p.mouse.click(...pt, { button: "right" });
    const now = await run(() => [
      siteProgress(g.build),
      finishTime(g.build),
      g.r.join(),
      idleHands(),
      builders().length,
    ]);
    assert.equal(now[0], state[0]);
    assert.ok(
      now[1] < state[1],
      "helper should accelerate " + JSON.stringify(now),
    );
    assert.equal(now[2], state[2]);
    assert.deepEqual(now.slice(3), [1, 3]);
    const record = await run(() => {
      const b = g.build;
      tickBuild(
        Math.max(b.travel, ...b.helpers.map((h) => h.arrival)) - b.t + 0.1,
      );
      const prev = siteProgress(b);
      tickBuild(0.2);
      if (Math.abs((siteProgress(b) - prev) * b.work - 0.4) > 1e-6)
        throw Error("rate");
      save();
      return [
        b.t,
        finishTime(b),
        siteProgress(b),
        ...builders().map((m) => m.personId),
      ];
    });
    await p.screenshot({ path: "crew.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.build?.helpers,
    );
    const loaded = await run(() => {
      rate = 0;
      const b = g.build;
      return [
        b.t,
        finishTime(b),
        siteProgress(b),
        ...builders().map((m) => m.personId),
      ];
    });
    assert.equal(loaded[1], record[1]);
    assert.ok(loaded[2] >= record[2]);
    assert.deepEqual(loaded.slice(3), record.slice(3));
    await p.click(".recallHelpers");
    const solo = await run(() => [
      siteProgress(g.build),
      finishTime(g.build),
      idleHands(),
    ]);
    assert.ok(Math.abs(solo[0] - loaded[2]) < 1e-7);
    assert.ok(solo[1] > loaded[1]);
    assert.equal(solo[2], 3);
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.build?.credit);
    await run(() => {
      rate = 0;
      const b = g.build,
        progress = siteProgress(b);
      chooseIdle();
      contextOrder(b.x, b.y);
      if (!b.helpers || Math.abs(siteProgress(b) - progress) > 1e-7)
        throw Error("rejoin reset work");
    });
    await run(() => {
      const b = g.build;
      tickBuild(finishTime(b) - b.t - 0.03);
      if (count(1) || !g.build) throw Error("early");
      tickBuild(0.05);
      if (count(1) !== 1 || idleHands() !== 4 || builders().length)
        throw Error("completion");
      const ids = idlePeople.map((p) => p.id);
      const field = visibleGold()[0];
      chosen.add(ids[1]);
      assignResource(resourceAt(field.x, field.y - 10));
      clearChoice();
      for (const id of ids) chosen.add(id);
      select(1);
      const lot = nearestLot(0, 1150, 575, 352, null, 1);
      const before = g.r.join();
      beginBuild(1, lot.x, lot.y);
      if (
        builders().length !== 4 ||
        idleHands() ||
        !buildingWorker(g.workers[0])
      )
        throw Error("borrow");
      tickBuild(0.3);
      tickWorkers(0.3);
      if (g.workers[0].t) throw Error("double work");
      cancelBuild();
      if (
        idleHands() !== 3 ||
        before !== g.r.join() ||
        buildingWorker(g.workers[0])
      )
        throw Error("refund or release");
      tickWorkers(0.2);
      if (!g.workers[0].t) throw Error("miner did not resume");
      recallWorker(g.workers[0]);
      const groups = idlePeople.map((p) => p.id);
      for (let i = 0; i < 4; i += 2) {
        clearChoice();
        chosen.add(groups[i]);
        chosen.add(groups[i + 1]);
        select(1);
        const lot = nearestLot(0, 1150, 575, 352, null, 1);
        beginBuild(1, lot.x, lot.y);
      }
      if (
        worksites().length !== 2 ||
        new Set(builders().map((m) => m.personId)).size !== 4 ||
        idleHands() !== 0
      )
        throw Error("crew overlap");
      const second = worksites()[1];
      tickBuild(2);
      cancelBuild(0);
      if (
        g.build !== second ||
        second.t !== 2 ||
        idleHands() !== 2 ||
        builders().length !== 2
      )
        throw Error("unrelated crew changed");
      tickBuild(300);
      if (idleHands() !== 4 || count(1) !== 2) throw Error("crew completion");
    });
    console.log(
      "PASS joint start, right click, arrival times, 3-person speed, exact save, cancellation and mining",
    );
  } finally {
    await browser.close();
  }
})();
