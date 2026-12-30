import { projects } from "./projects-data.mjs?v=project-intros-layout";
// A cover can be cropped or transformed in the gallery. Always show its full source.
const selector = ".project-detail-media > img, .portfolio-work-gallery img, .portfolio-work-image > img";
const sheet = document.createElement("link");
sheet.rel = "stylesheet";
sheet.href = new URL("./image-viewer.css", import.meta.url);
document.head.append(sheet);

const dialog = document.createElement("dialog");
dialog.className = "work-viewer";
dialog.id = "work-viewer";
// Let the native scroll container handle wheel and touch instead of the homepage's Lenis.
dialog.setAttribute("data-lenis-prevent", "");
dialog.innerHTML = `
  <button type="button" aria-label="关闭图片" autofocus>
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 5L19 19M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>
  </button>
  <output class="work-viewer-count" aria-label="当前页" aria-live="polite"></output>
  <div class="viewer-finish" hidden aria-live="polite">
    <span></span><button type="button"></button>
  </div>
  <div class="work-viewer-frame"><div class="work-viewer-scroll" tabindex="0" role="region" aria-label="图片内容"></div></div>`;
const scroller = dialog.querySelector(".work-viewer-scroll");

const counter = dialog.querySelector("output");
let origin;
let sourcePages;
let activePage = 0;
let readingPoint;
let pageWidth = 0;
let pageHeight = 0;
let measuredTop = 0;
let session = null;
const galleries = new Map();
const finish = dialog.querySelector(".viewer-finish");
const nextButton = finish.querySelector("button");

function projectOf(image) {
  return projects.find(project => new URL(image.src).pathname.includes("/portfolio-projects/" + project.id + "/"));
}

nextButton.addEventListener("click", () => {
  const next = session.next;
  if (!next) {
    session.contact = true;
    closeViewer();
    return;
  }
  const images = galleries.get(next.id);
  if (images) showProject(images[0], images, { fraction: 0, viewport: 0 }, true);
  else location.assign(next.url + "/#viewer");
});

// The platform may hide overlay scrollbars. Keep this rail outside the images
// and map its travel to the single scroll range of the entire project.
const rail = document.createElement("div");
rail.className = "viewer-scrollbar";
rail.setAttribute("aria-hidden", "true");
const thumb = document.createElement("span");
rail.append(thumb);

function syncRail() {
  const range = scroller.scrollHeight - scroller.clientHeight;
  const height = rail.clientHeight;
  const size = Math.min(height, Math.max(36, height * scroller.clientHeight / scroller.scrollHeight));
  const progress = range ? Math.max(0, Math.min(1, scroller.scrollTop / range)) : 0;
  thumb.style.height = size + "px";
  thumb.style.transform = "translateY(" + progress * (height - size) + "px)";
}

let grab = 0;
function drag(event) {
  const track = rail.getBoundingClientRect();
  const travel = track.height - thumb.getBoundingClientRect().height;
  if (travel <= 0) return;
  const progress = (event.clientY - track.top - grab) / travel;
  scroller.scrollTop = progress * (scroller.scrollHeight - scroller.clientHeight);
}
rail.addEventListener("pointerdown", event => {
  if (event.button !== 0 || !event.isPrimary) return;
  event.preventDefault();
  const box = thumb.getBoundingClientRect();
  grab = event.target === thumb ? event.clientY - box.top : box.height / 2;
  rail.setPointerCapture(event.pointerId);
  if (event.target !== thumb) drag(event);
});
rail.addEventListener("pointermove", event => {
  if (rail.hasPointerCapture(event.pointerId)) drag(event);
});
rail.addEventListener("wheel", event => {
  if (event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  scroller.scrollTop += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientHeight : 1);
}, { passive: false });

function measurePage(index) {
  const page = scroller.children[index];
  const height = scroller.clientHeight;
  const rect = page.getBoundingClientRect();
  const top = rect.top - scroller.getBoundingClientRect().top;
  const pageSize = rect.height;
  const bottom = top + pageSize;
  // Across a seam, use the part of the numbered page that is actually visible.
  const y = Math.min(Math.max(height / 2, top), bottom);
  if (index === scroller.childElementCount - 1 && bottom <= height + 1)
    return { fraction: 1, viewport: 1 };
  if (!index && scroller.scrollTop <= 1) return { fraction: 0, viewport: 0 };
  return { fraction: (y - top) / pageSize, viewport: y / height };
}

function positionViewer(page, point) {
  pageWidth = scroller.clientWidth;
  pageHeight = scroller.clientHeight;
  const rect = page.getBoundingClientRect();
  const y = scroller.getBoundingClientRect().top + point.viewport * pageHeight;
  scroller.scrollTop += rect.top + point.fraction * rect.height - y;
}

