
(() => {
"use strict";

const canvas = document.getElementById("universe");
const ctx = canvas.getContext("2d");

const TAU = Math.PI * 2;

let W = 0;
let H = 0;
let DPR = 1;
let time = 0;
let lastTime = 0;
let active = false;

const butterflies = [];
const particles = [];
const stars = [];

const random = (a, b) => a + Math.random() * (b - a);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const lerp = (a, b, t) => a + (b - a) * t;

const smooth = t => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
};

const PALETTES = [
    {
        main: "#bd80ff",
        light: "#f4d9ff",
        dark: "#5924b5",
        accent: "#ffffff",
        glow: "#b36aff"
    },
    {
        main: "#48d9ff",
        light: "#d9faff",
        dark: "#1768b9",
        accent: "#ffffff",
        glow: "#46caff"
    },
    {
        main: "#ff80bd",
        light: "#ffe1f0",
        dark: "#b52b75",
        accent: "#fff4fa",
        glow: "#ff65c1"
    },
    {
        main: "#e6b95c",
        light: "#fff3bf",
        dark: "#97601b",
        accent: "#fffdf0",
        glow: "#ffd477"
    },
    {
        main: "#9d9aff",
        light: "#e5e5ff",
        dark: "#4840a8",
        accent: "#ffffff",
        glow: "#8584ff"
    },
    {
        main: "#75e5bd",
        light: "#e0fff0",
        dark: "#25866b",
        accent: "#ffffff",
        glow: "#6dffca"
    }
];

// --------------------------------------------------
// RESIZE
// --------------------------------------------------

function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);

    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W * DPR;
    canvas.height = H * DPR;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    createStars();
}

window.addEventListener("resize", resize);

// --------------------------------------------------
// BACKGROUND STARS
// --------------------------------------------------

function createStars() {
    stars.length = 0;

    for (let i = 0; i < Math.min(180, W * H / 6500); i++) {
        stars.push({
            x: random(0, W),
            y: random(0, H),
            size: random(0.4, 1.5),
            alpha: random(0.15, 0.7),
            phase: random(0, TAU)
        });
    }
}

function drawStars() {
    for (const s of stars) {
        const flicker = 0.6 + 0.4 * Math.sin(time * 1.2 + s.phase);

        ctx.globalAlpha = s.alpha * flicker;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, TAU);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

// --------------------------------------------------
// PARTICLE SYSTEM
// --------------------------------------------------

function addParticle(x, y, color, amount = 1) {
    for (let i = 0; i < amount; i++) {
        particles.push({
            x: x + random(-4, 4),
            y: y + random(-4, 4),
            vx: random(-25, 25),
            vy: random(-25, 25),
            life: random(0.35, 1),
            maxLife: 1,
            size: random(0.7, 2.2),
            color
        });
    }
}

function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.vx *= 0.98;
        p.vy *= 0.98;

        p.life -= dt;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const p of particles) {
        ctx.globalAlpha = clamp(p.life, 0, 1);

        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
    }

    ctx.restore();
}

// --------------------------------------------------
// BUTTERFLY CREATION
// --------------------------------------------------

function createButterflies() {
    butterflies.length = 0;
    particles.length = 0;

    for (let i = 0; i < 6; i++) {
        const palette = PALETTES[i];

        butterflies.push({
            x: W * 0.5 + random(-35, 35),
            y: H * 0.5 + random(-35, 35),

            vx: random(-30, 30),
            vy: random(-30, 30),

            size: random(0.75, 1.2),

            angle: random(-0.4, 0.4),
            rotation: 0,

            phase: random(0, TAU),
            flapSpeed: random(7, 11),

            speed: random(0.65, 1.15),

            palette,

            wander: random(25, 70),

            targetX: random(W * 0.1, W * 0.9),
            targetY: random(H * 0.1, H * 0.9),

            trailTimer: 0,

            opacity: 0,
            appearing: true
        });
    }

    active = true;
}

// --------------------------------------------------
// WING GEOMETRY
// --------------------------------------------------

function wingPath() {

    ctx.beginPath();

    // Upper wing
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        12, -23,
        30, -65,
        66, -59
    );

    ctx.bezierCurveTo(
        89, -55,
        85, -21,
        62, -5
    );

    ctx.bezierCurveTo(
        43, 8,
        22, 7,
        0, 0
    );

    ctx.closePath();
}

