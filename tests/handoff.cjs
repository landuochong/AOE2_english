const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.setDefaultTimeout(18000);
    page.on("pageerror", (e) => {
      throw e;
    });
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#newGame");
    await page.waitForFunction(() => typeof g !== "undefined" && g);
    await page.evaluate(() => {
      g.opening = false;
      g.english = true;
      g.q = 9;
      g.r = [800, 800, 800, 3];
      g.b.push(
        [1, 395, 423],
        [3, 315, 365],
        [2, 440, 520],
        [4, 510, 168],
        [5, 685, 490],
      );
      rate = 28;
      ui();
      click(M()[4], M()[5] - 22);
    });
    await page.waitForFunction(() => g.q === 10);
    assert.match(await page.innerText("#quest [lang=en]"), /settlers/);
    await page.getByRole("button", { name: "接应移民" }).click();
    await page.evaluate(() => {
      click(M()[4], M()[5] - 22);
    });
    await page.waitForFunction(() => g.build?.automatic && g.build.k === 6);
    await page.evaluate(() => {
      rate = 0;
      home();
      toast("");
      walkTo(636, 455);
    });
    await page.waitForFunction(() => g.walk?.length > 0);
    await page.screenshot({ path: "steward-building.png" });
    await page.evaluate(() => {
      rate = 16;
    });
    await page.waitForFunction(() => g.q === 14);
    await page.evaluate(() => {
      rate = 0;
      toast("");
    });
    assert.deepEqual(
      await page.evaluate(() => [g.x, g.y, count(6), count(10), !!g.build]),
      [636, 455, 1, 1, false],
    );
    assert.match(await page.innerText("#quest [lang=en]"), /Trade/);
    await page.screenshot({ path: "steward-trading.png" });
    console.log(
      "PASS chapter boundary, escort, autonomous construction and player trade",
    );
  } finally {
    await browser.close();
  }
})();
