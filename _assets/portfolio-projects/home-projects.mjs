import { gsap } from "../vendor/gsap-3.15.0/index.js";
import { usesCompactDeviceLayout } from "../device-layout.mjs";
import { projects } from "./projects-data.mjs?v=project-intros-layout";
import { projectPages } from "./project-pages.mjs";

const sectionName = '[data-framer-name="Featured Works"]';
const styles = "/_assets/portfolio-projects/projects.css?v=cover-scroll";
let content;
let workBar;
let activeWork;
let pageNavigator;
const workCards = [];
const coverMotion = matchMedia("(min-width: 1000px) and (prefers-reduced-motion: no-preference)");
let frame = 0;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const titleObserver = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
    const titles = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
    if (!titles.length) return;
    for (const title of titles) titleObserver.unobserve(title);
    if (reducedMotion.matches || content.closest("#main[data-portfolio-editing]")) return;
    const timeline = gsap.timeline();
    timeline.fromTo(titles, { opacity: 0, y: 12 }, {
      opacity: 1,
      y: 0,
      duration: 0.48,
      ease: "power2.out",
      stagger: 0.12,
      clearProps: "opacity,transform",
    });
  }, { threshold: 0.15 })
  : null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(label, url, className) {
  const anchor = element("a", className, label);
  anchor.href = url;
  return anchor;
}

function artwork(source) {
  const image = element("img");
  Object.assign(image, {
    src: source.src, width: source.width, height: source.height,
    alt: source.alt, loading: "lazy", decoding: "async",
  });
  return image;
}

function gallery(project, index) {
  const pages = element("section", "portfolio-work-gallery");
  pages.id = `work-${index + 1}-pages`;
  pages.setAttribute("aria-label", `${project.title.replace("\n", " ")}详情`);
  for (const page of projectPages[project.id]) {
    if (page.src !== project.preview.src) {
      pages.append(artwork(page));
      continue;
    }
    if (project.fullPageCover) continue;
    // The 16:9 cover already shows the top of this image. Reveal any content below the crop once.
    const crop = page.width * 9 / 16;
    if (page.height > crop + 1) {
      const continuation = element("div", "portfolio-work-continuation");
      continuation.style.aspectRatio = `${page.width} / ${page.height - crop}`;
      const image = artwork(page);
      image.style.transform = `translateY(-${crop / page.height * 100}%)`;
      continuation.append(image);
      pages.append(continuation);
    }
  }
  return pages;
}

function updateWorkNavigation() {
  frame = 0;
  if (!content?.isConnected) return;
  const bar = workBar.getBoundingClientRect();
  const stickyTop = Number.parseFloat(getComputedStyle(workBar).top);
  const headerBottom = stickyTop + bar.height;
  workBar.classList.toggle("is-pinned", Math.abs(bar.top - stickyTop) <= 1);
  const barHeight = `${workBar.offsetHeight}px`;
  if (content.style.getPropertyValue("--work-bar-height") !== barHeight) {
    content.style.setProperty("--work-bar-height", barHeight);
  }
  const readingLine = Math.max(headerBottom + 2, window.innerHeight * .36);
  let current = 0;
  for (const [index, work] of workCards.entries()) {
    if (work.getBoundingClientRect().top <= readingLine) current = index;
  }
  if (current !== activeWork) {
    activeWork = current;
    for (const [index, tab] of Array.from(workBar.querySelectorAll(".portfolio-work-tab")).entries()) {
      tab.classList.toggle("is-current", index === current);
      if (index === current) tab.setAttribute("aria-current", "location");
      else tab.removeAttribute("aria-current");
    }
  }
  updatePageNavigator(readingLine, current);
  const coverProgress = workCards.map(work => {
    const body = work.querySelector(".portfolio-work-body");
    if (!coverMotion.matches) return { body, progress: null };
    const distance = Math.max(1, window.innerHeight * .42);
    const stageTop = body.parentElement.getBoundingClientRect().top;
    const progress = Math.max(0, Math.min(1, (headerBottom - stageTop) / distance));
    return { body, progress: progress * progress * (3 - 2 * progress) };
  });
  for (const { body, progress } of coverProgress) {
    if (progress === null) body.style.removeProperty("--cover-progress");
    else {
      const value = progress.toFixed(5);
      if (body.style.getPropertyValue("--cover-progress") !== value) {
        body.style.setProperty("--cover-progress", value);
      }
    }
  }
}

