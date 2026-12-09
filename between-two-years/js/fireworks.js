
(() => {
  "use strict";

  const canvas = document.getElementById("scene");

  if (!canvas) {
    console.warn("BTY Fireworks: #scene canvas not found.");
    return;
  }

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true
  });

  // The flower module may have already created the WebGL2 context.
  if (!gl) {
    console.warn("BTY Fireworks: WebGL2 unavailable.");
    return;
  }

  const VERTEX_SHADER = `#version 300 es
    in vec2 a_position;
    in vec4 a_color;
    in float a_size;

    uniform vec2 u_resolution;

    out vec4 v_color;

    void main() {
      vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      gl_PointSize = a_size;
      v_color = a_color;
    }
  `;

  const FRAGMENT_SHADER = `#version 300 es
    precision highp float;

    in vec4 v_color;
    out vec4 outColor;

    void main() {
      vec2 p = gl_PointCoord - vec2(0.5);
      float d = length(p);

      float core = exp(-d * d * 65.0);
      float glow = exp(-d * d * 15.0);

      float alpha = (core * 0.9 + glow * 0.32) * v_color.a;

      outColor = vec4(v_color.rgb, alpha);
    }
  `;

  const CONFIG = {
    mobileFPS: 30,
    desktopFPS: 45,
    mobileDPR: 1.5,
    desktopDPR: 2,

    mobileExplosion: 85,
    desktopExplosion: 145,

    mobileRockets: 2,
    desktopRockets: 3,

    revealDelay: 3200
  };

  const PALETTE = [
    [1.0, 0.82, 0.48],
    [1.0, 0.93, 0.75],
    [1.0, 0.68, 0.30],
    [1.0, 0.98, 0.87],
    [0.92, 0.76, 0.48]
  ];

  let program;
  let positionBuffer;
  let colorBuffer;
  let sizeBuffer;

  let positionLocation;
  let colorLocation;
  let sizeLocation;
  let resolutionLocation;

  let width = 1;
  let height = 1;
  let dpr = 1;

  let particles = [];
  let rockets = [];
  let animationId = null;
  let running = false;
  let lastFrame = 0;
  let startTime = 0;
  let elapsed = 0;
  let revealed = false;
  let controller = null;
  let resizeObserver = null;

  let positions = new Float32Array(0);
  let colors = new Float32Array(0);
  let sizes = new Float32Array(0);

  let pointCount = 0;

  const random = (min, max) =>
    Math.random() * (max - min) + min;

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));

  const mobile = () => width < 700;

  function compileShader(type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }

    return shader;
  }

  function createProgram() {
    const vertex = compileShader(
      gl.VERTEX_SHADER,
      VERTEX_SHADER
    );

    const fragment = compileShader(
      gl.FRAGMENT_SHADER,
      FRAGMENT_SHADER
    );

    if (!vertex || !fragment) return false;

    program = gl.createProgram();

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);

    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return false;
    }

    positionLocation = gl.getAttribLocation(
      program, "a_position"
    );

    colorLocation = gl.getAttribLocation(
      program, "a_color"
    );

    sizeLocation = gl.getAttribLocation(
      program, "a_size"
    );

    resolutionLocation = gl.getUniformLocation(
      program, "u_resolution"
    );

    positionBuffer = gl.createBuffer();
    colorBuffer = gl.createBuffer();
    sizeBuffer = gl.createBuffer();

    return true;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();

    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);

    dpr = Math.min(
      window.devicePixelRatio || 1,
      mobile() ? CONFIG.mobileDPR : CONFIG.desktopDPR
    );

    // flower.js owns the shared canvas resolution.
  }

  function clear() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  function createRocket() {
    return {
      x: random(width * 0.15, width * 0.85),
      y: height + 10,

      targetY: random(height * 0.15, height * 0.43),

      speed: random(5, 8),
      color: PALETTE[
        Math.floor(random(0, PALETTE.length))
      ],

      trail: [],
      dead: false
    };
  }

  function createParticle(x, y, color, options = {}) {
    const angle = random(0, Math.PI * 2);

    const speed = random(
      options.minSpeed || 1.1,
      options.maxSpeed || 5.2
    );

    return {
      x,
      y,

      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,

      gravity: options.gravity ?? 0.035,
      drag: options.drag ?? 0.985,

      life: random(0.75, 1.2),
      maxLife: 1,

      size: random(2, 5),
      color,

      twinkle: random(0.7, 1.3),
      dead: false
    };
  }

  function explode(x, y, color) {
    const count = mobile()
      ? CONFIG.mobileExplosion
      : CONFIG.desktopExplosion;

    for (let i = 0; i < count; i++) {
      const particle = createParticle(x, y, color, {
        minSpeed: 1.2,
        maxSpeed: random(3.5, 7.5),
        gravity: 0.045,
        drag: 0.982
      });

      particle.size = random(1.8, 4.2);
      particles.push(particle);
    }

    // Fine golden glitter around the explosion.
    const glitterCount = mobile() ? 24 : 42;

    for (let i = 0; i < glitterCount; i++) {
      const glitter = createParticle(
        x,
        y,
        PALETTE[1],
        {
          minSpeed: 0.4,
          maxSpeed: 3.1,
          gravity: 0.025,
          drag: 0.97
        }
      );

      glitter.size = random(1, 2.2);
      particles.push(glitter);
    }

    limitParticles();
  }

  function limitParticles() {
    const maximum = mobile() ? 900 : 1800;

    if (particles.length > maximum) {
      particles.splice(0, particles.length - maximum);
    }
  }

  function launchRocket() {
    rockets.push(createRocket());
  }

  function updateRocket(rocket, dt) {
    rocket.y -= rocket.speed * dt;

    rocket.trail.push({
      x: rocket.x + random(-1, 1),
      y: rocket.y + random(0, 3),
      life: 1
    });

    if (rocket.trail.length > 12) {
      rocket.trail.shift();
    }

    for (const point of rocket.trail) {
      point.life -= 0.075 * dt;
    }

    rocket.trail = rocket.trail.filter(
      point => point.life > 0
    );

    if (rocket.y <= rocket.targetY) {
      explode(rocket.x, rocket.y, rocket.color);
      rocket.dead = true;
    }
  }

  function updateParticle(particle, dt) {
    particle.vx *= Math.pow(particle.drag, dt);
    particle.vy *= Math.pow(particle.drag, dt);

    particle.vy += particle.gravity * dt;

    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;

    particle.life -= 0.0065 * dt;

    if (particle.life <= 0) {
      particle.dead = true;
    }
  }

  function addPoint(x, y, color, size, alpha = 1) {
    const index = pointCount++;

    positions[index * 2] = x;
    positions[index * 2 + 1] = y;

    colors[index * 4] = color[0];
    colors[index * 4 + 1] = color[1];
    colors[index * 4 + 2] = color[2];
    colors[index * 4 + 3] = alpha;

    sizes[index] = size;
  }

  function prepareBuffers() {
    const maximum = particles.length +
      rockets.length * 15 + 4;

    if (positions.length < maximum * 2) {
      positions = new Float32Array(maximum * 2);
      colors = new Float32Array(maximum * 4);
      sizes = new Float32Array(maximum);
    }

    pointCount = 0;

    for (const particle of particles) {
      if (particle.dead) continue;

      const alpha = clamp(particle.life, 0, 1);

      const twinkle =
        0.75 + Math.sin(elapsed * 0.008 * particle.twinkle) * 0.25;

      addPoint(
        particle.x,
        particle.y,
        particle.color,
        particle.size * dpr,
        alpha * twinkle
      );
    }

    for (const rocket of rockets) {
      if (rocket.dead) continue;

      for (const point of rocket.trail) {
        addPoint(
          point.x,
          point.y,
          rocket.color,
          3 * dpr,
          point.life * 0.8
        );
      }

      addPoint(
        rocket.x,
        rocket.y,
        [1, 0.94, 0.78],
        6 * dpr,
        1
      );
    }
  }

  function draw() {
    prepareBuffers();

    gl.useProgram(program);

    gl.viewport(0, 0, canvas.width, canvas.height);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(
      resolutionLocation,
      canvas.width / dpr,
      canvas.height / dpr
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      positions.subarray(0, pointCount * 2),
      gl.DYNAMIC_DRAW
    );

    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(
      positionLocation, 2, gl.FLOAT, false, 0, 0
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      colors.subarray(0, pointCount * 4),
      gl.DYNAMIC_DRAW
    );

    gl.enableVertexAttribArray(colorLocation);
    gl.vertexAttribPointer(
      colorLocation, 4, gl.FLOAT, false, 0, 0
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      sizes.subarray(0, pointCount),
      gl.DYNAMIC_DRAW
    );

    gl.enableVertexAttribArray(sizeLocation);
    gl.vertexAttribPointer(
      sizeLocation, 1, gl.FLOAT, false, 0, 0
    );

    gl.drawArrays(gl.POINTS, 0, pointCount);

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  function revealYear() {
    if (revealed) return;

    revealed = true;

    if (controller && typeof controller.dispatch === "function") {
      controller.dispatch("year-reveal");
    } else {
      window.dispatchEvent(
        new CustomEvent("bty:year-reveal")
      );
    }
  }

  function render(time) {
    if (!running) return;

    animationId = requestAnimationFrame(render);

    const frameInterval = 1000 / (
      mobile()
        ? CONFIG.mobileFPS
        : CONFIG.desktopFPS
    );

    if (time - lastFrame < frameInterval) return;

    const delta = lastFrame
      ? Math.min(time - lastFrame, 40)
      : 16.67;

    const dt = delta / 16.67;

    lastFrame = time;
    elapsed = time - startTime;

    for (const rocket of rockets) {
      updateRocket(rocket, dt);
    }

    rockets = rockets.filter(rocket => !rocket.dead);

    for (const particle of particles) {
      updateParticle(particle, dt);
    }

    particles = particles.filter(particle => !particle.dead);

    // Initial cinematic launch sequence.
    if (elapsed > 400 && elapsed < 2400) {
      const interval = mobile() ? 850 : 650;

      if (
        Math.floor(elapsed / interval) !==
        Math.floor((elapsed - delta) / interval)
      ) {
        launchRocket();
      }
    }

    // A final larger burst before the year reveal.
    if (elapsed > 2450 && elapsed < 2700 && !revealed) {
      launchRocket();
      launchRocket();
    }

    if (elapsed >= CONFIG.revealDelay) {
      revealYear();
    }

    draw();

    if (
      elapsed > 9000 &&
      particles.length === 0 &&
      rockets.length === 0
    ) {
      stop();
    }
  }

  function start(sceneName = "new-year") {
    if (sceneName !== "new-year") return;

    resize();

    particles = [];
    rockets = [];

    revealed = false;
    elapsed = 0;
    lastFrame = 0;
    startTime = performance.now();

    running = true;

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

    particles = [];
    rockets = [];

    // Keep the canvas untouched while another module may use it.
  }

  function reset() {
    stop();

    revealed = false;
    elapsed = 0;

    clear();
  }

  function init(api) {
    controller = api || null;

    resize();

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", resize, {
        passive: true
      });
    }

    if (!createProgram()) {
      console.error("BTY Fireworks: Could not create WebGL program.");
    }
  }

  function destroy() {
    stop();

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }

    window.removeEventListener("resize", resize);

    if (program) gl.deleteProgram(program);
    if (positionBuffer) gl.deleteBuffer(positionBuffer);
    if (colorBuffer) gl.deleteBuffer(colorBuffer);
    if (sizeBuffer) gl.deleteBuffer(sizeBuffer);

    controller = null;
  }

  const fireworksModule = {
    init,
    start,
    stop,
    reset,
    clear,
    destroy,

    getState() {
      return {
        running,
        elapsed,
        revealed,
        rockets: rockets.length,
        particles: particles.length
      };
    }
  };

  if (window.BTY && typeof window.BTY.register === "function") {
    window.BTY.register("fireworks", fireworksModule);
  } else {
    window.addEventListener("bty-ready", () => {
      if (window.BTY) {
        window.BTY.register("fireworks", fireworksModule);
      }
    }, { once: true });
  }
})();
