
const Butterflies = (() => {
    const butterflies = [];
    let canvas;
    let ctx;
    let animationId = null;
    let resizeHandler = null;

    let width = 0;
    let height = 0;
    let lastFrame = 0;

    const GLYPHS = ["*", "+", ".", ":", "x", "✦", "·"];
    const COLORS = ["#dceaff", "#91c9ff", "#e8d4a9", "#ffffff"];

    const random = (min, max) =>
        Math.random() * (max - min) + min;

    function resize() {
        if (!canvas || !ctx) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function createButterfly(x, y, options = {}) {
        return {
            x,
            y,
            originY: y,

            size: options.size ?? random(15, 27),
            speed: options.speed ?? random(0.65, 1.5),
            direction: options.direction ?? 1,

            color: options.color ??
                COLORS[Math.floor(Math.random() * COLORS.length)],

            phase: random(0, Math.PI * 2),
            frequency: random(0.0015, 0.003),
            amplitude: random(12, 35),

            wingSpeed: random(0.008, 0.014),
            wingPhase: random(0, Math.PI * 2),

            trail: [],
            opacity: options.opacity ?? random(0.65, 1),
            active: true
        };
    }

    function addButterfly(x, y, options = {}) {
        const butterfly = createButterfly(x, y, options);
        butterflies.push(butterfly);
        return butterfly;
    }

    // Draw one ASCII wing using a curved character grid.
    function drawWing(butterfly, side, flap, time) {
        const size = butterfly.size;
        const columns = 9;
        const rows = 7;

        ctx.save();

        ctx.scale(side, 1);
        ctx.rotate(flap);

        ctx.font = `${Math.max(7, size * 0.34)}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < columns; col++) {
                const nx = col / (columns - 1);
                const ny = (row - 3) / 3;

                const inside =
                    nx * nx * 0.85 + ny * ny * 0.8 < 1.05;

                if (!inside) continue;

                const x = nx * size * 0.9 + size * 0.08;
                const y = ny * size * 0.68;

                const edge =
                    nx > 0.72 || Math.abs(ny) > 0.65;

                const glyph = edge
                    ? (Math.random() > 0.5 ? "." : "+")
                    : GLYPHS[
                        Math.floor(
                            (nx * 3 + Math.abs(ny) * 2 +
                            time * 0.0005) % GLYPHS.length
                        )
                    ];

                ctx.globalAlpha =
                    butterfly.opacity *
                    (edge ? 0.55 : 0.95);

                ctx.fillStyle = edge
                    ? "#ffffff"
                    : butterfly.color;

                ctx.fillText(
                    glyph,
                    x,
                    y
                );
            }
        }

        ctx.restore();
    }

    function drawBody(butterfly) {
        const size = butterfly.size;

        ctx.save();
        ctx.globalAlpha = butterfly.opacity;

        ctx.font = `${Math.max(9, size * 0.42)}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";

        ctx.fillText("┃", 0, 0);

        ctx.font = `${Math.max(7, size * 0.3)}px monospace`;
        ctx.fillText(".", -size * 0.12, -size * 0.45);
        ctx.fillText(".", size * 0.12, -size * 0.45);

        ctx.restore();
    }

    function drawButterfly(butterfly, time) {
        const flap =
            Math.sin(time * butterfly.wingSpeed + butterfly.wingPhase) *
            0.48;

        ctx.save();
        ctx.translate(butterfly.x, butterfly.y);

        drawWing(butterfly, -1, flap, time);
        drawWing(butterfly, 1, -flap, time);
        drawBody(butterfly);

        ctx.restore();
    }

    function update(butterfly, time) {
        butterfly.x += butterfly.speed * butterfly.direction;

        butterfly.y =
            butterfly.originY +
            Math.sin(
                time * butterfly.frequency + butterfly.phase
            ) * butterfly.amplitude;

        butterfly.trail.push({
            x: butterfly.x,
            y: butterfly.y
        });

        if (butterfly.trail.length > 16) {
            butterfly.trail.shift();
        }

        if (
            butterfly.direction > 0 &&
            butterfly.x > width + 100
        ) {
            butterfly.active = false;
        }

        if (
            butterfly.direction < 0 &&
            butterfly.x < -100
        ) {
            butterfly.active = false;
        }
    }

    function drawTrail(butterfly) {
        if (butterfly.trail.length < 2) return;

        ctx.save();
        ctx.font = "9px monospace";
        ctx.textAlign = "center";

        butterfly.trail.forEach((point, index) => {
            const progress = index / butterfly.trail.length;

            ctx.globalAlpha = progress * 0.35;
            ctx.fillStyle = butterfly.color;

            ctx.fillText(
                index % 2 ? "." : "✦",
                point.x,
                point.y
            );
        });

        ctx.restore();
    }

    function render(time) {
        if (!ctx) return;

        if (time - lastFrame < 30) {
            animationId = requestAnimationFrame(render);
            return;
        }

        lastFrame = time;

        ctx.clearRect(0, 0, width, height);

        for (const butterfly of butterflies) {
            if (!butterfly.active) continue;

            update(butterfly, time);
            drawTrail(butterfly);
            drawButterfly(butterfly, time);
        }

        for (let i = butterflies.length - 1; i >= 0; i--) {
            if (!butterflies[i].active) {
                butterflies.splice(i, 1);
            }
        }

        animationId = requestAnimationFrame(render);
    }

    function initialize() {
        canvas = document.getElementById("butterfly-canvas");

        if (!canvas) {
            console.warn("Butterfly canvas not found.");
            return;
        }

        if (animationId !== null) {
            cancelAnimationFrame(animationId);
        }

        ctx = canvas.getContext("2d");

        resize();

        if (resizeHandler) {
            window.removeEventListener("resize", resizeHandler);
        }

        resizeHandler = resize;
        window.addEventListener("resize", resizeHandler);

        animationId = requestAnimationFrame(render);
    }

    function release(amount = 12) {
        for (let i = 0; i < amount; i++) {
            addButterfly(
                random(-60, width * 0.2),
                random(0, height),
                {
                    direction: 1,
                    speed: random(0.8, 2),
                    size: random(14, 27)
                }
            );
        }
    }

    function clear() {
        butterflies.length = 0;

        if (ctx) {
            ctx.clearRect(0, 0, width, height);
        }
    }

    function stop() {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }

        if (resizeHandler) {
            window.removeEventListener("resize", resizeHandler);
            resizeHandler = null;
        }

        clear();
    }

    return {
        initialize,
        addButterfly,
        release,
        clear,
        stop
    };
})();

window.initializeButterflies = Butterflies.initialize;
window.releaseButterflies = Butterflies.release;
window.stopButterflies = Butterflies.stop;
