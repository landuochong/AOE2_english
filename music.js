// One local track per page. Playback never changes simulation state or system volume.
const riverMusic = (() => {
  const track = new Audio("art/reed-bank.mp3");
  const button = document.getElementById("music");
  track.loop = true;
  track.preload = "none";
  let enabled = true,
    volume = 32,
    inGame = false,
    blocked = false;
  try {
    enabled = localStorage.getItem("river-mute") !== "1";
    const level = Number(localStorage.getItem("river-volume"));
    if (level > 0 && level <= 100) volume = level;
  } catch {}
  function display() {
    const on = enabled && !blocked;
    button.textContent = on ? "♫" : "♫̸";
    button.setAttribute("aria-pressed", String(on));
    button.title = button.ariaLabel =
      (on ? "关闭" : "播放") + "背景音乐《苇岸晨曲》";
  }
  function sync() {
    track.volume = volume / 100;
    if (!enabled || !inGame || document.hidden) track.pause();
    else if (track.paused) {
      blocked = false;
      track.play().catch((e) => {
        if (e.name === "AbortError") return;
        blocked = true;
        display();
        if (e.name !== "NotAllowedError")
          button.title = "音乐未能加载，点击重试";
      });
    }
    display();
  }
  function saveSettings() {
    try {
      localStorage.setItem("river-mute", enabled ? "0" : "1");
      localStorage.setItem("river-volume", String(volume));
    } catch {}
    sync();
  }
  button.onclick = () => {
    enabled = blocked || !enabled;
    blocked = false;
    saveSettings();
  };
  document.addEventListener("visibilitychange", sync);
  function retry(e) {
    if (blocked && e.target !== button && enabled && inGame) sync();
  }
  document.addEventListener("pointerdown", retry);
  document.addEventListener("keydown", retry);
  return {
    enter() {
      inGame = true;
      sync();
    },
    exit() {
      inGame = false;
      sync();
    },
    settings(slider) {
      slider.value = enabled ? volume : 0;
      slider.oninput = () => {
        enabled = slider.valueAsNumber > 0;
        if (enabled) volume = slider.valueAsNumber;
        blocked = false;
        saveSettings();
      };
    },
  };
})();
