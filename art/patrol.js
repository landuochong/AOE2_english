// Columns are idle + one eight-frame stride. Rows start at east, counterclockwise.
const patrolSkins = {
  guard: "foot",
  spear: "spear",
  archer: "bow",
  crossbow: "cross",
  rider: "light",
  cavalry: "horse",
};
function patrolSprite(kind, x, y, angle, distance, size = 1) {
  const skin = patrolSkins[kind];
  if (!skin) return false;
  const im = picture("art/patrol/" + skin + ".png");
  if (!im.naturalWidth) return false;
  if (typeof depthScene !== "undefined" && depthScene) {
    person(x, y, () => patrolSprite(kind, x, y, angle, distance, size));
    return true;
  }
  const riding = kind === "rider" || kind === "cavalry";
  const width = (riding ? 104 : 77) * size;
  const stride = riding ? 52 : 31;
  const column =
    distance == null
      ? 0
      : 1 + (Math.floor((Math.abs(distance) * 8) / (stride * size)) % 8);
  const row = ((Math.round(angle / 45) % 8) + 8) % 8;
  shadow(x, y, (riding ? 29 : 13) * size, (riding ? 9 : 5) * size, 0.58);
  c.drawImage(
    im,
    column * 192,
    row * 192,
    192,
    192,
    x - width / 2,
    y - width * (riding ? 0.718 : 0.854),
    width,
    width,
  );
  return true;
}
// Signed along-route coordinates are converted to cumulative travel at each turn.
function patrolDistance(phase, span) {
  const leg = Math.floor((phase + Math.PI / 2) / Math.PI);
  return (leg * 2 + 1 + (leg % 2 ? -1 : 1) * Math.sin(phase)) * span;
}
