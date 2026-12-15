// 여러 기능에서 화면 요소를 id로 찾을 때 사용하는 공통 함수다.
const byId = id => document.getElementById(id);

// 주소의 # 뒤에 해당하는 화면만 보인다. 일치하는 화면이 없으면 홈을 연다.
function showPage() {
  const pages = [...document.querySelectorAll("main section")];
  const page = pages.find(item => "#" + item.id === location.hash) || pages[0];
  for (const item of pages) item.hidden = item !== page;
  // 선택한 메뉴를 화면과 스크린 리더에서 구분할 수 있도록 표시한다.
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  window.scrollTo(0, 0);
}
// 메뉴 이동이나 뒤로 가기로 주소가 달라질 때와 처음 열 때 화면을 맞춘다.
window.addEventListener("hashchange", showPage);
showPage();

// 저장된 JSON 문자열을 복원한다. 기록이 없거나 읽을 수 없으면 기본값을 사용한다.
function readData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

// 브라우저 저장소에는 문자열만 저장되므로 값을 JSON으로 변환하고 성공 여부를 반환한다.
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    alert("저장 공간과 브라우저의 사이트 데이터 허용 설정을 확인해 주세요.");
    return false;
  }
}
