
export function createSnowfall(canvas) {
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let width = 0;
  let height = 0;
  let frame;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    flakes = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2 + .5,
      speed: Math.random() * .8 + .35,
      drift: Math.random() * .5 - .25,
      opacity: Math.random() * .55 + .25
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      flake.y += flake.speed;
      flake.x += flake.drift;

      if (flake.y > height + 5) {
        flake.y = -5;
        flake.x = Math.random() * width;
      }

      if (flake.x > width + 5) flake.x = -5;
      if (flake.x < -5) flake.x = width + 5;

      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 240, ${flake.opacity})`;
      ctx.fill();
    }

    frame = requestAnimationFrame(draw);
  }

  resize();
  draw();

  window.addEventListener("resize", resize);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
  };
}
