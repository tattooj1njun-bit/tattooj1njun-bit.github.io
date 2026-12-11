const sheet = document.querySelector(".resume-sheet");
const tabs = Array.from(sheet.querySelectorAll(".resume-tabs a"));
const panels = Array.from(sheet.querySelectorAll(".resume-card"));

function showFrontCard(hash) {
  const active = tabs.find((tab) => tab.hash === hash) ?? tabs[0];
  const activePanel = `resume-panel-${active.hash.slice(1)}`;
  for (const tab of tabs) {
    if (tab === active) tab.setAttribute("aria-current", "true");
    else tab.removeAttribute("aria-current");
  }
  for (const panel of panels) panel.classList.toggle("is-front", panel.id === activePanel);
  sheet.setAttribute("data-resume-ready", "");
}

for (const tab of tabs) {
  tab.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== tab.hash) history.pushState(null, "", tab.hash);
    showFrontCard(tab.hash);
  });
}

window.addEventListener("hashchange", () => showFrontCard(location.hash));
showFrontCard(location.hash);
