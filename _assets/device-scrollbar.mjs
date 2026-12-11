const compactViewport = matchMedia("(max-width: 1180px), (max-width: 1366px) and (pointer: coarse)");
const styles = document.createElement("style");
styles.textContent = `
  html[data-device-scrollbar] { scrollbar-width: none; }
  html[data-device-scrollbar]::-webkit-scrollbar { display: none; }
  .device-scroll-thumb {
    position: fixed;
    z-index: 2147483642;
    inset: 0 3px auto auto;
    width: 4px;
    border-radius: 999px;
    background: #8d8d8dc9;
    pointer-events: none;
    opacity: 0;
    transition: opacity 220ms ease-out;
  }
  .device-scroll-thumb.is-scrolling { opacity: 1; }
  @media (prefers-reduced-motion: reduce) {
    .device-scroll-thumb { transition: none; }
  }
`;

const root = document.documentElement;
const thumb = document.createElement("div");
thumb.className = "device-scroll-thumb";
thumb.setAttribute("aria-hidden", "true");
let hideTimer;

function hideThumb() {
  clearTimeout(hideTimer);
  thumb.classList.remove("is-scrolling");
}

function onScroll() {
  const scroller = document.scrollingElement;
  const viewport = scroller.clientHeight;
  const range = scroller.scrollHeight - viewport;
  if (range <= 0) return hideThumb();

  const padding = 3;
  const track = viewport - padding * 2;
  const height = Math.min(track, Math.max(22, track * viewport / scroller.scrollHeight));
  const progress = Math.max(0, Math.min(1, scroller.scrollTop / range));
  thumb.style.height = `${height}px`;
  thumb.style.transform = `translateY(${padding + progress * (track - height)}px)`;
  thumb.classList.add("is-scrolling");
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hideThumb, 550);
}

function updateViewport() {
  root.toggleAttribute("data-device-scrollbar", compactViewport.matches);
  if (compactViewport.matches) {
    if (!thumb.isConnected) document.body.append(thumb);
    window.addEventListener("scroll", onScroll, { passive: true });
  } else {
    window.removeEventListener("scroll", onScroll);
    hideThumb();
    thumb.remove();
  }
}

document.head.append(styles);
compactViewport.addEventListener("change", updateViewport);
updateViewport();
