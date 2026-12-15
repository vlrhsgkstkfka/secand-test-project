const byId = id => document.getElementById(id);

function showPage() {
  const pages = [...document.querySelectorAll("main section")];
  const page = pages.find(item => "#" + item.id === location.hash) || pages[0];
  for (const item of pages) item.hidden = item !== page;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", showPage);
showPage();

function readData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    alert("저장 공간과 브라우저의 사이트 데이터 허용 설정을 확인해 주세요.");
    return false;
  }
}

// 두 지점의 색 순서를 따로 표시해 같은 순위를 동일한 등급으로 환산하지 않는다.
function comparisonColumn(title, key, example) {
  const column = document.createElement("div");
  column.innerHTML = '<b></b><label>업장 이름<input maxlength="40"></label>' +
    '<label>색상 순서<input maxlength="160" placeholder="흰색, 노랑, 초록"></label><ol></ol>';
  column.querySelector("b").textContent = title;
  const [gym, colors] = column.querySelectorAll("input");
  const saved = example || readData(key, {});
  gym.value = saved.gym || "";
  colors.value = saved.colors || "";
  function drawList() {
    const list = column.querySelector("ol");
    list.replaceChildren();
    for (const color of colors.value.split(/[,，]/)) {
      if (!color.trim()) continue;
      const item = document.createElement("li");
      item.textContent = color.trim();
      list.append(item);
    }
  }
  if (example) {
    gym.readOnly = colors.readOnly = true;
  } else {
    colors.addEventListener("input", drawList);
    column.addEventListener("change", () => saveData(key, {gym: gym.value, colors: colors.value}));
  }
  drawList();
  byId("compare").append(column);
}

function showComparison(useExample) {
  byId("compare").replaceChildren();
  const button = byId("example");
  button.setAttribute("aria-pressed", String(useExample));
  button.textContent = useExample ? "내 입력으로 돌아가기" : "테스트 업장 2곳 예시 보기";
  if (useExample) {
    comparisonColumn("기존 업장", null, {gym: "테스트 A", colors: "흰색, 노랑, 초록, 파랑, 빨강, 검정"});
    comparisonColumn("방문 후보", null, {gym: "테스트 B", colors: "노랑, 흰색, 파랑, 초록, 보라, 빨강, 검정"});
  } else {
    comparisonColumn("기존 업장", "hold.original");
    comparisonColumn("방문 후보", "hold.candidate");
  }
}
byId("example").onclick = () => showComparison(byId("example").getAttribute("aria-pressed") !== "true");
showComparison(false);
