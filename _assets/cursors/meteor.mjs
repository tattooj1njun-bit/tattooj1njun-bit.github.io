const artworkSize = 658;
const cursorSize = 124;
const tip = { x: 406, y: 55 };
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

function drawShape(context, density) {
  const scale = cursorSize * density / artworkSize;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  const outline = new Path2D(silhouette);
  const chrome = context.createLinearGradient(40, 420, 455, 105);
  for (const [stop, color] of [
    [0, "#272b2e"], [.08, "#e6ebef"], [.14, "#45494d"], [.24, "#f5f8fa"],
    [.34, "#60676c"], [.42, "#202428"], [.53, "#cfd8dd"], [.63, "#515960"],
    [.71, "#f4f5f6"], [.81, "#32373c"], [.91, "#e9f1f5"], [1, "#62696f"],
  ]) chrome.addColorStop(stop, color);

  context.fillStyle = chrome;
  context.fill(outline, "evenodd");
  context.save();
  context.clip(outline, "evenodd");
  context.lineCap = "round";
  for (const { path, color, width, blur } of reflections) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.filter = `blur(${blur * scale}px)`;
    context.stroke(new Path2D(path));
  }
  context.filter = "none";
  context.strokeStyle = "#f0f7fd9c";
  context.lineWidth = 4;
  context.stroke(outline);
  context.restore();
}

