const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(8000);
    const run = (fn) => p.evaluate(fn);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#rangerMode");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.autoLabor.enabled = false;
      const r = g.rival;
      r.troops = 1;
      r.raid = { route: {}, size: 1, elapsed: 1, duration: 1 };
      tickRival(19);
      const hurt = g.people.filter((u) => u.hp < maxLife[u.kind]);
      if (hurt.length !== 1 || hurt[0].hp !== 22)
        throw Error("raid " + JSON.stringify(g.people));
      g.b.push([2, 420, 400]);
      const w = dispatchWorker(g.b[1]);
      if (w.personId !== hurt[0].id) throw Error("worker");
      g.r[3] += 3;
      g.b.push([7, 670, 315, 0, { guards: 3 }]);
      ui();
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.workers?.length,
    );
    await run(() => {
      rate = 0;
      const w = g.workers[0];
      if (lifeById.get(w.personId)?.hp !== 22) throw Error("worker reload");
      recallWorker(w);
      recruitCompanion();
      ui();
      if (g.party[0].personId !== w.personId) throw Error("companion");
      g.party = [];
      const camp = g.b[2];
      for (let i = 0; i < 3; i++) joinParty(camp, "guard");
      g.rival.troops = 1;
      launchSortie("town");
      for (
        let i = 0;
        i < 1000 && !g.people.some((p) => p.kind === "guard" && p.hp < 45);
        i++
      )
        tickRival(0.1);
      const wound = g.people.find((p) => p.kind === "guard" && p.hp < 45);
      if (!wound || wound.hp !== 42) throw Error("counter");
      returnSortie("撤回");
      for (let i = 0; i < 1000 && g.sortie; i++) tickRival(0.1);
      if (g.sortie || stationed(camp, "guard") !== 3) throw Error("home");
      focusMap(camp[1], camp[2]);
      save();
    });
    await p.waitForFunction(() =>
      healthMarks.some((m) => m.p.kind === "guard" && m.p.hp < 45),
    );
    await p.screenshot({ path: "health.png" });
    await p.click("#party");
    await p.click("#partyList summary");
    assert.match(await p.innerText("#partyList"), /受伤 2 人/);
    await p.keyboard.press("Escape");
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.people?.length,
    );
    await run(() => {
      rate = 0;
      g.rival.troops = 2;
      const hurt = g.people.find((p) => p.kind === "guard" && p.hp === 42);
      const camp = g.b[2];
      joinParty(camp, "guard", { personId: hurt.id });
      launchSortie("town");
      for (let i = 0; i < 1800 && g.sortie; i++) tickRival(0.1);
      if (
        g.sortie ||
        ![3, 6].includes(hurt.hp) ||
        !g.rival.last.includes("士气")
      )
        throw Error("retreat " + hurt.hp);
      joinParty(camp, "guard", { personId: hurt.id });
      launchSortie("town");
      for (let i = 0; i < 1800 && g.sortie; i++) tickRival(0.1);
      if (
        g.sortie ||
        g.r[3] !== 6 ||
        soldiers() !== 2 ||
        lifeById.has(hurt.id) ||
        !g.rival.last.includes("阵亡")
      )
        throw Error("loss " + g.rival.last);
      const w = dispatchWorker(g.b[1]);
      changeLife(w.personId, -99);
      if (g.workers.length || g.r[3] !== 5 || g.people.length !== 4)
        throw Error("worker loss");
      for (let i = 0; i < 2; i++) dispatchWorker(g.b[1]);
      beginBuild(1, 430, 435);
      const builder = g.workers.find(buildingWorker);
      if (!builder || idleHands() !== 0) throw Error("no builder");
      const old = builder.t;
      tickWorkers(0.25);
      if (builder.t !== old) throw Error("duplicate work");
      cancelBuild();
      tickWorkers(0.25);
      if (builder.t === old) throw Error("not resumed");
      delete g.people;
      delete g.nextPerson;
      syncPeople();
      if (
        g.people.length !== 4 ||
        new Set(g.people.map((u) => u.id)).size !== 4
      )
        throw Error("migration");
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS raid, individual soldier and worker health, job changes, casualty, return, reload, legacy migration",
    );
  } finally {
    await b.close();
  }
})();
