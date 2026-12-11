const layout = "/_assets/home-featured-layout.css";
const original = "Flavors of Indonesia Illustrated Cookbook";
const revised = "番茄系产品福利中心\n用增业务产品设计";
const selectors = '#main [data-framer-name="Work 1"] .framer-1ahwsp6 > :is(h2,h3)';

function synchronizeTitle() {
  if (location.pathname !== "/") return;
  if (!document.querySelector(`link[href="${layout}"]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = layout;
    document.head.append(link);
  }
  for (const heading of document.querySelectorAll(selectors)) {
    if (heading.textContent.trim() === original) heading.textContent = revised;
    if (heading.textContent === revised && heading.style.whiteSpace !== "pre-line") {
      heading.style.whiteSpace = "pre-line";
    }
  }
}

function start() {
  synchronizeTitle();
  const main = document.getElementById("main");
  if (main) new MutationObserver(synchronizeTitle).observe(main, { childList: true, subtree: true, characterData: true });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
