
const ASCII = (() => {
    const BACKGROUND_CHARS = "01アイウエオカキクケコ✦.:*+";
    const GLYPHS = "01.:*+x#%@";

    let backgroundCanvas;
    let backgroundContext;
    let backgroundParticles = [];
    let backgroundAnimation = null;

    let decorationCanvas;
    let decorationContext;

    let webglCanvas = null;
    let observer = null;
    let resizeObserver = null;
    let initialized = false;
    let refreshFrame = null;

    const targets = [
        "#jaidaa-name",
        "#days",
        "#hours",
        "#minutes",
        "#seconds"
    ];

    const particleNames = new Map();

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function createBackgroundParticles() {
        backgroundParticles = [];

        const count = Math.min(
            150,
            Math.floor(
                (window.innerWidth * window.innerHeight) / 6500
            )
        );

        for (let i = 0; i < count; i++) {
            backgroundParticles.push({
                x: random(0, window.innerWidth),
                y: random(0, window.innerHeight),
                char: BACKGROUND_CHARS[
                    Math.floor(random(0, BACKGROUND_CHARS.length))
                ],
                size: random(9, 15),
                speed: random(0.08, 0.32),
                drift: random(-0.12, 0.12),
                opacity: random(0.12, 0.55),
                color: Math.random() > 0.75
                    ? "#e8d4a9"
                    : Math.random() > 0.45
                        ? "#91c9ff"
                        : "#c8d5e5"
            });
        }
    }

    function resizeBackground() {
        if (!backgroundCanvas || !backgroundContext) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        backgroundCanvas.width = window.innerWidth * ratio;
        backgroundCanvas.height = window.innerHeight * ratio;

        backgroundCanvas.style.width = window.innerWidth + "px";
        backgroundCanvas.style.height = window.innerHeight + "px";

        backgroundContext.setTransform(ratio, 0, 0, ratio, 0, 0);

        createBackgroundParticles();
    }

    function drawBackground() {
        if (!backgroundContext) return;

        const ctx = backgroundContext;

        ctx.clearRect(
            0,
            0,
            window.innerWidth,
            window.innerHeight
        );

        for (const particle of backgroundParticles) {
            particle.y -= particle.speed;
            particle.x += particle.drift;

            if (particle.y < -25) {
                particle.y = window.innerHeight + 25;
                particle.x = random(0, window.innerWidth);
            }

            if (particle.x < -20) {
                particle.x = window.innerWidth + 20;
            }

            if (particle.x > window.innerWidth + 20) {
                particle.x = -20;
            }

            ctx.globalAlpha = particle.opacity;
            ctx.fillStyle = particle.color;
            ctx.font = `${particle.size}px monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillText(
                particle.char,
                particle.x,
                particle.y
            );
        }

        ctx.globalAlpha = 1;

        backgroundAnimation = requestAnimationFrame(drawBackground);
    }

    function drawDecoration() {
        if (!decorationCanvas || !decorationContext) return;

        const rect = decorationCanvas.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        decorationCanvas.width = rect.width * ratio;
        decorationCanvas.height = rect.height * ratio;

        decorationContext.setTransform(ratio, 0, 0, ratio, 0, 0);

        const ctx = decorationContext;

        ctx.clearRect(0, 0, rect.width, rect.height);

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const flowerPatterns = [
            { radius: 26, petals: 8, glyph: "*" },
            { radius: 48, petals: 12, glyph: "+" },
            { radius: 72, petals: 16, glyph: "." }
        ];

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "11px monospace";

        for (const pattern of flowerPatterns) {
            for (let i = 0; i < pattern.petals; i++) {
                const angle =
                    (Math.PI * 2 * i) / pattern.petals;

                const x =
                    centerX + Math.cos(angle) * pattern.radius;

                const y =
                    centerY + Math.sin(angle) * pattern.radius * 0.45;

                ctx.fillStyle = i % 3 === 0
                    ? "rgba(232, 212, 169, 0.35)"
                    : "rgba(145, 201, 255, 0.35)";

                ctx.fillText(pattern.glyph, x, y);
            }
        }

        ctx.fillStyle = "rgba(200, 213, 229, 0.35)";
        ctx.fillText("✦", centerX, centerY);
    }

    function createWebGLCanvas() {
        const home = document.querySelector("#home-section");

        if (!home) return null;

        webglCanvas = document.createElement("canvas");
        webglCanvas.id = "ascii-3d-canvas";

        Object.assign(webglCanvas.style, {
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: "5"
        });

        home.appendChild(webglCanvas);

        return webglCanvas;
    }

    function getColor(element) {
        const style = window.getComputedStyle(element);
        const color = style.color;

        const match = color.match(
            /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/
        );

        if (!match) {
            return [0.72, 0.82, 0.95];
        }

        return [
            Number(match[1]) / 255,
            Number(match[2]) / 255,
            Number(match[3]) / 255
        ];
    }

    function createTextParticles(element) {
        if (!webglCanvas || !element) return [];

        const text = element.textContent.trim();

        if (!text) return [];

        const elementRect = element.getBoundingClientRect();
        const canvasRect = webglCanvas.getBoundingClientRect();

        if (!elementRect.width || !elementRect.height) return [];

        const sourceCanvas = document.createElement("canvas");
        const sourceContext = sourceCanvas.getContext("2d", {
            willReadFrequently: true
        });

        const sourceWidth = Math.ceil(elementRect.width);
        const sourceHeight = Math.ceil(elementRect.height);

        sourceCanvas.width = sourceWidth;
        sourceCanvas.height = sourceHeight;

        const style = window.getComputedStyle(element);

        const fontSize = parseFloat(style.fontSize) || 24;
        const fontWeight = style.fontWeight || "600";
        const fontFamily = style.fontFamily || "monospace";

        sourceContext.clearRect(
            0,
            0,
            sourceWidth,
            sourceHeight
        );

        sourceContext.font =
            `${fontWeight} ${fontSize}px ${fontFamily}`;

        sourceContext.textAlign = "center";
        sourceContext.textBaseline = "middle";
        sourceContext.fillStyle = "#ffffff";

        sourceContext.fillText(
            text,
            sourceWidth / 2,
            sourceHeight / 2,
            sourceWidth
        );

        const pixels = sourceContext.getImageData(
            0,
            0,
            sourceWidth,
            sourceHeight
        ).data;

        const step = Math.max(3, Math.round(fontSize / 5));

        const glyphs = window.WebGL.getGlyphs();
        const color = getColor(element);

        const worldHeight = 2 * 9 * Math.tan(Math.PI / 6);
        const worldPerPixel = worldHeight / canvasRect.height;

        const particles = [];

        const centerX =
            elementRect.left - canvasRect.left + elementRect.width / 2;

        const centerY =
            elementRect.top - canvasRect.top + elementRect.height / 2;

        for (let y = 0; y < sourceHeight; y += step) {
            for (let x = 0; x < sourceWidth; x += step) {
                const pixelIndex = (y * sourceWidth + x) * 4;
                const alpha = pixels[pixelIndex + 3];

                if (alpha < 100) continue;

                const screenX =
                    elementRect.left - canvasRect.left + x;

                const screenY =
                    elementRect.top - canvasRect.top + y;

                const worldX =
                    (screenX - canvasRect.width / 2) * worldPerPixel;

                const worldY =
                    (canvasRect.height / 2 - screenY) * worldPerPixel;

                const depth = random(-0.28, 0.28);

                const glyphIndex = Math.floor(
                    random(0, glyphs.length)
                );

                const brightness = random(0.82, 1.12);

                particles.push(
                    worldX,
                    worldY,
                    depth,

                    Math.min(1, color[0] * brightness),
                    Math.min(1, color[1] * brightness),
                    Math.min(1, color[2] * brightness),

                    Math.max(2.5, step * 0.85),
                    glyphIndex
                );
            }
        }

        return particles;
    }

    function renderAsciiText(element) {
        if (!initialized || !element || !window.WebGL) return;

        const selector = element.id || (
            element.dataset.asciiId ||
            "ascii-element-" + Math.random().toString(36).slice(2)
        );

        element.dataset.asciiId = selector;

        const particleName = "text-" + selector;

        const particles = createTextParticles(element);

        window.WebGL.updateParticles(
            particleName,
            particles
        );

        particleNames.set(element, particleName);

        element.style.color = "transparent";
        element.style.textShadow = "none";
    }

    function renderHomeText() {
        if (!initialized) return;

        for (const selector of targets) {
            const element = document.querySelector(selector);

            if (element) {
                renderAsciiText(element);
            }
        }
    }

    function scheduleRefresh() {
        if (refreshFrame !== null) {
            cancelAnimationFrame(refreshFrame);
        }

        refreshFrame = requestAnimationFrame(() => {
            refreshFrame = null;
            renderHomeText();
            drawDecoration();
        });
    }

    function observeCountdown() {
        const countdown = document.querySelector(".countdown");

        if (!countdown) return;

        observer = new MutationObserver(() => {
            scheduleRefresh();
        });

        observer.observe(countdown, {
            childList: true,
            characterData: true,
            subtree: true
        });
    }

    function observeLayout() {
        if (!window.ResizeObserver) return;

        resizeObserver = new ResizeObserver(() => {
            scheduleRefresh();
        });

        const home = document.querySelector("#home-section");
        const name = document.querySelector("#jaidaa-name");
        const countdown = document.querySelector(".countdown");

        if (home) resizeObserver.observe(home);
        if (name) resizeObserver.observe(name);
        if (countdown) resizeObserver.observe(countdown);
    }

    function initialize() {
        if (initialized) return;

        backgroundCanvas = document.querySelector("#ascii-background");

        if (backgroundCanvas) {
            backgroundContext = backgroundCanvas.getContext("2d");

            resizeBackground();
            drawBackground();
        }

        decorationCanvas = document.querySelector(
            "#name-decoration-canvas"
        );

        if (decorationCanvas) {
            decorationContext = decorationCanvas.getContext("2d");
            drawDecoration();
        }

        try {
            const canvas = createWebGLCanvas();

            if (!canvas) {
                throw new Error("Home section was not found.");
            }

            window.WebGL.init(canvas);

            initialized = true;

            renderHomeText();
            observeCountdown();
            observeLayout();

            window.addEventListener("resize", scheduleRefresh);
        } catch (error) {
            console.error("ASCII initialization failed:", error);

            if (webglCanvas) {
                webglCanvas.remove();
                webglCanvas = null;
            }

            if (window.WebGL) {
                window.WebGL.destroy();
            }

            document.querySelectorAll(targets.join(",")).forEach(
                element => {
                    element.style.color = "";
                    element.style.textShadow = "";
                }
            );
        }
    }

    function stop() {
        if (backgroundAnimation !== null) {
            cancelAnimationFrame(backgroundAnimation);
            backgroundAnimation = null;
        }

        if (refreshFrame !== null) {
            cancelAnimationFrame(refreshFrame);
            refreshFrame = null;
        }

        if (observer) {
            observer.disconnect();
            observer = null;
        }

        if (resizeObserver) {
            resizeObserver.disconnect();
            resizeObserver = null;
        }

        window.removeEventListener("resize", scheduleRefresh);

        if (window.WebGL) {
            window.WebGL.destroy();
        }

        if (webglCanvas) {
            webglCanvas.remove();
            webglCanvas = null;
        }

        particleNames.clear();
        initialized = false;
    }

    return {
        initialize,
        stop,
        renderAsciiText,
        renderHomeText
    };
})();

window.initializeAscii = ASCII.initialize;
window.stopAscii = ASCII.stop;
window.renderAsciiText = ASCII.renderAsciiText;
window.renderHomeAscii = ASCII.renderHomeText;
