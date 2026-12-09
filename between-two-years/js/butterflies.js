
(() => {
  "use strict";

  const canvas = document.getElementById("butterflies");
  if (!canvas) {
    console.warn("BTY Butterflies: #butterflies canvas not found.");
    return;
  }

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const COLORS = {
    ivory: [255, 246, 224],
    gold: [230, 190, 112],
    champagne: [255, 220, 163],
    white: [255, 255, 248]
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let butterflies = [];
  let animationId = null;
  let lastFrame = 0;
  let running = false;
  let scene = "journey";
  let controller = null;
  let resizeObserver = null;

  const random = (min, max) =>
    Math.random() * (max - min) + min;

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

  function resize() {
    const rect = canvas.getBoundingClientRect();

    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);

    const mobile = width < 700;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createButterfly(index) {
    const mobile = width < 700;

    return {
      x: random(-width * 0.1, width * 1.1),
      y: random(height * 0.12, height * 0.85),

      size: random(mobile ? 7 : 9, mobile ? 14 : 19),
      speed: random(0.35, 0.9),

      angle: random(0, Math.PI * 2),
      angleSpeed: random(0.002, 0.009),

      phase: random(0, Math.PI * 2),
      flapSpeed: random(0.045, 0.085),

      drift: random(0.5, 1.5),
      bob: random(0.7, 2),

      opacity: random(0.65, 0.95),
      glow: random(5, 13),

      color: [
        COLORS.ivory,
        COLORS.gold,
        COLORS.champagne,
        COLORS.white
      ][index % 4],

      targetX: random(width * 0.15, width * 0.85),
      targetY: random(height * 0.15, height * 0.8),

      trail: [],
      trailTimer: 0
    };
  }

  function createButterflies() {
    const mobile = width < 700;
    const count = reducedMotion ? 4 : mobile ? 9 : 16;

    butterflies = Array.from(
      { length: count },
      (_, i) => createButterfly(i)
    );
  }

  function drawWing(side, flap, color) {
    const spread = 0.35 + flap * 0.65;

    ctx.save();
    ctx.scale(side, 1);

    const upperX = 1.2;
    const upperY = -1.5;

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
      5 * spread, -13,
      17 * spread, -21,
      22 * spread, -12
    );

    ctx.bezierCurveTo(
      28 * spread, -3,
      16 * spread, 5,
      3, 3
    );

    ctx.closePath();

    const gradient = ctx.createLinearGradient(
      0, -20, 20, 4
    );

    gradient.addColorStop(
      0,
      `rgba(${color.join(",")},0.92)`
    );

    gradient.addColorStop(
      0.55,
      `rgba(${COLORS.champagne.join(",")},0.72)`
    );

    gradient.addColorStop(
      1,
      `rgba(${COLORS.gold.join(",")},0.2)`
    );

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.strokeStyle = `rgba(255,245,220,0.65)`;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Delicate wing veins.
    ctx.beginPath();
    ctx.moveTo(upperX, upperY);
    ctx.quadraticCurveTo(
      12 * spread, -12,
      21 * spread, -13
    );

    ctx.moveTo(upperX, upperY);
    ctx.quadraticCurveTo(
      15 * spread, -3,
      23 * spread, -5
    );

    ctx.strokeStyle = "rgba(255,255,245,0.42)";
    ctx.lineWidth = 0.45;
    ctx.stroke();

    // Smaller lower wing.
    ctx.beginPath();
    ctx.moveTo(0, 1);

    ctx.bezierCurveTo(
      7 * spread, 3,
      16 * spread, 10,
      11 * spread, 15
    );

    ctx.bezierCurveTo(
      5 * spread, 20,
      0, 10,
      0, 1
    );

    ctx.closePath();

    ctx.fillStyle =
      `rgba(${COLORS.ivory.join(",")},0.68)`;

    ctx.fill();

    ctx.strokeStyle = "rgba(255,230,190,0.48)";
    ctx.stroke();

    ctx.restore();
  }

  function drawButterfly(b, time) {
    const flap = Math.abs(
      Math.sin(time * b.flapSpeed + b.phase)
    );

    const wingScale = 0.18 + flap * 0.82;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.globalAlpha = b.opacity;

    ctx.shadowColor =
      `rgba(${b.color.join(",")},0.8)`;

    ctx.shadowBlur = b.glow;

    drawWing(-1, wingScale, b.color);
    drawWing(1, wingScale, b.color);

    // Body.
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 1.35, 7, 0, 0, Math.PI * 2);

    ctx.fillStyle =
      `rgba(${COLORS.ivory.join(",")},0.95)`;

    ctx.fill();

    // Head.
    ctx.beginPath();
    ctx.arc(0, -5, 1.6, 0, Math.PI * 2);
    ctx.fillStyle = "#fff8e9";
    ctx.fill();

    // Antennae.
    ctx.beginPath();
    ctx.moveTo(-0.5, -5);
    ctx.quadraticCurveTo(-4, -11, -5, -12);

    ctx.moveTo(0.5, -5);
    ctx.quadraticCurveTo(4, -11, 5, -12);

    ctx.strokeStyle = "rgba(255,240,210,0.8)";
    ctx.lineWidth = 0.65;
    ctx.stroke();

    ctx.restore();
  }

  function updateButterfly(b, delta, time) {
    const dt = Math.min(delta, 34) / 16.67;

    b.angle += Math.sin(time * 0.0005 + b.phase) *
      b.angleSpeed * dt;

    const dx = b.targetX - b.x;
    const dy = b.targetY - b.y;

    b.x += (
      Math.cos(b.angle) * b.speed * b.drift +
      dx * 0.001
    ) * dt;

    b.y += (
      Math.sin(b.angle) * b.speed * b.drift +
      Math.sin(time * 0.001 + b.phase) * b.bob * 0.12 +
      dy * 0.001
    ) * dt;

    // Occasionally choose a new gentle flight direction.
    if (
      Math.abs(dx) < 35 &&
      Math.abs(dy) < 35
    ) {
      b.targetX = random(width * 0.08, width * 0.92);
      b.targetY = random(height * 0.12, height * 0.88);
    }

    // Keep butterflies inside the visible area.
    if (b.x < -45) b.x = width + 35;
    if (b.x > width + 45) b.x = -35;
    if (b.y < -35) b.y = height + 25;
    if (b.y > height + 35) b.y = -25;

    // A few faint sparkling particles behind them.
    b.trailTimer += delta;

    if (b.trailTimer > 100) {
      b.trailTimer = 0;

      b.trail.push({
        x: b.x,
        y: b.y,
        life: 1,
        size: random(0.5, 1.5)
      });
    }

    b.trail = b.trail.filter(p => p.life > 0.04);

    for (const p of b.trail) {
      p.life -= 0.018 * dt;
    }
  }

  function drawTrail(b) {
    for (const p of b.trail) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

      ctx.fillStyle =
        `rgba(255,225,170,${p.life * 0.35})`;

      ctx.fill();
    }
  }

  function render(time) {
    if (!running) return;

    animationId = requestAnimationFrame(render);

    if (time - lastFrame < (width < 700 ? 33 : 22)) {
      return;
    }

    const delta = lastFrame ? time - lastFrame : 16.67;
    lastFrame = time;

    ctx.clearRect(0, 0, width, height);

    for (const b of butterflies) {
      updateButterfly(b, delta, time);
      drawTrail(b);
    }

    for (const b of butterflies) {
      drawButterfly(b, time);
    }
  }

  function start(sceneName = "journey") {
    scene = sceneName;

    if (!butterflies.length) {
      createButterflies();
    }

    // The final scene has fewer, slower butterflies.
    if (sceneName === "wish" || sceneName === "ending") {
      butterflies.forEach(b => {
        b.speed *= 0.65;
        b.opacity = Math.min(b.opacity, 0.8);
      });
    }

    running = true;
    lastFrame = 0;

    canvas.style.opacity = "1";

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
    }

    animationId = requestAnimationFrame(render);
  }

  function stop() {
    running = false;

    if (animationId !== null) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    ctx.clearRect(0, 0, width, height);
    canvas.style.opacity = "0";
  }

  function reset() {
    stop();
    createButterflies();
  }

  function init(api) {
    controller = api || null;

    resize();

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(() => {
        resize();

        if (running && !reducedMotion) {
          createButterflies();
        }
      });

      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", resize, {
        passive: true
      });
    }

    createButterflies();
  }

  function destroy() {
    stop();

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }

    window.removeEventListener("resize", resize);

    butterflies = [];
    controller = null;
  }

  const butterflyModule = {
    init,
    start,
    stop,
    reset,
    destroy,

    getState() {
      return {
        running,
        scene,
        count: butterflies.length,
        width,
        height
      };
    }
  };

  if (window.BTY && typeof window.BTY.register === "function") {
    window.BTY.register("butterflies", butterflyModule);
  } else {
    window.addEventListener("bty-ready", () => {
      if (window.BTY) {
        window.BTY.register("butterflies", butterflyModule);
      }
    }, { once: true });
  }
})();
