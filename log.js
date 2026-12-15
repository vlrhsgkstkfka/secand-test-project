// 등반 기록을 다시 불러올 때도 같은 저장 키를 사용한다.
const logKey = "hold.log.v1";
const entry = byId("entry");
const fields = entry.elements;
const filter = byId("filter");
const editor = byId("editor");
let records = readData(logKey, []);

const palette = new Map(Object.entries({
  흰색:"#fff", 분홍:"#fa95b6", 빨강:"#e34542", 주황:"#ff902e", 노랑:"#ffd83c",
  연두:"#aada46", 초록:"#35a86c", 진초록:"#125638", 하늘색:"#70c9f5", 파랑:"#3577df",
  남색:"#28417d", 보라:"#935ac4", 갈색:"#995c36", 회색:"#888", 검정:"#222"
}));
for (const color of palette.keys()) fields.tape.add(new Option(color, color));
fields.tape.add(new Option("직접 입력", "custom"));
fields.tape.onchange = () => {
  byId("customLabel").hidden = fields.tape.value !== "custom";
  fields.customTape.required = fields.tape.value === "custom";
};
fields.top.onchange = () => { byId("issueLabel").hidden = fields.top.checked; };

// 사진은 용량이 큰 파일을 저장할 수 있는 IndexedDB에 넣고 기록에는 사진 번호만 남긴다.
function photoStore(action, value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("hold.photos", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("images", { autoIncrement:true });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("images", action === "get" ? "readonly" : "readwrite");
      const operation = tx.objectStore("images")[action](value);
      tx.oncomplete = () => resolve(operation.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}

const picker = byId("photo");
const saveEntry = byId("saveEntry");
let picture = null;
let saving = false;
function clearPhoto() {
  picker.value = "";
  picture = null;
  byId("preview").removeAttribute("src");
  byId("previewBox").hidden = true;
  byId("photoHint").textContent = "사진은 이 브라우저에만 저장돼요.";
  saveEntry.disabled = false;
}
byId("clearPhoto").onclick = clearPhoto;
picker.onchange = async () => {
  const file = picker.files[0];
  if (!file) return clearPhoto();
  saveEntry.disabled = true;
  picture = null;
  byId("previewBox").hidden = true;
  byId("photoHint").textContent = "사진을 준비하고 있어요.";
  const url = URL.createObjectURL(file);
  try {
    // 긴 변을 최대 1600픽셀로 줄이고 원본의 위치 정보는 복사하지 않는다.
    const img = new Image();
    img.src = url;
    await img.decode();
    if (picker.files[0] !== file) return;
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    picture = canvas.toDataURL("image/jpeg", 0.82);
    byId("preview").src = picture;
    byId("previewBox").hidden = false;
    byId("photoHint").textContent = "기록을 저장하면 이 사진도 함께 저장돼요.";
    saveEntry.disabled = false;
  } catch {
    if (picker.files[0] !== file) return;
    clearPhoto();
    byId("photoHint").textContent = "사진을 읽지 못했어요. JPG 또는 PNG로 다시 선택해 주세요.";
  } finally {
    URL.revokeObjectURL(url);
  }
};

function showDetails(card, record) {
  const info = document.createElement("div");
  info.className = "tags";
  if (palette.has(record.tape)) {
    const dot = document.createElement("i");
    dot.className = "swatch";
    dot.style.background = palette.get(record.tape);
    info.append(dot);
  }
  if (record.tape || record.issue) {
    info.append([record.tape, record.issue && "막힌 유형 · " + record.issue].filter(Boolean).join(" / "));
    card.insertBefore(info, card.querySelector("p"));
  }
  if (!record.photoId) return;
  const button = document.createElement("button");
  button.className = "snapshot";
  button.textContent = "사진 불러오는 중";
  card.append(button);
  photoStore("get", record.photoId).then(src => {
    if (!src) throw new Error();
    const img = new Image();
    img.alt = record.route + " 사진 확대";
    img.loading = "lazy";
    img.src = src;
    button.replaceChildren(img);
    button.onclick = () => {
      byId("fullPhoto").src = src;
      byId("viewer").showModal();
    };
  }).catch(() => { button.textContent = "사진을 불러올 수 없어요."; });
}
byId("viewer").onclose = () => byId("fullPhoto").removeAttribute("src");

// 다시 도전할 때는 이전 업장, 문제와 색상만 채우고 이번 시도 결과는 새로 받는다.
function openForm(previous) {
  entry.reset();
  clearPhoto();
  const tape = previous?.tape || "";
  fields.tape.value = tape && !palette.has(tape) ? "custom" : tape;
  fields.customTape.value = fields.tape.value === "custom" ? tape : "";
  fields.tape.onchange();
  fields.top.onchange();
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
editor.oncancel = event => { if (saving) event.preventDefault(); };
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
entry.onsubmit = async event => {
  event.preventDefault();
  if (saving || saveEntry.disabled) return;
  const tape = fields.tape.value === "custom" ? fields.customTape.value.trim() : fields.tape.value;
  if (!tape && fields.tape.value === "custom") return alert("색상 이름을 입력해 주세요.");
  const record = {
    tape,
    issue: fields.top.checked ? "" : fields.issue.value,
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
  saving = true;
  editor.inert = true;
  try {
    if (picture) record.photoId = await photoStore("add", picture);
    if (persist([record, ...records])) {
      editor.close();
      filter.value = "";
      showHistory();
    } else if (record.photoId) {
      // 기록 저장에 실패하면 연결되지 않은 사진도 정리한다.
      await photoStore("delete", record.photoId);
    }
  } catch {
    alert("사진을 저장하지 못했어요. 저장 공간을 확인하거나 사진을 빼고 다시 시도해 주세요.");
  } finally {
    saving = false;
    editor.inert = false;
  }
};

// 기록이 없으면 첫 도전을 안내하고, 있으면 가장 최근 문제를 기준으로 목표를 정한다.
function showGoal() {
  const last = records[0];
  let goal = "첫 문제에 도전해 보세요";
  let context = "어디까지 올랐는지 남겨 보세요.";
  if (last) {
    // 업장, 문제 이름, 색상이 모두 같은 시도만 모아 최고 홀드 수를 구한다.
    const attempts = records.filter(r => r.gym === last.gym && r.route === last.route && (r.tape || "") === (last.tape || ""));
    const best = Math.max(...attempts.map(r => r.holds));
    context = [last.gym, last.tape, last.route].filter(Boolean).join(" · ");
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
    showDetails(card, record);
    const retry = document.createElement("button");
    retry.textContent = "다시 도전";
    retry.onclick = () => openForm(record);
    card.append(retry);
    // 전체 기록 화면에서만 삭제 버튼을 제공하며 선택한 시도 한 건만 지운다.
    if (removable) {
      const remove = document.createElement("button");
      remove.textContent = "삭제";
      remove.onclick = () => {
        if (confirm(record.route + " 기록과 첨부 사진을 삭제할까요?")) {
          if (persist(records.filter(item => item !== record)) && record.photoId) {
            photoStore("delete", record.photoId).catch(() => alert("첨부 사진을 삭제하지 못했어요."));
          }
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
  // 색상 순서는 업장마다 달라 가장 최근 도전과 최근 완등을 구분한다.
  const latest = items.find(r => r.tape);
  const completed = items.find(r => r.top && r.tape);
  byId("lastColor").hidden = !latest;
  byId("lastColor").textContent = latest ? "최근 도전 · " + latest.tape + " (" + latest.gym + ")" +
    (completed ? " / 최근 완등 · " + completed.tape + " (" + completed.gym + ")" : "") : "";
  drawRecords(byId("records"), items, true);
}

function renderLog() {
  // 같은 날 같은 업장에서 여러 문제를 시도해도 방문은 한 번이다.
  const visits = new Set(records.map(r => JSON.stringify([r.date, r.gym])));
  // 같은 업장의 같은 문제를 여러 번 완등해도 문제 수는 한 개만 늘어난다.
  const tops = new Set(records.filter(r => r.top).map(r => JSON.stringify([r.gym, r.route, r.tape || ""])));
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
