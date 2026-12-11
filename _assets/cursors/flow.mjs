const artworkSize = 658;

const headSize = 416;
const meshSize = 320;

const tip = { x: 406, y: 55 };
const bodyEdge = [
  [10, 466], [29, 439], [59, 395], [121, 366], [150, 338], [183, 286],
  [229, 220], [249, 167], [304, 117], [351, 84], [406, 53], [370, 105],
  [319, 162], [315, 208], [370, 202], [412, 180], [433, 243], [442, 274],
  [416, 328], [373, 352], [322, 383], [268, 420], [208, 455],
  [153, 491], [130, 500], [94, 484], [46, 487], [17, 485],
];

const chrome = {
  dark: "#272b2e",
  shadow: "#45494d",
  mid: "#60676c",
  reflected: "#cfd8dd",
  light: "#e6ebef",
  glint: "#f5f8fa",
};
const tint = (color, alpha) => color + Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, "0");
const motionPreference = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

const silhouette = `
  M 4 468 C 14 442 35 431 48 408 C 70 376 92 377 121 366
  C 141 352 150 338 156 318 C 166 294 191 275 209 254
  C 234 224 228 194 249 167 C 267 145 288 137 304 117
  C 322 113 335 101 351 84 C 367 69 384 52 402 49
  C 408 45 416 47 415 56 C 412 83 382 91 358 110
  C 336 127 334 146 316 166 C 303 179 305 194 315 208
  C 323 221 348 216 369 202 C 385 192 398 175 412 176
  C 428 176 418 206 424 224 C 426 244 441 248 444 265
  C 447 290 422 301 416 324 C 411 343 394 351 369 353
  C 350 356 344 376 322 383 C 300 389 291 386 278 408
  C 263 429 233 441 208 455 C 185 466 161 493 134 499
  C 113 506 103 494 91 483 C 80 469 65 480 47 486
  C 28 496 8 495 4 468 Z
  M 267 237 C 255 255 235 271 215 278 C 202 285 185 302 181 317
  C 174 334 185 339 194 328 C 208 316 210 303 225 293 C 244 284 264 267 273 247
  C 279 232 275 227 267 237 Z
  M 306 225 C 299 231 305 242 305 257 C 305 279 290 296 275 307
  C 254 322 245 345 260 348 C 275 349 289 338 307 333 C 329 325 335 313 344 297
  C 356 273 363 257 367 237 C 369 220 358 226 349 234 C 332 251 327 230 316 225 Z
  M 251 288 C 239 303 235 320 224 330 C 216 338 219 343 230 334
  C 246 322 255 309 261 292 C 264 282 258 280 251 288 Z
  M 527 93 C 540 87 554 97 560 111 C 571 122 572 134 585 143
  C 594 150 605 157 602 166 C 594 174 580 166 570 158 C 554 145 547 139 537 143
  C 525 148 514 160 505 153 C 494 148 496 135 502 123 C 511 112 518 102 527 93 Z
  M 251 135 C 251 128 263 118 271 119 C 278 124 282 139 274 146
  C 263 155 253 148 251 135 Z
  M 488 221 C 494 209 505 202 517 203 C 527 206 527 223 519 233
  C 509 246 490 240 488 221 Z
  M 613 189 C 619 184 627 183 632 188 C 634 194 624 204 616 205
  C 607 207 606 198 613 189 Z
  M 486 382 C 493 374 503 378 504 387 C 503 396 491 408 484 405
  C 480 400 480 391 486 382 Z
  M 163 587 C 172 581 183 583 188 592 C 195 603 190 609 179 610
  C 166 611 154 606 157 598 C 158 594 159 591 163 587 Z
`;

