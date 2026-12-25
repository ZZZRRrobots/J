
export function createChristmasTree(canvas) {
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let particles = [];
  let frame = null;
  let running = true;

  const colors = [
    "#d94b50",
    "#f0c879",
    "#f7e8c5",
    "#3e9a65",
    "#e6a1a0"
  ];

  function createParticles() {
    particles = [];

    for (let i = 0; i < 420; i++) {
      const level = Math.random();
      const y = height * .12 + level * height * .72;
      const maxWidth = level * width * .42;

      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,

        targetX:
          width / 2 +
          (Math.random() * 2 - 1) * maxWidth,

        targetY: y,

        size: Math.random() * 2.4 + .8,

        color: colors[
          Math.floor(Math.random() * colors.length)
        ],

        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * .025 + .01
      });
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = canvas.getBoundingClientRect();

    width = rect.width;
    height = rect.height;

    canvas.width = Math.max(1, width * dpr);
    canvas.height = Math.max(1, height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    createParticles();
  }

  function draw() {
    if (!running) return;

    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += (p.targetX - p.x) * .025;
      p.y += (p.targetY - p.y) * .025;

      p.phase += p.speed;

      const shimmer = .65 + Math.sin(p.phase) * .35;

      ctx.globalAlpha = shimmer;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 9;
      ctx.shadowColor = p.color;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Tree trunk
    ctx.fillStyle = "#98643c";
    ctx.fillRect(
      width / 2 - 7,
      height * .83,
      14,
      height * .12
    );

    // Tree ornaments
    const ornaments = [
      [.43, .34],
      [.58, .45],
      [.38, .57],
      [.64, .63],
      [.48, .72],
      [.55, .24],
      [.33, .72],
      [.68, .52]
    ];

    for (const [x, y] of ornaments) {
      ctx.beginPath();

      ctx.fillStyle = "#e34e54";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#e34e54";

      ctx.arc(
        width * x,
        height * y,
        4,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.shadowBlur = 0;

    frame = requestAnimationFrame(draw);
  }

  function handleResize() {
    resize();
  }

  resize();

  window.addEventListener("resize", handleResize);

  draw();

  // Cleanup function
  return () => {
    running = false;

    if (frame !== null) {
      cancelAnimationFrame(frame);
    }

    window.removeEventListener("resize", handleResize);
  };
}
