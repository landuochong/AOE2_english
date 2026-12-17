// Repeatable shared-road stress test. Only this page's temporary state is affected.
const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      deviceScaleFactor: Number(process.env.DPR || 1),
      viewport: { width: 1280, height: 800 },
    });
    page.on("pageerror", (e) => {
      throw e;
    });
    await page.goto(
      "file://" +
        process.cwd() +
        "/index.html" +
        (process.env.GL ? "?webgl=1" : ""),
    );
    await page.click("#standardGame");
    await page.evaluate(() => {
      g.autoLabor.enabled = false;
      g.b.push([4, 692, 264]);
      const times = {};
      for (const key of [
        "frame",
        "residents",
        "finishDepth",
        "paintScenery",
        "tickWorkers",
        "drawGrove",
        "save",
      ]) {
        const original = window[key];
        window[key] = function (...args) {
          const begin = performance.now();
          const result = original(...args);
          times[key] = (times[key] || 0) + performance.now() - begin;
          return result;
        };
      }
      window.crowd = async (n) => {
        g.r[3] = n + 1;
        const road = makeRoute([
          [692, 288],
          [694, 340],
          [609, 408],
          [575, 412],
          [440, 488],
          [249, 319],
          [692, 288],
        ]);
        g.workers = Array.from({ length: n }, (_, i) => ({
          site: 1,
          phase: "haul",
          route: road,
          item: 2,
          amount: 15,
          t: (i % 30) / 10,
          x: 692,
          y: 288,
          face: 225,
        }));
        ui();
        const next = () => new Promise(requestAnimationFrame);
        for (let j = 0; j < 12; j++) await next();
        for (const k of Object.keys(times)) times[k] = 0;
        const frames = [];
        let last = await next();
        for (let j = 0; j < 60; j++) {
          const t = await next();
          frames.push(t - last);
          last = t;
        }
        const fps = 60000 / frames.reduce((a, b) => a + b);
        return {
          n,
          dpr: devicePixelRatio,
          gpuTerrain: !!document.querySelector("#terrainGL:not([hidden])"),
          fps: +fps.toFixed(1),
          p95: +frames.sort((a, b) => a - b)[56].toFixed(1),
          ...Object.fromEntries(
            Object.entries(times).map(([k, t]) => [k, +(t / 61).toFixed(2)]),
          ),
        };
      };
    });
    if (process.env.GL) await page.screenshot({ path: "gl-start.png" });
    for (const n of [3, 60, 150])
      console.log(JSON.stringify(await page.evaluate((n) => crowd(n), n)));
  } finally {
    await browser.close();
  }
})();