export async function initializeCursor({ signal, preset }) {
  const gold = preset === "gold-coin-path";
  const coin = gold ? new Image() : null;
  if (coin) {
    coin.src = new URL("./gold-coin.png", import.meta.url).href;
    await coin.decode();
    if (signal.aborted) return;
  }
  const headSize = gold ? 28 : cursorSize;
  const anchor = gold ? { x: 14, y: 14 } : {
    x: tip.x * cursorSize / artworkSize,
    y: tip.y * cursorSize / artworkSize,
  };
  const listen = (target, event, handler, options) =>
    target.addEventListener(event, handler, { ...options, signal });
  if (!motionPreference.matches || document.getElementById("liquid-metal-cursor")) return;
  const head = document.createElement("canvas");
  const trail = document.createElement("canvas");
  const headContext = head.getContext("2d");
  const context = trail.getContext("2d");
  if (!headContext || !context || (!gold && typeof Path2D === "undefined")) return;

  head.id = "liquid-metal-cursor";
  trail.id = "liquid-metal-meteors";
  for (const layer of [trail, head]) layer.setAttribute("aria-hidden", "true");
  const style = document.createElement("style");
  style.textContent = `
    #liquid-metal-cursor, #liquid-metal-meteors {
      position: fixed;
      top: 0;
      left: 0;
      opacity: 0;
      pointer-events: none;
    }
    #liquid-metal-cursor { width: ${headSize}px; height: ${headSize}px; z-index: 2147483644; }
    #liquid-metal-meteors { width: 100vw; height: 100vh; z-index: 2147483643; }
    @media (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) {
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body * {
        cursor: none !important;
      }
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-metal-cursor,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-metal-meteors {
        opacity: 1;
      }
    }
  `;
  document.head.append(style);
  document.body.append(trail, head);

  const particles = [];
  const lightSegments = [];
  const input = { x: 0, y: 0, last: 0, distance: 0 };
  let frame = 0;
  let lastFrame = 0;
  let dirty = null;
  let visible = false;

  function clearTrail() {
    if (dirty) context.clearRect(dirty.left, dirty.top, dirty.right - dirty.left, dirty.bottom - dirty.top);
    dirty = null;
  }

  function resize() {
    const density = Math.min(devicePixelRatio || 1, 1.5);
    head.width = head.height = Math.round(headSize * density);
    if (coin) headContext.drawImage(coin, 0, 0, head.width, head.height);
    else drawShape(headContext, head.width / cursorSize);
    trail.width = Math.round(innerWidth * density);
    trail.height = Math.round(innerHeight * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    hide();
  }

  function hide() {
    visible = false;
    document.documentElement.classList.remove("liquid-cursor-active");
    cancelAnimationFrame(frame);
    frame = lastFrame = input.last = input.distance = 0;
    particles.length = 0;
    lightSegments.length = 0;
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

  function drawGoldTrail(time) {
    const lifetime = 420;
    while (lightSegments.length && time - lightSegments[0].birth >= lifetime) lightSegments.shift();
    const tailLength = 210;
    let distanceBehindCoin = 0;
    for (let index = lightSegments.length - 1; index >= 0 && distanceBehindCoin < tailLength; index--) {
      const { fromX, fromY, x, y, birth } = lightSegments[index];
      const length = Math.hypot(x - fromX, y - fromY);
      const fade = Math.max(0, Math.min(1, 1 - (time - birth) / lifetime));
      const samples = Math.ceil(Math.min(length, tailLength - distanceBehindCoin) / 3);
      for (let sample = 0; sample < samples; sample++) {
        const offset = Math.min(length, sample * 3);
        const progress = offset / length;
        const taper = Math.cos((distanceBehindCoin + offset) / tailLength * Math.PI / 2);
        const radius = headSize * .47 * taper ** .85 * Math.sqrt(fade);
        if (radius < .5) continue;
        const glowX = x + (fromX - x) * progress;
        const glowY = y + (fromY - y) * progress;
        const glow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, radius);
        glow.addColorStop(0, `rgba(255, 220, 84, ${.72 * fade * taper})`);
        glow.addColorStop(.55, `rgba(255, 184, 20, ${.38 * fade * taper})`);
        glow.addColorStop(1, "rgba(255, 184, 20, 0)");
        markDirty(glowX, glowY, radius + 2);
        context.fillStyle = glow;
        context.fillRect(glowX - radius, glowY - radius, radius * 2, radius * 2);
      }
      distanceBehindCoin += length;
    }
  }

  function animate(time) {
    frame = 0;
    if (!visible) return;
    const elapsed = Math.min(36, lastFrame ? time - lastFrame : 16);
    lastFrame = time;
    clearTrail();
    if (gold) drawGoldTrail(time);
    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index];
      const life = (time - particle.birth) / particle.duration;
      if (life >= 1) {
        particles.splice(index, 1);
        continue;
      }
      const fade = Math.max(0, 1 - life) ** 1.45;
      particle.x += particle.vx * elapsed;
      particle.y += particle.vy * elapsed;
      particle.vy += elapsed * .00062;
      const speed = Math.hypot(particle.vx, particle.vy);
      const length = (9 + speed * 24) * fade;
      const radius = .5 + particle.radius * fade;
      const angle = Math.atan2(particle.vy, particle.vx);
      const endX = particle.x - Math.cos(angle) * length;
      const endY = particle.y - Math.sin(angle) * length;
      markDirty(particle.x, particle.y, length + radius + 3);

      const streak = context.createLinearGradient(endX, endY, particle.x, particle.y);
      streak.addColorStop(0, "rgba(141,169,194,0)");
      streak.addColorStop(.65, `rgba(162,188,210,${.36 * fade})`);
      streak.addColorStop(1, `rgba(249,253,255,${.9 * fade})`);
      context.beginPath();
      context.moveTo(endX, endY);
      context.lineTo(particle.x, particle.y);
      context.lineWidth = Math.max(.55, radius * .7);
      context.strokeStyle = streak;
      context.lineCap = "round";
      context.stroke();
      context.fillStyle = `rgba(235,245,251,${fade})`;
      context.beginPath();
      context.ellipse(particle.x, particle.y, radius * 1.3, radius * .76, angle, 0, Math.PI * 2);
      context.fill();
    }
    if (particles.length || lightSegments.length) frame = requestAnimationFrame(animate);
    else { clearTrail(); lastFrame = 0; }
  }

  function scatter(x, y, ux, uy, speed, time) {
    const count = speed > .85 ? 3 : 2;
    for (let index = 0; index < count; index++) {
      const side = (Math.random() - .5) * (.22 + speed * .31);
      const retreat = .09 + Math.random() * .19 + speed * .17;
      if (particles.length >= 105) particles.shift();
      particles.push({
        x: x - ux * 10 - uy * side * 17,
        y: y - uy * 10 + ux * side * 17,
        vx: -ux * retreat - uy * side,
        vy: -uy * retreat + ux * side,
        birth: time, duration: 260 + Math.random() * 330,
        radius: .55 + Math.random() * 1.65,
      });
    }
    if (!frame) frame = requestAnimationFrame(animate);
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
      if (gold && distance > 0) {
        if (lightSegments.length >= 120) lightSegments.shift();
        lightSegments.push({ fromX: input.x, fromY: input.y, x, y, birth: time });
        if (!frame) frame = requestAnimationFrame(animate);
      } else if (distance > 0) {
        const speed = Math.min(2, distance / Math.max(5, time - input.last));
        const spacing = 11;
        const previous = input.distance;
        for (let step = spacing - previous; step <= distance; step += spacing) {
          const progress = step / distance;
          if (distance - step < 110) scatter(input.x + dx * progress, input.y + dy * progress, dx / distance, dy / distance, speed, time);
        }
        input.distance = (previous + distance) % spacing;
      }
    }
    Object.assign(input, { x, y, last: time });
    head.style.transform = `translate3d(${x - anchor.x}px, ${y - anchor.y}px, 0)`;
    if (!visible) {
      visible = true;
      document.documentElement.classList.add("liquid-cursor-active");
    }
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

