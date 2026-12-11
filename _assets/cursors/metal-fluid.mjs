/* GlowCursor fluid passes adapted from React Bits, Copyright (c) 2026 David Haz.
   See react-bits-LICENSE.txt. Click ripple envelope adapted from React Bits ElectricLogo.
   Silver rendering and site integration are local adaptations. */

const VERTEX = `#version 300 es
in vec2 aPosition;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const HEADER = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 outColor;
`;

const SPLAT = `${HEADER}
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec2 uA;
uniform vec2 uB;
uniform float uRadius;
uniform float uWide;
uniform vec3 uValue;
uniform float uMode;
uniform float uStrength;
float erf(float x) {
  float x2 = x * x;
  float a = 0.147;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + a * x2) / (1.0 + a * x2)));
}
float sweep(float along, float length, float across, float radius) {
  return exp(-across * across / (radius * radius)) * 0.5 * (erf(along / radius) - erf((along - length) / radius));
}
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  vec2 a = vec2(uA.x * uAspect, uA.y);
  vec2 ab = vec2(uB.x * uAspect, uB.y) - a;
  float len = length(ab);
  vec2 dir = len > 1e-6 ? ab / len : vec2(1.0, 0.0);
  vec2 ap = p - a;
  vec3 base = texture(uTarget, vUv).xyz;
  if (uMode > 1.5) {
    float along = dot(ap, dir);
    float across = dot(ap, vec2(-dir.y, dir.x));
    if (uMode > 2.5) {
      outColor = vec4(mix(base, uValue, sweep(along, len, across, uRadius) * uStrength), 1.0);
      return;
    }
    vec3 add = vec3(uValue.xy * sweep(along, len, across, uRadius), uValue.z * sweep(along, len, across, uWide));
    outColor = vec4(base + add, 1.0);
    return;
  }
  float h = clamp(dot(ap, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
  vec2 d = ap - ab * h;
  float r2 = dot(d, d);
  float falloff = exp(-r2 / (uRadius * uRadius));
  float wide = exp(-r2 / (uWide * uWide));
  vec3 result = uMode > 0.5 ? mix(base, uValue, falloff * uStrength) : base + vec3(uValue.xy * falloff, uValue.z * wide);
  outColor = vec4(result, 1.0);
}`;

const ADVECT = `${HEADER}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uVelocityTexel;
uniform float uDt;
uniform vec4 uDecay;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uVelocityTexel;
  outColor = texture(uSource, coord) * uDecay;
}`;

const MACCORMACK = `${HEADER}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform sampler2D uForward;
uniform sampler2D uBack;
uniform vec2 uVelocityTexel;
uniform vec2 uSourceTexel;
uniform float uDt;
uniform vec4 uDecay;
void main() {
  vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uVelocityTexel;
  vec4 forward = texture(uForward, vUv);
  vec4 corrected = forward + 0.5 * (texture(uSource, vUv) - texture(uBack, vUv));
  vec2 base = (floor(coord / uSourceTexel - 0.5) + 0.5) * uSourceTexel;
  vec4 a = texture(uSource, base);
  vec4 b = texture(uSource, base + vec2(uSourceTexel.x, 0.0));
  vec4 c = texture(uSource, base + vec2(0.0, uSourceTexel.y));
  vec4 d = texture(uSource, base + uSourceTexel);
  vec4 low = min(min(a, b), min(c, d));
  vec4 high = max(max(a, b), max(c, d));
  outColor = clamp(corrected, low, high) * uDecay;
}`;

const DIVERGENCE = `${HEADER}
uniform sampler2D uVelocity;
void main() {
  float left = texture(uVelocity, vL).x;
  float right = texture(uVelocity, vR).x;
  float top = texture(uVelocity, vT).y;
  float bottom = texture(uVelocity, vB).y;
  vec2 center = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) left = -center.x;
  if (vR.x > 1.0) right = -center.x;
  if (vT.y > 1.0) top = -center.y;
  if (vB.y < 0.0) bottom = -center.y;
  outColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}`;

const SCALE = `${HEADER}
uniform sampler2D uSource;
uniform float uValue;
void main() {
  outColor = texture(uSource, vUv) * uValue;
}`;

