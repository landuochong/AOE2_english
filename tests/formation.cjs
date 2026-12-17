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
      g.b.push(
        [7, 330, 385, 0, { guards: 4 }],
        [9, 360, 270, 0, { troops: { archer: 4 } }],
        [1, 505, 275],
      );
      g.r[3] += 8;
      ui();
      for (let i = 0; i < 4; i++) {
        joinParty(g.b[2], "archer");
        joinParty(g.b[1], "guard");
      }
      partyChanged();
      for (const [i, m] of g.party.entries()) {
        Object.assign(m, { x: 350 + i * 15, y: 485, independent: true });
        chosen.add(m.personId);
      }
      focusMap(510, 465);
      showChoice();
    });
    await p.selectOption("#formation", "line");
    await p.selectOption("#groupNumber", "3");
    await p.click("button:has-text('保存编队')");
    await p.click("#moveSelected");
    const screen = await run(() => [
      innerWidth / 2 + (600 - cx) * S,
      innerHeight / 2 + (485 - cy) * S,
    ]);
    await p.mouse.move(...screen);
    await p.waitForTimeout(180);
    await p.screenshot({ path: "formation-preview.png" });
    await p.mouse.click(...screen);
    await run(() => {
      const end = g.party.map((m) => m.path.at(-1));
      if (
        !g.party.every((m) => m.formation) ||
        new Set(end.map((p) => p[1])).size !== 8 ||
        end.some((p) => Math.abs(p[0] - 600) > 3)
      )
        throw Error("horizontal " + JSON.stringify(end));
      tickParty(0.35);
      save();
    });
    await p.reload();
    await p.waitForFunction(
      () => typeof g !== "undefined" && g?.party?.length === 8,
    );
    await run(() => {
      rate = 0;
      g.standard.formation = "block";
    });
    await p.keyboard.press("3");
    assert.equal(await p.inputValue("#formation"), "line");
    await run(() => {
      if (chosen.size !== 8) throw Error("group");
      for (let i = 0; i < 200; i++) {
        tickParty(0.03);
        const moving = g.party.filter((m) => m.path.length).length;
        if (!moving) break;
        if (moving !== 8 || i === 199) throw Error("arrival " + moving);
      }
      if (g.party.some((m) => m.formation)) throw Error("lingering pace");
      focusMap(525, 470);
      toast("");
    });
    await p.waitForTimeout(140);
    await p.screenshot({ path: "formation.png" });
    await p.selectOption("#formation", "column");
    await run(() => {
      commandChoice("advance", 600, 200);
      const end = g.party.map((m) => m.path.at(-1));
      if (
        end.some((p) => Math.abs(p[0] - 600) > 4) ||
        new Set(end.map((p) => p[1])).size !== 8
      )
        throw Error("turn " + JSON.stringify(end));
      const front = g.party
        .filter((m) => m.kind === "guard")
        .map((m) => m.path.at(-1)[1]);
      if (
        g.party.some(
          (m) => m.kind === "archer" && m.path.at(-1)[1] < Math.max(...front),
        )
      )
        throw Error("front");
      commandChoice("stop");
      if (g.party.some((m) => m.march || m.formation || m.path.length))
        throw Error("stop");
    });
    await p.selectOption("#formation", "loose");
    await run(() => {
      commandChoice("move", 705, 475);
      const pts = g.party.map((m) => m.path.at(-1));
      if (
        pts.some((p) => !onLand(...p)) ||
        new Set(pts.map((p) => p.join())).size !== 8
      )
        throw Error("coast");
      commandChoice("move", 1350, 430, true);
      if (g.party.some((m) => m.path.length < 3 || m.path.at(-1)[0] < 1190))
        throw Error("bridge");
      for (let i = 0; i < 600; i++) tickParty(0.05);
      if (g.party.some((m) => m.x < 1190 || m.path.length))
        throw Error("crossing");
    });
    await p.selectOption("#formation", "block");
    await run(() => {
      commandChoice("patrol", 1510, 450);
      const goal = g.party.map((m) => m.path.at(-1));
      for (let i = 0; i < 400; i++) {
        tickParty(0.03);
        if (g.party.every((m, j) => m.patrolEnds[0] === goal[j])) return;
      }
      throw Error("patrol");
    });
    await run(() => {
      commandChoice("stop");
      g.standard.formation = "column";
      const large = Array.from({ length: 32 }, (_, i) => ({
        kind: "guard",
        x: 315,
        y: 400 + i,
      }));
      const plan = formationPlan(large, 700, 470, false);
      if (!plan || plan.points.some(([x, y]) => x > 900 || !onLand(x, y)))
        throw Error("shore");
      if (
        plan.points.some(([x, y], i) =>
          plan.points
            .slice(i + 1)
            .some(([u, v]) => Math.hypot(x - u, rankScale * (y - v)) < 23.99),
        )
      )
        throw Error("stack");
    });
    console.log(
      "PASS line, simultaneous arrival, save, group recall, column turn, ranks, coastal spread, Shift bridge, patrol",
    );
  } finally {
    await browser.close();
  }
})();
