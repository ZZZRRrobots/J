
const Butterflies = (() => {
    const butterflies = [];
    const particles = [];
    let canvas;
    let ctx;
    let animationId;
    let width = 0;
    let height = 0;
    let lastFrame = 0;

    const CHARS = "✦.*:+x";

    function random(min, max) {
        return Math.random() * (max - min) + min;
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

    function createButterfly(x, y, options = {}) {
        return {
            x,
            y,
            originX: x,
            originY: y,
            size: options.size || random(12, 23),
            speed: options.speed || random(0.7, 1.8),
            direction: options.direction || 1,
            phase: random(0, Math.PI * 2),
            frequency: random(0.035, 0.065),
            amplitude: random(12, 38),
            wingSpeed: random(0.012, 0.025),
            wingPhase: random(0, Math.PI * 2),
            opacity: options.opacity || random(0.5, 0.95),
            color: options.color || "#e8c9ff",
            trail: [],
            active: true
        };
    }

    function addButterfly(x, y, options = {}) {
        const butterfly = createButterfly(x, y, options);
        butterflies.push(butterfly);
        return butterfly;
    }

    function drawWing(butterfly, side, wingAngle) {
        const wingWidth = butterfly.size;
        const wingHeight = butterfly.size * 0.72;

        ctx.save();
        ctx.rotate(side * wingAngle);

        ctx.scale(side, 1);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
            wingWidth * 0.25, -wingHeight,
            wingWidth * 1.1, -wingHeight * 0.9,
            wingWidth, -wingHeight * 0.15
        );

        ctx.bezierCurveTo(
            wingWidth * 0.8, wingHeight * 0.5,
            wingWidth * 0.25, wingHeight * 0.55,
            0, 0
        );

        ctx.closePath();

        ctx.globalAlpha = butterfly.opacity * 0.65;
        ctx.fillStyle = butterfly.color;
        ctx.fill();

        ctx.globalAlpha = butterfly.opacity;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.7;
        ctx.stroke();

        // ASCII-like decorative markings.
        ctx.font = `${Math.max(7, butterfly.size * 0.35)}px monospace`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText("*", wingWidth * 0.38, -wingHeight * 0.25);

        ctx.restore();
    }

    function drawButterfly(butterfly, time) {
        const wingAngle = Math.sin(
            time * butterfly.wingSpeed + butterfly.wingPhase
        ) * 0.75;

        ctx.save();
        ctx.translate(butterfly.x, butterfly.y);

        drawWing(butterfly, -1, wingAngle);
        drawWing(butterfly, 1, -wingAngle);

        // Body.
        ctx.globalAlpha = butterfly.opacity;
        ctx.fillStyle = "#fff5ff";
        ctx.fillRect(-1, -butterfly.size * 0.55, 2, butterfly.size * 1.1);

        // Antennae.
        ctx.beginPath();
        ctx.moveTo(0, -butterfly.size * 0.4);
        ctx.lineTo(-butterfly.size * 0.2, -butterfly.size * 0.85);
        ctx.moveTo(0, -butterfly.size * 0.4);
        ctx.lineTo(butterfly.size * 0.2, -butterfly.size * 0.85);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.8;
        ctx.stroke();

        ctx.restore();
    }

    function updateButterfly(butterfly, time) {
        butterfly.x += butterfly.speed * butterfly.direction;

        butterfly.y =
            butterfly.originY +
            Math.sin(time * butterfly.frequency + butterfly.phase) *
            butterfly.amplitude;

        butterfly.trail.push({
            x: butterfly.x,
            y: butterfly.y
        });

        if (butterfly.trail.length > 12) {
            butterfly.trail.shift();
        }

        if (
            butterfly.direction > 0 &&
            butterfly.x > width + 80
        ) {
            butterfly.active = false;
        }

        if (
            butterfly.direction < 0 &&
            butterfly.x < -80
        ) {
            butterfly.active = false;
        }
    }

    function drawTrail(butterfly) {
        if (butterfly.trail.length < 2) return;

        ctx.beginPath();

        butterfly.trail.forEach((point, index) => {
            if (index === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
        });

        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = butterfly.color;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    function render(time) {
        if (!ctx) return;

        if (time - lastFrame < 33) {
            animationId = requestAnimationFrame(render);
            return;
        }

        lastFrame = time;

        ctx.clearRect(0, 0, width, height);

        for (const butterfly of butterflies) {
            if (!butterfly.active) continue;

            updateButterfly(butterfly, time);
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

        ctx = canvas.getContext("2d");

        resize();
        window.addEventListener("resize", resize);

        animationId = requestAnimationFrame(render);
    }

    function release(amount = 12) {
        for (let i = 0; i < amount; i++) {
            addButterfly(
                random(-50, width * 0.25),
                random(0, height),
                {
                    direction: 1,
                    speed: random(1, 2.5)
                }
            );
        }
    }

    function clear() {
        butterflies.length = 0;
        if (ctx) ctx.clearRect(0, 0, width, height);
    }

    function stop() {
        cancelAnimationFrame(animationId);
        window.removeEventListener("resize", resize);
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
          