const reflections = [
  { path: "M 20 477 C 99 437 104 404 156 381 C 207 358 239 356 275 337 C 315 312 331 275 351 232", color: "#11151a", width: 15, blur: 5 },
  { path: "M 29 477 C 87 455 115 437 141 416 C 176 387 188 377 224 370 C 276 361 319 333 350 300", color: "#f7fbff", width: 9, blur: 3 },
  { path: "M 74 468 C 115 444 154 456 190 427 C 209 410 260 403 280 377 C 305 353 330 353 359 338", color: "#22272b", width: 22, blur: 8 },
  { path: "M 148 478 C 166 457 179 458 199 438 C 230 404 261 413 287 389 C 316 370 332 380 369 351", color: "#edf3f8", width: 18, blur: 8 },
  { path: "M 126 386 C 168 367 170 334 186 307 C 202 280 234 272 255 236 C 269 203 265 181 285 150", color: "#eef4f8", width: 13, blur: 5 },
  { path: "M 245 249 C 277 234 285 202 291 180 C 301 150 306 138 336 117 C 355 102 369 75 403 55", color: "#14171a", width: 13, blur: 5 },
  { path: "M 244 247 C 288 227 277 185 311 150 C 331 128 344 112 366 100 C 382 88 398 70 408 53", color: "#ffffff", width: 5, blur: 2 },
  { path: "M 295 221 C 316 216 326 239 343 232 C 370 215 391 199 408 180", color: "#f4f8fb", width: 12, blur: 4 },
  { path: "M 408 191 C 395 221 413 235 424 255 C 442 282 409 299 407 324", color: "#13171c", width: 16, blur: 5 },
  { path: "M 423 257 C 430 267 418 290 411 296 M 502 143 C 525 137 536 111 544 104 C 553 133 576 145 590 157", color: "#ffffff", width: 9, blur: 3 },
];

let metalOutline;
let metalReflections;

function drawShape(context, density, cursorSize, time = 0) {
  const scale = cursorSize * density / artworkSize;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, artworkSize, artworkSize);
  const outline = metalOutline ??= new Path2D(silhouette);
  metalReflections ??= reflections.map(({ path, ...style }) => ({ ...style, path: new Path2D(path) }));
  const current = Math.sin(time / 620) * 29;
  const gradient = context.createLinearGradient(40 + current, 420, 455 + current, 105);
  for (const [stop, color] of [
    [0, chrome.dark], [.08, chrome.light], [.14, chrome.shadow], [.24, chrome.glint],
    [.34, chrome.mid], [.42, "#202428"], [.53, chrome.reflected], [.63, "#515960"],
    [.71, "#f4f5f6"], [.81, "#32373c"], [.91, "#e9f1f5"], [1, "#62696f"],
  ]) gradient.addColorStop(stop, color);

  context.fillStyle = gradient;
  context.fill(outline, "evenodd");
  context.save();
  context.clip(outline, "evenodd");
  context.lineCap = "round";
  for (const { path, color, width, blur } of metalReflections) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.filter = `blur(${blur * scale}px)`;
    context.stroke(path);
  }
  context.filter = "none";
  context.strokeStyle = "#f0f7fd9c";
  context.lineWidth = 4;
  context.stroke(outline);
  context.restore();
}

