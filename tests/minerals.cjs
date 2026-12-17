const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    p.setDefaultTimeout(10000);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await p.waitForFunction(() => g?.standard?.fields);
    await p.evaluate(() => {
      rate = 0;
      survey();
    });
    await p.screenshot({ path: "mineral-start.png" });
    await p.evaluate(() => {
      const f = g.standard.fields[0];
      if (valid(f.x, f.y, true, 4)) throw Error("ore occupied");
      g.autoLabor.enabled = false;
      const lot = nearestLot(30, 1150, f.x, f.y, null, 4);
      beginBuild(4, lot.x, lot.y);
      tickBuild(200);
      const camp = g.b.at(-1);
      if (camp[0] !== 4 || !accepts(4, 2) || !accepts(4, 3))
        throw Error("camp");
      click(f.x, f.y);
    });
    await p.click("#manageCamp");
    await p.click("#dispatchGold");
    await p.click("#dispatch");
    await p.screenshot({ path: "mineral-camp.png" });
    await p.evaluate(() => {
      $("modal").close();
      const f = g.standard.fields[0],
        w = g.workers.find((w) => w.gold);
      if (!w || w.field !== 0) throw Error("gold worker");
      for (let j = 0; j < 900 && w.phase !== "haul"; j++) tickWorkers(0.1);
      if (f.left !== 350 || g.standard.gold !== 50 || w.dest.kind !== 4)
        throw Error("haul " + JSON.stringify([f, w.dest]));
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.standard?.fields);
    await p.evaluate(() => {
      rate = 0;
      const fields = g.standard.fields,
        w = g.workers.find((w) => w.gold);
      if (fields[0].left !== 350 || w.phase !== "haul") throw Error("save");
      for (let j = 0; j < 500 && g.standard.gold === 50; j++) tickWorkers(0.1);
      if (g.standard.gold !== 60) throw Error("delivery");
      const enemy = fields.find((f) => f.role === "enemy");
      tickRival(45);
      if (!enemy || enemy.left !== 350 || g.rival.gold !== 10)
        throw Error("enemy");
      for (const f of fields) f.left = 0;
      fields[0].left = 3;
      for (let j = 0; j < 650; j++) tickWorkers(0.1);
      if (
        g.standard.gold !== 63 ||
        w.phase !== "waiting" ||
        fields[0].left !== 0
      )
        throw Error("depletion");
      g.workers = [];
      g.autoLabor.enabled = true;
      fields[0].left = 50;
      g.autoLabor.next = 0;
      scheduleLabor();
      if (!g.workers.some((w) => w.gold && w.phase === "out"))
        throw Error("auto mining");
    });
    await p.evaluate(() => {
      const camp = g.b.findIndex((b) => b[0] === 4);
      const w = g.workers.find((w) => w.gold);
      g.workers = [w];
      for (let j = 0; j < 900 && w.phase !== "haul"; j++) tickWorkers(0.1);
      if (w.phase !== "haul") throw Error("legacy setup");
      delete w.gold;
      delete g.standard.fields;
      g.b[camp][0] = 27;
      save();
      resumeSlot(activeSlot);
      if (
        g.b[camp][0] !== 4 ||
        !g.workers[0].gold ||
        g.workers[0].amount !== 10 ||
        !g.standard.fields.length
      )
        throw Error("legacy cargo");
    });
    for (let id = 0; id < 18; id++) {
      const data = await p.evaluate((id) => {
        const opts = {
          seed: 421,
          size: id % 5,
          rich: 1,
          others: 7,
          fog: true,
          nomad: id === 13,
        };
        startStandard(0, id, opts);
        if (g.founding) settle(...startingTown);
        rate = 0;
        survey();
        const fields = g.standard.fields;
        return [
          id,
          fields.length,
          visibleGold().some((f) => f.role === "home"),
          fields.some((f) => f.role === "enemy") || !g.rival,
          fields.some((f) => f.role === "wild"),
        ];
      }, id);
      console.log(JSON.stringify(data));
      assert.ok(data.slice(2).every(Boolean), JSON.stringify(data));
    }
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