function updatePage(target) {
  const pages = scroller.children;
  if (!dialog.open || !pages.length) return;
  const marker = scroller.scrollTop + scroller.clientHeight * .5;
  let index = 0;
  while (index + 1 < pages.length && pages[index + 1].offsetTop <= marker) index++;
  if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) index = pages.length - 1;
  if (target !== undefined) index = target;
  if (activePage !== index || !counter.value) {
    counter.value = (index + 1) + " / " + pages.length;
  }
  activePage = index;
  const atEnd = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 2;
  finish.hidden = !atEnd;
  syncRail();
  measuredTop = scroller.scrollTop;
  readingPoint = measurePage(index);
}

scroller.addEventListener("scroll", () => {
  // Zoom may emit scroll before ResizeObserver has restored the reading position.
  if (scroller.scrollTop !== measuredTop && scroller.clientWidth === pageWidth &&
      scroller.clientHeight === pageHeight && dialog.open) {
    if (session && Math.abs(scroller.scrollTop - measuredTop) > .01) session.moved = true;
    updatePage();
  }
}, { passive: true });
new ResizeObserver(() => {
  const page = scroller.children[activePage];
  if (!dialog.open || !page) return;
  positionViewer(page, readingPoint);
  updatePage(activePage);
}).observe(scroller);

function keepPosition() {
  if (origin && (Math.abs(window.scrollY - origin.top) > 0.75 || Math.abs(window.scrollX - origin.left) > 0.75))
    window.scrollTo(origin);
}

// Return to the original node for the displayed page, including the JD cover
// which appears second in reading order but first in the homepage DOM.
function resumeAtPage(image, point) {
  if (!image?.isConnected) return;
  const works = image.closest(".portfolio-works");
  const bar = works?.querySelector(".portfolio-work-bar");
  const runway = image.closest(".portfolio-cover-runway");
  const cover = runway && works.classList.contains("has-cover-scroll");
  const stage = cover && runway.querySelector(".portfolio-cover-stage");
  const header = document.querySelector(".portfolio-top-nav");
  // Sticky covers only start scrolling once the stage reaches full size.
  const gutter = stage ? parseFloat(getComputedStyle(stage.querySelector(".portfolio-work-body")).paddingTop) : 0;

  // The site header slides out on downward jumps and back in on upward ones.
  // Use the actual destination in document space, never the modal's scroll offset.
  function align(settled) {
    if (!image.isConnected || dialog.open) return;
    const rect = image.getBoundingClientRect();
    const top = stage ? runway.getBoundingClientRect().bottom - stage.getBoundingClientRect().height : rect.top;
    const height = stage ? stage.getBoundingClientRect().height - gutter : rect.height;
    function distance(edge) {
      const offset = point.fraction * height - point.viewport * (innerHeight - edge - 12);
      return top - edge + (stage ? Math.max(0, gutter + offset) : offset);
    }
    const tabs = bar?.getBoundingClientRect();
    let edge = tabs?.bottom ?? 12;
    if (tabs && !settled && Math.abs(distance(edge)) >= 12) {
      edge = tabs.height + (distance(edge) < 0 && header ? header.getBoundingClientRect().height : 0);
    }
    const delta = distance(edge);
    if (Math.abs(delta) > .75) {
      window.scrollTo({ top: window.scrollY + delta, behavior: "instant" });
    }
  }

  image.closest("[data-view-image]")?.focus({ preventScroll: true });
  align(false);
  // Recheck after sticky navigation, focus restoration and layout have settled.
  // Any new input immediately hands scrolling back to the reader.
  const controller = new AbortController();
  const finish = () => {
    controller.abort();
    align(true);
  };
  const timer = setTimeout(finish, 380);
  controller.signal.addEventListener("abort", () => clearTimeout(timer));
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown", "resize"]) {
    window.addEventListener(type, () => controller.abort(), {
      capture: true, passive: true, signal: controller.signal,
    });
  }
}

document.body.append(dialog);

// A modal is in the browser top layer, above even the highest body z-index.
// Move the live preset's layers together so its animation and pointer tracking continue.
const cursorLayers = "#liquid-metal-cursor, #fluid-cursor-coin, #liquid-cursor-coin, #liquid-metal-meteors, #liquid-metal-stream, #liquid-falling-drops";
function moveCursorLayers(from, to) {
  for (const layer of [...from.children]) {
    if (layer.matches(cursorLayers)) to.append(layer);
  }
}
const cursorObserver = new MutationObserver(() => {
  if (dialog.open) moveCursorLayers(document.body, dialog);
});

