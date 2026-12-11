import { connectedNeck, createFallingDrops } from "./falling-drops.mjs";

const SIZE = 192;
const DROP_COUNT = 8;
const pointerQuery = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

const vertexSource = `
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * .5 + .5;
  gl_Position = vec4(aPosition, 0., 1.);
}
`;

const fragmentSource = `
precision mediump float;

uniform vec3 uDrops[8];
uniform vec2 uAxis;
uniform float uStretch;
uniform float uGold;
uniform float uTime;
uniform float uCutout;
uniform float uRibbon;
// Head half-width, runout length, lateral bend, and blend from the resting silhouette.
uniform vec4 uLoft;
uniform float uFilm;
uniform float uViewportScale;
uniform vec4 uNeck;
varying vec2 vUv;

void main() {
  vec2 screen = vec2(vUv.x, 1. - vUv.y) * 2. - 1.;
  float field = 0.;
  vec2 slope = vec2(0.);
  vec2 normalAxis = vec2(-uAxis.y, uAxis.x);

  for (int i = 0; i < 8; i++) {
    if (uDrops[i].z < .005 || (uRibbon > .5 && i >= 3)) continue;
    if (uFilm > .5 && i >= 3 && uLoft.w > .05) continue;
    vec2 delta = screen - uDrops[i].xy;
    float radius = uDrops[i].z;
    float along = dot(delta, uAxis);
    float across = dot(delta, normalAxis);
    float elongation = i < 3 ? uStretch : 1.;
    vec2 local = vec2(along / elongation, across);
    float inverseRadius = 1. / (radius * radius);
    float influence = exp(-dot(local, local) * inverseRadius);
    field += influence;
    slope -= influence * inverseRadius * (uAxis * local.x / elongation + normalAxis * local.y);
  }

  if (uRibbon > .5) {
    float ribbon = 0.;
    vec2 ribbonSlope = vec2(0.);
    for (int i = 3; i < 7; i++) {
      vec3 a = uDrops[i];
      vec3 b = uDrops[i + 1];
      vec2 section = b.xy - a.xy;
      float t = clamp(dot(screen - a.xy, section) / max(.0001, dot(section, section)), 0., 1.);
      vec2 delta = screen - mix(a.xy, b.xy, t);
      float radius = max(.006, mix(a.z, b.z, t));
      float inverseRadius = 1. / (radius * radius);
      float strength = exp(-dot(delta, delta) * inverseRadius);
      if (strength > ribbon) {
        ribbon = strength;
        ribbonSlope = -strength * inverseRadius * delta;
      }
    }
    float join = clamp(.5 + (field - ribbon) / .27, 0., 1.);
    field = mix(ribbon, field, join) + .135 * join * (1. - join);
    slope = mix(ribbonSlope, slope, join);
  }

  vec2 gap = screen + uAxis * (uRibbon > .5 ? .12 : .19) * uViewportScale;
  vec2 gapShape = vec2(dot(gap, uAxis) / 1.6, dot(gap, normalAxis));
  float cutout = uCutout * exp(-dot(gapShape, gapShape) * (uRibbon > .5 ? 205. : 155.) / (uViewportScale * uViewportScale));
  field -= cutout;
  if (uRibbon > .5) {
    slope += cutout * 205. * (uAxis * gapShape.x / 1.6 + normalAxis * gapShape.y);
  }
  float filmProgress = 0.;
  float filmSide = 0.;
  if (uFilm > .5 && uLoft.w > .001) {
    float along = dot(screen, uAxis);
    float across = dot(screen, normalAxis);
    bool rounded = uFilm > 1.5;
    float lead = rounded ? .151 : .18;
    float run = lead + uLoft.y;
    float t = clamp((lead - along) / run, 0., 1.);
    filmProgress = t;
    float phase = t * 2.9 + .65 + uTime * .48;
    float bendAmplitude = rounded ? .018 + .018 * smoothstep(.19, .6, uLoft.y) : .062;
    float axisBend = uLoft.z * t + bendAmplitude * sin(phase) * sin(3.14159 * t);
    float offset = across - axisBend;
    // A shallow leading edge, broad middle, and slowly thinning trailing sheet.
    float fore = smoothstep(0., .17, t);
    float aft = 1. - smoothstep(.43, 1., t);
    float bias = .95 + (rounded ? .052 : .14) * sin(t * 8. + uTime + (offset >= 0. ? .5 : 2.3));
    float profile = .12 + .88 * fore * aft;
    if (rounded) {
      float center = (t - .5) * 2.;
      float round = sqrt(max(.003, 1. - center * center));
      float wash = sqrt(fore) * pow(1. - smoothstep(.37, 1., t), .58);
      profile = mix(round, wash, smoothstep(.18, .59, uLoft.y));
    }
    float width = max(.009, uLoft.x * profile * bias);
    filmSide = offset / width;
    float edge = smoothstep(0., .045, t) * (1. - smoothstep(rounded ? .78 : .9, 1., t));
    float filmField = exp(-filmSide * filmSide) * edge;
    float acrossSlope = -filmField * filmSide / width;
    float curveSlope = -(uLoft.z + bendAmplitude * (2.9 * cos(phase) * sin(3.14159 * t)
      + 3.14159 * sin(phase) * cos(3.14159 * t))) / run;
    vec2 filmSlope = acrossSlope * (normalAxis - uAxis * curveSlope);
    field = mix(field, filmField, uLoft.w);
    slope = mix(slope, filmSlope, uLoft.w);
  } else if (uLoft.w > .001) {
    float along = dot(screen, uAxis);
    float across = dot(screen, normalAxis);
    float t = clamp(-along / uLoft.y, 0., 1.);
    float taper = t * t * (3. - 2. * t);
    float frontLength = uLoft.x * 1.42;
    float front = max(0., along / frontLength);
    float head = sqrt(max(.008, 1. - front * front));
    float width = max(.009, uLoft.x * mix(1., .072, taper) * head);
    float bend = uLoft.z * t * t;
    float acrossNormalized = (across - bend) / width;
    float endMask = (1. - smoothstep(.94, 1., t)) * (1. - smoothstep(.89, 1., front));
    float unifiedField = exp(-acrossNormalized * acrossNormalized) * endMask;

    // Width and centerline are continuous at the shoulder; their derivatives shape the chrome highlights.
    float widthSlope = uLoft.x * .928 * 6. * t * (1. - t) / uLoft.y;
    widthSlope -= along > 0. ? uLoft.x * front / (frontLength * head) : 0.;
    float bendSlope = -2. * uLoft.z * t / uLoft.y;
    vec2 unifiedSlope = -unifiedField * acrossNormalized / width *
      (normalAxis - uAxis * (bendSlope + acrossNormalized * widthSlope));
    field = mix(field, unifiedField, uLoft.w);
    slope = mix(slope, unifiedSlope, uLoft.w);
  }

  if (uNeck.x > .01) {
    // Join inside the body and taper to a round outlet on the same chrome surface.
    float along = -dot(screen, uAxis) - .08333;
    float t = clamp(along / uNeck.x, 0., 1.);
    float axial = along - t * uNeck.x;
    float curve = t * t * (3. - 2. * t);
    float bend = uNeck.w * curve;
    float width = mix(uNeck.y, uNeck.z, curve);
    float lateral = dot(screen, normalAxis) - bend;
    vec2 local = vec2(axial * 1.1, lateral);
    float inverseRadius = 1. / max(.00009, width * width);
    float neckField = exp(-dot(local, local) * inverseRadius);
    float slopeT = 6. * t * (1. - t) / uNeck.x;
    vec2 neckSlope = -neckField * inverseRadius *
      (-uAxis * axial * 1.21 + lateral *
       (normalAxis + uAxis * (uNeck.w + lateral * (uNeck.z - uNeck.y) / width) * slopeT));
    float join = clamp(.5 + (field - neckField) / .32, 0., 1.);
    field = mix(neckField, field, join) + .17 * join * (1. - join);
    slope = mix(neckSlope, slope, join);
  }

  float alpha = smoothstep(.36, .43, field);
  if (uFilm > .5) alpha *= 1. - uLoft.w * filmProgress * .27;
  if (alpha < .002) discard;

  float volume = max(.002, field - .39);
  vec3 normal = normalize(vec3(-slope * .14, sqrt(volume) * 2.4));
  vec3 reflection = reflect(vec3(0., 0., -1.), normal);

  // Alternate reflected white panels and dark gaps to give the liquid a chrome surface.
  float fold = reflection.y * 1.12 + reflection.x * .39 + .12 * sin(reflection.x * 5. + uTime);
  float lightBand = smoothstep(.05, .24, sin(fold * 6.1 + .65));
  float blackBand = smoothstep(.12, .85, sin(fold * 11.5 + 1.8));
  float sky = smoothstep(-.1, .4, reflection.y);
  float strip = pow(max(0., 1. - abs(fold + .39) * 10.), 3.);
  float highlight = pow(max(0., dot(reflection, normalize(vec3(-.53, -.61, .59)))), 10.);
  float rim = 1. - smoothstep(.42, .72, field);

  vec3 color = mix(vec3(.12, .14, .16), vec3(.86, .9, .93), lightBand);
  color *= mix(.5, 1.04, blackBand);
  color += vec3(.1, .12, .14) * sky;
  color = mix(color, vec3(.95, .98, 1.), max(strip * .85, highlight * .93));
  color = mix(color, mix(vec3(.13, .15, .18), vec3(.87, .92, .97), lightBand), rim * .54);
  if (uFilm > .5 && uLoft.w > .001) {
    float surface = .36 + .24 * sin(filmSide * 2.6 + filmProgress * 3.8 + uTime);
    float fringe = smoothstep(.43, .75, abs(filmSide)) * (1. - smoothstep(.8, 1., abs(filmSide)));
    vec3 thinSilver = mix(vec3(.32, .37, .42), vec3(.88, .91, .94), surface + .26 * fringe);
    color = mix(color, thinSilver, uLoft.w * .42);
  }
  float brightness = clamp(dot(color, vec3(.2126, .7152, .0722)), 0., 1.);
  vec3 gold = mix(vec3(.66, .29, .015), vec3(1., .94, .66), brightness);
  color = mix(color, gold, uGold);
  gl_FragColor = vec4(color, alpha);
}
`;

