const landscapes = [
  ["双岸河谷", "中央木桥连接两岸，林地与草场均衡。"],
  ["金穗平原", "三座木桥连通两岸，林木稀疏，适合扩建。"],
  ["千湖密林", "边境湖泊环绕，密林深入腹地，北桥通往东岸。"],
  ...biomes,
  ...seaCharts,
];
let activeSlot = null,
  landscape = 0;
function changeLandscape(id, options = null) {
  if (!setupWorld(id, options)) return;
  landscape = id;
  seed = [178, 497, 935][id];
  woods.length = 0;
  grove.length = 3;
  forestOrder.length = 0;
  ground.clear();
  trailGrid.clear();
  bridgePaths.clear();
  landRoutes.clear();
  if (options) {
    generateLand(id, options);
    paintMap();
    return;
  }
  footbridges.splice(0, footbridges.length, ...originalBridges);
  if (id) footbridges.push([755, 201, 1155, 201]);
  if (id === 1) footbridges.push([725, 606, 1065, 606]);
  const lakes =
    id === 2
      ? [
          [-690, 280, 166, 99],
          [-1250, 540, 135, 66],
          [2090, 420, 168, 116],
          [2930, 240, 202, 76],
        ]
      : [];
  const wet = (x, y) =>
    lakes.some(([a, b, w, h]) => ((x - a) / w) ** 2 + ((y - b) / h) ** 2 < 1);
  for (const [x, y, t] of terrain)
    if (t === 3 && !wet(x, y)) trailGrid.set(x + "," + y, [x, y]);
  paintMap();
}
const slotPattern = /^(homestead1-[012]|valley-run-[a-z0-9-]+)$/;
function readSave(key) {
  try {
    if (!slotPattern.test(key)) return null;
    const state = JSON.parse(localStorage.getItem(key));
    if (
      state &&
      nations[state.n] &&
      landscapes[state.map ?? 0] &&
      Array.isArray(state.b) &&
      (state.founding || state.b[0]?.[0] === 0) &&
      Array.isArray(state.r)
    )
      return state;
  } catch {}
  return null;
}
function saves() {
  const found = [];
  try {
    for (const key of Object.keys(localStorage)) {
      const state = readSave(key);
      if (state) found.push({ key, state });
    }
  } catch {}
  return found.sort((a, b) => (b.state.savedAt || 0) - (a.state.savedAt || 0));
}
function save() {
  if (!g || !activeSlot) return false;
  try {
    syncPeople();
    g.savedAt = Date.now();
    const record = {
      ...g,
      journey: move,
      siege,
      siegeLength,
      view: [cx, cy, z],
    };
    localStorage.setItem(activeSlot, JSON.stringify(record));
    sessionStorage.setItem("river-active", activeSlot);
    return true;
  } catch {
    toast("本地存档失败，请检查浏览器存储空间");
    return false;
  }
}
function resumeSlot(key) {
  const state = readSave(key);
  if (!state) {
    $("error").textContent = "无法读取该存档，原记录已保留。";
    return;
  }
  load(state.n, key, state);
}
function newGame(
  n,
  map,
  options = null,
  standard = false,
  ranger = false,
  classicFog = false,
) {
  load(
    n,
    "valley-run-" + crypto.randomUUID(),
    null,
    map,
    options,
    standard,
    ranger,
    classicFog,
  );
}
function countries() {
  const modal = $("modal");
  modal.innerHTML =
    "<b>河谷纪事 · " +
    nations[g.n][0] +
    "</b><p>" +
    landscapes[g.map][0] +
    (g.options
      ? " · " +
        sizes[g.options.size] +
        " · 种子 " +
        g.options.seed +
        " · 邻邦 " +
        neighbors.length
      : "") +
    "　·　第 " +
    (1 + Math.floor(g.time / 60)) +
    ' 天</p><p>点空地行走，再点可改道。右键只移动，Esc 停步，空格定位游侠。点击金色标记执行任务。</p><p><label><input type="checkbox" id="englishHints"> 显示英语任务提示</label></p><p><label><input type="checkbox" id="autoBuild"> 第二章起托管任务建造和主城升级</label></p><p><label>背景音乐　<input type="range" min="0" max="100" id="musicVolume"></label></p><button id="saveNow" class="gold">保存进度</button><button id="exitRun">保存并退出本局</button><button onclick="modal.close()">继续游戏</button><p><a href="fieldguide.html" target="_blank">风物志</a>　<a href="centers.html" target="_blank">城镇图鉴</a>　<a href="art/credits.html" target="_blank">素材署名</a></p>';
  if (normalMode()) {
    modal.querySelector("p").innerHTML += " · 普通模式";
    modal.querySelectorAll("p")[1].textContent =
      "左键选人或拖框，右键移动、采集或进攻。空格定位主城。";
    $("englishHints").closest("p").hidden = true;
    $("autoBuild").closest("p").hidden = true;
  }
  riverMusic.settings($("musicVolume"));
  $("englishHints").checked = !!g.english;
  $("englishHints").onchange = (e) => {
    g.english = e.target.checked;
    save();
    ui();
  };
  $("autoBuild").checked = g.autoBuild !== false;
  $("autoBuild").onchange = (e) => setSteward(e.target.checked);
  $("saveNow").onclick = () => {
    $("saveNow").textContent = save()
      ? "已保存到本机"
      : "保存失败，请检查存储空间";
  };
  $("exitRun").onclick = () => {
    if (!save()) {
      $("exitRun").textContent = "保存失败，已保留当前游戏";
      return;
    }
    sessionStorage.removeItem("river-active");
    activeSlot = null;
    g = null;
    modal.close();
    lobby();
  };
  modal.showModal();
}
function lobby() {
  riverMusic.exit();
  document.body.classList.add("lobby");
  const menu = $("start"),
    list = saves();
  menu.innerHTML =
    "<header><div><small>边境拓荒　／　自由经营</small><h1>河谷纪事</h1></div>" +
    (list.length
      ? '<button id="continueRun" class="gold">继续上次游戏</button>'
      : "") +
    '</header><div class="lobbyBody"><div><h3 class="mapLabel">真实海岸<small>Natural Earth · 地形改编</small></h3><div id="realMaps"></div><div id="maps"></div><div class="pickBiome"><select id="biome" aria-label="随机地图类型"><option value="">随机地图 · 10 种地貌</option></select><button id="reroll">⚄ 换个种子</button></div><canvas width="1130" height="324" id="preview"></canvas><p id="mapInfo"></p><h3>选择国家</h3><div id="nations"></div></div><aside><h3>创建游戏</h3><div class="playStyle" role="radiogroup" aria-label="四时代玩法"><label><input type="radio" name="playStyle" id="normalMode" checked>普通模式<small>直接指挥村民与军队</small></label><label><input type="radio" name="playStyle" id="rangerMode">游侠模式<small>操控游侠，带领随行队伍</small></label></div><label id="classicVisibility"><input id="classicFog" type="checkbox"> 开启战争迷雾</label><div class="matchModes"><button class="gold" id="standardGame">开始普通模式 · 四时代</button><button id="newGame">剧情冒险 · 游侠</button></div><small>每局独立存档。剧情冒险固定使用游侠。</small><div id="config" hidden></div><h3>本机存档　' +
    list.length +
    '</h3><div id="slots"></div><p id="error"></p></aside></div>';
  if (list.length)
    $("continueRun").onclick = () =>
      resumeSlot((list.find((e) => !e.state.standard?.defeat) || list[0]).key);
  else
    $("slots").innerHTML =
      "<p>还没有存档。开局后自动保存，可从左上角的国家菜单保存退出。</p>";
  for (const { key, state: s } of list) {
    const el = document.createElement("button");
    el.textContent =
      nations[s.n][0] +
      " · " +
      landscapes[s.map || 0][0] +
      (s.options ? " · " + s.options.seed : "") +
      "　›";
    const info = document.createElement("small");
    info.textContent =
      "第 " +
      (1 + Math.floor(s.time / 60)) +
      " 天 · " +
      (s.standard
        ? (s.standard.defeat
            ? "战败 · "
            : s.standard.normal
              ? "普通 · "
              : "游侠 · ") + ages[s.rank || 0]
        : "剧情 · " + stages[s.rank || 0]) +
      " · 人口 " +
      s.r[3] +
      "\n" +
      (s.savedAt ? new Date(s.savedAt).toLocaleString("zh-CN") : "旧版存档");
    el.append(info);
    el.onclick = () => resumeSlot(key);
    $("slots").append(el);
  }
  let choice = 0,
    map = 0;
  function options(id, values, select) {
    const bar = $(id);
    values.forEach(([label], i) => {
      const el = document.createElement("button");
      el.textContent = label;
      if (id === "nations")
        el.innerHTML =
          '<img src="' +
          centerPath(i, 3) +
          '">' +
          label +
          "<small>" +
          values[i][2] +
          "</small>";
      el.onclick = () => {
        for (const btn of bar.children)
          btn.setAttribute("aria-pressed", btn === el);
        select(i);
      };
      bar.append(el);
    });
    bar.firstChild.click();
  }
  $("config").innerHTML =
    `<h3>世界设置</h3><label>地图种子<input type="number" id="worldSeed" min="1" max="999999999" value="${randomSeed()}"></label>` +
    [
      ["size", "地图大小", sizes, 2],
      ["rich", "资源", ["贫瘠", "普通", "丰富"], 1],
      ["others", "和平邻邦", Array.from({ length: 8 }, (_, i) => i + " 个"), 2],
      ["fog", "探索", ["全图可见", "探索迷雾"], 1],
      ["nomad", "开局", ["已有主城", "自主建城"], 0],
    ]
      .map(
        ([id, label, values, selected]) =>
          `<label>${label}<select id="${id}">${values.map((name, i) => `<option value="${i}" ${i === selected ? "selected" : ""}>${name}</option>`).join("")}</select></label>`,
      )
      .join("");
  function randomSeed() {
    return 1 + Math.floor(Math.random() * 999999999);
  }
  function settings() {
    if (map < 3) return null;
    const seed = Math.max(
      1,
      Math.min(999999999, Math.floor(Number($("worldSeed").value) || 1)),
    );
    $("worldSeed").value = seed;
    return {
      seed,
      size: +$("size").value,
      rich: +$("rich").value,
      others: +$("others").value,
      fog: !!+$("fog").value,
      nomad: !!+$("nomad").value,
    };
  }
  function previewWorld() {
    $("config").hidden = map < 3;
    $("classicVisibility").hidden = map >= 3 || $("rangerMode").checked;
    $("biome").value = map < 3 || map >= realStart ? "" : String(map);
    [...$("realMaps").children].forEach((button, i) =>
      button.setAttribute("aria-pressed", map === realStart + i),
    );
    if (map >= 3)
      for (const btn of $("maps").children)
        btn.setAttribute("aria-pressed", "false");
    changeLandscape(map, settings());
    const preview = $("preview"),
      ctx = preview.getContext("2d");
    ctx.drawImage(land, 0, 0, preview.width, preview.height);
    ctx.fillStyle = "#173922b0";
    for (const [x, y] of woods)
      ctx.fillRect(
        ((x - world.left) * preview.width) / land.width - 2,
        (y - world.top) / 5 - 3,
        5,
        6,
      );
    for (const p of neighbors) {
      ctx.fillStyle = "#ffad69";
      ctx.strokeStyle = "#582b13";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        ((p.x - world.left) * preview.width) / land.width,
        (p.y - world.top) / 5,
        8,
        0,
        7,
      );
      ctx.fill();
      ctx.stroke();
    }
    $("mapInfo").textContent =
      landscapes[map][1] +
      (map >= 3
        ? "　" + sizes[recipe.size] + " · " + neighbors.length + " 个邻邦"
        : "");
  }
  chartButtons((id) => {
    map = id;
    previewWorld();
  });
  biomes.forEach(([name], i) => $("biome").add(new Option(name, i + 3)));
  $("biome").onchange = () => {
    map = +$("biome").value;
    if (!map) return $("maps").firstChild.click();
    previewWorld();
  };
  $("config").onchange = previewWorld;
  $("reroll").onclick = () => {
    if (map < 3) map = 3 + Math.floor(Math.random() * biomes.length);
    $("worldSeed").value = randomSeed();
    previewWorld();
  };
  options("maps", landscapes.slice(0, 3), (i) => {
    map = i;
    previewWorld();
  });
  options("nations", nations, (i) => (choice = i));
  menu.querySelector(".playStyle").onchange = () => {
    $("classicVisibility").hidden = map >= 3 || $("rangerMode").checked;
    $("standardGame").textContent = $("rangerMode").checked
      ? "开始游侠模式 · 四时代"
      : "开始普通模式 · 四时代";
  };
  $("standardGame").onclick = () =>
    startStandard(
      choice,
      map,
      settings(),
      $("rangerMode").checked,
      $("classicFog").checked,
    );
  $("newGame").onclick = () => newGame(choice, map, settings());
  menu.showModal();
  menu.oncancel = (e) => e.preventDefault();
}
