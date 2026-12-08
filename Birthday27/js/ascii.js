
const ASCII = (() => {
    const CHARACTERS = "01アイウエオカキクケコ✦.:*+";
    const canvasId = "ascii-background";

    let canvas;
    let ctx;
    let particles = [];
    let animationId;
    let width = 0;
    let height = 0;
    let lastFrame = 0;

    const CONFIG = {
        particleCount: 110,
        fontSize: 13,
        speed: 0.35,
        opacity: 0.55,
        color: "#c8b5dc"
    };

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function createParticle(initial = false) {
        return {
            x: random(0, width),
            y: initial ? random(0, height) : -20,
            char: CHARACTERS[
                Math.floor(Math.random() * CHARACTERS.length)
            ],
            size: random(9, 16),
            speed: random(0.15, CONFIG.speed),
            opacity: random(0.12, CONFIG.opacity),
            drift: random(-0.25, 0.25),
            phase: random(0, Math.PI * 2)
        };
    }

    function resize() {
        if (!canvas) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * ratio;
        canvas.height = height * ratio;

        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function initializeParticles() {
        particles = [];

        for (let i = 0; i < CONFIG.particleCount; i++) {
            particles.push(createParticle(true));
        }
    }

    function drawParticle(particle, time) {
        const movement = Math.sin(
            time * 0.0005 + particle.phase
        ) * 5;

        ctx.globalAlpha = particle.opacity;
        ctx.fillStyle = CONFIG.color;
        ctx.font = `${particle.size}px monospace`;

        ctx.fillText(
            particle.char,
            particle.x + movement,
            particle.y
        );
    }

    function updateParticle(particle) {
        particle.y += particle.speed;
        particle.x += particle.drift;

        if (particle.y > height + 25) {
            Object.assign(particle, createParticle());
        }

        if (particle.x < -25) particle.x = width + 25;
        if (particle.x > width + 25) particle.x = -25;
    }

    function render(time) {
        if (!ctx) return;

        // Limit background animation to approximately 30 FPS.
        if (time - lastFrame < 33) {
            animationId = requestAnimationFrame(render);
            return;
        }

        lastFrame = time;

        ctx.clearRect(0, 0, width, height);

        for (const particle of particles) {
            updateParticle(particle);
            drawParticle(particle, time);
        }

        ctx.globalAlpha = 1;

        animationId = requestAnimationFrame(render);
    }

    function initialize() {
        canvas = document.getElementById(canvasId);

        if (!canvas) {
            console.warn("ASCII background canvas not found.");
            return;
        }

        ctx = canvas.getContext("2d");

        resize();
        initializeParticles();

        window.addEventListener("resize", resize);

        animationId = requestAnimationFrame(render);
    }

    function stop() {
        cancelAnimationFrame(animationId);
        window.removeEventListener("resize", resize);
    }

    // Generates text using a monospace ASCII character grid.
    function createText(text, width = 40) {
        const result = [];

        for (let i = 0; i < text.length; i += width) {
            result.push(text.slice(i, i + width));
        }

        return result.join("\n");
    }

    // Creates a burst of characters from a central position.
    function createBurst(x, y, amount = 80) {
        const burst = [];

        for (let i = 0; i < amount; i++) {
            const angle = random(0, Math.PI * 2);
            const speed = random(1, 5);

            burst.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                char: CHARACTERS[
                    Math.floor(Math.random() * CHARACTERS.length)
                ],
                life: 1
            });
        }

        return burst;
    }

    return {
        initialize,
        stop,
        createText,
        createBurst
    };
})();

window.initializeAscii = ASCII.initialize;
window.stopAscii = ASCII.stop;
