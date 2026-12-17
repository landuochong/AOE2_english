// Rows follow the game's eight headings. Walking sheets start with an idle pose.
const actors = {};
const workRoles = ["worker", "forester", "quarry", "prospect", "tracking"];
async function loadActors(root) {
  await Promise.all(
    [
      "male",
      "female",
      "farmer",
      "porter",
      "logger",
      "guard",
      "captain",
      "medic",
      "scout",
      "stonehand",
      "goldhand",
      "hunter",
      "timber",
      "stonehaul",
      "goldhaul",
      "meathaul",
      ...workRoles,
    ].map(async (name) => {
      const img = new Image();
      img.src = root + name + ".png";
      await img.decode();
      if (
        img.width !== (workRoles.includes(name) ? 10 : 17) * 192 ||
        img.height !== 8 * 192
      )
        throw Error(name + " atlas dimensions");
      actors[name] = img;
    }),
  );
}
function actorFrame(ctx, name, x, y, angle, phase, size) {
  const frame = workRoles.includes(name)
    ? Math.floor((phase ?? 0) * 10) % 10
    : phase === null
      ? 0
      : 1 + (((Math.floor(phase * 16) % 16) + 16) % 16);
  const anchor = 0.5 + 0.76 / (workRoles.includes(name) ? 2.86 : 2.55);
  if (workRoles.includes(name)) size *= 2.86 / 2.55;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    actors[name],
    frame * 192,
    (Math.round(angle / 45) % 8) * 192,
    192,
    192,
    x - size / 2,
    y - size * anchor,
    size,
    size,
  );
  ctx.restore();
}
