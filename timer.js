// 동작 이름과 영상에서 해당 동작이 시작되는 시점(초)을 짝으로 저장한다.
const moves = [
  ["손가락 굽히기", 32], ["손목 돌리기", 140], ["어깨 돌리기", 253],
  ["옆으로 런지", 403], ["무릎 돌리기", 540], ["발목 돌리기", 579]
];
const move = byId("move");
const start = byId("start");
const video = byId("video");
// 선택한 운동 시간은 초, 남은 시간과 종료 시각은 밀리초로 관리한다.
let duration = 30;
let remaining = 30000;
let deadline = 0;
let interval = null;

// 남은 시간을 초 단위로 올림해 종료 전에 00:00이 표시되지 않도록 한다.
function displayTime() {
  const seconds = Math.ceil(remaining / 1000);
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  byId("time").textContent = minutesText + ":" + String(seconds % 60).padStart(2, "0");
}

// 반복 실행을 멈추고 현재 상태와 다음에 누를 버튼의 문구를 맞춘다.
function stopClock(label, action) {
  clearInterval(interval);
  interval = null;
  byId("status").textContent = label;
  start.textContent = action;
  displayTime();
}

// 초기화하면 사용자가 마지막으로 선택한 시간으로 돌아간다.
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
  // 실행 중에 누르면 남은 시간을 다시 계산한 뒤 일시 정지한다.
  if (interval !== null) {
    tick();
    if (remaining) stopClock("일시 정지", "이어하기");
    return;
  }
  if (!remaining) resetClock();
  // 시작하거나 이어 할 때는 현재 시각에 남은 시간을 더해 종료 시각을 정한다.
  deadline = Date.now() + remaining;
  start.textContent = "일시 정지";
  byId("status").textContent = move.selectedOptions[0].text + " 진행 중";
  interval = setInterval(tick, 150);
};
byId("reset").onclick = resetClock;

// 운동 시간 버튼을 만들고 선택한 버튼 하나만 눌린 상태로 표시한다.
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
  // 스트레칭 화면에서 나가면 영상 재생을 멈추고 실행 중인 타이머를 일시 정지한다.
  if (location.hash !== "#warm") {
    video.removeAttribute("src");
    if (interval !== null) start.click();
    return;
  }
  // 내장 영상과 외부 링크가 같은 동작에서 시작하도록 초 단위 위치를 전달한다.
  video.src = "https://www.youtube-nocookie.com/embed/5ZqH-lZCakI?start=" + move.value;
  byId("watch").href = "https://www.youtube.com/watch?v=5ZqH-lZCakI&t=" + move.value + "s";
}
move.onchange = () => {
  resetClock();
  showVideo();
};
byId("next").onclick = () => {
  // 마지막 동작 다음에는 나머지 연산으로 첫 번째 동작을 선택한다.
  move.selectedIndex = (move.selectedIndex + 1) % moves.length;
  move.onchange();
};
window.addEventListener("hashchange", showVideo);
showVideo();
