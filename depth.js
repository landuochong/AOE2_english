// All depths are world-space foot coordinates. Keep the same ordering at every zoom.
let depthScene = null;
function beginDepth() {
  depthScene = {
    scenery: [],
    people: [],
    masks: [],
    origin: c.getTransform(),
    inverse: c.getTransform().inverse(),
  };
}
function scenery(y, paint) {
  depthScene.scenery.push({ y, paint });
}
function paintScenery() {
  for (const item of depthScene.scenery.sort((a, b) => a.y - b.y)) item.paint();
}
function person(x, y, paint, compact = false) {
  if (!depthScene) return paint();
  depthScene.people.push({ x, y, paint, compact });
}
// Save the actual image transform, including a falling tree's rotation.
function coverImage(im, x, y, w, h, foot) {
  if (!depthScene) return;
  const m = depthScene.inverse.multiply(c.getTransform());
  const cx = m.a * (x + w / 2) + m.c * (y + h / 2) + m.e;
  const cy = m.b * (x + w / 2) + m.d * (y + h / 2) + m.f;
  const rx = (Math.abs(m.a * w) + Math.abs(m.c * h)) / 2;
  const ry = (Math.abs(m.b * w) + Math.abs(m.d * h)) / 2;
  depthScene.masks.push({
    im,
    x,
    y,
    w,
    h,
    m,
    alpha: c.globalAlpha,
    foot: foot + m.f,
    cx,
    cy,
    rx,
    ry,
  });
}

// Only composite the small area around an overlapping actor. No pixel readback
// (file:// images taint canvas), no full-screen buffers per tree or unit.
const depthLayers = Array.from({ length: 3 }, () =>
  document.createElement("canvas").getContext("2d"),
);
let drawingBody = false;
function finishDepth() {
  const scene = depthScene;
  depthScene = null;
  // Index masks by horizontal strip only for crowded frames. Keep their
  // original drawing order within each strip for translucent edges.
  const strips = scene.people.length > 20 ? new Map() : null;
  if (strips)
    for (const mask of scene.masks) {
      const last = Math.floor((mask.cx + mask.rx + 62) / 128);
      for (let i = Math.floor((mask.cx - mask.rx - 62) / 128); i <= last; i++) {
        let list = strips.get(i);
        if (!list) strips.set(i, (list = []));
        list.push(mask);
      }
    }
  for (const unit of scene.people.sort((a, b) => a.y - b.y)) {
    const { x, y, paint } = unit;
    if (
      Math.abs(x - cx) > innerWidth / 2 / S + 80 ||
      Math.abs(y - cy) > innerHeight / 2 / S + 120
    )
      continue;
    const masks = strips ? strips.get(Math.floor(x / 128)) || [] : scene.masks;
    const margin = unit.compact ? 34 : 62;
    const covers = masks.filter(
      (p) =>
        p.foot > y &&
        Math.abs(x - p.cx) < p.rx + margin &&
        (unit.compact
          ? Math.abs(y - 24 - p.cy) < p.ry + 42
          : Math.abs(y - 36 - p.cy) < p.ry + 70),
    );
    if (!covers.length) {
      paint();
      continue;
    }
    const scale = Math.min(3, Math.max(1, Math.ceil(scene.origin.a)));
    const side = 144 * scale,
      left = x - 72,
      top = y - 110;
    const [body, mask, rim] = depthLayers;
    for (const layer of depthLayers) {
      if (layer.canvas.width !== side)
        layer.canvas.width = layer.canvas.height = side;
      layer.resetTransform();
      layer.globalCompositeOperation = "source-over";
      layer.globalAlpha = 1;
      layer.clearRect(0, 0, side, side);
    }
    const main = c;
    body.save();
    body.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    try {
      c = body;
      drawingBody = true;
      paint();
    } finally {
      drawingBody = false;
      c = main;
      body.restore();
    }
    for (const p of covers) {
      mask.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
      const { a, b, c: skew, d, e, f } = p.m;
      mask.transform(a, b, skew, d, e, f);
      mask.globalAlpha = p.alpha;
      mask.drawImage(p.im, p.x, p.y, p.w, p.h);
    }
    rim.globalCompositeOperation = "destination-out";
    rim.drawImage(mask.canvas, 0, 0);
    c.drawImage(rim.canvas, left, top, 144, 144);
    rim.clearRect(0, 0, side, side);
    rim.globalCompositeOperation = "source-over";
    // Expand the silhouette, hollow out its centre and clip it to opaque scenery.
    const r = Math.max(1, Math.round(scale * 1.35));
    for (const [dx, dy] of [
      [r, 0],
      [-r, 0],
      [0, r],
      [0, -r],
    ])
      rim.drawImage(body.canvas, dx, dy);
    rim.globalCompositeOperation = "source-in";
    rim.fillStyle = "#ffdf83";
    rim.fillRect(0, 0, side, side);
    rim.globalCompositeOperation = "destination-out";
    rim.globalAlpha = 0.78;
    rim.drawImage(body.canvas, 0, 0);
    rim.globalAlpha = 1;
    rim.globalCompositeOperation = "destination-in";
    rim.drawImage(mask.canvas, 0, 0);
    body.globalCompositeOperation = "destination-out";
    body.drawImage(mask.canvas, 0, 0);
    c.drawImage(body.canvas, left, top, 144, 144);
    c.drawImage(rim.canvas, left, top, 144, 144);
  }
}