function lowerWingPath() {

    ctx.beginPath();

    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        27, 0,
        53, 12,
        48, 38
    );

    ctx.bezierCurveTo(
        44, 57,
        20, 53,
        8, 37
    );

    ctx.bezierCurveTo(
        0, 25,
        0, 10,
        0, 0
    );

    ctx.closePath();
}

// --------------------------------------------------
// WING DECORATION
// --------------------------------------------------

function drawWingVeins(palette) {
    ctx.save();

    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.48;

    // Upper wing veins
    for (let i = 0; i < 6; i++) {
        const endX = 12 + i * 8;
        const endY = -12 - Math.sin(i / 5 * Math.PI) * 37;

        ctx.beginPath();
        ctx.moveTo(2, 0);

        ctx.quadraticCurveTo(
            endX * 0.5,
            endY * 0.5,
            endX,
            endY
        );

        ctx.stroke();
    }

    // Lower wing veins
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(2, 3);

        ctx.quadraticCurveTo(
            15 + i * 6,
            15 + i * 5,
            12 + i * 9,
            38 + Math.sin(i) * 5
        );

        ctx.stroke();
    }

    ctx.restore();
}

function drawWingPatterns(palette) {
    // Upper decorative eyespots
    ctx.save();

    for (let i = 0; i < 3; i++) {
        const x = 29 + i * 10;
        const y = -34 + i * 8;

        ctx.globalAlpha = 0.8;

        ctx.fillStyle = palette.light;
        ctx.beginPath();
        ctx.ellipse(x, y, 3.2, 5, -0.35, 0, TAU);
        ctx.fill();

        ctx.fillStyle = palette.dark;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, TAU);
        ctx.fill();
    }

    // Lower wing spots
    for (let i = 0; i < 3; i++) {
        ctx.fillStyle = palette.light;
        ctx.globalAlpha = 0.85;

        ctx.beginPath();
        ctx.arc(
            15 + i * 10,
            23 + Math.sin(i) * 5,
            2,
            0,
            TAU
        );

        ctx.fill();
    }

    ctx.restore();
}

// --------------------------------------------------
// DRAW ONE WING
// --------------------------------------------------

function drawWing(side, palette, flap) {

    ctx.save();

    // Mirror the right wing to create the left wing
    ctx.scale(side, 1);

    // Wing animation
    ctx.scale(flap, 1);

    // Upper wing
    wingPath();

    const upper = ctx.createLinearGradient(0, -60, 70, 8);

    upper.addColorStop(0, palette.light);
    upper.addColorStop(0.28, palette.main);
    upper.addColorStop(0.7, palette.dark);
    upper.addColorStop(1, palette.main);

    ctx.fillStyle = upper;

    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 22;

    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawWingVeins(palette);
    drawWingPatterns(palette);

    // Lower wing
    lowerWingPath();

    const lower = ctx.createLinearGradient(0, 0, 45, 45);

    lower.addColorStop(0, palette.main);
    lower.addColorStop(0.5, palette.dark);
    lower.addColorStop(1, palette.light);

    ctx.fillStyle = lower;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 15;
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 1;
    ctx.stroke();

    drawWingVeins(palette);
    drawWingPatterns(palette);

    // Wing edge highlights
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.7;

    ctx.beginPath();
    ctx.moveTo(7, -5);
    ctx.quadraticCurveTo(38, -63, 66, -59);
    ctx.stroke();

    ctx.restore();
}

// --------------------------------------------------
// DRAW BUTTERFLY BODY
// --------------------------------------------------

function drawBody(palette) {

    ctx.save();

    // Thorax
    const body = ctx.createLinearGradient(-3, 0, 3, 0);

    body.addColorStop(0, palette.dark);
    body.addColorStop(0.5, palette.light);
    body.addColorStop(1, palette.dark);

    ctx.fillStyle = body;

    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.ellipse(0, 5, 3.2, 15, 0, 0, TAU);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Head
    ctx.beginPath();
    ctx.arc(0, -10, 4, 0, TAU);
    ctx.fillStyle = palette.light;
    ctx.fill();

    // Abdomen
    ctx.beginPath();
    ctx.moveTo(-2, 13);
    ctx.quadraticCurveTo(0, 30, 2, 13);
    ctx.fillStyle = palette.main;
    ctx.fill();

    // Antennae
    ctx.strokeStyle = palette.light;
    ctx.lineWidth = 1.2;

    ctx.beginPath();
    ctx.moveTo(-1.5, -12);
    ctx.quadraticCurveTo(-9, -24, -13, -25);

    ctx.moveTo(1.5, -12);
    ctx.quadraticCurveTo(9, -24, 13, -25);

    ctx.stroke();

    // Antenna tips
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(-13, -25, 1.4, 0, TAU);
    ctx.arc(13, -25, 1.4, 0, TAU);
    ctx.fill();

    ctx.restore();
}

