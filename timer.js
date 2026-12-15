const moves = [
  ["손가락 굽히기", 32], ["손목 돌리기", 140], ["어깨 돌리기", 253],
  ["옆으로 런지", 403], ["무릎 돌리기", 540], ["발목 돌리기", 579]
];
const move = byId("move");
const start = byId("start");
const video = byId("video");
let duration = 30;
let remaining = 30000;
let deadline = 0;
let interval = null;

function displayTime() {
  const seconds = Math.ceil(remaining / 1000);
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  byId("time").textContent = minutesText + ":" + String(seconds % 60).padStart(2, "0");
}

function stopClock(label, action) {
  clearInterval(interval);
  interval = null;
  byId("status").textContent = label;
  start.textContent = action;
  displayTime();
}

function resetClock() {
  remaining = duration * 1000;
  stopClock("준비", "시작");
}

function tick() {
  // 탭이 배경으로 이동해도 실제 경과 시간을 반영한다.
  remaining = Math.max(0, deadline - Date.now());
  if (!remaining) {
    stopClock("시간이 끝났어요! 다음 동작으로 넘어가세요.", "다시 시작");
    navigator.vibrate?.(200);
  } else displayTime();
}

start.onclick = () => {
  if (interval !== null) {
    tick();
    if (remaining) stopClock("일시 정지", "이어하기");
    return;
  }
  if (!remaining) resetClock();
  deadline = Date.now() + remaining;
  start.textContent = "일시 정지";
  byId("status").textContent = move.selectedOptions[0].text + " 진행 중";
  interval = setInterval(tick, 150);
};
byId("reset").onclick = resetClock;

for (const seconds of [15, 30, 45, 60, 90]) {
  const preset = document.createElement("button");
  preset.textContent = seconds + "초";
  preset.setAttribute("aria-pressed", seconds === duration);
  preset.onclick = () => {
    duration = seconds;
    for (const item of byId("presets").children) {
      item.setAttribute("aria-pressed", item === preset);
    }
    resetClock();
  };
  byId("presets").append(preset);
}

for (const [label, time] of moves) move.add(new Option(label, time));
function showVideo() {
  if (location.hash !== "#warm") {
    video.removeAttribute("src");
    if (interval !== null) start.click();
    return;
  }
  video.src = "https://www.youtube-nocookie.com/embed/5ZqH-lZCakI?start=" + move.value;
  byId("watch").href = "https://www.youtube.com/watch?v=5ZqH-lZCakI&t=" + move.value + "s";
}
move.onchange = () => {
  resetClock();
  showVideo();
};
byId("next").onclick = () => {
  move.selectedIndex = (move.selectedIndex + 1) % moves.length;
  move.onchange();
};
window.addEventListener("hashchange", showVideo);
showVideo();