function scheduleWorkNavigationUpdate() {
  if (!frame) frame = requestAnimationFrame(updateWorkNavigation);
}

function card(project, index) {
  const work = element("article", "portfolio-work");
  work.id = `work-card-${index + 1}`;
  work.dataset.framerName = `Work ${index + 1}`;
  work.dataset.workIndex = String(index + 1);
  work.setAttribute("aria-labelledby", `portfolio-work-title-${index + 1}`);

  const heading = element("div", "portfolio-work-heading");
  const title = element("h2", "portfolio-work-title", project.title);
  title.id = `portfolio-work-title-${index + 1}`;
  titleObserver?.observe(title);
  const metadata = element("div", "portfolio-work-meta");
  if (project.year) metadata.append(element("p", "", project.year));
  metadata.append(element("p", "", project.category), element("p", "portfolio-work-tags", project.tags));
  heading.append(title, metadata);

  const body = element("div", "portfolio-work-body");
  const copy = element("div", "portfolio-work-copy");
  const sectionLink = `#work-${index + 1}-pages`;
  copy.append(element("p", "", project.summary), link("查看项目 ↓", sectionLink, "portfolio-work-link"));
  const slot = element("div", "portfolio-cover-slot");
  if (project.fullPageCover) {
    const { width, height } = project.preview;
    slot.classList.add("portfolio-cover-slot-full");
    slot.style.setProperty("--cover-aspect", `${width} / ${height}`);
    slot.style.setProperty("--cover-height-percent", `${height / width * 100}%`);
  }
  const imageLink = link("", sectionLink, "portfolio-work-image");
  imageLink.setAttribute("aria-label", `继续查看${project.title.replace("\n", " ")}`);
  imageLink.append(artwork(project.preview));
  slot.append(imageLink);
  body.append(copy, slot);

  const runway = element("div", "portfolio-cover-runway");
  const stage = element("div", "portfolio-cover-stage");
  // Keep the heading and body in their original editor selector positions.
  const spacer = element("div");
  spacer.hidden = true;
  stage.append(spacer, heading, body);
  runway.append(stage);
  workCards.push(work);
  work.append(runway, gallery(project, index));
  return work;
}

function buildWorkBar() {
  const bar = element("nav", "portfolio-work-bar");
  bar.setAttribute("aria-label", "项目导航");
  bar.addEventListener("transitionend", (event) => {
    if (event.target === bar && event.propertyName === "top") scheduleWorkNavigationUpdate();
  });
  for (const [index, project] of projects.entries()) {
    const title = `${project.number} ${project.label}`;
    const tab = link("", `#work-${index + 1}`, "portfolio-work-tab");
    tab.dataset.workIndex = String(index + 1);
    tab.setAttribute("aria-label", title);
    tab.append(element("span", "portfolio-tab-full", title));
    bar.append(tab);
  }
  return bar;
}

const projectStageNames = ["字节跳动 · 番茄", "夜猫", "京东"];

