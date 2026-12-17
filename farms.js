// Legacy farms start with a full crop. Count harvests, not deliveries: a
// carrier keeps the last load even if the field is replanted or disabled.
const cropTrips = 20;
function remainingTrips(b) {
  return b[4]?.cropTrips ?? cropTrips;
}
function fallow(b) {
  return normalMode() && b[0] === 2 && remainingTrips(b) === 0;
}
function harvestCrop(b) {
  const left = remainingTrips(b) - 1;
  (b[4] ??= {}).cropTrips = left;
  if (!left && !g.standard.autoSeed) toast("农田已收完，点击农田补种");
}
function sowField(b) {
  if (!g.b.includes(b) || !fallow(b) || offline(b) || g.r[0] < price[2][0])
    return false;
  changeStock("农田补种", 0, -price[2][0]);
  b[4].cropTrips = cropTrips;
  for (const w of workersAt(b)) {
    if (w.phase === "waiting" && !buildingWorker(w)) seekWork(w);
  }
  return true;
}
function autoSeedFields() {
  if (
    !normalMode() ||
    !g.standard.autoSeed ||
    !count(6) ||
    g.r[0] < price[2][0]
  )
    return;
  let changed = false;
  for (const b of g.b) {
    if (
      !fallow(b) ||
      !workersAt(b).some(
        (w) => !w.recall && !w.jobs?.length && w.nextSite == null,
      )
    )
      continue;
    if (sowField(b)) changed = true;
  }
  if (changed) {
    stock();
    save();
  }
}
function farmPanel(b) {
  if (!normalMode() || ![2, 6].includes(b[0])) return "";
  const cost = price[2][0];
  const enabled = !!g.standard.autoSeed;
  const farm = b[0] === 2;
  const info = farm
    ? "本轮剩余 " + remainingTrips(b) + " / " + cropTrips + " 趟"
    : "完好农田 " +
      count(2) +
      " 块 · 待补种 " +
      g.b.filter((t) => fallow(t) && !offline(t)).length +
      " 块";
  const action = farm
    ? fallow(b)
      ? '<button class="gold" id="sowField" ' +
        (g.r[0] < cost ? "disabled" : "") +
        ">" +
        (g.r[0] < cost ? "木材不足" : "立即补种") +
        "</button>"
      : ""
    : '<button id="autoSeed" aria-pressed="' +
      enabled +
      '">' +
      (enabled ? "关闭" : "开启") +
      "自动补种</button>";
  const note = !enabled
    ? "自动补种已关闭，可在风车开启"
    : !count(6)
      ? "风车停用，自动补种暂停"
      : g.r[0] < cost
        ? "自动补种等待木材"
        : "自动补种已开启";
  return (
    '<div class="castleOrders" id="cropReport"><b>' +
    info +
    "</b>" +
    action +
    "<small>每次补种消耗 " +
    cost +
    " 木材，可再收获 " +
    cropTrips +
    " 趟。" +
    note +
    "。自动补种只处理仍有村民耕种的农田。</small></div>"
  );
}
function bindFarms(b) {
  if ($("sowField"))
    $("sowField").onclick = () => {
      if (sowField(b)) {
        stock();
        save();
      }
      improvement(b);
    };
  if ($("autoSeed"))
    $("autoSeed").onclick = () => {
      g.standard.autoSeed = !g.standard.autoSeed;
      save();
      improvement(b);
    };
}
