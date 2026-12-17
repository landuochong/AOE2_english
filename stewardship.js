// Only the current campaign objective may spend stock. No catch-up when offline.
function townObjective() {
  return g.q >= 10 && g.q < missions.length && (M()[0] || g.q === 19);
}
function townStatus(text) {
  const label = $("townStatus");
  if (label && label.textContent !== text) label.textContent = text;
}
function setSteward(enabled) {
  g.autoBuild = enabled;
  delete g.reviewBuild;
  save();
  ui();
}
function tickSteward() {
  if (
    !townObjective() ||
    g.autoBuild === false ||
    g.build ||
    mode ||
    move ||
    siege ||
    g.founding ||
    g.opening ||
    g.returning
  )
    return;
  if (g.reviewBuild?.q !== g.q) {
    g.reviewBuild = { q: g.q, at: g.time + 5 };
    return;
  }
  if (g.time < g.reviewBuild.at) return;
  g.reviewBuild.at = g.time + 5;
  const k = M()[0],
    town = g.b[0];
  if ((k && count(k)) || (!k && g.rank >= 2)) return finish();
  if (!k && g.r[3] < townPopulation[g.rank])
    return townStatus("等待人口达到 " + townPopulation[g.rank] + " 人");
  const costs = k ? price[k] : upgradeCost(town);
  const missing = costs
    .map((v, i) => (v > g.r[i] ? goods[i] + " " + (v - g.r[i]) : ""))
    .filter(Boolean);
  if (missing.length)
    return townStatus("还需" + missing.join("、") + "，备齐后自动处理");
  if (!k) return upgradeTown(town);
  const [, u, v] = town;
  const lot =
    k === 20
      ? { x: sites[3].x + 29, y: sites[3].y + 17 }
      : nearestLot(u - 650, u + 650, u, v, null, k);
  if (!lot || !valid(lot.x, lot.y, false, k))
    return townStatus(
      k === 20 ? "请先探索捕鱼点" : "主城附近没有空地，请清理树木或手动选址",
    );
  beginBuild(k, lot.x, lot.y, true);
}

const trailEnglish = [
  "Build a house near the village.",
  "Build a lumber camp near the woods and send villagers to gather wood.",
  "Cross the bridge and look for tracks on the east bank.",
  "Two villagers need help. Find their camp across the river.",
  "Lead the villagers back to the town center.",
  "Plant a field to feed the new arrivals.",
  "Build a quarry to gather stone for a watchtower.",
  "Build a watchtower on either bank to protect the trade route.",
  "Lead the guards to the outpost and reopen the trade route.",
  "Follow the letter’s clues to the woods in the northwest.",
  "Look for smoke at the foot of the hills to the southwest.",
  "Walk with the two settlers to the town center.",
  "Build a mill to grind grain into flour.",
  "Build a market so traders can bring us supplies.",
  "Trade 50 or 100 units of goods at the market.",
  "Build a fishing port at the fishing spot.",
  "Catch some fish and bring them back to the storehouse.",
  "Cross the bridge and head south to survey the river bend.",
  "Build an academy to study the maps of both banks.",
  "Upgrade the main settlement to level three.",
];
function storyHints() {
  if (
    mode ||
    g.job ||
    g.opening ||
    g.founding ||
    siege ||
    g.q >= missions.length
  )
    return;
  if (g.english && !heroBuilding()) {
    const hint = document.createElement("p");
    hint.lang = "en";
    hint.textContent =
      g.q === 10 && g.meeting
        ? "Meet the two settlers waiting for you here."
        : trailEnglish[g.q];
    $("quest").querySelector("h3")?.after(hint);
  }
  if (!townObjective() || g.build) return;
  const on = g.autoBuild !== false;
  $("quest").insertAdjacentHTML(
    "beforeend",
    '<small id="townStatus">' +
      (on ? "城镇托管 · 每 5 秒检查一次" : "手动营造") +
      '</small><button id="stewardToggle">' +
      (on ? "改为手动" : "交给城镇") +
      "</button>",
  );
  $("stewardToggle").onclick = () => setSteward(!on);
}
