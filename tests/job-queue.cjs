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
      chooseIdle();
      const [x, y] = treePosition(0);
      contextOrder(x, y - 16);
      if (g.workers[0]?.direct.kind !== 0) throw Error("wood");
      tickWorkers(60);
      tickWorkers(10);
      if (g.workers[0].phase !== "haul") throw Error("cargo");
      home();
    });
    const stone = await run(() => [
      innerWidth / 2 + (sites[1].x - cx) * S,
      innerHeight / 2 + (sites[1].y - 10 - cy) * S,
    ]);
    await p.keyboard.down("Shift");
    await p.mouse.click(...stone, { button: "right" });
    await p.keyboard.up("Shift");
    const before = await run(() => {
      const w = g.workers[0];
      if (w.jobs?.[0]?.kind !== 1)
        throw Error("shift " + JSON.stringify(w.jobs));
      commandChoice("move", 605, 550, true);
      const f = visibleGold()[0];
      contextOrder(f.x, f.y - 10, true);
      if (w.jobs.length !== 3 || w.jobs[2].kind !== 4) throw Error("queue");
      save();
      return [
        w.personId,
        resourceStock(0) + w.amount,
        resourceStock(2),
        resourceStock(3),
      ];
    });
    assert.match(await p.textContent("#choiceCount"), /待办 3/);
    assert.match(await p.textContent("#choiceCount"), /采矿/);
    await p.screenshot({ path: "job-queue.png" });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.standard?.normal,
    );
    const after = await run(() => {
      rate = 0;
      tickWorkers(60);
      const w = g.workers[0];
      if (w.direct.kind !== 1 || w.jobs.length !== 2) throw Error("stone");
      tickWorkers(60);
      tickWorkers(10);
      const stone = w.amount;
      tickWorkers(60);
      if (g.workers.length || !g.party[0]?.jobs?.length)
        throw Error("transfer");
      for (let i = 0; i < 300; i++) tickParty(0.1);
      const miner = g.workers[0];
      if (!miner?.gold || g.party.length) throw Error("gold");
      tickWorkers(60);
      tickWorkers(10);
      const gold = miner.amount;
      tickWorkers(60);
      if (!miner.gold || miner.phase !== "out") throw Error("repeat");
      return [
        miner.personId,
        resourceStock(0),
        resourceStock(2) - stone,
        resourceStock(3) - gold,
      ];
    });
    assert.deepEqual(after, before);
    await run(() => {
      const w = g.workers[0];
      chosen.add(w.personId);
      tickWorkers(60);
      tickWorkers(10);
      const quota = resourceStock(3) + w.amount;
      assignResource({ kind: 3, x: sites[3].x, y: sites[3].y });
      if (w.jobs?.[0]?.kind !== 3) throw Error("replace");
      chosen.add(idlePeople[0].id);
      commandChoice("move", 605, 550);
      if (!w.jobs[0].move || g.party.length !== 1 || !g.party[0].path.length)
        throw Error("mixed move");
      tickWorkers(60);
      if (
        resourceStock(3) !== quota ||
        g.party.length !== 2 ||
        g.workers.length
      )
        throw Error("lost gold");
      if (
        new Set(g.party.map((m) => m.personId)).size !== 2 ||
        g.people.length !== 4
      )
        throw Error("duplicate");
      for (let i = 0; i < 300; i++) tickParty(0.1);
      if (g.party.some((m) => m.path.length || Math.abs(m.y - 550) > 1))
        throw Error("arrival");
      clearChoice();
      chosen.add(w.personId);
      contextOrder(sites[3].x, sites[3].y - 10);
      tickWorkers(60);
      tickWorkers(10);
      commandChoice("stop");
      tickWorkers(60);
      if (
        g.workers.length ||
        g.party.find((m) => m.personId === w.personId).path.length
      )
        throw Error("stop");
    });
    await run(() => {
      clearChoice();
      chosen.add(g.party[0].personId);
      contextOrder(sites[3].x, sites[3].y - 10);
      tickWorkers(60);
      tickWorkers(10);
      contextOrder(sites[1].x, sites[1].y - 10, true);
    });
    await p.click("#cancelJobs");
    await run(() => {
      const w = g.workers[0];
      if (w.jobs || w.phase !== "haul") throw Error("cancel");
      const food = resourceStock(1) + w.amount;
      tickWorkers(60);
      if (w.phase !== "out" || w.direct.kind !== 3 || resourceStock(1) !== food)
        throw Error("resume");
      const f = visibleGold()[0];
      contextOrder(f.x, f.y - 10, true);
      f.left = 0;
      contextOrder(sites[1].x, sites[1].y - 10, true);
      tickWorkers(60);
      tickWorkers(10);
      tickWorkers(60);
      if (g.workers[0]?.direct.kind !== 1) throw Error("skip depleted gold");
    });
    console.log(
      "PASS Shift, reload, wood > stone > move > gold, override, mixed move, stop, exact deposits",
    );
  } finally {
    await browser.close();
  }
})();
