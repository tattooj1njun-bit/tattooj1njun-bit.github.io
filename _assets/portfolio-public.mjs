import "/_assets/device-scrollbar.mjs";
import { editElement } from "/_assets/portfolio-page-changes.mjs";
import { publishedChanges } from "/_assets/published-page-changes.mjs?v=hero-first-paint";

const folderPrefix = "@folder ";
const page = location.pathname.replace(/\/$/, "") || "/";
const changes = Object.entries(publishedChanges[page] ?? {});
const applied = new Map();
let folderDocument;
let scheduled = false;

function applyPublishedChanges() {
  scheduled = false;
  const targets = changes.flatMap(([key, change]) => {
    const isFolder = key.startsWith(folderPrefix);
    const target = isFolder
      ? folderDocument?.querySelector(key.slice(folderPrefix.length))
      : document.querySelector(key);
    return target ? [{ key, target, change }] : [];
  });
  for (const { key, target, change } of targets) {
    const previous = applied.get(key);
    if (previous?.target === target) continue;
    previous?.undo();
    applied.set(key, { target, undo: editElement(target, change) });
  }
  if (!document.documentElement.hasAttribute("data-portfolio-editor-ready")) {
    document.documentElement.setAttribute("data-portfolio-editor-ready", "");
  }
}

function scheduleChanges() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(applyPublishedChanges);
}

const observer = new MutationObserver((records) => {
  const hasNewTargets = records.some(({ addedNodes, removedNodes }) =>
    [...addedNodes, ...removedNodes].some((node) =>
      node.nodeType === Node.ELEMENT_NODE && !node.hasAttribute("data-portfolio-spacer")));
  if (hasNewTargets) scheduleChanges();
});
const main = document.querySelector("#main");
if (main && changes.length) observer.observe(main, { childList: true, subtree: true });

document.addEventListener("load", (event) => {
  if (!event.target.matches?.(".portfolio-alternate-hero")) return;
  folderDocument = event.target.contentDocument;
  const folder = folderDocument?.getElementById("main");
  if (folder && changes.length) observer.observe(folder, { childList: true, subtree: true });
  scheduleChanges();
}, true);
scheduleChanges();

if (page === "/") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "published-home-switch";
  button.textContent = "切换其他创意首页";
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    const alternate = button.getAttribute("aria-pressed") !== "true";
    const event = new CustomEvent("portfolio:alternate-hero", { detail: alternate, cancelable: true });
    if (window.dispatchEvent(event)) return;
    button.setAttribute("aria-pressed", String(alternate));
    button.textContent = alternate ? "切回钥匙扣首页" : "切换其他创意首页";
  });
  document.body.append(button);
}
