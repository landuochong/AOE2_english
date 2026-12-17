// Legacy sites keep their primary builder on the site itself. Helper clocks
// share the same elapsed time so arriving late never credits earlier work.
function builders() {
  return worksites().flatMap((site) => [site, ...(site.helpers || [])]);
}
function selectedBuilders() {
  return chosenMembers()
    .filter((m) => m.kind === "villager")
    .map((m) => m.personId);
}
function worksiteAt(x, y) {
  let best,
    distance = Infinity;
  for (const site of worksites()) {
    const d = Math.hypot(x - site.x, (y - site.y + 12) * 1.4);
    if (d < 60 && d < distance) {
      best = site;
      distance = d;
    }
  }
  return best;
}
function builderRoute(builder, x, y) {
  const origin = [builder.x, builder.y],
    door = townDoor(x, y);
  // Paths through the central square in the original valley use its gate.
  if (
    !coastalMap() &&
    door[0] === 575 &&
    Math.hypot(builder.x - door[0], builder.y - door[1]) < 160 &&
    Math.hypot(x - door[0], y - door[1]) < 210
  ) {
    const local = pathTo(x, y, door),
      approach = makeRoute([origin, door]);
    return {
      legs: [...approach.legs, ...local.legs],
      length: approach.length + local.length,
    };
  }
  return makeRoute([origin, ...heroPath(x, y, builder)]);
}
function attachBuilder(task, worker) {
  task.personId = worker.personId;
  if (g.workers.includes(worker)) task.borrowed = true;
  if (g.party) g.party = g.party.filter((m) => m.personId !== worker.personId);
}
// One full builder plus half a builder for every additional arrival.
// Solve for the finish time at each change of rate, including simultaneous arrivals.
function crewFinish(site) {
  const arrivals = [site.travel, ...site.helpers.map((h) => h.arrival)].sort(
    (a, b) => a - b,
  );
  let left = (site.work ?? duration[site.k]) - (site.credit || 0);
  for (let i = 0; i < arrivals.length; i++) {
    const rate = 1 + i * 0.5;
    const end = arrivals[i] + left / rate;
    if (i + 1 === arrivals.length || end <= arrivals[i + 1]) return end;
    left -= (arrivals[i + 1] - arrivals[i]) * rate;
  }
}
function finishTime(site) {
  return (
    site.finishAt ??
    site.travel + (site.work ?? duration[site.k]) - (site.credit || 0)
  );
}
function siteProgress(site) {
  const t = site.t;
  let first = site.travel,
    total = Math.max(0, t - first);
  if (site.helpers) {
    for (const h of site.helpers) {
      first = Math.min(first, h.arrival);
      total += Math.max(0, t - h.arrival);
    }
    total = (total + Math.max(0, t - first)) * 0.5;
  }
  return Math.min(
    1,
    (total + (site.credit || 0)) / (site.work ?? duration[site.k]),
  );
}
function recallHelpers(index) {
  const site = worksites()[index];
  if (!site?.helpers) return;
  const work = site.work ?? duration[site.k];
  // Keep completed work in single-builder seconds, excluding the primary's
  // contribution which continues to be computed from its original arrival.
  site.credit = Math.max(
    0,
    siteProgress(site) * work - Math.max(0, site.t - site.travel),
  );
  releaseHelpers(site);
  delete site.helpers;
  delete site.finishAt;
  ui();
  save();
  toast("帮工已撤回，保留施工进度");
}
function addHelpers(site, ids) {
  if (!ids.length) return 0;
  const wanted = new Set(ids);
  wanted.delete(site.personId);
  if (!wanted.size) return 0;
  let count = 0;
  for (const worker of availableBuilders()) {
    if (!wanted.has(worker.personId)) continue;
    const index = site.helpers?.length || 0;
    const angle = index * 2.4,
      ring = Math.floor(index / 8);
    const x = site.x + Math.round((61 + ring * 30) * Math.cos(angle));
    const y = site.y + Math.round((40 + ring * 22) * Math.sin(angle));
    const [u, v] = onLand(x, y) && !seaLocked(x) ? [x, y] : trailTile(x, y);
    try {
      const departure = builderRoute(worker, u, v);
      const helper = {
        x: u,
        y: v,
        departure,
        start: site.t,
        arrival: site.t + departure.length / 55 + 0.45,
      };
      attachBuilder(helper, worker);
      (site.helpers ??= []).push(helper);
      count++;
    } catch (error) {
      if (!error.message.startsWith("Missing land route")) throw error;
    }
  }
  if (count) site.finishAt = crewFinish(site);
  return count;
}
function helpSite(site) {
  if (paused) return toast("请先恢复时间");
  const count = addHelpers(site, selectedBuilders());
  if (!count) return toast("所选村民无法前往这处工地");
  clearChoice();
  ui();
  save();
  toast(count + " 名村民前往协助施工");
}
function releaseHelpers(site) {
  for (const h of site.helpers || []) {
    if (h.borrowed) continue;
    const p = lifeById.get(h.personId);
    if (!p) continue;
    const pos =
      site.t < h.arrival
        ? routePoint(
            h.departure,
            stride((site.t - h.start) / (h.arrival - h.start)) *
              h.departure.length,
          )
        : h;
    p.idleAt = [pos.x, pos.y];
  }
}
function drawHelpers(site) {
  for (const h of site.helpers || []) {
    if (site.t < h.arrival) {
      walkPath(
        h.departure,
        (site.t - h.start) / (h.arrival - h.start),
        "male",
        1.25,
        4,
        h.personId,
      );
      continue;
    }
    const { x, y } = h;
    markLife(h.personId, x, y, 70);
    person(x, y, () => {
      shadow(x, y, 16, 6);
      actorFrame(
        c,
        "worker",
        x,
        y,
        facing(site.x - x, site.y - y),
        ((site.t - h.arrival) * 1.25) % 1,
        66,
      );
    });
  }
}
