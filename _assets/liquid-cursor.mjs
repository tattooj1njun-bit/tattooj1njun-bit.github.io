import { activePreset, changeEvent, getPreset, preferenceKey, dayPreferenceKey } from "./cursors/catalog.mjs";

const previewId = new URLSearchParams(location.search).get("cursor-preview");
const media = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
const load = {
  metaballs: () => import("./cursors/metaballs.mjs"),
  meteor: () => import("./cursors/meteor.mjs"),
  flow: () => import("./cursors/flow.mjs"),
  "fluid-metal": () => import("./cursors/metal-fluid.mjs"),
};
let active;
let controller;

async function showPreset(id) {
  const preset = getPreset(id);
  if (active === preset.id && controller && !controller.signal.aborted) return;
  controller?.abort();
  controller = null;
  active = preset.id;
  if (!preset.engine || !media.matches) return;
  const next = new AbortController();
  controller = next;
  try {
    const { initializeCursor } = await load[preset.engine]();
    if (!next.signal.aborted) await initializeCursor({ signal: next.signal, preset: preset.id, clickRipples: Boolean(previewId) });
  } catch {
    next.abort();
  }
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const svgNamespace = "http://www.w3.org/2000/svg";
let refractionMap;
let rippleId = 0;

function makeRefractionMap() {
  const size = 160;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  const map = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + .5) / size * 2 - 1;
      const dy = (y + .5) / size * 2 - 1;
      const radius = Math.hypot(dx, dy);
      const front = (radius - .73) / .16;
      const wave = radius < 1 ? Math.sin(front * 4.5) * Math.exp(-front * front * 1.8) : 0;
      const index = (y * size + x) * 4;
      map.data[index] = 128 + 126 * wave * dx / radius;
      map.data[index + 1] = 128 + 126 * wave * dy / radius;
      map.data[index + 3] = 255;
    }
  }
  context.putImageData(map, 0, 0);
  return canvas.toDataURL();
}

function svgNode(name, attributes) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function showClickRipple(event) {
  if (event.button !== 0 || reducedMotion.matches || event.pointerType !== "mouse") return;
  refractionMap ??= makeRefractionMap();
  const id = `portfolio-water-ripple-${++rippleId}`;
  const definitions = svgNode("svg", { width: 0, height: 0, "aria-hidden": "true" });
  definitions.style.position = "absolute";
  const filter = svgNode("filter", {
    id, x: 0, y: 0, width: 1, height: 1,
    primitiveUnits: "objectBoundingBox", "color-interpolation-filters": "sRGB",
  });
  const image = svgNode("feImage", {
    href: refractionMap, x: 0, y: 0, width: 1, height: 1,
    preserveAspectRatio: "none", result: "refraction",
  });
  const displacement = svgNode("feDisplacementMap", {
    in: "SourceGraphic", in2: "refraction", xChannelSelector: "R", yChannelSelector: "G", scale: 0,
  });
  filter.append(image, displacement);
  definitions.append(filter);

  const ripple = document.createElement("span");
  ripple.setAttribute("aria-hidden", "true");
  Object.assign(ripple.style, {
    position: "fixed",
    left: `${event.clientX}px`,
    top: `${event.clientY}px`,
    translate: "-50% -50%",
    borderRadius: "50%",
    backdropFilter: `url(#${id})`,
    pointerEvents: "none",
    zIndex: "2147483645",
    background: "radial-gradient(circle closest-side, transparent 61%, #00000030 67%, #ffffff34 73%, #00000020 77%, transparent 83%)",
  });
  document.body.append(definitions, ripple);

  const start = performance.now();
  function draw(now) {
    const age = Math.max(0, (now - start) / 760);
    if (age >= 1) {
      ripple.remove();
      definitions.remove();
      return;
    }
    const size = 18 + 218 * (1 - Math.pow(1 - age, 1.4));
    const strength = Math.pow(1 - age, 1.05);
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.opacity = strength;
    displacement.setAttribute("scale", 37 * strength / size);
    requestAnimationFrame(draw);
  }

  draw(start);
}

function relayEmbeddedPointer(frame) {
  const root = document.documentElement;
  const style = document.createElement("style");
  style.textContent = ".portfolio-parent-cursor body, .portfolio-parent-cursor body * { cursor: none !important; }";
  document.head.append(style);

  function relay(event) {
    if (event.pointerType !== "mouse") return;
    const rect = frame.getBoundingClientRect();
    parent.dispatchEvent(new parent.PointerEvent(event.type, {
      pointerType: event.pointerType,
      clientX: rect.left + event.clientX,
      clientY: rect.top + event.clientY,
      button: event.button,
      buttons: event.buttons,
      isPrimary: event.isPrimary,
    }));
    const classes = parent.document.documentElement.classList;
    root.classList.toggle("portfolio-parent-cursor",
      classes.contains("liquid-cursor-active") || classes.contains("fluid-metal-active"));
  }

  window.addEventListener("pointermove", relay, { passive: true });
  window.addEventListener("pointerdown", relay, { passive: true });
  document.addEventListener("pointerleave", () => {
    root.classList.remove("portfolio-parent-cursor");
    parent.document.dispatchEvent(new parent.Event("pointerleave"));
    parent.document.documentElement.dispatchEvent(new parent.Event("pointerleave"));
  });
}

function start() {
  const frame = window.frameElement;
  if (frame?.matches(".portfolio-alternate-hero")) {
    relayEmbeddedPointer(frame);
    return;
  }
  showPreset(previewId || activePreset());
  media.addEventListener("change", () => {
    if (!media.matches) controller?.abort();
    else showPreset(previewId || activePreset());
  });
  if (previewId) return;
  window.addEventListener("pointerdown", showClickRipple, { capture: true, passive: true });
  window.addEventListener(changeEvent, (event) => showPreset(event.detail));
  window.addEventListener("portfolio:alternate-hero", () => {
    queueMicrotask(() => showPreset(activePreset()));
  });
  window.addEventListener("storage", (event) => {
    if (event.key === preferenceKey || event.key === dayPreferenceKey || event.key === null) showPreset(activePreset());
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
