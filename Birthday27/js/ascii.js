
const ASCII = (() => {

    const CHARACTERS = "01アイウエオカキクケコ✦.:*+";
    const TEXT_CHARACTERS = " .,:;!+*#%@";
    const canvasId = "ascii-background";

    let canvas;
    let ctx;
    let particles = [];
    let animationId;
    let width = 0;
    let height = 0;
    let lastFrame = 0;

    let decorationCanvas;
    let decorationCtx;
    let decorationAnimation;
    let textObserver;
    let resizeHandler;

    const textCanvases = new Map();

    const CONFIG = {
        particleCount: 95,
        speed: 0.3,
        opacity: 0.42,
        colors: [
            "#91c9ff",
            "#c8d5e5",
            "#e8d4a9",
            "#ffffff"
        ]
    };

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function randomColor() {
        return CONFIG.colors[
            Math.floor(Math.random() * CONFIG.colors.length)
        ];
    }

    /* =====================================
       BACKGROUND ASCII UNIVERSE
    ===================================== */

    function createParticle(initial = false) {
        return {
            x: random(0, width),
            y: initial ? random(0, height) : -20,

            char: CHARACTERS[
                Math.floor(Math.random() * CHARACTERS.length)
            ],

            size: random(9, 16),
            speed: random(0.12, CONFIG.speed),
            opacity: random(0.12, CONFIG.opacity),
            color: randomColor(),

            drift: random(-0.2, 0.2),
            phase: random(0, Math.PI * 2)
        };
    }

    function resizeBackground() {
        if (!canvas || !ctx) return;

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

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
        ctx.fillStyle = particle.color;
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

    function renderBackground(time) {
        if (!ctx) return;

        if (time - lastFrame < 33) {
            animationId = requestAnimationFrame(renderBackground);
            return;
        }

        lastFrame = time;

        ctx.clearRect(0, 0, width, height);

        for (const particle of particles) {
            updateParticle(particle);
            drawParticle(particle, time);
        }

        ctx.globalAlpha = 1;

        animationId = requestAnimationFrame(renderBackground);
    }

    /* =====================================
       ASCII FLOWERS AROUND JAIDAA
    ===================================== */

    const decorations = [
        { x: 0.13, y: 0.42, color: "#91c9ff", size: 17, phase: 0 },
        { x: 0.85, y: 0.35, color: "#e8d4a9", size: 15, phase: 1 },
        { x: 0.19, y: 0.83, color: "#e8d4a9", size: 13, phase: 2 },
        { x: 0.79, y: 0.88, color: "#91c9ff", size: 16, phase: 3 }
    ];

    function drawAsciiFlower(x, y, size, color, time, phase) {
        const pulse = 1 + Math.sin(time * 0.0015 + phase) * 0.12;

        decorationCtx.save();

        decorationCtx.translate(x, y);
        decorationCtx.scale(pulse, pulse);

        decorationCtx.textAlign = "center";
        decorationCtx.textBaseline = "middle";
        decorationCtx.font = `${size}px monospace`;
        decorationCtx.fillStyle = color;

        const flower = [
            [" ", ".", " ", ".", " "],
            [".", "✦", "+", "✦", "."],
            [" ", "+", "*", "+", " "],
            [" ", ".", "+", ".", " "]
        ];

        const spacing = size * 0.75;

        flower.forEach((row, rowIndex) => {
            row.forEach((character, colIndex) => {
                if (character === " ") return;

                decorationCtx.globalAlpha =
                    character === "*" ? 1 : 0.55;

                decorationCtx.fillText(
                    character,
                    (colIndex - 2) * spacing,
                    (rowIndex - 1.5) * spacing
                );
            });
        });

        decorationCtx.restore();
    }

    function resizeDecorations() {
        if (!decorationCanvas) return;

        const rect = decorationCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        decorationCanvas.width = rect.width * ratio;
        decorationCanvas.height = rect.height * ratio;

        decorationCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function renderDecorations(time) {
        if (!decorationCtx || !decorationCanvas) return;

        const rect = decorationCanvas.getBoundingClientRect();

        decorationCtx.clearRect(0, 0, rect.width, rect.height);

        for (const flower of decorations) {
            const x = rect.width * flower.x;
            const y = rect.height * flower.y;

            drawAsciiFlower(
                x,
                y,
                flower.size,
                flower.color,
                time,
                flower.phase
            );
        }

        decorationAnimation =
            requestAnimationFrame(renderDecorations);
    }

    /* =====================================
       ACTUAL ASCII TEXT RENDERING
    ===================================== */

    function renderText(element, value, options = {}) {
        if (!element) return;

        value = String(value ?? "");

        let overlay = textCanvases.get(element);

        if (!overlay) {
            overlay = document.createElement("canvas");
            overlay.className = "ascii-text-canvas";
            overlay.setAttribute("aria-hidden", "true");

            element.style.position = "relative";
            element.style.color = "transparent";
            element.style.textShadow = "none";

            element.appendChild(overlay);
            textCanvases.set(element, overlay);
        }

        const rect = element.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        overlay.width = Math.ceil(rect.width * ratio);
        overlay.height = Math.ceil(rect.height * ratio);

        overlay.style.position = "absolute";
        overlay.style.inset = "0";
        overlay.style.width = "100%";
        overlay.style.height = "100%";
        overlay.style.pointerEvents = "none";
        overlay.style.overflow = "visible";

        const output = overlay.getContext("2d");

        output.setTransform(ratio, 0, 0, ratio, 0, 0);
        output.clearRect(0, 0, rect.width, rect.height);

        const source = document.createElement("canvas");
        source.width = Math.ceil(rect.width * ratio);
        source.height = Math.ceil(rect.height * ratio);

        const sourceCtx = source.getContext("2d");

        const computed = getComputedStyle(element);

        const fontSize = parseFloat(computed.fontSize) || 30;
        const fontWeight = options.fontWeight || computed.fontWeight || "400";
        const fontFamily = options.fontFamily || "Georgia, serif";

        sourceCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
        sourceCtx.fillStyle = "#ffffff";
        sourceCtx.textAlign = "center";
        sourceCtx.textBaseline = "middle";

        sourceCtx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;

        const horizontalPadding = Math.min(8, rect.width * 0.03);

        sourceCtx.fillText(
            value,
            rect.width / 2,
            rect.height / 2,
            rect.width - horizontalPadding * 2
        );

        const pixels = sourceCtx.getImageData(
            0,
            0,
            source.width,
            source.height
        ).data;

        const step = options.step || (
            fontSize > 45 ? 5 : 4
        );

        const glyphs = options.characters || TEXT_CHARACTERS;

        output.textAlign = "center";
        output.textBaseline = "middle";
        output.font = `${Math.max(5, step + 1)}px monospace`;

        for (let y = 0; y < source.height; y += step) {
            for (let x = 0; x < source.width; x += step) {

                const index = (y * source.width + x) * 4;
                const brightness = pixels[index + 3] / 255;

                if (brightness < 0.2) continue;

                const glyphIndex = Math.floor(
                    brightness * (glyphs.length - 1)
                );

                const glyph = glyphs[glyphIndex];

                const variation = Math.sin(
                    x * 0.04 + y * 0.03
                );

                const isBright = brightness > 0.75;

                output.globalAlpha = isBright ? 0.95 : 0.65;

                output.fillStyle = options.color ||
                    (
                        variation > 0.65
                            ? "#e8d4a9"
                            : "#c8d5e5"
                    );

                output.fillText(
                    glyph,
                    x / ratio,
                    y / ratio
                );
            }
        }

        output.globalAlpha = 1;
    }

    function renderHomeText() {
        const name = document.getElementById("jaidaa-name");

        if (name) {
            renderText(name, name.textContent.trim(), {
                step: 4,
                fontFamily: "Georgia, serif"
            });
        }

        ["days", "hours", "minutes", "seconds"].forEach(id => {
            const element = document.getElementById(id);

            if (element) {
                renderText(element, element.textContent.trim(), {
                    step: 4,
                    fontFamily: "Georgia, serif"
                });
            }
        });
    }

    function observeCountdown() {
        if (textObserver) {
            textObserver.disconnect();
        }

        textObserver = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                const element = mutation.target;

                if (!element.id) continue;

                renderText(element, element.textContent.trim(), {
                    step: 4,
                    fontFamily: "Georgia, serif"
                });
            }
        });

        ["days", "hours", "minutes", "seconds"].forEach(id => {
            const element = document.getElementById(id);

            if (element) {
                textObserver.observe(element, {
                    childList: true,
                    characterData: true,
                    subtree: true
                });
            }
        });
    }

    /* =====================================
       GENERAL UTILITIES
    ===================================== */

    function createText(text, width = 40) {
        const result = [];

        for (let i = 0; i < text.length; i += width) {
            result.push(text.slice(i, i + width));
        }

        return result.join("\n");
    }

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

                life: 1,
                color: randomColor()
            });
        }

        return burst;
    }

    /* =====================================
       INITIALIZATION
    ===================================== */

    function initialize() {
        canvas = document.getElementById(canvasId);

        if (!canvas) {
            console.warn("ASCII background canvas not found.");
            return;
        }

        ctx = canvas.getContext("2d");

        resizeBackground();
        initializeParticles();

        decorationCanvas = document.getElementById(
            "name-decoration-canvas"
        );

        if (decorationCanvas) {
            decorationCtx = decorationCanvas.getContext("2d");

            resizeDecorations();

            decorationAnimation =
                requestAnimationFrame(renderDecorations);
        }

        resizeHandler = () => {
            resizeBackground();
            resizeDecorations();

            requestAnimationFrame(renderHomeText);
        };

        window.addEventListener("resize", resizeHandler);

        renderHomeText();
        observeCountdown();

        animationId = requestAnimationFrame(renderBackground);
    }

    function stop() {
        cancelAnimationFrame(animationId);
        cancelAnimationFrame(decorationAnimation);

        if (resizeHandler) {
            window.removeEventListener("resize", resizeHandler);
        }

        if (textObserver) {
            textObserver.disconnect();
        }
    }

    return {
        initialize,
        stop,
        createText,
        createBurst,
        renderText,
        renderHomeText
    };

})();

window.initializeAscii = ASCII.initialize;
window.stopAscii = ASCII.stop;
window.renderAsciiText = ASCII.renderText;
window.renderHomeAscii = ASCII.renderHomeText;
