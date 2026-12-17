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
      g.r[1] = 1000;
      council();
    });
    for (let i = 0; i < 4; i++) await p.click('[data-study="settler"]');
    assert.ok(await p.isDisabled('[data-study="settler"]'));
    assert.deepEqual(
      await run(() => [roomLeft(), reservedBeds(), g.r[1]]),
      [0, 4, 800],
    );
    await p.locator(".queued").nth(1).click();
    assert.deepEqual(
      await run(() => [roomLeft(), reservedBeds(), g.r[1]]),
      [1, 3, 850],
    );
    await p.screenshot({ path: "training.png" });
    await p.click("#setRally");
    await run(() => click(605, 550));
    assert.deepEqual(await run(() => g.b[0][4].rally), [605, 550]);
    await p.reload();
    await p.waitForFunction(() => typeof g !== "undefined" && g?.standard);
    await run(() => {
      rate = 0;
      if (reservedBeds() !== 3) throw Error("reservations lost");
      g.time += 65;
      tickStudies();
      for (let i = 0; i < 150; i++) tickParty(0.1);
      if (
        g.r[3] !== 7 ||
        reservedBeds() ||
        g.party.length !== 3 ||
        g.party.some(
          (m) => m.path.length || Math.hypot(m.x - 605, m.y - 550) > 49,
        ) ||
        new Set(g.party.map((m) => m.x + "," + m.y)).size !== 3
      )
        throw Error("villager rally " + JSON.stringify(g.party));
      g.b.push([1, 320, 380], [7, 545, 520]);
      g.r[0] = 1000;
      improvement(g.b.at(-1));
    });
    for (const kind of ["guard", "spear", "guard", "guard", "spear"])
      await p.click('[data-make="' + kind + '"]');
    assert.ok(await p.isDisabled('[data-make="spear"]'));
    await p.click("#cancelOrder");
    assert.deepEqual(
      await run(() => [g.b.at(-1)[4].order.kind, g.r[1], reservedBeds()]),
      ["spear", 640, 4],
    );
    await p.click("#setRally");
    await run(() => contextOrder(470, 530));
    await run(() => {
      g.time += 140;
      tickOrders();
      for (let i = 0; i < 180; i++) tickParty(0.1);
      const army = g.party.filter((m) => m.kind !== "villager");
      if (
        army.length !== 4 ||
        army.some((m) => m.path.length || !m.independent) ||
        reservedBeds() ||
        g.r[3] !== 11 ||
        new Set(g.party.map((m) => m.personId)).size !== 7 ||
        soldiers() !== 4
      )
        throw Error("troop rally " + JSON.stringify(army));
      improvement(g.b.at(-1));
    });
    await p.click("#clearRally");
    assert.ok(await run(() => !g.b.at(-1)[4].rally));
    await run(() => {
      $("modal").close();
      council();
    });
    await p.click("#setRally");
    await run(() => {
      const town = g.b[0],
        f = visibleGold()[0];
      click(f.x, f.y - 10);
      if (town[4].rallyJob?.kind !== 4) throw Error("mining rally");
      startStudy(town, "settler");
      g.time += 21;
      tickStudies();
      if (!g.workers.some((w) => w.gold && w.direct?.kind === 4))
        throw Error("no miner");
      for (let i = 0; i < 550; i++) tickWorkers(0.1);
      if (g.standard.gold <= 50) throw Error("no deposit");
    });
    console.log(
      "PASS population, queue limit, cancellation and refund, reload, mixed training, individual rally destinations",
    );
  } finally {
    await browser.close();
  }
})();
