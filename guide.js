// 각 기술은 이름, 어려움을 겪는 상황, 동작 원리, 연습 방법 순으로 작성한다.
const techniques = [
  ["풋워크", "발을 디딜 때 자꾸 미끄러진다면",
    "작은 발판은 신발 앞쪽으로 정확히 디뎌야 체중을 싣기 쉽습니다. 발끝이 닿을 위치를 먼저 정해 보세요.",
    "쉬운 문제에서 발이 홀드에 닿을 때까지 시선을 두고 조용히 세 번 디뎌 보세요."],
  ["무게중심 이동", "다음 손을 뻗기 전에 팔이 지친다면",
    "발판 위로 골반을 옮기면 다리로 몸을 밀어 올리기 쉬워집니다. 골반의 위치에 따라 팔에 걸리는 힘이 달라집니다.",
    "낮은 발판에 한쪽 발을 두고 골반을 그쪽으로 옮기며 손에 걸리는 힘을 비교해 보세요."],
  ["플래깅", "한 손을 놓을 때 몸이 옆으로 돌아간다면",
    "빈 다리를 옆으로 뻗으면 몸의 무게중심이 달라져 한쪽으로 회전하려는 힘을 줄일 수 있습니다.",
    "쉬운 구간에서 지지하지 않는 다리를 옆으로 뻗어 몸이 덜 흔들리는 위치를 찾아보세요."],
  ["드롭니", "옆쪽 홀드에 손이 조금 모자란다면",
    "한쪽 무릎을 안쪽으로 낮추며 골반을 돌리면 같은 쪽 어깨가 벽에 가까워져 손을 더 뻗기 쉬워집니다.",
    "낮은 위치에서 편한 범위만큼 골반을 돌려 보세요. 무릎에 비틀리는 느낌이 들면 멈추세요."],
  ["힐훅", "몸이 벽에서 멀어지는 구간이라면",
    "뒤꿈치를 홀드에 걸고 다리로 당기면 몸을 벽 가까이 유지하는 데 도움이 됩니다.",
    "낮고 넓은 홀드에 뒤꿈치를 대고 몸이 흔들리지 않는 범위에서 가볍게 당겨 보세요."]
];

// 배열에서 기술을 하나씩 꺼내 펼쳐 볼 수 있는 설명과 연습 목표를 만든다.
for (const [name, situation, principle, exercise] of techniques) {
  const lesson = document.createElement("details");
  lesson.innerHTML = "<summary></summary><p></p><b>연습 목표</b><p></p>";
  lesson.querySelector("summary").textContent = name + " · " + situation;
  const [explanation, practice] = lesson.querySelectorAll("p");
  explanation.textContent = principle;
  practice.textContent = exercise;
  const button = document.createElement("button");
  button.textContent = "이 기술로 도전 기록하기";
  // 기록 창을 연 다음 메모에 선택한 기술 이름을 미리 적는다.
  button.onclick = () => {
    openForm();
    fields.note.value = name + " 연습 · ";
  };
  lesson.append(button);
  byId("lessons").append(lesson);
}
