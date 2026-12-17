// Only normal matches queue people. The active slot keeps the original
// study/order format so an existing save resumes at its original deadline.
const trainingLimit = 5;
function trainingCount(state) {
  return (
    Number(
      state?.study?.id === "settler" || troopKinds.includes(state?.order?.kind),
    ) + (state?.lineup?.length || 0)
  );
}
function trainingLock(b) {
  if (trainingCount(b[4]) >= trainingLimit) return "队列已满";
  if (!roomLeft())
    return cap() >= populationLimit ? "全国人口已满" : "需增加住房";
  return "";
}
function activateTraining(state, task, start) {
  const { seconds, ...item } = task;
  state[item.id ? "study" : "order"] = { ...item, start, due: start + seconds };
}
function enqueueTraining(b, task) {
  const state = b[4];
  if (trainingCount(state)) (state.lineup ??= []).push(task);
  else activateTraining(state, task, g.time);
  refreshTraining(b);
}
function nextTraining(state, start) {
  if (!state.lineup?.length) return;
  activateTraining(state, state.lineup.shift(), start);
  if (!state.lineup.length) delete state.lineup;
}
function refreshTraining(b) {
  stock();
  save();
  if (!$("modal").open) return;
  const scroll = $("modal").scrollTop;
  if (b[0]) improvement(b);
  else council(b);
  $("modal").scrollTop = scroll;
}
function dropTraining(b, i) {
  const q = b[4]?.lineup;
  if (!g.b.includes(b) || !q?.[i]) return;
  const [task] = q.splice(i, 1);
  payStandard(task.cost || products[task.kind].cost, "取消排队", 1);
  if (!q.length) delete b[4].lineup;
  settleWaiting();
  refreshTraining(b);
}
function trainingPanel(b) {
  if (!normalMode() || (b[0] && !trainingSites.includes(b[0]))) return "";
  const i = g.b.indexOf(b),
    state = b[4],
    q = state?.lineup || [];
  return `<div class="training"><b>训练队列 · ${trainingCount(state)}/${trainingLimit}</b>
  <small>连续点击可排队，返回地图后开始计时。点击待训项可退料。</small>
  ${q.map((task, n) => `<button class="queued" onclick="dropTraining(g.b[${i}],${n})">${n + 2} · ${task.title || products[task.kind].name} ×</button>`).join("")}
  <div><button id="setRally" onclick="chooseRally(g.b[${i}])">${state?.rally ? "更改" : "设置"}集结点</button>
  ${state?.rally ? `<button id="clearRally" onclick="delete g.b[${i}][4].rally;delete g.b[${i}][4].rallyJob;refreshTraining(g.b[${i}])">取消集结</button>` : ""}</div></div>`;
}
let rallySource = null;
function chooseRally(b) {
  clearChoice();
  rallySource = b;
  $("modal").close();
  toast(
    b[0]
      ? "点击陆地设置集结点 · Esc 取消"
      : "点击陆地集结，点击资源自动采集 · Esc 取消",
  );
}
function placeRally(x, y) {
  const b = rallySource;
  if (!g.b.includes(b)) {
    rallySource = null;
    return;
  }
  const job = b[0] === 0 ? resourceAt(x, y) : null;
  if (job && !onLand(x, y)) [x, y] = trailTile(x, y);
  if (!onLand(x, y) || seaLocked(x))
    return toast("请选择可到达的陆地 · Esc 取消");
  const [u, v] = entrance(b);
  try {
    heroPath(x, y, { x: u, y: v });
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    return toast("无法到达该位置 · Esc 取消");
  }
  b[3] ??= 0;
  (b[4] ??= {}).rally = [x, y];
  if (job) b[4].rallyJob = job;
  else delete b[4].rallyJob;
  rallySource = null;
  save();
  toast(job ? "新村民将自动前往采集" : "新单位将自动前往集结点");
}
// Reserve destinations as well as occupied tiles so a batch can be box-selected.
function rallyDestination([x, y]) {
  const occupied = (g.party || []).map((m) => m.path?.at(-1) || [m.x, m.y]);
  for (let ring = 0; ring <= 5; ring++) {
    const slots = Math.max(1, ring * 6);
    for (let n = 0; n < slots; n++) {
      const angle = (2 * Math.PI * n) / slots;
      const u = Math.round(x + 44 * ring * Math.cos(angle)),
        v = Math.round(y + 32 * ring * Math.sin(angle));
      if (
        onLand(u, v) &&
        !seaLocked(u) &&
        occupied.every(([a, b]) => Math.hypot(a - u, b - v) > 29)
      )
        return [u, v];
    }
  }
  return [x, y];
}
function rallyNewUnit(b, kind) {
  if (!normalMode() || !b[4]?.rally) return;
  syncPeople();
  const home = g.b.indexOf(b),
    villager = kind === "villager";
  const person = (villager ? idlePeople : patrols.get(home))?.findLast(
    (p) => p.kind === kind,
  );
  if (!person) return;
  const [x, y] = entrance(b);
  if (
    villager &&
    b[4].rallyJob &&
    dispatchResource(b[4].rallyJob, [{ personId: person.id, x, y }])
  ) {
    syncPeople();
    return;
  }
  let path;
  try {
    path = heroPath(...rallyDestination(b[4].rally), { x, y });
  } catch (e) {
    if (!e.message.startsWith("Missing land route")) throw e;
    return toast("集结点已无法到达，单位原地待命");
  }
  (g.party ??= []).push({
    kind,
    home,
    personId: person.id,
    x,
    y,
    path,
    independent: true,
    angle: 315,
    steps: 0,
    ...(villager ? { sex: "male" } : {}),
  });
  syncPeople();
}
function paintRallies() {
  if (!normalMode()) return;
  for (const b of g.b) {
    if (!b[4]?.rally) continue;
    const [x, y] = b[4].rally;
    line("#443425", 4, x, y, x, y - 31);
    line("#ffda89", 1, x, y, x, y - 31);
    poly("#ffda89", x, y - 32, x + 22, y - 25, x, y - 17);
    poly(N()[1], x + 1, y - 30, x + 17, y - 25, x + 1, y - 19);
  }
}

function productionTime(task) {
  return task.needsHousing
    ? "等待住房"
    : Math.max(0, Math.ceil(task.due - g.time)) + " 秒";
}
