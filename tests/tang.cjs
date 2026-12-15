const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/tang.html");
    await p.waitForSelector("#grid button:nth-child(6)");
    console.log(
      await p.evaluate(() => sprites.map(({ l, t, w, h }) => [l, t, w, h])),
    );
    await p.locator("main").screenshot({ path: "tang.png" });
    await p.click("#scale");
    await p.locator("main").screenshot({ path: "tang-scale.png" });
    await p.click("#grid button:nth-child(6)");
    await p.click("#prev");
    if (!(await p.locator("nav b").innerText()).includes("王府"))
      throw Error("navigation");
    await p.click("#exit");
  } finally {
    await b.close();
  }
})();
