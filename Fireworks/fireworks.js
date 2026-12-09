
(() => {
"use strict";

const canvas = document.getElementById("fireworks");
const ctx = canvas.getContext("2d");

const TAU = Math.PI * 2;

let W, H, DPR;
let lastTime = 0;
let time = 0;

const rockets = [];
const particles = [];
const flashes = [];
const stars = [];

const random = (a, b) => a + Math.random() * (b - a);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const COLORS = [
    { main: "#ffd36b", glow: "#fff1b5" },
    { main: "#ffffff", glow: "#d8eeff" },
    { main: "#ff9b43", glow: "#ffe0a1" },
    { main: "#a77aff", glow: "#e0c5ff" },
    { main: "#53caff", glow: "#b9efff" },
    { main: "#ff65ad", glow: "#ffc6e1" },
    { main: "#8affc1", glow: "#d0ffe5" }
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
// STARS
// --------------------------------------------------

function createStars() {
    stars.length = 0;

    for (let i = 0; i < Math.min(160, W * H / 6500); i++) {
        stars.push({
            x: random(0, W),
            y: random(0, H),
            size: random(0.4, 1.3),
            alpha: random(0.15, 0.6),
            phase: random(0, TAU)
        });
    }
}

function drawStars() {
    for (const s of stars) {
        ctx.globalAlpha =
            s.alpha * (0.65 + 0.35 * Math.sin(time + s.phase));

        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, TAU);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

// --------------------------------------------------
// ROCKET LAUNCH
// --------------------------------------------------

function launchRocket(x, targetY, palette) {

    const startX = x;
    const startY = H + 10;

    const dx = random(-35, 35);
    const distance = startY - targetY;

    const duration = random(0.8, 1.5);

    rockets.push({
        x: startX,
        y: startY,

        startX,
        startY,

        targetX: startX + dx,
        targetY,

        progress: 0,
        duration,

        palette,

        trail: []
    });
}

function launchRandom() {
    const palette = COLORS[
        Math.floor(random(0, COLORS.length))
    ];

    launchRocket(
        random(W * 0.12, W * 0.88),
        random(H * 0.12, H * 0.48),
        palette
    );
}

// --------------------------------------------------
// ROCKET UPDATE
// --------------------------------------------------

function updateRockets(dt) {

    for (let i = rockets.length - 1; i >= 0; i--) {

        const r = rockets[i];

        r.progress += dt / r.duration;

        const p = clamp(r.progress, 0, 1);

        const eased = 1 - Math.pow(1 - p, 1.7);

        r.x = r.startX + (r.targetX - r.startX) * eased;
        r.y = r.startY + (r.targetY - r.startY) * eased;

        r.trail.push({
            x: r.x,
            y: r.y,
            alpha: 1
        });

        if (r.trail.length > 16) {
            r.trail.shift();
        }

        // Rocket sparkle
        if (Math.random() < 0.8) {
            addParticle(
                r.x,
                r.y,
                r.palette.glow,
                random(-15, 15),
                random(15, 55),
                0.35,
                random(1, 2.5)
            );
        }

        if (p >= 1) {
            explode(r.x, r.y, r.palette);
            rockets.splice(i, 1);
        }
    }
}

// --------------------------------------------------
// DRAW ROCKETS
// --------------------------------------------------

function drawRockets() {

    for (const r of rockets) {

        // Glowing trail
        for (let i = 0; i < r.trail.length; i++) {

            const t = r.trail[i];
            const alpha = i / r.trail.length;

            ctx.globalAlpha = alpha * 0.7;

            ctx.fillStyle = r.palette.main;
            ctx.shadowColor = r.palette.glow;
            ctx.shadowBlur = 15;

            ctx.beginPath();
            ctx.arc(
                t.x,
                t.y,
                1 + alpha * 1.5,
                0,
                TAU
            );

            ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.shadowBlur = 20;
        ctx.shadowColor = r.palette.glow;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, TAU);
        ctx.fill();

        ctx.shadowBlur = 0;
    }
}

// --------------------------------------------------
// PARTICLES
// --------------------------------------------------

function addParticle(
    x,
    y,
    color,
    vx,
    vy,
    life = 1.5,
    size = 2
) {

    particles.push({
        x,
        y,
        vx,
        vy,

        color,

        life,
        maxLife: life,

        size,

        gravity: random(30, 95),
        drag: random(0.975, 0.992),

        twinkle: random(0, TAU)
    });
}

// --------------------------------------------------
// EXPLOSION
// --------------------------------------------------

function explode(x, y, palette) {

    const color = palette.main;
    const glow = palette.glow;

    const type = Math.floor(random(0, 4));

    const count = Math.floor(random(130, 210));

    // Initial explosion flash
    flashes.push({
        x,
        y,
        radius: 0,
        alpha: 1,
        color: glow
    });

    // Main explosion
    for (let i = 0; i < count; i++) {

        const angle = random(0, TAU);

        let speed = random(75, 240);

        // Different explosion styles
        if (type === 1) {
            speed = random(130, 200);
        }

        if (type === 2) {
            speed = random(45, 280);
        }

        if (type === 3) {
            speed = random(100, 190);
        }

        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        const particleColor =
            Math.random() < 0.25 ? glow : color;

        addParticle(
            x,
            y,
            particleColor,
            vx,
            vy,
            random(1.3, 2.7),
            random(1.1, 2.8)
        );
    }

    // Fine glitter surrounding the explosion
    for (let i = 0; i < 65; i++) {

        const angle = random(0, TAU);
        const speed = random(30, 150);

        addParticle(
            x,
            y,
            "#fff4d6",
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            random(0.8, 1.8),
            random(0.6, 1.5)
        );
    }

    // Secondary smaller explosion
    if (Math.random() < 0.55) {

        const delay = random(0.25, 0.55);

        setTimeout(() => {
            if (!running) return;

            explodeSmall(
                x + random(-55, 55),
                y + random(-55, 55),
                palette
            );

        }, delay * 1000);
    }
}

// --------------------------------------------------
// SECONDARY EXPLOSIONS
// --------------------------------------------------

function explodeSmall(x, y, palette) {

    const count = 38;

    for (let i = 0; i < count; i++) {

        const angle = (i / count) * TAU;
        const speed = random(45, 115);

        addParticle(
            x,
            y,
            Math.random() < 0.5
                ? palette.glow
                : palette.main,

            Math.cos(angle) * speed,
            Math.sin(angle) * speed,

            random(0.7, 1.4),
            random(1, 2)
        );
    }
}

// --------------------------------------------------
// PARTICLE PHYSICS
// --------------------------------------------------

function updateParticles(dt) {

    for (let i = particles.length - 1; i >= 0; i--) {

        const p = particles[i];

        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy *= Math.pow(p.drag, dt * 60);

        p.vy += p.gravity * dt;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.life -= dt;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// --------------------------------------------------
// DRAW PARTICLES
// --------------------------------------------------

function drawParticles() {

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const p of particles) {

        const fade = clamp(p.life / p.maxLife, 0, 1);

        const twinkle =
            0.65 + 0.35 * Math.sin(time * 12 + p.twinkle);

        ctx.globalAlpha = fade * twinkle;

        ctx.fillStyle = p.color;

        ctx.shadowColor = p.color;
        ctx.shadowBlur = 13;

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size * (0.5 + fade * 0.5),
            0,
            TAU
        );

        ctx.fill();

        // Tiny glowing streaks
        if (p.size > 1.7) {

            ctx.globalAlpha = fade * 0.35;

            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(
                p.x - p.vx * 0.025,
                p.y - p.vy * 0.025
            );

            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    ctx.restore();
}

// --------------------------------------------------
// EXPLOSION FLASHES
// --------------------------------------------------

function updateFlashes(dt) {

    for (let i = flashes.length - 1; i >= 0; i--) {

        const f = flashes[i];

        f.radius += 260 * dt;
        f.alpha -= 2.8 * dt;

        if (f.alpha <= 0) {
            flashes.splice(i, 1);
        }
    }
}

function drawFlashes() {

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const f of flashes) {

        ctx.globalAlpha = f.alpha * 0.6;

        const gradient = ctx.createRadialGradient(
            f.x, f.y, 0,
            f.x, f.y, f.radius
        );

        gradient.addColorStop(0, "#ffffff");
        gradient.addColorStop(0.15, f.color);
        gradient.addColorStop(1, "transparent");

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, TAU);
        ctx.fill();
    }

    ctx.restore();
}

// --------------------------------------------------
// LAUNCH SEQUENCE
// --------------------------------------------------

let running = true;

function launchShow() {

    // Several rockets with slightly staggered launch times
    const amount = Math.floor(random(3, 6));

    for (let i = 0; i < amount; i++) {

        setTimeout(() => {
            if (!running) return;
            launchRandom();
        }, i * random(120, 260));
    }
}

// --------------------------------------------------
// MAIN LOOP
// --------------------------------------------------

function animate(now) {

    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);

    lastTime = now;
    time += dt;

    // Motion trails on the dark background
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(2, 2, 7, 0.23)";
    ctx.fillRect(0, 0, W, H);

    drawStars();

    updateRockets(dt);
    updateParticles(dt);
    updateFlashes(dt);

    drawRockets();
    drawParticles();
    drawFlashes();

    requestAnimationFrame(animate);
}

// --------------------------------------------------
// BUTTON
// --------------------------------------------------

document.getElementById("launch").addEventListener("click", () => {
    launchShow();
});

// --------------------------------------------------
// START
// --------------------------------------------------

resize();

ctx.fillStyle = "#020207";
ctx.fillRect(0, 0, W, H);

requestAnimationFrame(animate);

})();
