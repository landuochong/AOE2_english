const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 840 } });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#standardGame");
    await p.waitForFunction(() => g?.standard);
    await p.evaluate(async () => {
      rate = 0;
      for (let n = 0; n < 3; n++)
        for (let k = 22; k <= 27; k++) {
          const img = new Image();
          img.src = estatePath(n, k);
          await img.decode();
        }
    });
    for (const width of [360, 768, 1366]) {
      await p.setViewportSize({ width, height: 840 });
      assert.equal(await p.locator("#goldStock").textContent(), "黄金 50");
      assert.ok(
        await p.locator("#stock").evaluate((el) =>
          [...el.children].every((item) => {
            const rect = item.getBoundingClientRect();
            return (
              rect.left >= 0 &&
              rect.right <= innerWidth &&
              item.scrollWidth <= item.clientWidth + 1
            );
          }),
        ),
        "资源栏溢出 " + width,
      );
    }
    await p.screenshot({ path: "standard-start.png" });
    await p.click(".ageActions button:first-child");
    assert.equal(await p.locator("#reserves input").count(), 4);
    await p.keyboard.press("Escape");
    await p.click(".ageActions button:last-child");
    assert.equal(await p.locator(".ageColumn").count(), 4);
    await p.screenshot({ path: "standard-tree.png" });
    await p.click("#techBook header button");
    await p.evaluate(() => {
      g.autoLabor.enabled = false;
      if (
        !buildingLock(2) ||
        !buildingLock(15) ||
        !studyLock(g.b[0], "advance")
      )
        throw Error("missing prerequisite");
      const lot = nearestLot(50, 1100, 550, 360, null, 4);
      beginBuild(4, lot.x, lot.y);
      if (!g.build?.delegated || heroBuilding()) throw Error("builder");
      tickBuild(200);
      const w = dispatchWorker(g.b.at(-1), true);
      for (let i = 0; i < 900 && g.standard.gold === 50; i++) tickWorkers(0.1);
      if (g.standard.gold !== 60) throw Error(JSON.stringify(w));
      if ($("goldStock").textContent !== "黄金 60")
        throw Error("采金后余额未刷新");
      startStudy(g.b[0], "settler");
      save();
    });
    await p.reload();
    await p.waitForFunction(() => g?.standard);
    await p.evaluate(() => {
      rate = 0;
      const town = g.b[0];
      if (town[4]?.study?.id !== "settler") throw Error("resume");
      g.time += 21;
      tickStudies();
      if (g.r[3] !== 5) throw Error("population");
      g.r = [5000, 5000, 5000, 5];
      g.standard.gold = 2500;
      function build(k) {
        const lot = nearestLot(0, 1150, 575, 352, null, k);
        if (!lot) throw Error("lot " + k);
        beginBuild(k, lot.x, lot.y);
        if (!g.build)
          throw Error("blocked " + k + " " + $("toast").textContent);
        tickBuild(300);
        return g.b.at(-1);
      }
      function study(b, id) {
        if (studyLock(b, id)) throw Error(id + " " + studyLock(b, id));
        startStudy(b, id);
        g.time += 110;
        tickStudies();
      }
      build(6);
      build(7);
      study(town, "advance");
      const range = build(9);
      build(11);
      if (!blockedOrder(range, "crossbow")) throw Error("premature");
      study(town, "advance");
      startStudy(range, "bows");
      if (!studyLock(range, "bows")) throw Error("duplicate");
      cancelStudy(range);
      $("modal").close();
      if (g.standard.gold !== 2420) throw Error("refund");
      study(range, "bows");
      if (blockedOrder(range, "crossbow"))
        throw Error(blockedOrder(range, "crossbow"));
      const academy = build(17),
        shop = build(22);
      startOrder(shop, "cart");
      g.time += 100;
      tickOrders();
      if (!machines("cart")) throw Error("cart");
      const branchTown = build(21);
      study(town, "advance");
      if (branchTown[3] !== 3) throw Error("age");
      study(academy, "tower");
      study(academy, "keep");
      if (build(5)[3] !== 2) throw Error("tower");
      const shopfront = build(10),
        gold = g.standard.gold,
        pop = g.r[3];
      market(shopfront);
      document.querySelector('[data-exchange="3-0"]').click();
      if (g.standard.gold !== gold - 50 || pop !== g.r[3])
        throw Error("gold sale");
      document.querySelector('[data-exchange="1-3"]').click();
      if (g.standard.gold !== gold - 13 || pop !== g.r[3])
        throw Error("gold purchase");
      $("modal").close();
      ledger();
      const report = $("ledger").innerText;
      if (
        !report.includes("黄金") ||
        report.includes("NaN") ||
        !report.includes(String(g.standard.gold))
      )
        throw Error(report);
      $("modal").close();
      build(26);
      g.time += 179;
      tickStudies();
      if (g.standard.won) throw Error("early win");
      g.time += 1;
      tickStudies();
      if (!g.standard.won) throw Error("no win");
    });
    await p.screenshot({ path: "standard-won.png" });
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