function closeViewer() {
  // Capture the final drag position even if the scroll event is still queued.
  if (session && scroller.scrollTop !== measuredTop) {
    session.moved = true;
    updatePage();
  }
  dialog.close();
}
dialog.addEventListener("cancel", event => {
  if (!session) return;
  event.preventDefault();
  closeViewer();
});
dialog.querySelector("button").addEventListener("click", closeViewer);
dialog.addEventListener("click", event => {
  if (event.target === dialog) closeViewer();
});
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  cursorObserver.disconnect();
  moveCursorLayers(dialog, document.body);
  window.removeEventListener("scroll", keepPosition);
  const contact = session?.contact;
  const unchanged = session && !session.moved;
  const destination = unchanged ? session.image : sourcePages?.[activePage];
  const point = unchanged ? session.point : readingPoint;
  const restore = unchanged && innerWidth === session.width && innerHeight === session.height;
  if (restore) keepPosition();
  rail.remove();
  session = null;
  origin = null;
  sourcePages = null;
  scroller.replaceChildren();
  if (contact) {
    const link = document.querySelector('.portfolio-top-nav a[href="#footer"]');
    if (link) link.click();
    else location.assign("/?contact=jd");
  } else if (!restore) resumeAtPage(destination, point);
});

function openImage(event, image, images) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.altKey || image.closest("[data-portfolio-editing]") || dialog.open) return;
  event.preventDefault();
  const rect = image.getBoundingClientRect();
  const bar = image.closest(".portfolio-works")?.querySelector(".portfolio-work-bar");
  const edge = bar?.getBoundingClientRect().bottom ?? 12;
  const y = event.detail || event.clientY ? event.clientY : (Math.max(edge, rect.top) + Math.min(innerHeight, rect.bottom)) / 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const point = {
    fraction: clamp((y - rect.top) / rect.height),
    viewport: clamp((y - edge) / Math.max(1, innerHeight - edge - 12)),
  };
  showProject(image, images, point, false);
}

function showProject(image, images, point, switched) {
  const project = projectOf(image);
  const next = project && projects[projects.indexOf(project) + 1];
  session = { image, point, width: innerWidth, height: innerHeight, moved: switched, next };
  finish.querySelector("span").textContent = next ? "本项目已看完，查看下一个项目？" : "全部作品已看完";
  nextButton.hidden = !next && project?.id !== "jd";
  nextButton.textContent = next ? next.title.split("\n")[0] + " →" : "联系金晓俊 →";
  scroller.parentElement.append(rail);
  const pages = images.map(source => {
    const page = new Image();
    page.alt = source.alt;
    page.loading = source === image ? "eager" : "lazy";
    page.decoding = "async";
    // Reserve each page's height before decoding, including the pages above the target.
    page.width = Number(source.getAttribute("width"));
    page.height = Number(source.getAttribute("height"));
    page.src = source.currentSrc || source.src;
    return page;
  });
  dialog.setAttribute("aria-label", image.alt || "作品图片");
  sourcePages = images;
  if (!switched) origin = { top: window.scrollY, left: window.scrollX, behavior: "instant" };
  window.addEventListener("scroll", keepPosition, { passive: true });
  counter.value = "";
  scroller.replaceChildren(...pages);
  if (!switched) dialog.showModal();
  moveCursorLayers(document.body, dialog);
  cursorObserver.observe(document.body, { childList: true });
  const index = images.indexOf(image);
  positionViewer(pages[index], point);
  updatePage(index);
  const initial = session;
  requestAnimationFrame(() => {
    if (initial !== session || !dialog.open || initial.moved || scroller.scrollTop !== measuredTop) return;
    positionViewer(pages[index], point);
    updatePage(index);
  });
  scroller.focus({ preventScroll: true });
}

export function enableImageViewer(root, order) {
  const images = [...root.querySelectorAll(selector)];
  // The JD homepage preview is page two. Follow the detail page's reading order.
  if (order) {
    const positions = new Map(order.map((page, index) => [page.src, index]));
    images.sort((a, b) => positions.get(a.getAttribute("src")) - positions.get(b.getAttribute("src")));
  }
  const project = images.length && projectOf(images[0]);
  if (project) galleries.set(project.id, images);
  for (const image of images) {
    const trigger = image.closest("a") || image;
    if (trigger.hasAttribute("data-view-image")) continue;
    trigger.setAttribute("data-view-image", "");
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-label", "查看大图 · " + image.alt);
    if (trigger === image) {
      trigger.tabIndex = 0;
      trigger.setAttribute("role", "button");
    }
    trigger.addEventListener("click", event => openImage(event, image, images));
    trigger.addEventListener("keydown", event => {
      if (event.key === " " || (event.key === "Enter" && trigger === image)) openImage(event, image, images);
    });
  }
}

const detail = document.querySelector(".project-detail-media");
if (detail) {
  enableImageViewer(detail);
  if (location.hash === "#viewer") {
    history.replaceState(history.state, "", location.pathname + location.search);
    const images = [...detail.querySelectorAll(selector)];
    if (images.length) showProject(images[0], images, { fraction: 0, viewport: 0 }, false);
  }
}
