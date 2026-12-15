// 등반 기록을 다시 불러올 때도 같은 저장 키를 사용한다.
const logKey = "hold.log.v1";
const entry = byId("entry");
const fields = entry.elements;
const filter = byId("filter");
const editor = byId("editor");
let records = readData(logKey, []);

// 다시 도전할 때는 이전 업장과 문제만 채우고 이번 시도 결과는 새로 받는다.
function openForm(previous) {
  entry.reset();
  const now = new Date();
  // UTC 기준으로 날짜가 바뀌지 않도록 현지 시차를 밀리초로 환산해 보정한다.
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  fields.date.max = fields.date.value = localDate.toISOString().slice(0, 10);
  fields.gym.value = previous?.gym || filter.value || records[0]?.gym || "";
  fields.route.value = previous?.route || "";
  editor.showModal();
}

// 홈과 성장 기록 화면의 새 기록 버튼을 같은 입력 창에 연결한다.
for (const button of document.querySelectorAll("[data-new]")) {
  button.onclick = () => openForm();
}
byId("close").onclick = () => editor.close();

// 날짜순으로 정렬한 뒤 저장에 성공한 경우에만 화면과 메모리의 기록을 바꾼다.
function persist(next) {
  next.sort((a, b) => b.date.localeCompare(a.date));
  if (!saveData(logKey, next)) return false;
  records = next;
  renderLog();
  return true;
}

// 기본 제출 동작을 막아 새로고침 없이 입력값을 기록 한 건으로 묶는다.
entry.onsubmit = event => {
  event.preventDefault();
  const record = {
    date: fields.date.value,
    gym: fields.gym.value.trim(),
    route: fields.route.value.trim(),
    holds: Number(fields.holds.value),
    top: fields.top.checked,
    note: fields.note.value.trim()
  };
  if (!record.gym || !record.route) {
    alert("업장 이름과 문제를 입력해 주세요.");
    return;
  }
  if (persist([record, ...records])) {
    editor.close();
    filter.value = "";
    showHistory();
  }
};

// 기록이 없으면 첫 도전을 안내하고, 있으면 가장 최근 문제를 기준으로 목표를 정한다.
function showGoal() {
  const last = records[0];
  let goal = "첫 문제에 도전해 보세요";
  let context = "어디까지 올랐는지 남겨 보세요.";
  if (last) {
    // 업장과 문제 이름이 모두 같은 시도만 모아 최고 홀드 수를 구한다.
    const attempts = records.filter(r => r.gym === last.gym && r.route === last.route);
    const best = Math.max(...attempts.map(r => r.holds));
    context = last.gym + " · " + last.route;
    // 최근 완등, 과거 완등, 아직 미완등인 경우를 구분해 다음 목표를 제시한다.
    if (last.top) {
      goal = "같은 난이도의 새 문제 도전";
      context += " 완등!";
    } else if (attempts.some(r => r.top)) {
      goal = "같은 문제 다시 완등하기";
    } else {
      // 미완등 문제는 개인 최고 기록보다 한 홀드 더 잡는 것을 목표로 한다.
      goal = (best + 1) + "번째 홀드 잡기";
      context += " · 최고 " + best + "홀드";
      if (attempts.length > 1 && last.holds <= attempts[1].holds) {
        context += " · 발 위치를 바꿔 다시 시도해 보세요.";
      }
    }
  }
  byId("goal").textContent = goal;
  byId("context").textContent = context;
}

// 홈의 최근 기록과 전체 기록에 같은 카드 형식을 사용한다.
function drawRecords(target, items, removable) {
  target.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.textContent = "첫 기록을 남기면 다음 목표가 생겨요.";
    target.append(empty);
  }
  for (const record of items) {
    const card = document.createElement("article");
    // 카드 구조만 HTML로 만들고 사용자가 입력한 내용은 일반 텍스트로 표시한다.
    card.innerHTML = '<small></small><div class="row"><b></b><span></span></div><p></p>';
    card.querySelector("small").textContent = record.date + " · " + record.gym;
    card.querySelector("b").textContent = record.route;
    card.querySelector("span").textContent = record.top ? "✓ 완등" : record.holds + "홀드";
    card.querySelector("p").textContent = record.note;
    const retry = document.createElement("button");
    retry.textContent = "다시 도전";
    retry.onclick = () => openForm(record);
    card.append(retry);
    // 전체 기록 화면에서만 삭제 버튼을 제공하며 선택한 시도 한 건만 지운다.
    if (removable) {
      const remove = document.createElement("button");
      remove.textContent = "삭제";
      remove.onclick = () => {
        if (confirm(record.route + " 기록 한 건을 삭제할까요?")) {
          persist(records.filter(item => item !== record));
        }
      };
      card.append(remove);
    }
    target.append(card);
  }
}

// 업장을 선택하지 않았으면 모든 기록을 보여 준다.
function showHistory() {
  const items = records.filter(r => !filter.value || r.gym === filter.value);
  drawRecords(byId("records"), items, true);
}

function renderLog() {
  // 같은 날 같은 업장에서 여러 문제를 시도해도 방문은 한 번이다.
  const visits = new Set(records.map(r => JSON.stringify([r.date, r.gym])));
  // 같은 업장의 같은 문제를 여러 번 완등해도 문제 수는 한 개만 늘어난다.
  const tops = new Set(records.filter(r => r.top).map(r => JSON.stringify([r.gym, r.route])));
  byId("visits").textContent = visits.size + "회";
  byId("tops").textContent = tops.size + "개";
  byId("tries").textContent = records.length + "건";
  // 기록에 있는 업장 이름으로 필터와 입력 창의 자동 완성 목록을 다시 만든다.
  const selected = filter.value;
  const gyms = new Set(records.map(r => r.gym));
  filter.replaceChildren(new Option("전체 업장", ""));
  byId("gyms").replaceChildren();
  for (const gym of gyms) {
    filter.add(new Option(gym, gym));
    byId("gyms").append(new Option(gym, gym));
  }
  if (gyms.has(selected)) filter.value = selected;
  showGoal();
  drawRecords(byId("recent"), records.slice(0, 3), false);
  showHistory();
}
filter.onchange = showHistory;
// 같은 사이트를 연 다른 탭에서 기록을 바꾸거나 저장소를 비우면 다시 읽는다.
window.addEventListener("storage", event => {
  if (event.key === logKey || event.key === null) {
    records = readData(logKey, []);
    renderLog();
  }
});
renderLog();
