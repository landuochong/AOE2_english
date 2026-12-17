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
      g.autoLabor.enabled = false;
      g.b.push([6, 365, 410], [2, 485, 525]);
      ui();
      const farm = g.b[2];
      const farmer = dispatchWorker(farm);
      const food = g.r[1],
        wood = g.r[0],
        amount = output(farm) + farmBonus(farm);
      if (remainingTrips(farm) !== 20 || !farmer) throw Error("new field");
      for (let i = 1; i <= 19; i++) {
        tickWorkers(60);
        tickWorkers(10);
        if (remainingTrips(farm) !== 20 - i || farmer.amount !== amount)
          throw Error("harvest " + i);
        tickWorkers(60);
      }
      const second = dispatchWorker(farm);
      tickWorkers(60);
      tickWorkers(10);
      if (
        !fallow(farm) ||
        second.phase !== "waiting" ||
        farmer.phase !== "haul" ||
        g.r[1] !== food + 19 * amount
      )
        throw Error("last trip race");
      tickWorkers(60);
      if (
        g.r[1] !== food + 20 * amount ||
        g.r[0] !== wood ||
        farmer.phase !== "waiting"
      )
        throw Error("delivery");
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.workers?.length === 2,
    );
    const wood = await run(() => {
      rate = 0;
      if (!fallow(g.b[2])) throw Error("reload");
      improvement(g.b[2]);
      return g.r[0];
    });
    assert.ok(await p.isDisabled("#dispatch"));
    assert.match(await p.textContent("#cropReport"), /剩余 0/);
    await p.screenshot({ path: "farms.png" });
    await p.click("#sowField");
    assert.equal(await run(() => g.r[0]), wood - 20);
    await run(() => {
      if (
        g.workers.some((w) => w.phase !== "out") ||
        sowField(g.b[2]) ||
        remainingTrips(g.b[2]) !== 20
      )
        throw Error("manual");
      improvement(g.b[1]);
    });
    await p.click("#autoSeed");
    await p.click("#leaveBuilding");
    await run(() => {
      g.b[2][4].cropTrips = 1;
      g.r[0] = 19;
      tickWorkers(60);
      tickWorkers(10);
      tickWorkers(60);
      autoSeedFields();
      if (!fallow(g.b[2]) || g.r[0] !== 19) throw Error("overdraft");
      g.r[0] = 40;
      g.b[1][4] = { disabledAt: g.time };
      autoSeedFields();
      if (!fallow(g.b[2])) throw Error("offline mill");
      delete g.b[1][4].disabledAt;
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.standard?.autoSeed,
    );
    await p.waitForFunction(() => !fallow(g.b[2]));
    await run(() => {
      rate = 0;
      autoSeedFields();
      if (
        g.r[0] !== 20 ||
        g.ledger["农田补种"][0] !== -40 ||
        remainingTrips(g.b[2]) !== 20
      )
        throw Error("automatic seed");
      g.b[2][4].cropTrips = 0;
      g.b[2][4].disabledAt = g.time;
      autoSeedFields();
      if (g.r[0] !== 20) throw Error("ruins");
      delete g.b[2][4].disabledAt;
      if (!sowField(g.b[2])) throw Error("repair");
      if (!effect(g.b[2]).includes("风车")) throw Error("mill missing");
      const farm = g.b[2];
      g.standard.autoSeed = false;
      farm[4].cropTrips = 1;
      const w = g.workers[1];
      queueJob(w, { kind: 3, x: sites[3].x, y: sites[3].y }, true);
      for (const farmer of g.workers) seekWork(farmer);
      tickWorkers(60);
      tickWorkers(10);
      if (
        !g.workers.some(
          (f) => f.direct?.kind === 3 && f.personId === w.personId,
        )
      )
        throw Error("queue after depletion");
      if (g.workers.filter((f) => f.phase === "haul").length !== 1)
        throw Error("duplicate");
    });
    await p.click("#nation");
    await p.click("#exitRun");
    await p.check("#rangerMode");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.b.push([6, 365, 410], [2, 485, 525]);
      ui();
      const farm = g.b[2];
      const w = dispatchWorker(farm);
      for (let i = 0; i < 21; i++) {
        tickWorkers(60);
        tickWorkers(10);
        if (
          w.phase !== "haul" ||
          fallow(farm) ||
          farmPanel(farm) ||
          farm[4]?.cropTrips != null
        )
          throw Error("ranger");
        tickWorkers(60);
      }
    });
    console.log(
      "PASS 20 trips, two farmers, ledger, reload, manual and automatic sowing, shortage, disabled buildings, ranger",
    );
  } finally {
    await browser.close();
  }
})();
