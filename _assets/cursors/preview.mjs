let frame;
let start;
let ready = false;
let pending = false;
let clicked = false;
const previewId = new URLSearchParams(location.search).get("cursor-preview");

function point(x, y) {
  window.dispatchEvent(new PointerEvent("pointermove", {
    clientX: Math.round(innerWidth * x),
    clientY: Math.round(innerHeight * y),
    pointerType: "mouse", isPrimary: true,
  }));
}

function still() { point(.59, .42); }

function draw(time) {
  start ??= time;
  const elapsed = time - start;
  const t = Math.min(1, elapsed / 1420);
  const sweep = Math.sin(t * Math.PI * 2);
  const x = .54 + sweep * .29;
  const y = .42 - Math.sin(t * Math.PI * 4) * .17;
  point(x, y);
  if (!clicked && elapsed >= 620 && previewId === "compact-fluid-ripple") {
    clicked = true;
    window.dispatchEvent(new PointerEvent("pointerdown", {
      clientX: Math.round(innerWidth * x), clientY: Math.round(innerHeight * y),
      pointerType: "mouse", button: 0, isPrimary: true,
    }));
  }
  if (elapsed < 1850) frame = requestAnimationFrame(draw);
  else { frame = undefined; start = undefined; }
}

function play() {
  if (!ready) { pending = true; return; }
  if (previewId === "native" || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  cancelAnimationFrame(frame);
  start = undefined;
  clicked = false;
  frame = requestAnimationFrame(draw);
}

function initialize() {
  const cursor = document.getElementById("liquid-metal-cursor");
  if (!cursor || ready) return;
  ready = true;
  still();
  if (pending) play();
}

const observer = new MutationObserver(initialize);
observer.observe(document.body, { childList: true });
initialize();
window.addEventListener("message", (event) => {
  if (event.origin === location.origin && event.source === window.parent && event.data === "portfolio:play-cursor") play();
});
window.addEventListener("resize", () => { if (ready) requestAnimationFrame(still); });
