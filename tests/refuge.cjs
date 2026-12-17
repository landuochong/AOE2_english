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
      g.b.push([2, 495, 505, 0, {}], [3, 365, 380, 0, {}]);
      ui();
      const w = dispatchWorker(g.b[1]);
      tickWorkers(60);
      tickWorkers(10);
      if (w.phase !== "haul") throw Error("cargo");
      queueJob(w, { kind: 3, x: sites[3].x, y: sites[3].y }, true);
      const logger = dispatchWorker(g.b[2]);
      chooseIdle();
      commandChoice("move", 650, 570);
      const m = g.party[0];
      changeLife(w.personId, -5);
      const r = g.rival;
      r.age = 601;
      r.quiet = 0;
      r.troops = 2;
      tickRival(0.1);
      updateBorder();
      if (!r.raid) throw Error("raid");
      save();
    });
    await p.click("#borderButton");
    await p.click("#borderReady");
    assert.ok(!(await p.isVisible("#modal")));
    const before = await run(() => {
      const a = g.rival.raid;
      if (
        g.refuge?.length !== 4 ||
        g.workers.length ||
        g.party.length ||
        idleHands() ||
        watchBonus(a)
      )
        throw Error(
          "initial " + JSON.stringify(g.refuge?.map((v) => v.personId)),
        );
      const farmer = g.refuge.find((v) => v.worker?.phase === "haul");
      const logger = g.refuge.find((v) => v.worker?.site === 2);
      if (available(0, true).includes(logger.worker.node))
        throw Error("reserved tree");
      tickRival(1);
      if (!g.refuge.some((v) => v.distance > 0)) throw Error("walk");
      tickRival(20);
      tickWorkers(30);
      if (
        watchBonus(a) !== 3 ||
        raidInjury(2) ||
        g.r[1] !== 160 ||
        availableBuilders().length
      )
        throw Error("shelter");
      updateBorder();
      borderReport();
      save();
      return [
        farmer.personId,
        farmer.worker.amount,
        logger.personId,
        g.refuge.find((v) => v.unit).personId,
      ];
    });
    assert.match(await p.innerText("#borderReport"), /已入城 4 人/);
    await p.screenshot({ path: "refuge.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.refuge?.length === 4,
    );
    await run(() => {
      rate = 0;
      if (
        watchBonus(g.rival.raid) !== 3 ||
        idleHands() ||
        g.people.length !== 4
      )
        throw Error("reload");
      borderReport();
    });
    await p.click("#releaseWatch");
    await p.evaluate(([farmer, amount, logger, moving]) => {
      if (watchBonus(g.rival.raid)) throw Error("bonus remains");
      tickRival(30);
      const w = g.workers.find((w) => w.personId === farmer);
      if (
        g.refuge.length ||
        w?.amount !== amount ||
        w.jobs?.length !== 1 ||
        lifeById.get(farmer).hp !== 20 ||
        idleHands() !== 1 ||
        g.party[0]?.personId !== moving ||
        !g.party[0].path.length ||
        !g.workers.some((w) => w.personId === logger)
      )
        throw Error("jobs");
      tickWorkers(60);
      if (
        g.r[1] !== 160 + amount ||
        !g.workers.some((w) => w.personId === farmer && w.direct?.kind === 3)
      )
        throw Error("deposit");
      $("modal").close();
      ringBell(g.rival.raid);
      tickRival(0.25);
      borderPeace(g.rival, "撤回");
      tickRefuge(0.3);
      if (g.refuge.length || g.people.length !== 4 || idleHands() !== 1)
        throw Error("partial return");
      const r = g.rival;
      r.quiet = 0;
      tickRival(0.1);
      ringBell(r.raid);
      tickRival(20);
      disableSite(g.b[2]);
      borderPeace(r, "撤回");
      tickRefuge(30);
      if (
        g.workers.some((w) => w.site === 2) ||
        idleHands() !== 2 ||
        g.people.length !== 4
      )
        throw Error("lost workplace");
    }, before);
    await run(() => {
      const r = g.rival;
      r.quiet = 0;
      r.troops = 1;
      tickRival(0.1);
      r.raid.building = 0;
      ringBell(r.raid);
      tickRival(90);
      tickRival(r.raid.duration);
      if (!r.raid.battle || !watchBonus(r.raid)) throw Error("arrival");
      tickRival(19);
      if (r.raid || !g.refuge.every((v) => v.returning))
        throw Error("battle release");
      tickRival(30);
      if (g.refuge.length || g.people.length !== 4)
        throw Error("battle return");
    });
    console.log(
      "PASS alarm, real arrival, no double assignment, protected, saved cargo and queue, recall, truce, ruined workplace",
    );
  } finally {
    await browser.close();
  }
})();