const PRESSURE = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  outColor = vec4((left + right + bottom + top - divergence) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRADIENT = `${HEADER}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(right - left, top - bottom);
  outColor = vec4(velocity, 0.0, 1.0);
}`;

const DISPLAY = `${HEADER}
uniform sampler2D uDye;
uniform vec2 uDyeTexel;
uniform vec2 uPointer;
uniform vec2 uEmitter;
uniform vec2 uHeading;
uniform float uAspect;
uniform float uHead;
uniform float uGold;
uniform float uStretch;
uniform float uRadius;
uniform float uTime;
uniform vec3 uPulses[3];
uniform float uViewHeight;

vec2 electricalRipples(vec2 uv, out float light) {
  vec2 displacement = vec2(0.);
  light = 0.;
  for (int i = 0; i < 3; i++) {
    vec3 pulse = uPulses[i];
    float age = pulse.z;
    if (age < 0. || age >= .68) continue;
    vec2 offset = (uv - pulse.xy) * vec2(uAspect, 1.) * uViewHeight;
    float distance = length(offset);
    float radius = 3. + age * 104.;
    if (abs(distance - radius) > 18.) continue;

    float angle = atan(offset.y, offset.x);
    float variation = 1.4 * sin(angle * 12. + age * 24.) + .85 * sin(angle * 31. - age * 32.);
    float front = distance - radius - variation;
    float envelope = exp(-front * front / (4. + age * 7.)) * exp(-age * 2.2)
      * (1. - smoothstep(.45, .68, age));
    float echoFront = front + 6.;
    float echo = exp(-echoFront * echoFront / 2.9) * smoothstep(.07, .2, age);
    float flicker = .7 + .3 * sin(angle * 15. + age * 34.);
    light = max(light, (envelope * flicker + echo * .16 * envelope) * .73);

    vec2 direction = offset / max(1., distance);
    float push = envelope * sin(front * .39) * (3.3 + age * 2.);
    displacement += direction * push / vec2(uAspect * uViewHeight, uViewHeight);
  }
  return displacement;
}

float surface(vec2 uv) {
  vec2 local = (uv - uPointer) / uRadius * vec2(uAspect, 1.);
  vec2 side = vec2(-uHeading.y, uHeading.x);
  float along = dot(local, uHeading) / uStretch;
  float cross = dot(local, side);
  float core = .8 * exp(-along * along - cross * cross * (1.12 + .18 * sin(along * 2.)));
  vec2 wake = (uEmitter - uPointer) / uRadius * vec2(uAspect, 1.);
  float lag = length(wake);
  vec2 backward = wake / max(.001, lag);
  float axis = clamp(dot(local, backward), 0., min(lag, 5.));
  vec2 joined = local - backward * axis;
  float throat = mix(.72, .48, axis / max(.01, min(lag, 5.)));
  float bridge = .51 * smoothstep(.18, .85, lag) * exp(-dot(joined, joined) / (throat * throat));
  float front = smoothstep(0., .55, dot(local, uHeading));
  float head = max(core * (1. - min(1., uGold) * front), bridge) * uHead;
  vec2 dye = max(texture(uDye, uv).xy, vec2(0.));
  float density = 1. - exp(-dye.x * .43);
  return max(head, density) + .27 * min(head, density);
}

void main() {
  float ripple;
  vec2 warped = vUv - electricalRipples(vUv, ripple);
  float height = surface(warped);
  float alpha = smoothstep(.24, .35, height);
  if (alpha < .002 && ripple < .002) { outColor = vec4(0.); return; }

  vec2 stepUV = uDyeTexel * 1.22;
  vec2 slope = vec2(
    surface(warped + vec2(stepUV.x, 0.)) - surface(warped - vec2(stepUV.x, 0.)),
    surface(warped + vec2(0., stepUV.y)) - surface(warped - vec2(0., stepUV.y))
  );
  vec3 normal = normalize(vec3(-slope * 2.8, .22 + .27 * sqrt(max(0., height - .24))));
  vec3 reflection = reflect(vec3(0., 0., -1.), normal);
  float bands = reflection.y + .35 * reflection.x + .13 * sin(4.5 * reflection.x + uTime * .6);
  float panel = smoothstep(-.16, .23, sin(bands * 7.6 + .52));
  float darkBand = smoothstep(.04, .72, sin(bands * 13. - .3));
  float strip = pow(max(0., 1. - abs(bands + .38) * 13.), 2.8);
  float glare = pow(max(0., dot(reflection, normalize(vec3(-.57, .49, .65)))), 11.);
  float rim = (1. - smoothstep(.31, .65, height)) * .5;
  vec3 silver = mix(vec3(.13, .15, .18), vec3(.83, .88, .92), panel);
  silver *= mix(.38, 1.05, darkBand);
  silver = mix(silver, vec3(.95, .98, 1.), max(strip * .92, glare));
  silver = mix(silver, mix(vec3(.28, .33, .38), vec3(.9, .94, .98), panel), rim);
  float brightness = clamp(dot(silver, vec3(.2126, .7152, .0722)), 0., 1.);
  vec3 gold = mix(vec3(255., 228., 48.) / 255., vec3(1., .99, .81), .22 + .78 * brightness);
  vec3 lemon = mix(vec3(.94, .985, .40), vec3(.995, 1., .86), brightness);
  silver = mix(silver, mix(gold, lemon, step(1.5, uGold)), min(1., uGold));
  float glowCore = smoothstep(.32, .90, height);
  vec3 glow = mix(vec3(1., .84, .39), vec3(1., .985, .89), glowCore);
  silver = mix(silver, glow, step(2.5, uGold));
  float softCore = smoothstep(.34, .82, height);
  vec3 softGlow = mix(vec3(1., .94, .68), vec3(1., 1., .95), softCore);
  softGlow = mix(vec3(1., .99, .91), softGlow, smoothstep(.24, .53, height));
  silver = mix(silver, softGlow, step(3.5, uGold));
  float yellowCore = smoothstep(.32, .76, height);
  vec3 whiteEdgeGlow = mix(vec3(1.), vec3(1., .92, .52), yellowCore);
  silver = mix(silver, whiteEdgeGlow, step(4.5, uGold));
  vec3 ring = mix(vec3(.64, .78, .91), vec3(.94, .97, 1.), smoothstep(.1, .55, ripple));
  outColor = vec4(silver * alpha * (1. - ripple) + ring * ripple, alpha + ripple * (1. - alpha));
}
`;

const pressureSteps = 12;
const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export async function initializeCursor({ signal, preset, clickRipples = true }) {
  const goldStyle = { "gold-coin": 4, "gold-coin-soft": 4, "gold-coin-white-edge": 5, "gold-coin-glow": 3, "gold-coin-lemon": 2, "gold-coin-warm": 1 }[preset] ?? 0;
  const gold = goldStyle > 0;
  const compact = gold || preset === "compact-fluid-ripple";
  const coin = gold ? new Image() : null;
  if (coin) {
    coin.src = new URL("./gold-coin.png", import.meta.url).href;
    await coin.decode();
    coin.id = "fluid-cursor-coin";
    coin.alt = "";
    coin.draggable = false;
  }
  if (!finePointer.matches || signal.aborted) return;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
  });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return;
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  if (!vertex) return;
  const programs = [];
  function build(source) {
    const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
    if (!fragment) throw new Error("Fluid shader unavailable");
    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(fragment);
      throw new Error("Fluid program unavailable");
    }
    programs.push(program);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, "aPosition");
    gl.linkProgram(program);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Fluid program could not link");
    const uniforms = {};
    for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index++) {
      const info = gl.getActiveUniform(program, index);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program, uniforms };
  }

  let passes;
  try {
    passes = {
      splat: build(SPLAT), advect: build(ADVECT), compensate: build(MACCORMACK),
      divergence: build(DIVERGENCE), scale: build(SCALE), pressure: build(PRESSURE),
      gradient: build(GRADIENT), display: build(DISPLAY),
    };
  } catch {
    programs.forEach((program) => gl.deleteProgram(program));
    gl.deleteShader(vertex);
    return;
  }
  gl.deleteShader(vertex);
  const mesh = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(mesh);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const allocated = [];
  let fields;
  let width = 1;
  let height = 1;
  let frame = 0;
  let lastFrame = 0;
  let lastDeposit = -Infinity;
  let failed = false;
  const pulses = [];
  const pulseUniforms = new Float32Array(9);
  let inside = false;
  const pointer = { x: 0, y: 0 };
  const emitter = { x: 0, y: 0, vx: 0, vy: 0 };
  const heading = { x: .78, y: .625 };

  const style = document.createElement("style");
  style.textContent = `
    #liquid-metal-cursor.fluid-metal {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2147483644;
    }
    #fluid-cursor-coin {
      position: fixed;
      top: 0;
      left: 0;
      width: 28px;
      height: 28px;
      pointer-events: none;
      z-index: 2147483644;
      visibility: hidden;
    }
    html.fluid-metal-active:not(:has(#main[data-portfolio-editing])) #fluid-cursor-coin {
      visibility: visible;
    }
    @media (any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) {
      html.fluid-metal-active:not(:has(#main[data-portfolio-editing])) body,
      html.fluid-metal-active:not(:has(#main[data-portfolio-editing])) body * { cursor: none !important; }
    }
    html:has(#main[data-portfolio-editing]) #liquid-metal-cursor.fluid-metal { visibility: hidden; }
  `;
  canvas.id = "liquid-metal-cursor";
  canvas.className = "fluid-metal";
  canvas.setAttribute("aria-hidden", "true");
  document.head.append(style);
  document.body.append(canvas);
  if (coin) document.body.append(coin);

  function releaseTargets() {
    for (const target of allocated.splice(0)) {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.fbo);
    }
    fields = null;
  }

  function target(w, h, internalFormat, format, filter) {
    const texture = gl.createTexture();
    const fbo = gl.createFramebuffer();
    const output = { texture, fbo, width: w, height: h, texel: [1 / w, 1 / h] };
    allocated.push(output);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Fluid framebuffer unavailable");
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return output;
  }

  function pair(...args) {
    return {
      read: target(...args), write: target(...args),
      swap() { [this.read, this.write] = [this.write, this.read]; },
    };
  }

  function bindOutput(output) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, output?.fbo ?? null);
    gl.viewport(0, 0, output?.width ?? canvas.width, output?.height ?? canvas.height);
  }

  function clearOutput(output) {
    bindOutput(output);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function stop() {
    inside = false;
    document.documentElement.classList.remove("fluid-metal-active");
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    lastDeposit = -Infinity;
    emitter.vx = emitter.vy = 0;
    pulses.length = 0;
    if (!gl.isContextLost()) {
      allocated.forEach(clearOutput);
      clearOutput();
    }
  }

  function resize() {
    if (failed) return;
    stop();
    releaseTargets();
    width = Math.max(1, innerWidth);
    height = Math.max(1, innerHeight);
    const density = Math.min(1.35, devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    const small = width < 550;
    const short = Math.min(width, height);
    const dimensions = (resolution) => {
      const scale = Math.min(resolution / short, 1024 / Math.max(width, height), density);
      return [Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale))];
    };
    const velocity = dimensions(small ? 80 : 112);
    const liquid = dimensions(small ? 224 : 480);
    try {
      fields = {
        velocity: pair(...velocity, gl.RG16F, gl.RG, gl.LINEAR),
        dye: pair(...liquid, gl.RGBA16F, gl.RGBA, gl.LINEAR),
        pressure: pair(...velocity, gl.R16F, gl.RED, gl.NEAREST),
        divergence: target(...velocity, gl.R16F, gl.RED, gl.NEAREST),
        forward: target(...liquid, gl.RGBA16F, gl.RGBA, gl.LINEAR),
        back: target(...liquid, gl.RGBA16F, gl.RGBA, gl.LINEAR),
      };
    } catch {
      failed = true;
      releaseTargets();
      clearOutput();
    }
  }

  function use(name, texel) {
    const pass = passes[name];
    gl.useProgram(pass.program);
    if (pass.uniforms.uTexel != null) gl.uniform2f(pass.uniforms.uTexel, ...texel);
    return pass.uniforms;
  }

  function texture(uniform, input, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, input.texture);
    gl.uniform1i(uniform, unit);
  }

  function draw(output) {
    bindOutput(output);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function splat(surface, from, to, radius, value, mode, strength) {
    const u = use("splat", surface.read.texel);
    texture(u.uTarget, surface.read, 0);
    gl.uniform1f(u.uAspect, width / height);
    gl.uniform2f(u.uA, from.x / width, 1 - from.y / height);
    gl.uniform2f(u.uB, to.x / width, 1 - to.y / height);
    gl.uniform1f(u.uRadius, radius / height);
    gl.uniform1f(u.uWide, radius / height);
    gl.uniform3f(u.uValue, ...value);
    gl.uniform1f(u.uMode, mode);
    gl.uniform1f(u.uStrength, strength);
    draw(surface.write);
    surface.swap();
  }

  function advect(velocity, input, output, dt, decay) {
    const u = use("advect", input.texel);
    texture(u.uVelocity, velocity, 0);
    texture(u.uSource, input, 1);
    gl.uniform2f(u.uVelocityTexel, ...velocity.texel);
    gl.uniform1f(u.uDt, dt);
    gl.uniform4f(u.uDecay, ...decay);
    draw(output);
  }

  function step(dt) {
    const { velocity, dye, pressure, divergence, forward, back } = fields;
    let u = use("divergence", velocity.read.texel);
    texture(u.uVelocity, velocity.read, 0);
    draw(divergence);

    u = use("scale", pressure.read.texel);
    texture(u.uSource, pressure.read, 0);
    gl.uniform1f(u.uValue, .74);
    draw(pressure.write);
    pressure.swap();

    u = use("pressure", pressure.read.texel);
    texture(u.uDivergence, divergence, 1);
    for (let index = 0; index < pressureSteps; index++) {
      texture(u.uPressure, pressure.read, 0);
      draw(pressure.write);
      pressure.swap();
    }

    u = use("gradient", velocity.read.texel);
    texture(u.uPressure, pressure.read, 0);
    texture(u.uVelocity, velocity.read, 1);
    draw(velocity.write);
    velocity.swap();

    const drag = Math.exp(-dt * 2.35);
    advect(velocity.read, velocity.read, velocity.write, dt, [drag, drag, 1, 1]);
    velocity.swap();
    advect(velocity.read, dye.read, forward, dt, [1, 1, 1, 1]);
    advect(velocity.read, forward, back, -dt, [1, 1, 1, 1]);

    u = use("compensate", dye.read.texel);
    gl.uniform2f(u.uVelocityTexel, ...velocity.read.texel);
    gl.uniform2f(u.uSourceTexel, ...dye.read.texel);
    texture(u.uVelocity, velocity.read, 0);
    texture(u.uSource, dye.read, 1);
    texture(u.uForward, forward, 2);
    texture(u.uBack, back, 3);
    gl.uniform1f(u.uDt, dt);
    gl.uniform4f(u.uDecay, Math.exp(-dt * 4.0), Math.exp(-dt * 4.5), 1, 1);
    draw(dye.write);
    dye.swap();
  }

  function emit(dt, now) {
    const from = { x: emitter.x, y: emitter.y };
    const response = 43;
    const steps = Math.max(1, Math.ceil(dt / .004));
    const h = dt / steps;
    for (let index = 0; index < steps; index++) {
      emitter.vx += (response ** 2 * (pointer.x - emitter.x) - 2 * response * emitter.vx) * h;
      emitter.vy += (response ** 2 * (pointer.y - emitter.y) - 2 * response * emitter.vy) * h;
      emitter.x += emitter.vx * h;
      emitter.y += emitter.vy * h;
    }
    const dx = emitter.x - from.x;
    const dy = emitter.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance < .15) return;
    heading.x = dx / distance;
    heading.y = -dy / distance;
    const speed = Math.min(1, distance / dt / 780);
    const radius = (5 + speed * 4.7) * (compact ? .74 : 1);
    const { velocity, dye } = fields;
    const influence = Math.min(.66, .32 + speed * .38);
    const sustain = Math.min(1, distance / 3);
    const impulse = [
      (emitter.vx * velocity.read.width / width) * .68,
      (-emitter.vy * velocity.read.height / height) * .68,
      0,
    ];
    splat(velocity, from, emitter, radius * 2.7 + 10, impulse, 3, influence);
    splat(dye, from, emitter, radius, [2.5 + speed, 1.65 + sustain, 0], 3, .35 + sustain * .44);
    lastDeposit = now;
  }

  function display(now) {
    const u = use("display", fields.dye.read.texel);
    texture(u.uDye, fields.dye.read, 0);
    gl.uniform2f(u.uDyeTexel, ...fields.dye.read.texel);
    gl.uniform2f(u.uPointer, pointer.x / width, 1 - pointer.y / height);
    gl.uniform2f(u.uEmitter, emitter.x / width, 1 - emitter.y / height);
    gl.uniform2f(u.uHeading, heading.x, heading.y);
    gl.uniform1f(u.uAspect, width / height);
    gl.uniform1f(u.uHead, inside ? 1 : 0);
    gl.uniform1f(u.uGold, goldStyle);
    gl.uniform1f(u.uStretch, 1.04 + Math.min(.72, Math.hypot(emitter.vx, emitter.vy) / 1400));
    gl.uniform1f(u.uRadius, (compact ? 6.25 : 8.5) / height);
    gl.uniform1f(u.uTime, now / 1000);
    gl.uniform1f(u.uViewHeight, height);
    for (let index = 0; index < 3; index++) {
      const pulse = pulses[index];
      pulseUniforms.set(pulse ? [pulse.x / width, 1 - pulse.y / height, Math.max(0, (now - pulse.time) / 1000)] : [0, 0, -1], index * 3);
    }
    gl.uniform3fv(u["uPulses[0]"], pulseUniforms);
    draw();
  }

  function render(now) {
    frame = 0;
    if (failed || signal.aborted || document.hidden || !fields) return;
    const dt = lastFrame ? Math.min(1 / 30, Math.max(.001, (now - lastFrame) / 1000)) : 1 / 60;
    lastFrame = now;
    gl.bindVertexArray(mesh);
    gl.disable(gl.BLEND);
    if (inside) emit(dt, now);
    while (pulses.length && now - pulses[0].time >= 680) pulses.shift();
    if (now - lastDeposit < 1150) {
      step(dt);
      display(now);
      wake();
    } else {
      allocated.forEach(clearOutput);
      if (inside || pulses.length) display(now);
      else clearOutput();
      if (pulses.length) wake();
      else lastFrame = 0;
    }
  }

  function wake() {
    if (!frame && !failed && !signal.aborted && !document.hidden) frame = requestAnimationFrame(render);
  }

  function leave() {
    inside = false;
    emitter.vx = emitter.vy = 0;
    document.documentElement.classList.remove("fluid-metal-active");
    wake();
  }

  const canUseCursor = (event) => event.pointerType === "mouse" && finePointer.matches && !failed &&
    !document.querySelector("#main[data-portfolio-editing]") &&
    !event.composedPath().some((node) => node.id === "portfolio-editor");

  window.addEventListener("pointermove", (event) => {
    if (!canUseCursor(event)) {
      if (inside) leave();
      return;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (coin) coin.style.transform = `translate3d(${pointer.x - 14}px, ${pointer.y - 14}px, 0)`;
    if (!inside) {
      Object.assign(emitter, { ...pointer, vx: 0, vy: 0 });
      inside = true;
      document.documentElement.classList.add("fluid-metal-active");
    }
    wake();
  }, { passive: true, signal });
  if (compact && clickRipples) window.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !canUseCursor(event)) return;
    if (pulses.length === 3) pulses.shift();
    pulses.push({ x: event.clientX, y: event.clientY, time: performance.now() });
    wake();
  }, { passive: true, signal });
  window.addEventListener("resize", resize, { signal });
  window.addEventListener("blur", leave, { signal });
  document.documentElement.addEventListener("pointerleave", leave, { signal });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
  canvas.addEventListener("webglcontextlost", () => { failed = true; stop(); }, { signal });
  signal.addEventListener("abort", () => {
    stop();
    releaseTargets();
    programs.forEach((program) => gl.deleteProgram(program));
    gl.deleteVertexArray(mesh);
    gl.deleteBuffer(buffer);
    style.remove();
    canvas.remove();
    coin?.remove();
  }, { once: true });
  resize();
}
