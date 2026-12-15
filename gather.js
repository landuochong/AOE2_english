// Each curve contains its duration followed by equally spaced positions.
function project([ne, se]) {
  return [575 + (ne - 5) * 74, 412 + (se - 8) * 50];
}
const sites = [
  ["Lumberjack", "伐木", "伐木工", 0, 30, "#a24728"],
  ["Miner", "采矿", "矿工", 2, 15, "#615447"],
  ["Hunter", "打猎", "猎人", 1, 24, "#406831"],
  ["Fisher", "捕鱼", "渔夫", 1, 16, "#277790"],
].map(([id, name, role, item, amount, color], i) => {
  const [out, back] = trips[id],
    [x, y] = project(out.at(-1));
  return {
    id,
    name,
    role,
    item,
    get amount() {
      return (
        amount +
        (i === 3 && g?.map === 4 ? 8 : 0) +
        (item === 1
          ? count(12)
            ? 4 + service(12) * 2
            : 0
          : count(11)
            ? 5 + service(11) * 2
            : 0)
      );
    },
    color,
    out,
    back,
    x,
    y,
    total: out[0] + 4 + back[0],
  };
});
const goods = ["木材", "粮食", "石料"];
// All towns and castles accept every resource. Specialised depots only
// accept matching cargo. Door coordinates are also the next departure point.
function accepts(kind, item, fish = false) {
  return (
    kind === 0 ||
    kind === 15 ||
    kind === [3, 12, 4][item] ||
    (fish && kind === 20)
  );
}
function entrance([k, x, y]) {
  if (k === 20) return trailTile(x - 54, y - 12); // Shore end of the pier.
  return [x, y + (k === 0 ? 60 : k === 15 ? 38 : 24)];
}
function delivery(x, y, item, fish = false, source = null) {
  const options = [];
  for (const b of g.b) {
    if (b === source || !accepts(b[0], item, fish)) continue;
    const [u, v] = entrance(b);
    options.push({ kind: b[0], x: u, y: v, d: Math.hypot(x - u, y - v) });
  }
  // A straight line is a lower bound, including when a bridge is needed.
  let best;
  for (const dest of options.sort((a, b) => a.d - b.d)) {
    if (best && dest.d >= best.route.length) break;
    const route = landRoute(x, y, dest.x, dest.y, true);
    if (!best || route.length < best.route.length) best = { dest, route };
  }
  return best;
}
function destinationName(j) {
  return j.dest ? names[j.dest.kind] : j.mill ? "伐木场" : "城镇中心";
}
function tripSetup(j) {
  const s = sites[j.i];
  // Retain the original opening movement curves until alternative depots exist.
  if (
    !recipe &&
    !g.roamed &&
    !j.wild &&
    (j.i !== 0 || j.node < 3) &&
    !g.b.slice(1).some(([k]) => accepts(k, s.item, j.i === 3))
  )
    return;
  let x = s.x,
    y = s.y;
  if (j.i === 0) {
    [x, y] = treePosition(j.node);
    x -= 15;
    y += 8;
    j.forestTrip = true;
  } else if (j.wild) {
    const [, u, v] = gameAnimals[j.wild];
    x = u - 15;
    y = v + 8;
  }
  const { dest, route } = delivery(x, y, s.item, j.i === 3);
  j.dest = dest;
  j.route = route;
  const previous = g.b.find((b) => {
    const [u, v] = entrance(b);
    return accepts(b[0], s.item, j.i === 3) && Math.hypot(g.x - u, g.y - v) < 1;
  });
  const [u, v] = g.roamed
    ? [g.x, g.y]
    : previous
      ? entrance(previous)
      : townDoor(x, y);
  j.depart = g.roamed
    ? makeRoute([[u, v], ...heroPath(x, y)].reverse())
    : u === dest.x && v === dest.y
      ? route
      : landRoute(x, y, u, v, true);
  j.outTime = j.depart.length / 57 + 0.3;
  j.total = j.outTime + (j.workTime ?? 4) + route.length / 49 + 0.3;
}
function startGather(i, node, wild) {
  if (g.founding) return;
  scoutingOrder = false;
  if (paused) return toast("请先恢复时间");
  if (g.job || move || siege || g.build) return;
  if ([3, 4, 11].includes(g.q)) return toast("请先护送村民回家");
  if (!wild && i < deposits.length) {
    const free = available(i, true);
    if (i === 0 && node != null && !free.includes(node) && isReady(0, node))
      return toast("这棵树已有伐木工在作业");
    if (i === 0 && !free.length && available(0).length)
      return toast("伐木工正在采集剩余树木");
    if (!free.length && i === 2)
      return toast("鹿群已离开，点「选猎物」查看其他动物");
    if (!free.length && i === 0) return toast("林木用尽，可在市场换取木材");
    if (!free.length)
      return toast(deposits[i].label + " · " + replenishIn(i) + " 秒后恢复");
    if (!free.includes(node))
      node =
        i === 0 && free[0] >= 3
          ? nearestTree(free, sites[0].x, sites[0].y)
          : free[0];
  }
  mode = 0;
  g.job = { i, t: 0, node, wild };
  if (wild) prepareHunt(g.job);
  tripSetup(g.job);
  g.scouting = false;
  g.walk = null;
  g.roamed = false;
  save();
  ui();
}
function tickGather(dt) {
  const j = g.job,
    s = sites[j.i];
  const work = j.workTime ?? 4,
    amount = j.amount ?? s.amount;
  const total = j.total ?? s.total,
    outTime = j.outTime ?? s.out[0];
  const destination = destinationName(j);
  j.t += dt;
  const justHarvested =
    j.i < deposits.length &&
    !j.harvested &&
    j.t >= outTime + (j.wild ? huntTypes[j.prey][1] : work);
  if (justHarvested) {
    if (j.wild) {
      g.hunted[j.wild] = true;
      j.harvested = true;
    } else harvest(j);
  }
  if (j.t >= total) {
    changeStock(s.name, s.item, amount);
    g.job = null;
    g.x = j.dest?.x ?? j.mill?.x ?? j.door?.[0] ?? 575;
    g.y = j.dest?.y ?? (j.mill ? j.mill.y + 24 : (j.door?.[1] ?? 412));
    g.angle = 90;
    if (!j.mill && !j.door && (!j.dest || (g.x === 575 && g.y === 412)))
      centerHome();
    if (g.q === 16 && j.i === 3) {
      finish();
      return;
    }
    if (g.opening && price[1].every((v, i) => g.r[i] >= v)) g.opening = false;
    save();
    ui();
    toast(destination + " 入库 · " + goods[s.item] + " +" + amount);
    return;
  }
  const e = j.t - outTime,
    working = e >= 0 && e < work;
  if (j.route && (e >= 0 || j.depart)) {
    const outbound = e < 0;
    const fraction = outbound
      ? 1 - j.t / outTime
      : Math.max(0, (e - work) / (total - outTime - work));
    const route = outbound ? j.depart : j.route;
    const distance = stride(fraction) * route.length;
    Object.assign(j, routePoint(route, distance, outbound ? -1 : 1));
    j.distance = outbound ? route.length - distance : distance;
    j.walking = !working;
  } else {
    const curve = e < 0 ? s.out : s.back;
    const f = Math.max(
      0,
      Math.min(32, ((e < 0 ? j.t : e - 4) / curve[0]) * 32),
    );
    const k = Math.min(31, Math.floor(f));
    const [x, y] = project(
      curve[k + 1].map((a, i) => a + (curve[k + 2][i] - a) * (f - k)),
    );
    // Bend the mineral and forest approaches around the town square.
    const u = Math.max(0, Math.min(1, (y - 412) / (s.y - 412)));
    const bend = [-43, 76, 12, 0][j.i];
    j.x = x + bend * Math.sin(u * Math.PI);
    j.y = y;
    const sign = e >= 4 ? -1 : 1;
    j.face = facing(
      sign * (s.x - 575 + bend * Math.PI * Math.cos(u * Math.PI)),
      sign * (s.y - 412),
    );
    j.distance = Math.hypot(x - 575, y - 412);
    j.walking = curve[k + 1].some((a, i) => a !== curve[k + 2][i]);
  }
  if (j.i === 0 && j.node < 3 && !j.forestTrip) {
    const [dx, dy] = grove[j.node];
    const weight = stride(
      Math.max(
        0,
        Math.min(1, j.t / outTime, (total - j.t) / (total - outTime - 4)),
      ),
    );
    j.x += (dx - 15) * weight;
    j.y += (dy + 8) * weight;
  }
  j.working = working;
  j.carry = e >= work;
  if (justHarvested) {
    save();
    stock();
  }
  const activity = j.wild
    ? e < huntTypes[j.prey][1]
      ? {
          rabbit: "追踪野兔",
          bird: "追踪飞鸟",
          boar: "野猪冲撞",
          wolf: "野狼袭扰",
          bear: "熊正在逼近",
        }[j.prey]
      : "遇袭后休整"
    : s.name + "中";
  $("phase").textContent =
    (e < 0 ? "前往资源点" : working ? activity : "运往" + destination) +
    " · " +
    Math.ceil(total - j.t) +
    " 秒";
  $("progress").value = j.t / total;
}
function updateResourceButtons() {
  if (g.job || g.build || (!g.opening && !gatherMenu)) return;
  for (let i = 0; i < deposits.length; i++) {
    const label = $("remaining" + i);
    if (!label) continue;
    const text = reserveText(i);
    if (label.textContent !== text) label.textContent = text;
    const empty = !available(i).length;
    label.parentElement.disabled = empty;
    label.parentElement.querySelector("small").hidden = empty;
    label.parentElement.querySelector("small").style.display = empty
      ? "none"
      : "";
  }
}
function gatheringPanel() {
  if (g.job) {
    const s = sites[g.job.i];

    $("quest").innerHTML =
      `<em>◆ ${N()[0]} · ${s.role}　${huntInfo(g.job)}</em><h3 id="phase">出发</h3><progress id="progress" style="width:100%;accent-color:#eaca78" max="1"></progress><p>${destinationName(g.job)}入库　${goods[s.item]} +${g.job.amount ?? s.amount}</p>`;
    tickGather(0);
  } else if (g.opening) {
    $("quest").innerHTML =
      `<em>◆ 序章　·　已分配至${N()[0]}</em><h3>第一间屋</h3><p>点空地行走，点树木或采集点干活。伐木、采矿后，打猎或捕鱼备粮。</p><em>${price[1].map((v, i) => (g.r[i] >= v ? "✓ " + goods[i] : goods[i] + " " + g.r[i] + "/" + v)).join("　")}</em>`;
  }
  if (g.opening || g.job || gatherMenu) {
    $("tools").innerHTML =
      sites
        .map(
          (s, i) =>
            `<button ${g.job ? "disabled" : ""} class="${g.job?.i === i ? "active" : ""}" onclick="startGather(${i})">${icon([6, 7, 9, 10][i])}${i === 2 && g.job?.wild ? animals[g.job.prey] : s.name}<small>${goods[s.item]} +${g.job?.i === i ? (g.job.amount ?? s.amount) : s.amount}</small>${i < deposits.length && !g.job ? '<small id="remaining' + i + '">' + reserveText(i) + "</small>" : ""}</button>`,
        )
        .join("") +
      (!g.job
        ? '<button id="huntList" onclick="showHunts()">' +
          icon(9) +
          "选猎物<small>全图 " +
          (available(2).length + wildIds().length) +
          " 只</small></button>"
        : "") +
      (!g.opening && !g.job
        ? '<button onclick="gatherMenu=false;ui()">建造</button>'
        : "");
    updateResourceButtons();
  } else
    $("tools").insertAdjacentHTML(
      "afterbegin",
      '<button onclick="gatherMenu=true;mode=0;ui()">' +
        icon(0) +
        "采集</button>",
    );
}
let gatherMenu = false;
function drawGather(t) {
  const demo = g.b.some((b) => b[4]?.shot?.demo);
  for (const [i, s] of sites.entries()) {
    if (!activeSite(i)) continue;
    at(s.x, s.y, 1, () => {
      if (i === 0) {
        // The forest is drawn behind buildings.
      } else if (i === 1) {
        drawMine();
      } else if (i === 2) {
        herd(t);
      } else {
        if (!count(20) && g.build?.k !== 20) sprite("dock", 29, 17, 0.9);
        for (let m = 0; m < 4; m++) {
          const a = t * 0.68 + m * 1.6;
          c.save();
          c.globalAlpha = 0.79;
          animal(
            "fish",
            104 + 28 * Math.sin(a),
            -14 + 15 * Math.cos(a),
            facing(Math.cos(a), -0.54 * Math.sin(a)),
            43,
            t + m,
            true,
          );
          c.restore();
        }
        sprite("boat", 95, 38 + 2 * Math.sin(t * 2), 0.89);
      }
      if (!demo && !mode && !g.job && !move && !siege && !g.build) {
        c.fillStyle = "#18332ef5";
        c.strokeStyle = "#ffe399";
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect(
          -54,
          i < deposits.length ? -122 : -103,
          108,
          i < deposits.length ? 50 : 31,
          8,
        );
        c.fill();
        c.stroke();
        c.fillStyle = "#ffebae";
        c.font = "bold 15px system-ui";
        c.textAlign = "center";
        if (i < deposits.length) {
          c.fillText(
            s.name + (available(i).length ? "  +" + s.amount : ""),
            0,
            -102,
          );
          c.font = "12px system-ui";
          c.fillStyle = "#efdbab";
          c.fillText(reserveText(i), 0, -82);
        } else c.fillText(s.name + "  +" + s.amount, 0, -82);
        poly("#ffe399", -6, -72, 6, -72, 0, -65);
      }
    });
  }
  if (g.job) {
    const j = g.job,
      s = sites[j.i],
      y = j.y;
    if (j.dest || j.mill) {
      const { x, y } = j.dest ?? j.mill;
      c.fillStyle = "#18332ef5";
      c.fillRect(x - 63, y - 12, 126, 24);
      c.fillStyle = "#ffebae";
      c.textAlign = "center";
      c.font = "bold 13px system-ui";
      c.fillText(destinationName(j) + " · " + goods[s.item], x, y + 5);
    }
    oval(j.x, y, 14, 6, "#ffdb6d");
    if (j.working) {
      if (j.i === 0 || j.i === 1) {
        const lean = Math.pow(Math.sin(t * 4.3), 4);
        shadow(j.x, y, 17, 7);
        actorFrame(
          c,
          j.i === 0 ? "forester" : "worker",
          j.x,
          y,
          45,
          ((t * 4.3) / Math.PI) % 1,
          1.4 * 53,
        );
        if (lean > 0.6)
          for (let n = 0; n < 4; n++)
            oval(j.x + 21 + n * 2, y - 18 - n * lean * 4, 2, 1, "#ffe1a9");
      } else {
        const elapsed = j.t - (j.outTime ?? s.out[0]);
        if (j.i === 2) {
          if (j.wild) drawHunter(j, elapsed);
          else villager(j.x, y, [135, 90, 45][j.node], null, "farmer", 1.4);
        } else {
          villager(j.x, y, 0, null, "farmer", 1.4);
          fishingLine(c, j.x, y, elapsed);
        }
      }
    } else if (j.i === 0 && j.carry) {
      woodCarrier(
        j.x,
        y,
        j.face,
        j.route ? j.distance : Math.max(0, 340 - j.distance),
        1.4,
      );
    } else
      villager(
        j.x,
        y,
        j.face,
        j.walking ? (j.carry ? 400 - j.distance : j.distance) : null,
        j.i === 0 ? "logger" : j.i === 1 ? "male" : "farmer",
        1.4,
        j.carry ? [8, 52, 13, 28][j.i] : false,
      );
    if (j.working) {
      rect(j.x - 26, y + 10, 52, 6, "#223634");
      rect(
        j.x - 25,
        y + 11,
        (50 * (j.t - (j.outTime ?? s.out[0]))) / (j.workTime ?? 4),
        4,
        "#ffdd6d",
      );
    }
  }
}
