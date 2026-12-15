const logKey = "hold.log.v1";
const entry = byId("entry");
const fields = entry.elements;
const filter = byId("filter");
const editor = byId("editor");
let records = readData(logKey, []);

function openForm(previous) {
  entry.reset();
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  fields.date.max = fields.date.value = localDate.toISOString().slice(0, 10);
  fields.gym.value = previous?.gym || filter.value || records[0]?.gym || "";
  fields.route.value = previous?.route || "";
  editor.showModal();
}

for (const button of document.querySelectorAll("[data-new]")) {
  button.onclick = () => openForm();
}
byId("close").onclick = () => editor.close();

function persist(next) {
  next.sort((a, b) => b.date.localeCompare(a.date));
  if (!saveData(logKey, next)) return false;
  records = next;
  renderLog();
  return true;
}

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
    alert("암장 이름과 문제를 입력해 주세요.");
    return;
  }
  if (persist([record, ...records])) {
    editor.close();
    filter.value = "";
    showHistory();
  }
};

function showGoal() {
  const last = records[0];
  let goal = "첫 문제에 도전해 보세요";
  let context = "어디까지 올랐는지 남겨 보세요.";
  if (last) {
    const attempts = records.filter(r => r.gym === last.gym && r.route === last.route);
    const best = Math.max(...attempts.map(r => r.holds));
    context = last.gym + " · " + last.route;
    if (last.top) {
      goal = "같은 난이도의 새 문제 도전";
      context += " 완등!";
    } else if (attempts.some(r => r.top)) {
      goal = "같은 문제 다시 완등하기";
    } else {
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

function drawRecords(target, items, removable) {
  target.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.textContent = "첫 기록을 남기면 다음 목표가 생겨요.";
    target.append(empty);
  }
  for (const record of items) {
    const card = document.createElement("article");
    card.innerHTML = '<small></small><div class="row"><b></b><span></span></div><p></p>';
    card.querySelector("small").textContent = record.date + " · " + record.gym;
    card.querySelector("b").textContent = record.route;
    card.querySelector("span").textContent = record.top ? "✓ 완등" : record.holds + "홀드";
    card.querySelector("p").textContent = record.note;
    const retry = document.createElement("button");
    retry.textContent = "다시 도전";
    retry.onclick = () => openForm(record);
    card.append(retry);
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

function showHistory() {
  const items = records.filter(r => !filter.value || r.gym === filter.value);
  drawRecords(byId("records"), items, true);
}

function renderLog() {
  // 같은 날 같은 암장에서 여러 문제를 시도해도 방문은 한 번이다.
  const visits = new Set(records.map(r => JSON.stringify([r.date, r.gym])));
  const tops = new Set(records.filter(r => r.top).map(r => JSON.stringify([r.gym, r.route])));
  byId("visits").textContent = visits.size + "회";
  byId("tops").textContent = tops.size + "개";
  byId("tries").textContent = records.length + "건";
  const selected = filter.value;
  const gyms = new Set(records.map(r => r.gym));
  filter.replaceChildren(new Option("전체 암장", ""));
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
window.addEventListener("storage", event => {
  if (event.key === logKey || event.key === null) {
    records = readData(logKey, []);
    renderLog();
  }
});
renderLog();
