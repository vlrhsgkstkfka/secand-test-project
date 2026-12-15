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
