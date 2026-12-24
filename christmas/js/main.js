
const sky = document.getElementById("sky");
const ctx = sky.getContext("2d");

const treeCanvas = document.getElementById("tree");
const treeCtx = treeCanvas.getContext("2d");

let width = 0;
let height = 0;
let snowflakes = [];
let treeParticles = [];
let currentScene = 0;
let giftOpened = false;

const sceneNames = [
  "A LITTLE CHRISTMAS MAGIC",
  "A WINTER WONDERLAND",
  "A TREE FULL OF WISHES",
  "A LITTLE PRESENT",
  "A CHRISTMAS WISH",
  "MERRY CHRISTMAS"
];

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  width = window.innerWidth;
  height = window.innerHeight;

  sky.width = Math.round(width * dpr);
  sky.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rect = treeCanvas.getBoundingClientRect();
  treeCanvas.width = Math.round(rect.width * dpr);
  treeCanvas.height = Math.round(rect.height * dpr);
  treeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  createSnow();
  createTree();
}

function createSnow() {
  const amount = Math.min(100, Math.floor(width / 5));

  snowflakes = Array.from({ length: amount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() * 2 + 0.5,
    speed: Math.random() * 0.7 + 0.25,
    drift: Math.random() * 0.5 - 0.25,
    opacity: Math.random() * 0.55 + 0.2
  }));
}

function createTree() {
  const rect = treeCanvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  treeParticles = [];

  for (let i = 0; i < 650; i++) {
    const y = Math.random() * (h * 0.82);
    const progress = y / (h * 0.82);
    const spread = progress * w * 0.43;

    treeParticles.push({
      x: w / 2 + (Math.random() * 2 - 1) * spread,
      y: y + 15,
      size: Math.random() * 2 + 0.6,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() > 0.72
    });
  }

  // Small trunk
  for (let i = 0; i < 35; i++) {
    treeParticles.push({
      x: w / 2 + (Math.random() - 0.5) * 18,
      y: h * 0.83 + Math.random() * 25,
      size: Math.random() * 2 + 1,
      phase: Math.random() * Math.PI * 2,
      gold: false
    });
  }
}

function drawSky(time) {
  ctx.clearRect(0, 0, width, height);

  // Distant stars
  for (let i = 0; i < 45; i++) {
    const x = (i * 137.5) % width;
    const y = (i * 83.7) % height;
    const alpha = 0.15 + Math.sin(time * 0.001 + i) * 0.12;

    ctx.beginPath();
    ctx.arc(x, y, 1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 235, 190, ${alpha})`;
    ctx.fill();
  }

  // Falling snow
  snowflakes.forEach(flake => {
    flake.y += flake.speed;
    flake.x += flake.drift + Math.sin(time * 0.0005 + flake.y) * 0.15;

    if (flake.y > height + 5) {
      flake.y = -5;
      flake.x = Math.random() * width;
    }

    if (flake.x > width + 5) flake.x = -5;
    if (flake.x < -5) flake.x = width + 5;

    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
    ctx.fill();
  });
}

function drawTree(time) {
  const rect = treeCanvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;

  treeCtx.clearRect(0, 0, w, h);

  treeParticles.forEach((particle, i) => {
    const shimmer = Math.sin(time * 0.002 + particle.phase) * 0.35;
    const alpha = Math.max(0.2, 0.7 + shimmer);

    treeCtx.beginPath();
    treeCtx.arc(
      particle.x + Math.sin(time * 0.0006 + i) * 1.2,
      particle.y,
      particle.size,
      0,
      Math.PI * 2
    );

    treeCtx.fillStyle = particle.gold
      ? `rgba(255, 215, 135, ${alpha})`
      : `rgba(205, 225, 210, ${alpha * 0.8})`;

    treeCtx.shadowBlur = particle.gold ? 12 : 5;
    treeCtx.shadowColor = particle.gold ? "#f5ca79" : "#b8d8cf";
    treeCtx.fill();
  });

  treeCtx.shadowBlur = 0;

  // Tree base glow
  const gradient = treeCtx.createRadialGradient(
    w / 2, h * 0.9, 2,
    w / 2, h * 0.9, 65
  );

  gradient.addColorStop(0, "rgba(218, 178, 103, 0.2)");
  gradient.addColorStop(1, "rgba(218, 178, 103, 0)");

  treeCtx.fillStyle = gradient;
  treeCtx.fillRect(w / 2 - 65, h * 0.7, 130, 100);
}

function animate(time) {
  drawSky(time);

  if (currentScene === 2) {
    drawTree(time);
  }

  requestAnimationFrame(animate);
}

function showScene(index) {
  const scenes = document.querySelectorAll(".scene");

  scenes.forEach(scene => scene.classList.remove("active"));

  currentScene = index;
  document.getElementById(`scene-${index}`).classList.add("active");

  document.getElementById("counter").textContent = sceneNames[index];

  if (index === 2) {
    createTree();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Opening
document.getElementById("start").addEventListener("click", () => {
  showScene(1);
});

// All normal next buttons
document.querySelectorAll(".next").forEach(button => {
  button.addEventListener("click", () => {
    if (currentScene === 3 && !giftOpened) return;

    if (currentScene < 5) {
      showScene(currentScene + 1);
    }
  });
});

// Present interaction
document.getElementById("present").addEventListener("click", () => {
  if (giftOpened) return;

  giftOpened = true;

  const present = document.getElementById("present");
  present.classList.add("opened");

  document.getElementById("present-reveal").classList.add("show");
  document.getElementById("after-present").classList.add("show");

  present.querySelector(".present-hint").textContent = "A LITTLE SURPRISE FOR YOU";
});

// Start everything
window.addEventListener("resize", resize);
resize();
requestAnimationFrame(animate);
