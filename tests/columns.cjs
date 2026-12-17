const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (fn) => p.evaluate(fn);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.r[3] += 4;
      g.b.push([7, 440, 435, 0, { guards: 4 }]);
      g.rival.troops = 2;
      for (const id of ["house", "camp"]) {
        for (let i = 0; i < 2; i++) joinParty(g.b[1], "guard");
        launchSortie(id);
        orderTarget("town", true);
      }
      const r = g.rival;
      if (
        columns().length !== 2 ||
        new Set(deployedMembers().map((m) => m.personId)).size !== 4 ||
        borderDefense() ||
        stationed(g.b[1], "guard")
      )
        throw Error("duplicate ownership");
      for (
        let i = 0;
        i < 900 && !columns().every((s) => s.phase === "contest");
        i++
      )
        tickRival(0.1);
      const [left, right] = r.defenders;
      // Stagger the two defenders and put one near each column.
      for (const [i, d] of r.defenders.entries()) {
        const s = columns().find((s) => s.id === i + 1);
        d.x = s.units[0].x;
        d.y = s.units[0].y - 50;
        d.cooldown = i ? 1.4 : 0.6;
      }
      tickRival(0.5);
      if (!left.steps || !right.steps || left.target === right.target)
        throw Error("independent movement");
      for (const m of deployedMembers()) lifeById.get(m.personId).hp = 45;
      left.cooldown = 0.2;
      right.cooldown = 1;
      tickRival(0.3);
      if (
        lifeById.get(left.target)?.hp !== 42 ||
        lifeById.get(right.target)?.hp !== 45
      )
        throw Error("independent clocks");
      focusMap(r.x, r.y);
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.otherSorties?.length === 1,
    );
    await run(() => {
      rate = 0;
      if (columns().some((s) => s.queue[0] !== "town"))
        throw Error("queue reload");
    });
    await p.click("#borderButton");
    await p.click('[data-column="1"]');
    await p.screenshot({ path: "columns.png" });
    await p.click("#recallSortie");
    await run(() => {
      const second = g.otherSorties[0],
        r = g.rival;
      if (g.sortie.phase !== "return" || second.target !== "camp")
        throw Error("wrong order");
      const guard = r.defenders[1],
        victim = guard.target;
      lifeById.get(victim).hp = 3;
      guard.cooldown = 0.1;
      tickRival(0.2);
      if (
        second.units.length !== 1 ||
        soldiers() !== 3 ||
        lifeById.has(victim) ||
        guard.target === victim
      )
        throw Error("casualty");
      // Isolate the joint victory scenario before the remaining soldier loses morale.
      r.troops = 0;
      for (let i = 0; i < 500 && columns().length > 1; i++) tickRival(0.1);
      if (stationed(g.b[1], "guard") !== 2 || g.sortie !== second)
        throw Error("return");
      joinParty(g.b[1], "guard");
      launchSortie("camp");
      if (
        second.phase !== "contest" ||
        g.sortie === second ||
        g.sortie.slot === second.slot
      )
        throw Error("shared formation");
      for (let i = 0; i < 3000 && !r.subdued; i++) tickRival(0.5);
      if (
        !r.subdued ||
        columns().some((s) => s.phase !== "hold") ||
        deployedMembers().length !== 2
      )
        throw Error("joint victory");
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.rival?.subdued,
    );
    await p.click("#borderButton");
    await p.click("#rejoinSortie");
    assert.deepEqual(
      await run(() => [
        g.party.length,
        columns().length,
        g.sortie.phase,
        stationed(g.b[1], "guard"),
      ]),
      [1, 1, "hold", 1],
    );
    console.log(
      "PASS two columns, independent defense, save, tabs, casualty, recall",
    );
  } finally {
    await b.close();
  }
})();
