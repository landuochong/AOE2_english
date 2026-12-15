const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1350, height: 870 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/centers.html");
    const ready = async () =>
      p.evaluate(async () => {
        const imgs = [...document.querySelectorAll("#grid img")];
        await Promise.all(imgs.map((im) => im.decode()));
        return imgs.length;
      });
    assert.equal(await ready(), 18);
    await p.locator("main").screenshot({ path: "centers.png" });
    for (const [n, id] of ["tang", "franks", "byzantium"].entries()) {
      await p
        .locator("#filters button")
        .nth(n + 1)
        .click();
      assert.equal(await ready(), 6);
      if (n) await p.locator("main").screenshot({ path: id + ".png" });
      await p.locator("#grid button").last().click();
      assert.ok(
        (await p.locator("#alpha").getAttribute("href")).endsWith(
          id + "/sprite-6.png",
        ),
      );
      await p.click("#prev");
      assert.ok(
        (await p.locator("nav a[target]").getAttribute("href")).endsWith(id + "/5.png"),
      );
      await p.click("#exit");
    }
    await p.locator("#filters button").first().click();
    await p.click("#scale");
    await ready();
    await p.locator("main").screenshot({ path: "centers-scale.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log("PASS 18 sprites, nation filters, zoom, downloads, mobile");
  } finally {
    await browser.close();
  }
})();
