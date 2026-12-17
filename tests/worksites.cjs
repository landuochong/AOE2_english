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
      g.r = [3000, 3000, 3000, 4];
      g.autoLabor.enabled = false;
      ui();
    });
    for (let n = 1; n <= 4; n++) {
      await p.click("#idleSelect");
      await p
        .locator("#tools button")
        .filter({ hasText: "民居" })
        .first()
        .click();
      await p.click("#locateLot");
      const lot = await run(() => [
        innerWidth / 2 + (suggestion.x - cx) * S,
        innerHeight / 2 + (suggestion.y - cy) * S,
      ]);
      await p.mouse.click(...lot);
      assert.equal(
        await run(() => worksites().length),
        n,
        await run(() => $("toast").textContent),
      );
    }
    const ids = await run(() => {
      const jobs = worksites();
      if (
        idleHands() ||
        pickBuilder() ||
        jobs.some((s) => valid(s.x, s.y, true, 1))
      )
        throw Error("worker or plot reused");
      const stockBefore = g.r.join();
      const lot = nearestLot(0, 1150, 575, 352, null, 1);
      beginBuild(1, lot.x, lot.y);
      if (g.r.join() !== stockBefore || worksites().length !== 4)
        throw Error("overbooked");
      tickBuild(6);
      save();
      return jobs.map((s) => s.personId);
    });
    assert.equal(new Set(ids).size, 4);
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.build);
    assert.deepEqual(
      await run(() => {
        rate = 0;
        return worksites().map((s) => s.personId);
      }),
      ids,
    );
    await p.screenshot({ path: "worksites.png" });
    await p.locator(".siteRow").nth(1).locator("button").last().click();
    assert.deepEqual(await run(() => worksites().map((s) => s.personId)), [
      ids[0],
      ids[2],
      ids[3],
    ]);
    await run(() => {
      if (
        idleHands() !== 1 ||
        price[1].some((cost, i) => g.r[i] !== 3000 - cost * 3)
      )
        throw Error("refund");
      const jobs = worksites();
      if (jobs.some((s) => s.t < 6)) throw Error("progress lost");
      jobs[2].t = jobs[2].travel + jobs[2].work;
      tickBuild(0.01);
      if (
        count(1) !== 1 ||
        idleHands() !== 2 ||
        worksites().length !== 2 ||
        g.build !== jobs[0]
      )
        throw Error("last first");
      cancelBuild();
      if (g.build !== jobs[1] || idleHands() !== 3) throw Error("promotion");
      tickBuild(100);
      if (
        count(1) !== 2 ||
        g.build ||
        g.extraBuilds ||
        idleHands() !== 4 ||
        $("worksite").children.length
      )
        throw Error("release");
    });
    await run(() => {
      if (idlePeople.some((p) => !p.idleAt)) throw Error("returned to town");

      const field = visibleGold()[0];
      for (const p of [...idlePeople]) {
        clearChoice();
        chosen.add(p.id);
        assignResource(resourceAt(field.x, field.y - 10));
      }
      if (g.workers.length !== 4) throw Error("miners " + g.workers.length);
      for (let i = 0; i < 2; i++) {
        const loc = nearestLot(0, 1150, 575, 352, null, 1);
        beginBuild(1, loc.x, loc.y);
      }
      if (
        worksites().length !== 2 ||
        g.workers.filter(buildingWorker).length !== 2
      )
        throw Error("two assigned workers");
      tickWorkers(0.5);
      if (g.workers.some((w) => buildingWorker(w) && w.t))
        throw Error("working twice");
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.extraBuilds?.length,
    );
    await run(() => {
      rate = 0;
      const w = g.workers.find((w) => w.personId === g.extraBuilds[0].personId);
      recallWorker(w);
      if (!g.build.borrowed || g.extraBuilds[0].borrowed || idleHands())
        throw Error("wrong worker recalled");
      tickBuild(200);
      if (
        idleHands() !== 1 ||
        g.workers.length !== 3 ||
        g.workers.some(buildingWorker)
      )
        throw Error("miners not resumed");
      g.workers = [];
      g.r[3] = 26;
      g.b.push([1, 370, 360], [1, 450, 415]);
      ui();
    });
    await p.waitForFunction(
      () =>
        new Set(
          partyTargets
            .filter((m) => m.kind === "villager")
            .map((m) => m.personId),
        ).size > 20,
    );
    console.log(
      "PASS UI concurrent construction, distinct workers, plots, cap, save, refund, completion order",
    );
  } finally {
    await browser.close();
  }
})();
