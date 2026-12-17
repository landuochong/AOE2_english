const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 820 } });
    p.setDefaultTimeout(6500);
    p.on("pageerror", (e) => {
      throw e;
    });
    const run = (f) => p.evaluate(f);
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#rangerMode");
    await p.click("#standardGame");
    await run(() => {
      rate = 0;
      g.b.push([7, 340, 415, 0, { guards: 3 }]);
      g.r[3] += 3;
      ui();
      focusMap(490, 440);
      startGather(1);
    });
    await p.waitForFunction(
      () => partyTargets.filter((t) => t.kind === "guard").length === 3,
    );
    const before = await run(() => cx);
    await p.mouse.move(1279, 400);
    await p.waitForFunction((start) => cx > start + 6, before);
    await p.mouse.move(600, 350);
    await run(() => focusMap(490, 440));
    const screen = ([x, y]) =>
      p.evaluate(([x, y]) => [640 + (x - cx) * S, 410 + (y - cy) * S], [x, y]);
    const units = await run(() =>
      partyTargets
        .filter((t) => t.kind === "guard")
        .map((t) => [t.x, t.y - 20]),
    );

    await p.mouse.move(...(await screen([units[0][0] - 12, units[0][1] - 24])));
    await p.mouse.down();
    await p.mouse.move(...(await screen([units[1][0] + 8, units[1][1] + 24])), {
      steps: 6,
    });
    await p.mouse.up();

    assert.deepEqual(
      await run(() => [chosen.size, g.party?.length || 0, !!g.job]),
      [2, 0, true],
    );
    await p.click("#unitOrders button:has-text('保存编队')");
    const right = async (xy) =>
      p.mouse.click(...(await screen(xy)), { button: "right" });
    await right([420, 530]);
    await p.keyboard.down("Shift");
    await right([585, 535]);
    await p.keyboard.up("Shift");
    assert.ok(
      await run(
        () =>
          g.party?.length === 2 &&
          g.party.every((m) => m.independent && m.path.length >= 2) &&
          g.job &&
          !combatParty(),
      ),
    );
    await p.waitForTimeout(150);
    await p.screenshot({ path: "commands.png" });
    await p.keyboard.press("Escape");
    assert.ok(await run(() => !!g.job && !chosen.size));
    const last = await run(() => {
      const u = partyTargets.find((t) => t.kind === "guard" && !t.unit);
      return [u.x, u.y - 18];
    });
    await p.mouse.click(...(await screen(last)));
    await right([440, 350]);
    await run(() => {
      if (g.party.length !== 3) throw Error("split");
      tickParty(0.1);
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.party?.length === 3,
    );
    await run(() => {
      rate = 0;
      for (let i = 0; i < 120; i++) tickParty(0.1);
    });
    assert.ok(
      await run(
        () =>
          g.party.every(
            (m, i) =>
              !m.path.length && Math.abs(m.y - (i === 2 ? 350 : 535)) < 3,
          ) && !!g.job,
      ),
    );
    await p.keyboard.press("1");
    assert.equal(await run(() => chosen.size), 2);
    await p.click("#unitOrders button:has-text('停止')");
    await run(() => {
      focusMap(g.rival.x, g.rival.y);
    });
    await right(await run(() => [g.rival.x, g.rival.y - 15]));
    assert.deepEqual(
      await run(() => [
        g.sortie?.units.length,
        g.party.length,
        g.party[0].independent,
        chosen.size,
      ]),
      [2, 1, true, 0],
    );
    const workerId = await run(() => {
      watchingColumn = null;
      focusMap(490, 440);
      g.b.push([2, 422, 400]);
      const w = dispatchWorker(g.b.at(-1));
      w.x = 410;
      w.y = 360;
      return w.personId;
    });
    await p.waitForFunction(() => partyTargets.some((t) => t.worker));
    const xy = await run(() => {
      const t = partyTargets.find((t) => t.worker);
      return [t.x, t.y - 18];
    });
    await p.mouse.click(...(await screen(xy)));
    assert.equal(await run(() => g.workers.length), 1);
    await p.click("#moveSelected");
    await p.mouse.click(...(await screen([480, 530])));
    assert.deepEqual(
      await run(() => [
        g.workers.length,
        g.party.at(-1).personId,
        g.party.at(-1).independent,
        !!g.job,
      ]),
      [0, workerId, true, true],
    );
    console.log(
      "PASS selection without side effects, two independent routes, Shift queue, job, reload, group recall, selected sortie",
    );
  } finally {
    await b.close();
  }
})();