export function initializeCursor({ signal, preset }) {
  const listen = (target, event, handler, options) =>
    target.addEventListener(event, handler, { ...options, signal });
  if (!motionPreference.matches || document.getElementById("liquid-metal-cursor")) return;
  const isLatest = preset === "small-drop";
  const relaxed = preset === "reverse-flow";
  const cursorSize = isLatest ? 102 : 124;
  const tipX = tip.x * cursorSize / artworkSize;
  const tipY = tip.y * cursorSize / artworkSize;
  const bodyOffsets = bodyEdge.map(([x, y]) => [
    (x - tip.x) * cursorSize / artworkSize, (y - tip.y) * cursorSize / artworkSize,
  ]);
  const head = document.createElement("canvas");
  const trail = document.createElement("canvas");
  const headContext = head.getContext("2d");
  const context = trail.getContext("2d");
  const texture = document.createElement("canvas");
  const textureContext = texture.getContext("2d");
  const aligned = document.createElement("canvas");
  const alignedContext = aligned.getContext("2d");
  if (!headContext || !context || !textureContext || !alignedContext || typeof Path2D === "undefined") return;

  head.id = "liquid-metal-cursor";
  trail.id = "liquid-metal-stream";
  for (const layer of [trail, head]) layer.setAttribute("aria-hidden", "true");
  const style = document.createElement("style");
  style.textContent = `
    #liquid-metal-cursor, #liquid-metal-stream {
      position: fixed;
      top: 0;
      left: 0;
      opacity: 0;
      pointer-events: none;
    }
    #liquid-metal-cursor { width: ${headSize}px; height: ${headSize}px; z-index: 2147483644; }
    #liquid-metal-stream { width: 100vw; height: 100vh; z-index: 2147483643; }
    @media (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) {
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body * {
        cursor: none !important;
      }
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-metal-cursor,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-metal-stream {
        opacity: 1;
      }
    }
  `;
  document.head.append(style);
  document.body.append(trail, head);

  const input = { x: 0, y: 0, last: 0, vx: 0, vy: 0 };
  const flow = { vx: 0, vy: 0, ux: .71, uy: -.71 };
  let density = 1;
  let frame = 0;
  let lastFrame = 0;
  let dirty = null;
  let visible = false;

  function clearTrail() {
    if (dirty) context.clearRect(dirty.left, dirty.top, dirty.right - dirty.left, dirty.bottom - dirty.top);
    dirty = null;
  }

  function resize() {
    density = Math.min(devicePixelRatio || 1, 1.5);
    head.width = head.height = Math.round(headSize * density);
    texture.width = texture.height = Math.round(cursorSize * density);
    aligned.width = aligned.height = Math.round(meshSize * density);
    trail.width = Math.round(innerWidth * density);
    trail.height = Math.round(innerHeight * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    hide();
    drawBody(0, .71, -.71, 0);
  }

  function hide() {
    visible = false;
    document.documentElement.classList.remove("liquid-cursor-active");
    cancelAnimationFrame(frame);
    frame = lastFrame = input.last = 0;
    flow.vx = flow.vy = input.vx = input.vy = 0;
    clearTrail();
  }

  function markDirty(x, y, extent) {
    if (!dirty) dirty = { left: x - extent, top: y - extent, right: x + extent, bottom: y + extent };
    else {
      dirty.left = Math.min(dirty.left, x - extent);
      dirty.top = Math.min(dirty.top, y - extent);
      dirty.right = Math.max(dirty.right, x + extent);
      dirty.bottom = Math.max(dirty.bottom, y + extent);
    }
  }

  function deform(along, strength, time) {
    // Soften low-speed input but make a small mouse movement visibly change the silhouette.
    const pressure = relaxed ? strength * .52 : strength ** (isLatest ? .43 : .58) * (isLatest ? 1 : .78);
    const lag = Math.min(1.2, Math.max(0, -along) / 95);
    const lead = Math.min(1, Math.max(0, along) / 55);
    const ripple = Math.sin(time / 122 + along * .081);
    const axial = along * (1 + pressure * (along < 0 ? .61 + lag * .29 : .34))
      + pressure * (lag * 9 + lead * 2.7) * ripple;
    const width = Math.max(.28, 1 - pressure * (.15 + .4 * lag + .15 * lead)
      + .17 * pressure * lag * ripple);
    const bend = pressure * (lag * (16 + 13 * lag) + lead * 6)
      * Math.sin(time / 180 + along * .048);
    return { axial, width, bend };
  }

  function drawBody(time, ux, uy, strength) {
    drawShape(textureContext, texture.width / cursorSize, cursorSize, time);
    headContext.setTransform(1, 0, 0, 1, 0, 0);
    headContext.clearRect(0, 0, head.width, head.height);
    if (strength === 0) {
      headContext.drawImage(texture, head.width / 2 - tipX * density, head.height / 2 - tipY * density);
      return;
    }

    const center = aligned.width / 2;
    alignedContext.setTransform(1, 0, 0, 1, 0, 0);
    alignedContext.clearRect(0, 0, aligned.width, aligned.height);
    alignedContext.setTransform(ux * density, -uy * density, uy * density, ux * density, center, center);
    alignedContext.drawImage(texture, -tipX, -tipY, cursorSize, cursorSize);

    headContext.setTransform(ux * density, uy * density, -uy * density, ux * density,
      head.width / 2, head.height / 2);
    const half = center / density;
    const step = 4;
    for (let along = -132; along < 132; along += step) {
      const current = deform(along, strength, time);
      const next = deform(along + step, strength, time);
      headContext.drawImage(aligned, center + along * density, 0, step * density, aligned.height,
        current.axial, current.bend - half * current.width, next.axial - current.axial + .34,
        meshSize * current.width);
    }
  }

  function outlet(x, y, ux, uy, strength, time) {
    let edge = Infinity;
    for (const [dx, dy] of bodyOffsets) edge = Math.min(edge, dx * ux + dy * uy);
    let along = 0;
    let cross = 0;
    let total = 0;
    for (const [dx, dy] of bodyOffsets) {
      const projection = dx * ux + dy * uy;
      const weight = Math.max(0, 1 - (projection - edge) / 8) ** 3;
      along += projection * weight;
      cross += (-dx * uy + dy * ux) * weight;
      total += weight;
    }
    const mapped = deform(along / total, strength, time);
    const a = mapped.axial + 5;
    const b = cross / total * mapped.width + mapped.bend;
    return { x: x + ux * a - uy * b, y: y + uy * a + ux * b };
  }

  function drawBackflow(time, ux, uy, strength) {
    if (strength < .025) return;
    const origin = outlet(input.x, input.y, ux, uy, strength, time);
    const length = 7 + 129 * strength ** .86;
    const width = .8 + 13 * strength ** 1.13;
    const energy = Math.min(1, .24 + strength * 1.35);
    const phase = (time % 590) / 590;
    const attached = phase < .48;
    const beadProgress = Math.max(0, (phase - .48) / .52);
    const beadT = attached ? .88 + phase * .24 : .995 + beadProgress * .27;
    const endT = isLatest ? (attached ? beadT : .995 - Math.min(.12, beadProgress * .32)) : 1;

    function point(t, side = 0) {
      const traveling = Math.sin(t * 10.4 - time / 110);
      const cross = t * t * length * .15 * Math.sin(t * 2.8 - time / 490);
      const taper = Math.max(0, 1 - t / endT) ** .78 * (1 + .15 * traveling * Math.sin(Math.PI * t));
      const offset = cross + side * width * taper;
      return { x: origin.x - ux * length * t - uy * offset, y: origin.y - uy * length * t + ux * offset };
    }

    function trace(start, end, side, move = false) {
      const count = Math.max(2, Math.ceil(Math.abs(end - start) * 28));
      for (let index = 0; index <= count; index++) {
        const { x, y } = point(start + (end - start) * index / count, side);
        if (index === 0 && move) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
    }

    const end = point(endT);
    const liquid = context.createLinearGradient(origin.x, origin.y, end.x, end.y);
    liquid.addColorStop(0, tint(chrome.reflected, energy));
    liquid.addColorStop(.32, tint(chrome.mid, energy * .92));
    liquid.addColorStop(.68, tint(chrome.reflected, energy * .86));
    liquid.addColorStop(1, tint(chrome.shadow, energy * .7));
    context.beginPath();
    trace(0, endT, 1, true);
    trace(endT, 0, -1);
    context.closePath();
    context.fillStyle = liquid;
    context.fill();
    context.save();
    context.clip();
    context.lineCap = "round";
    context.lineJoin = "round";

    const shadow = context.createLinearGradient(origin.x, origin.y, end.x, end.y);
    shadow.addColorStop(0, tint(chrome.dark, energy * .62));
    shadow.addColorStop(.63, tint(chrome.dark, energy * .75));
    shadow.addColorStop(1, tint(chrome.shadow, .12 * energy));
    context.strokeStyle = shadow;
    context.lineWidth = Math.max(.45, width * .62);
    context.beginPath();
    trace(0, endT, -.16, true);
    context.stroke();

    for (const side of [.55, -.72]) {
      const shine = context.createLinearGradient(origin.x, origin.y, end.x, end.y);
      shine.addColorStop(0, tint(chrome.glint, energy * .9));
      shine.addColorStop(.65, tint(chrome.light, energy * .65));
      shine.addColorStop(1, tint(chrome.light, .25 * energy));
      context.strokeStyle = shine;
      context.lineWidth = Math.max(.27, width * (side > 0 ? .22 : .1));
      context.beginPath();
      trace(0, endT, side, true);
      context.stroke();
    }

    const wave = (time % 720) / 720;
    const shimmer = point(wave * endT, .42);
    const flicker = context.createRadialGradient(shimmer.x, shimmer.y, 0, shimmer.x, shimmer.y, width * 1.9);
    flicker.addColorStop(0, tint(chrome.glint, .64 * energy * Math.sin(Math.PI * wave)));
    flicker.addColorStop(1, tint(chrome.glint, 0));
    context.fillStyle = flicker;
    context.fillRect(shimmer.x - width * 2, shimmer.y - width * 2, width * 4, width * 4);
    context.restore();

    // A bead swells at the neck, then keeps moving along the stream as it separates.
    if (isLatest) {
      const bead = point(beadT);
      const visibility = energy * Math.min(1, strength * 3) * (1 - beadProgress) ** .68;
      const grow = attached ? .44 + phase * 1.15 : .97;
      const radius = (.65 + width * .31) * grow * (1 - beadProgress * .45);
      const tangent = point(beadT + .015);
      const angle = Math.atan2(tangent.y - bead.y, tangent.x - bead.x);
      const shine = context.createRadialGradient(bead.x - radius * .31, bead.y - radius * .42, 0,
        bead.x, bead.y, radius * 1.35);
      shine.addColorStop(0, tint(chrome.glint, visibility));
      shine.addColorStop(.33, tint(chrome.reflected, visibility));
      shine.addColorStop(.68, tint(chrome.shadow, visibility));
      shine.addColorStop(.92, tint(chrome.light, visibility * .9));
      shine.addColorStop(1, tint(chrome.dark, visibility));
      context.beginPath();
      context.ellipse(bead.x, bead.y, radius * (attached ? 1.45 : 1.16), radius, angle, 0, Math.PI * 2);
      context.fillStyle = shine;
      context.fill();
    }
    markDirty(origin.x, origin.y, length * 1.42 + width + 5);
  }

  function animate(time) {
    frame = 0;
    if (!visible) return;
    const elapsed = Math.min(40, lastFrame ? time - lastFrame : 16);
    const recent = time - input.last < 58;
    if (!recent && lastFrame && elapsed < 30) {
      frame = requestAnimationFrame(animate);
      return;
    }
    lastFrame = time;
    const response = 1 - Math.exp(-elapsed / (recent ? 34 : 120));
    flow.vx += ((recent ? input.vx : 0) - flow.vx) * response;
    flow.vy += ((recent ? input.vy : 0) - flow.vy) * response;
    const speed = Math.hypot(flow.vx, flow.vy);
    const strength = speed < .018 ? 0 : Math.min(1, (speed - .018) / 1.432);
    if (speed > .01) {
      flow.ux = flow.vx / speed;
      flow.uy = flow.vy / speed;
    }
    drawBody(time, flow.ux, flow.uy, strength);
    clearTrail();
    drawBackflow(time, flow.ux, flow.uy, strength);
    frame = requestAnimationFrame(animate);
  }

  const usingEditor = (event) => document.querySelector("#main[data-portfolio-editing]") ||
    event.composedPath().some((node) => node.id === "portfolio-editor");

  listen(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || !motionPreference.matches || usingEditor(event)) {
      if (visible) hide();
      return;
    }
    const time = performance.now();
    const { clientX: x, clientY: y } = event;
    if (visible && input.last && time - input.last < 125) {
      const dx = x - input.x;
      const dy = y - input.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 0) {
        const elapsed = Math.max(5, time - input.last);
        const speed = Math.min(2, distance / elapsed);
        input.vx = dx / distance * speed;
        input.vy = dy / distance * speed;

      }
    } else {
      input.vx = input.vy = 0;
    }
    Object.assign(input, { x, y, last: time });
    head.style.transform = `translate3d(${x - headSize / 2}px, ${y - headSize / 2}px, 0)`;
    if (!visible) {
      visible = true;
      document.documentElement.classList.add("liquid-cursor-active");
    }
    if (!frame) frame = requestAnimationFrame(animate);
  }, { passive: true });

  listen(document, "pointerleave", hide);
  listen(window, "blur", hide);
  listen(window, "resize", resize);
  listen(document, "visibilitychange", () => { if (document.hidden) hide(); });
  listen(motionPreference, "change", () => { if (!motionPreference.matches) hide(); });
  signal.addEventListener("abort", () => {
    hide();
    style.remove();
    head.remove();
    trail.remove();
  }, { once: true });
  resize();
}