// --------------------------------------------------
// DRAW BUTTERFLY
// --------------------------------------------------

function drawButterfly(b) {

    const flap = 0.12 + 0.88 *
        Math.abs(Math.sin(time * b.flapSpeed + b.phase));

    ctx.save();

    ctx.translate(b.x, b.y);

    ctx.rotate(b.rotation);

    ctx.scale(b.size, b.size);

    ctx.globalAlpha = b.opacity;

    // Soft aura
    const aura = ctx.createRadialGradient(
        0, 0, 2,
        0, 0, 75
    );

    aura.addColorStop(0, b.palette.glow + "30");
    aura.addColorStop(1, "transparent");

    ctx.fillStyle = aura;

    ctx.beginPath();
    ctx.arc(0, 0, 75, 0, TAU);
    ctx.fill();

    // Rear wings
    drawWing(-1, b.palette, flap);
    drawWing(1, b.palette, flap);

    // Body is drawn over the wings
    drawBody(b.palette);

    ctx.restore();
}

// --------------------------------------------------
// BUTTERFLY MOVEMENT
// --------------------------------------------------

function updateButterfly(b, dt) {

    if (b.appearing) {
        b.opacity += dt * 1.5;

        if (b.opacity >= 1) {
            b.opacity = 1;
            b.appearing = false;
        }
    }

    // Change destination occasionally
    b.targetTimer = (b.targetTimer || random(1, 3)) - dt;

    if (b.targetTimer <= 0) {
        b.targetX = random(45, W - 45);
        b.targetY = random(65, H - 65);
        b.targetTimer = random(2, 5);
    }

    const dx = b.targetX - b.x;
    const dy = b.targetY - b.y;

    const distance = Math.hypot(dx, dy) || 1;

    // Natural wandering
    const waveX = Math.sin(time * 1.8 + b.phase) * b.wander;
    const waveY = Math.cos(time * 1.5 + b.phase) * b.wander;

    const desiredX = (dx / distance) * 55 * b.speed + waveX;
    const desiredY = (dy / distance) * 55 * b.speed + waveY;

    b.vx += (desiredX - b.vx) * dt * 0.8;
    b.vy += (desiredY - b.vy) * dt * 0.8;

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Keep butterflies inside the screen
    const margin = 65;

    if (b.x < margin) b.targetX = W * 0.25;
    if (b.x > W - margin) b.targetX = W * 0.75;

    if (b.y < margin) b.targetY = H * 0.3;
    if (b.y > H - margin) b.targetY = H * 0.7;

    // Body rotation follows direction
    const desiredAngle = Math.atan2(b.vy, b.vx);

    let diff = desiredAngle - b.angle;

    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;

    b.angle += diff * dt * 1.4;

    b.rotation = Math.sin(time * 1.8 + b.phase) * 0.15
        + b.angle * 0.25;

    // Tiny magical trail
    b.trailTimer -= dt;

    if (b.trailTimer <= 0 && b.opacity > 0.9) {
        addParticle(
            b.x,
            b.y,
            b.palette.glow,
            1
        );

        b.trailTimer = random(0.07, 0.18);
    }
}

// --------------------------------------------------
// MAIN ANIMATION
// --------------------------------------------------

function animate(now) {

    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
    lastTime = now;

    time += dt;

    ctx.clearRect(0, 0, W, H);

    drawStars();

    if (active) {
        for (const b of butterflies) {
            updateButterfly(b, dt);
            drawButterfly(b);
        }
    }

    updateParticles(dt);
    drawParticles();

    requestAnimationFrame(animate);
}

// --------------------------------------------------
// BUTTONS
// --------------------------------------------------

document.getElementById("start").addEventListener("click", () => {
    createButterflies();
});

document.getElementById("reset").addEventListener("click", () => {
    active = false;
    butterflies.length = 0;
    particles.length = 0;
});

// --------------------------------------------------
// INITIALIZE
// --------------------------------------------------

resize();
requestAnimationFrame(animate);

})();
