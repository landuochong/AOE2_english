const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    await page.goto("file://" + process.cwd() + "/index.html");
    await page.click("#newGame");
    await page.evaluate(async () => {
      rate = 0;
      const screen = document.createElement("canvas");
      screen.width = 1280;
      screen.height = 720;
      screen.style.cssText =
        "position:fixed;inset:0;z-index:99999;width:1280px;height:720px";
      document.body.append(screen);
      const sites = [
        [7, 101, 136, 0, { guards: 1, troops: { spear: 1 } }],
        [8, 320, 136, 1, { troops: { rider: 1, cavalry: 1 } }],
        [9, 539, 136, 1, { troops: { archer: 1, crossbow: 1 } }],
        [15, 172, 304, 1, { catapult: true, cart: true }],
      ];
      window.paintPreview = (t) => {
        const prev = c;
        c = screen.getContext("2d");
        try {
          c.setTransform(2, 0, 0, 2, 0, 0);
          rect(0, 0, 640, 360, c.createPattern(sprites.grass[0], "repeat"));
          for (const b of sites) {
            house(b[0], b[1], b[2], N()[1], t);
            drawWorkshop(b, t);
          }
          house(5, 537, 304, "#563636", t);
          roadScene(
            537,
            304,
            Math.floor((t + 0.8) / 2) * 0.245,
            t,
            t,
            true,
            true,
            true,
          );
        } finally {
          c = prev;
        }
      };
      paintPreview(0);
      await picture("art/ram.png").decode();
      await Promise.all(
        [...Object.values(patrolSkins), "cart", "wagon"].map(async (key) => {
          const im = picture("art/patrol/" + key + ".png");
          await im.decode();
          if (
            key !== "cart" &&
            key !== "wagon" &&
            (im.naturalWidth !== 1728 || im.naturalHeight !== 1536)
          )
            throw Error(key);
        }),
      );
    });
    assert.equal(await page.evaluate(() => Object.keys(patrolSkins).length), 6);
    const dir = process.env.PATROL_FRAMES;
    for (let i = 0; i < (dir ? 128 : 1); i++) {
      await page.evaluate((t) => paintPreview(t), dir ? i / 16 : 6.68);
      await page.screenshot({
        path: dir
          ? dir + "/" + String(i).padStart(3, "0") + ".png"
          : "patrol.png",
      });
    }
    console.log("PASS patrol sheets, wagon and deployment");
  } finally {
    await browser.close();
  }
})();