function buildPageNavigator() {
  const panel = element("details", "portfolio-page-nav");
  const summary = element("summary");
  const stage = element("span", "portfolio-page-stage", "首页");
  const percentage = element("span", "portfolio-page-percent", "0%");
  const progress = element("progress");
  progress.max = 100;
  progress.value = 0;
  progress.setAttribute("aria-label", "整页浏览进度");
  summary.append(stage, percentage, progress);
  const links = element("nav");
  links.setAttribute("aria-label", "页面阶段");
  const destinations = [
    ["首页", "#"],
    ["关于我", "#about"],
    ...projectStageNames.map((name, index) => [name, `#work-${index + 1}`]),
    ["联系", "#footer"],
  ];
  for (const [label, href] of destinations) links.append(link(label, href));
  let hoverTimer;
  let hovered = false;
  panel.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || usesCompactDeviceLayout()) return;
    clearTimeout(hoverTimer);
    hovered = true;
    panel.open = true;
  });
  panel.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse" || usesCompactDeviceLayout()) return;
    hovered = false;
    // Leave enough time to cross the gap between the badge and its menu.
    hoverTimer = setTimeout(() => { panel.open = false; }, 140);
  });
  summary.addEventListener("click", (event) => {
    if (!usesCompactDeviceLayout() && hovered && event.detail > 0 && event.pointerType !== "touch") event.preventDefault();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!panel.contains(event.target)) panel.open = false;
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !panel.open) return;
    panel.open = false;
    summary.focus();
  });
  links.addEventListener("click", () => { panel.open = false; });
  panel.append(summary, links);
  document.body.append(panel);
  return { stage, percentage, progress, links };
}

function updatePageNavigator(readingLine, current) {
  const { stage, percentage, progress, links } = pageNavigator;
  const reached = (id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= readingLine;
  const index = reached("footer") ? links.children.length - 1 : content.getBoundingClientRect().top <= readingLine
    ? current + 2 : reached("about") ? 1 : 0;
  const active = links.children[index];
  if (!active.hasAttribute("aria-current")) {
    links.querySelector("[aria-current]")?.removeAttribute("aria-current");
    active.setAttribute("aria-current", "location");
    stage.textContent = active.textContent;
  }
  const scroller = document.scrollingElement;
  const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
  const value = Math.round(Math.max(0, Math.min(1, scroller.scrollTop / maxScroll)) * 100);
  if (progress.value !== value) {
    progress.value = value;
    percentage.textContent = `${value}%`;
  }
}

function mount() {
  if (location.pathname !== "/") return;
  const slot = document.querySelector(`#main ${sectionName}`);
  if (!slot || content?.parentNode === slot) return;
  if (!content) {
    content = element("section", "portfolio-works");
    content.setAttribute("aria-label", "精选作品");
    workBar = buildWorkBar();
    content.append(workBar, ...projects.flatMap((project, index) => {
      const marker = element("span", "portfolio-work-anchor");
      marker.id = `work-${index + 1}`;
      marker.setAttribute("aria-hidden", "true");
      return [marker, card(project, index)];
    }));
  }
  if (!document.querySelector(`link[href="${styles}"]`)) {
    const sheet = element("link");
    sheet.rel = "stylesheet";
    sheet.href = styles;
    document.head.append(sheet);
  }
  pageNavigator ??= buildPageNavigator();
  slot.append(content);
  scheduleWorkNavigationUpdate();
  if (/^#work-[1-3](?:-pages)?$/.test(location.hash)) {
    const requested = location.hash.slice(1);
    requestAnimationFrame(() => {
      if (location.hash === `#${requested}`) document.getElementById(requested)?.scrollIntoView();
    });
  }
}

function initialize() {
  mount();
  const main = document.getElementById("main");
  if (main) new MutationObserver(mount).observe(main, { childList: true, subtree: true });
  window.addEventListener("scroll", scheduleWorkNavigationUpdate, { passive: true });
  window.addEventListener("resize", scheduleWorkNavigationUpdate);
  coverMotion.addEventListener("change", scheduleWorkNavigationUpdate);
  window.visualViewport?.addEventListener("resize", scheduleWorkNavigationUpdate);
  if (document.fonts) document.fonts.ready.then(scheduleWorkNavigationUpdate);
  if (typeof ResizeObserver !== "undefined") {
    const resize = new ResizeObserver(scheduleWorkNavigationUpdate);
    if (main) resize.observe(main);
  }

  // The imported Framer navigation keeps its styling while opening the personal work index.
  document.addEventListener("click", (event) => {
    if (location.pathname !== "/" || event.defaultPrevented || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('#main a[href="./works-all"], #main a[href="/works-all"]');
    if (!anchor || event.button !== 0 || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.metaKey || event.ctrlKey || event.shiftKey) window.open("/projects", "_blank", "noopener");
    else location.assign("/projects");
  }, true);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
else initialize();