function createProgram(gl) {
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = compile(type, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  return program;
}

export async function initializeCursor({ signal, preset }) {
  const gold = preset === "gold-coin-liquid";
  const coin = gold ? new Image() : null;
  if (coin) {
    coin.src = new URL("./gold-coin.png", import.meta.url).href;
    await coin.decode();
    if (signal.aborted) return;
    coin.id = "liquid-cursor-coin";
    coin.alt = "";
    coin.draggable = false;
  }
  const longDrops = preset === "diagonal-long-drops";
  const joinedDrops = preset === "diagonal-joined-drops";
  const fallingDrops = preset === "diagonal-falling-drops" || joinedDrops;
  const size = longDrops ? 384 : SIZE;
  const listen = (target, event, handler, options) =>
    target.addEventListener(event, handler, { ...options, signal });
  if (!pointerQuery.matches || document.getElementById("liquid-metal-cursor")) return;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return;
  let program;
  try { program = createProgram(gl); }
  catch { return; }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(["uDrops[0]", "uAxis", "uStretch", "uGold", "uTime", "uCutout", "uRibbon", "uLoft", "uFilm", "uViewportScale", "uNeck"].map(
    (name) => [name, gl.getUniformLocation(program, name)],
  ));

  const dropsLayer = fallingDrops ? createFallingDrops() : null;
  const styles = document.createElement("style");
  styles.textContent = `
    #liquid-metal-cursor {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 2147483644;
      width: ${size}px;
      height: ${size}px;
      pointer-events: none;
      opacity: 0;
    }
    #liquid-cursor-coin {
      position: fixed;
      top: 0;
      left: 0;
      width: 28px;
      height: 28px;
      z-index: 2147483644;
      pointer-events: none;
      opacity: 0;
    }
    #liquid-falling-drops {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      z-index: 2147483643;
      pointer-events: none;
      opacity: 0;
    }
    @media (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) {
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) body * {
        cursor: none !important;
      }
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-metal-cursor,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-cursor-coin,
      html.liquid-cursor-active:not(:has(#main[data-portfolio-editing])) #liquid-falling-drops {
        opacity: var(--cursor-layer-opacity, 1);
      }
    }
  `;
  canvas.id = "liquid-metal-cursor";
  canvas.setAttribute("aria-hidden", "true");
  document.head.append(styles);
  document.body.append(canvas);
  if (coin) document.body.append(coin);
  gl.uniform1f(uniforms.uGold, gold ? 1 : 0);

  function setSize() {
    canvas.width = canvas.height = Math.round(size * Math.min(devicePixelRatio || 1, longDrops ? 1 : 1.5));
    gl.viewport(0, 0, canvas.width, canvas.height);
    dropsLayer?.resize();
  }
  setSize();

  const input = { x: 0, y: 0, last: 0, vx: 0, vy: 0 };
  const trail = Array.from({ length: 5 }, () => ({ x: 0, y: 0 }));
  const drops = new Float32Array(DROP_COUNT * 3);
  let frame = 0;
  let visible = false;
  let lastFrame = 0;
  let lastCoinMovement = -Infinity;
  const refined = preset === "diagonal-long";
  const roundedFilm = preset === "round-film";
  const film = preset === "diagonal-film" || roundedFilm;
  const blended = preset === "diagonal-smooth" || film;
  const diagonal = gold || preset === "diagonal" || refined || blended || longDrops || fallingDrops;
  const scale = preset === "liquid-silver" ? 1 : preset === "large-idle" ? 1.34 : refined ? 1.27 : 1.68;
  const idleFlow = preset !== "liquid-silver";
  const taperRadii = [8.6, 7.25, 5.65, 3.6, 1.25];
  const dropRadii = [4.8, 4.15, 3.5, 2.7, 1.9];
  const dropSpacing = [.02, .19, .41, .69, 1];
  let directionX = .73;
  let directionY = -.68;
  let speed = 0;
  let kick = 0;
  let failed = false;
  let lastDropCycle;

  function show() {
    visible = true;
    document.documentElement.classList.add("liquid-cursor-active");
  }

  function hide() {
    visible = false;
    document.documentElement.classList.remove("liquid-cursor-active");
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    input.last = 0;
    lastCoinMovement = -Infinity;
    dropsLayer?.reset();
    lastDropCycle = undefined;
  }

  function put(index, x, y, radius) {
    drops.set([(x - input.x) * 2 / size, (y - input.y) * 2 / size, radius * scale * 2 / size], index * 3);
  }

  function render(time) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(32, lastFrame ? time - lastFrame : 16);
    lastFrame = time;
    const recent = time - input.last < 38;
    const targetSpeed = recent ? Math.min(2.4, Math.hypot(input.vx, input.vy)) : 0;
    speed += (targetSpeed - speed) * (1 - Math.exp(-dt / (blended ? 94 : 55)));
    kick *= Math.exp(-dt / 115);
    const magnitude = Math.hypot(input.vx, input.vy);
    if (refined || blended) {
      const rest = -.75;
      const current = Math.atan2(directionY, directionX);
      const target = recent && magnitude > .07 ? Math.atan2(input.vy, input.vx) : rest;
      const turn = Math.atan2(Math.sin(target - current), Math.cos(target - current));
      const angle = current + turn * (1 - Math.exp(-dt / (recent ? (blended ? 52 : 32) : 240)));
      directionX = Math.cos(angle);
      directionY = Math.sin(angle);
    } else if (recent && magnitude > .07) {
      directionX = input.vx / magnitude;
      directionY = input.vy / magnitude;
    }

    let previous = input;
    for (const [index, point] of trail.entries()) {
      const easing = 1 - Math.exp(-dt / (19 + index * 3));
      point.x += (previous.x - point.x) * easing;
      point.y += (previous.y - point.y) * easing;
      const distance = Math.hypot(point.x - input.x, point.y - input.y);
      if (distance > 75) {
        point.x = input.x + (point.x - input.x) * 75 / distance;
        point.y = input.y + (point.y - input.y) * 75 / distance;
      }
      previous = point;
    }

    const slow = idleFlow ? 1 - Math.min(1, speed * 1.5) : 0;
    const wave = Math.sin(time / 470);
    const neck = 4 + speed * 3 + slow * (refined ? 10 : diagonal ? 16 : 4 + wave * 2);
    put(0, input.x, input.y, 9.5 + kick * (refined ? 2.8 : 4));
    put(1, input.x + directionX * neck, input.y + directionY * neck, 5.2 + speed);
    put(2, input.x - directionX * 5 - directionY * 4, input.y - directionY * 5 + directionX * 4, 5.7);
    if (dropsLayer) {
      for (let index = 3; index < DROP_COUNT; index++) put(index, input.x, input.y, 0);
    } else if (longDrops) {
      const motion = Math.min(1, speed / 1.8);
      const rear = Math.min(31, (9.5 + kick * 4) * scale * (1 + speed * .39 + slow * .85) * .92);
      const front = Math.min(38, neck + (5.2 + speed) * scale * (1 + speed * .39 + slow * .85) * .92);
      const reach = (rear + front) * (1.5 + .5 * motion);

      for (const [index, point] of trail.entries()) {
        const t = dropSpacing[index];
        const bend = Math.max(-11, Math.min(11,
          -(point.x - input.x) * directionY + (point.y - input.y) * directionX)) * .48;
        const travel = rear + t * reach;
        const drift = (bend + Math.sin(time / 310 - t * 5) * (1.6 + motion * 3)) * t;
        put(index + 3, input.x - directionX * travel - directionY * drift,
          input.y - directionY * travel + directionX * drift,
          dropRadii[index] * (.82 + motion * .19 + .06 * Math.sin(time / 440 - t * 5)));
      }
    } else if (refined) {
      const motion = Math.min(1, speed / 1.68);
      const length = 22 + 67 * motion ** .82;
      for (const [index, point] of trail.entries()) {
        const t = index / (trail.length - 1);
        const along = 5 + t * length;
        const measuredSide = -(point.x - input.x) * directionY + (point.y - input.y) * directionX;
        const bend = (Math.max(-12, Math.min(12, measuredSide)) * .44
          + Math.sin(time / 325 - t * 3) * (1.4 + motion * 4.3)) * t;
        put(index + 3, input.x - directionX * along - directionY * bend,
          input.y - directionY * along + directionX * bend, taperRadii[index] * (.75 + motion * .27));
      }
    } else for (const [index, point] of trail.entries()) {
      const noise = Math.sin(time / 100 + index * 1.9) * speed * (index + 1) * 1.1;
      const radius = Math.max(.03, (6.5 - index * 1.1) * Math.min(1, speed * 1.75));
      const idleDistance = (8 + index * 4.6 + wave * (2 + index)) * scale * slow;
      const idleSide = Math.cos(time / 500 + index) * (index + 2) * slow * scale;
      put(index + 3, point.x - directionY * (noise + idleSide) - directionX * idleDistance,
        point.y + directionX * (noise + idleSide) - directionY * idleDistance, radius + slow * (3.4 - index * .46));
    }

    canvas.style.transform = `translate3d(${input.x - size / 2}px, ${input.y - size / 2}px, 0)`;
    if (coin) {
      const idle = Math.min(1, Math.max(0, (time - lastCoinMovement - 55) / 115));
      const coinOpacity = idle * idle * (3 - 2 * idle);
      coin.style.transform = `translate3d(${input.x - 14}px, ${input.y - 14}px, 0)`;
      coin.style.setProperty("--cursor-layer-opacity", coinOpacity);
      canvas.style.setProperty("--cursor-layer-opacity", 1 - coinOpacity);
    }
    gl.uniform3fv(uniforms["uDrops[0]"], drops);
    gl.uniform2f(uniforms.uAxis, directionX, directionY);
    gl.uniform1f(uniforms.uStretch, 1 + speed * .39 + slow * (refined ? .59 : diagonal ? .85 : .21));
    gl.uniform1f(uniforms.uTime, (speed * Math.sin(time / 155) * .22) + slow * wave * .28);
    gl.uniform1f(uniforms.uCutout, diagonal ? slow * (refined ? 1.03 : 1.05) : 0);
    gl.uniform1f(uniforms.uRibbon, refined ? 1 : 0);
    if (blended) {
      const motion = Math.min(1, speed / 1.55);
      const blend = Math.min(1, motion * (film ? 2.75 : 2.15));
      const trailing = trail.at(-1);
      const cross = -(trailing.x - input.x) * directionY + (trailing.y - input.y) * directionX;
      if (roundedFilm) {
        gl.uniform4f(uniforms.uLoft,
          (.156 - .013 * motion) * (1 + kick * .12),
          .168 + .435 * motion ** .82,
          Math.max(-.11, Math.min(.11, cross * 2 / SIZE)) * motion,
          1);
      } else {
        gl.uniform4f(uniforms.uLoft,
          (film ? .112 + .012 * motion : .145 + .017 * motion) * (1 + kick * .15),
          film ? .34 + .57 * motion ** .7 : .23 + .65 * motion ** .78,
          film ? Math.max(-.18, Math.min(.18, cross * 2 / SIZE)) * motion : Math.sin(time / 275) * .105 * motion,
          blend * blend * (3 - 2 * blend));
      }
    } else {
      gl.uniform4f(uniforms.uLoft, 0, 1, 0, 0);
    }
    gl.uniform1f(uniforms.uFilm, roundedFilm ? 2 : film ? 1 : 0);
    gl.uniform1f(uniforms.uViewportScale, SIZE / size);
    if (joinedDrops && speed > .05 && dropsLayer) {
      const neck = connectedNeck(speed, time);
      const growth = Math.min(1, neck.strength * 2.8);
      const length = neck.length * growth;
      gl.uniform4f(uniforms.uNeck, length * 2 / size, neck.shoulder * 2 / size,
        neck.mouth * 2 / size, neck.bend * growth * 2 / size);

      // The droplet is born inside the neck's cap before velocity pulls it away.
      if (recent && growth > .24 && neck.cycle !== lastDropCycle) {
        lastDropCycle = neck.cycle;
        const along = 8 + length - 1.1;
        const lateral = neck.bend * growth;
        const origin = {
          x: input.x - directionX * along - directionY * lateral,
          y: input.y - directionY * along + directionX * lateral,
        };
        dropsLayer.emit(input.x, input.y, directionX, directionY, speed, time, origin);
      }
    } else {
      gl.uniform4f(uniforms.uNeck, 0, 0, 0, 0);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    dropsLayer?.draw(time);
    if (idleFlow || time - input.last < 460 || kick > .03) frame = requestAnimationFrame(render);
  }

  const usingEditor = (event) => document.querySelector("#main[data-portfolio-editing]") ||
    event.composedPath().some((node) => node.id === "portfolio-editor");

  listen(window, "pointermove", (event) => {
    if (event.pointerType !== "mouse" || !pointerQuery.matches || failed || usingEditor(event)) {
      if (visible) hide();
      return;
    }
    const time = performance.now();
    const elapsed = time - input.last;
    if (visible && elapsed > 0 && elapsed < 100) {
      input.vx = (event.clientX - input.x) / elapsed;
      input.vy = (event.clientY - input.y) / elapsed;
      const movement = Math.hypot(input.vx, input.vy);
      if (dropsLayer && !joinedDrops && movement > 0) {
        dropsLayer.emit(event.clientX, event.clientY, input.vx / movement, input.vy / movement, movement, time);
      }
    } else {
      input.vx = input.vy = speed = kick = 0;
      for (const point of trail) {
        point.x = event.clientX;
        point.y = event.clientY;
      }
    }
    if (coin && visible && (event.clientX !== input.x || event.clientY !== input.y)) {
      lastCoinMovement = time;
    }
    input.x = event.clientX;
    input.y = event.clientY;
    input.last = time;
    if (!visible) show();
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });

  listen(window, "pointerdown", (event) => {
    if (!visible || event.pointerType !== "mouse" || usingEditor(event)) return;
    kick = 1;
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });
  listen(document, "pointerleave", hide);
  listen(window, "blur", hide);
  listen(window, "resize", () => { setSize(); hide(); });
  listen(document, "visibilitychange", () => { if (document.hidden) hide(); });
  listen(pointerQuery, "change", () => { if (!pointerQuery.matches) hide(); });
  listen(canvas, "webglcontextlost", () => { failed = true; hide(); });
  signal.addEventListener("abort", () => {
    hide();
    styles.remove();
    canvas.remove();
    coin?.remove();
    dropsLayer?.remove();
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  }, { once: true });
}

