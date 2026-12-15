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
function comparisonColumn(title, key) {
  const column = document.createElement("div");
  column.innerHTML = '<b></b><label>업장 이름<input maxlength="40"></label>' +
    '<label>색상 순서<input maxlength="160" placeholder="흰색, 노랑, 초록"></label><ol></ol>';
  column.querySelector("b").textContent = title;
  const [gym, colors] = column.querySelectorAll("input");
  const saved = readData(key, {});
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
  colors.addEventListener("input", drawList);
  column.addEventListener("change", () => saveData(key, {gym: gym.value, colors: colors.value}));
  drawList();
  byId("compare").append(column);
}
comparisonColumn("기존 업장", "hold.original");
comparisonColumn("방문 후보", "hold.candidate");
