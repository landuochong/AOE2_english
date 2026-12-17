const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto("file://" + process.cwd() + "/index.html");
    await p.click("#newGame");
    await p.waitForFunction(() => typeof g !== "undefined" && g);
    await p.evaluate(async () => {
      rate = 0;
      g.opening = false;
      g.q = 2;
      g.english = true;
      g.b.push([1, 575, 505]);
      await picture(estatePath(g.n, 1)).decode();
      cx = 575;
      cy = 495;
      z = 2;
      zoom(1);
      g.x = 575;
      g.y = 486;
      ui();
      const saved = c,
        screen = document.createElement("canvas");
      screen.width = screen.height = 300;
      // Discard any file:// sprites from previous frames before synthetic pixel checks.
      for (const layer of depthLayers) layer.canvas.width = 0;
      c = screen.getContext("2d");
      const tile = document.createElement("canvas");
      tile.width = tile.height = 70;
      tile.getContext("2d").fillRect(0, 0, 35, 70);
      const order = [];
      try {
        for (const scale of [0.75, 1, 2]) {
          c.setTransform(
            scale,
            0,
            0,
            scale,
            120 - cx * scale,
            130 - cy * scale,
          );
          c.clearRect(cx - 150, cy - 150, 300, 300);
          beginDepth();
          scenery(75, () => order.push(75));
          scenery(35, () => order.push(35));
          paintScenery();
          at(cx - 20, cy - 42, 1, () => coverImage(tile, 0, 0, 70, 70, 70));
          person(cx, cy + 50, () => order.push(2));
          person(cx, cy, () => {
            order.push(1);
            rect(cx - 15, cy - 35, 50, 35, "red");
          });
          finishDepth();
          const pixel = (x, y) =>
            c.getImageData(
              Math.round(120 + x * scale),
              Math.round(130 + y * scale),
              1,
              1,
            ).data;
          if (pixel(0, -15)[3] > 100 || pixel(25, -15)[3] < 245)
            throw Error("alpha clipping");
          if (pixel(-15, -15)[1] < 80) throw Error("missing outline");
          beginDepth();
          coverImage(tile, cx - 20, cy - 50, 70, 70, cy - 1);
          person(cx, cy, () => rect(cx - 15, cy - 35, 50, 35, "blue"));
          finishDepth();
          if (pixel(0, -15)[2] !== 255) throw Error("front hidden");
        }
        if (order.join() !== Array(3).fill("35,75,1,2").join())
          throw Error("ordering " + order);
      } finally {
        c = saved;
      }
    });
    for (const [name, y] of [
      ["behind", 486],
      ["front", 543],
    ]) {
      await p.evaluate((y) => {
        g.y = y;
      }, y);
      await p.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      await p.screenshot({
        path: "depth-" + name + ".png",
        clip: { x: 410, y: 130, width: 460, height: 420 },
      });
    }
    assert.ok(await p.isVisible("#quest [lang=en]"));
    console.log("PASS depth sorting, alpha mask, outline and zoom");
  } finally {
    await b.close();
  }
})();
