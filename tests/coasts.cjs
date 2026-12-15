const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 980 } });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    const run = (fn) => p.evaluate(fn);
    for (let i = 0; i < 5; i++) {
      await p.locator("#realMaps button").nth(i).click();
      if (i === 0) {
        await p.fill("#worldSeed", "377");
        await p.press("#worldSeed", "Tab");
        await p.screenshot({ path: "seaways.png" });
      }
      await run(() => {
        const thumb = document.createElement("canvas");
        thumb.width = 632;
        thumb.height = 181;
        thumb.getContext("2d").drawImage($("preview"), 0, 0, 632, 181);
        const panel = document.createElement("article");
        panel.style =
          "background:#172e28;padding:14px;color:#ffdf9b;font:bold 20px system-ui";
        panel.append(landscapes[landscape][0], thumb);
        thumb.style = "display:block;margin-top:8px;border-radius:6px";
        panel.className = "test-preview";
        panel.hidden = true;
        $("start").append(panel);
      });
    }
    await run(() => {
      const list = document.createElement("div");
      list.id = "coast-preview";
      for (const el of document.querySelectorAll(".test-preview")) {
        el.hidden = false;
        list.append(el);
      }
      $("start").prepend(list);
      list.style = "width:660px;background:#162923";
    });
    await p.setViewportSize({ width: 1360, height: 1600 });
    await p.locator("#coast-preview").screenshot({ path: "coastal-maps.png" });
    await run(() => $("coast-preview").remove());
    await p.click("#newGame");
    await p.reload();
    await p.waitForFunction(() => g?.map === 17);
    for (let id = 13; id <= 17; id++)
      for (let size of [0, 1, 2, 3, 4]) {
        const result = await p.evaluate(
          ([id, size]) => {
            newGame(0, id, {
              size,
              seed: 377 + size,
              rich: 1,
              others: 7,
              fog: true,
              nomad: true,
            });
            rate = 0;
            if (!foundable(...startingTown))
              throw Error(
                "invalid town " +
                  id +
                  JSON.stringify([
                    startingTown,
                    sites.map((s) => [s.x, s.y]),
                    blockingTrees(...startingTown, branch),
                    missions.filter((m) => m[4]).map((m) => m.slice(4)),
                  ]),
              );
            settle(...startingTown);
            for (const m of missions)
              if (m[4]) landRoute(g.x, g.y, m[4], m[5], true);
            for (const { x, y } of neighbors) landRoute(g.x, g.y, x, y, true);
            for (const [x, y, a, b] of ferries) landRoute(g.x, g.y, a, b, true);
            for (const i of [0, 1, 2, 3]) {
              startGather(i);
              tickGather(999);
            }
            const gathered = [...g.r];
            select(1);
            findLot(4);
            if (!suggestion) throw Error("No building lot " + id + " " + size);
            click(suggestion.x, suggestion.y);
            tickBuild(1000);
            if (!count(1)) throw Error("House failed");
            return [
              id,
              size,
              terrain.length,
              ferries.length,
              neighbors.length,
              gathered,
            ];
          },
          [id, size],
        );
        console.log(result);
        assert.equal(result[4], 7);
        assert.deepEqual(result[5], [30, 40, 15, 1]);
      }
  } finally {
    await b.close();
  }
})();
