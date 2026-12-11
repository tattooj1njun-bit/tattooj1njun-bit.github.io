const gravity = .00068; // px/ms²

export function sampleFallingDrop(drop, time) {
  const age = Math.max(0, time - drop.birth);
  const progress = age / drop.life;
  if (progress >= 1) return null;
  return {
    x: drop.x + drop.vx * age,
    y: drop.y + drop.vy * age + .5 * gravity * age * age,
    radius: drop.radius * (1 - progress) ** .76,
    alpha: 1 - progress ** 1.44,
  };
}

export function createFallingDrops() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  canvas.id = "liquid-falling-drops";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  let particles = [];
  let lastEmission = -Infinity;
  let dirty;

  function clear() {
    if (!dirty) return;
    context.clearRect(dirty.x, dirty.y, dirty.right - dirty.x, dirty.bottom - dirty.y);
    dirty = null;
  }

  function mark(x, y, radius) {
    const margin = radius * 1.45 + 2;
    if (!dirty) dirty = { x: x - margin, y: y - margin, right: x + margin, bottom: y + margin };
    else {
      dirty.x = Math.min(dirty.x, x - margin);
      dirty.y = Math.min(dirty.y, y - margin);
      dirty.right = Math.max(dirty.right, x + margin);
      dirty.bottom = Math.max(dirty.bottom, y + margin);
    }
  }

  function reset() {
    particles = [];
    lastEmission = -Infinity;
    clear();
  }

  function resize() {
    const density = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(innerWidth * density);
    canvas.height = Math.round(innerHeight * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    reset();
  }

  function emit(x, y, ux, uy, speed, time, origin) {
    if (speed < .06) return;
    const motion = Math.min(1, speed / 1.65);
    if (time - lastEmission < 33 - 16 * motion) return;
    lastEmission = time;
    const rear = 18 + 9 * motion;
    const count = motion > .22 ? 3 : 2;
    for (let index = 0; index < count; index++) {
      const sideways = (Math.random() - .5) * (.028 + index * .016);
      const retreat = .105 + motion * .125 + Math.random() * .05;
      particles.push({
        x: origin ? origin.x - ux * index * 1.6 - uy * sideways * 30 :
          x - ux * (rear + index * 2.1) - uy * sideways * 38,
        y: origin ? origin.y - uy * index * 1.6 + ux * sideways * 30 :
          y - uy * (rear + index * 2.1) + ux * sideways * 38 + 2,
        vx: -ux * retreat - uy * sideways,
        vy: -uy * retreat + ux * sideways + .025,
        birth: time,
        life: (index === 0 ? 468 : 218 - 46 * (index - 1)) + Math.random() * (index === 0 ? 110 : 46),
        radius: (3.65 + motion * 1.05) * (1 - index * .24),
      });
    }
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }

  function draw(time) {
    clear();
    particles = particles.filter((drop) => {
      const state = sampleFallingDrop(drop, time);
      if (!state) return false;
      const { x, y, radius, alpha } = state;
      mark(x, y, radius);
      const reflection = context.createRadialGradient(x - radius * .3, y - radius * .4, 0, x, y, radius * 1.25);
      reflection.addColorStop(0, `rgba(248,251,253,${alpha})`);
      reflection.addColorStop(.34, `rgba(205,216,223,${alpha})`);
      reflection.addColorStop(.56, `rgba(65,73,81,${alpha})`);
      reflection.addColorStop(.78, `rgba(175,187,196,${alpha * .9})`);
      reflection.addColorStop(1, `rgba(48,56,63,${alpha * .8})`);
      context.fillStyle = reflection;
      context.beginPath();
      context.ellipse(x, y, radius, radius * 1.18, -.18, 0, Math.PI * 2);
      context.fill();
      return true;
    });
  }

  return { emit, draw, resize, reset, remove() { reset(); canvas.remove(); } };
}

// Both the chrome renderer and droplet emission use this geometry.
export function connectedNeck(speed, time) {
  const strength = Math.min(1, Math.max(0, (speed - .035) / 1.6));
  const interval = 116;
  const cycle = Math.floor(time / interval);
  const phase = (time % interval) / interval;
  const swell = Math.sin(Math.PI * phase) ** 2;
  return {
    cycle, strength,
    length: 19 + 30 * strength ** .74,
    shoulder: 8.4 + 4 * strength,
    mouth: 1.8 + swell * (2.1 + strength * .7),
    bend: Math.sin(time / 245) * 5.2 * strength,
  };
}
