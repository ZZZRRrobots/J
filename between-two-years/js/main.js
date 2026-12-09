
(() => {
    "use strict";

    /* =========================================
       BETWEEN TWO YEARS
       Main Experience Controller
    ========================================= */

    const CONFIG = {
        maxPixelRatio: 1.75,

        universe: {
            desktopParticles: 190,
            mobileParticles: 105,
            starCount: 170,
            backgroundCharacters:
                "01アイウエオカキクケコサシスセソ✦.:*+"
        },

        scenes: {
            journey: 7000,
            transformation: 10000,
            newYear: 10000,
            wish: 16000,
            ending: 12000
        }
    };

    const $ = selector => document.querySelector(selector);

    const experience = $("#experience");

    const universeCanvas = $("#universe");
    const particlesCanvas = $("#particles");
    const sceneCanvas = $("#scene");

    const universeCtx = universeCanvas?.getContext("2d");
    const particlesCtx = particlesCanvas?.getContext("2d");

    const enterButton = $("#enter-button");
    const replayButton = $("#replay-button");
    const soundButton = $("#sound-toggle");
    const soundIcon = $("#sound-icon");

    const loadingScreen = $("#loading-screen");
    const loadingProgress = $("#loading-progress");

    const sceneElements = [
        $("#scene-universe"),
        $("#scene-journey"),
        $("#scene-transformation"),
        $("#scene-new-year"),
        $("#scene-wish"),
        $("#scene-ending")
    ];

    const progressDots =
        document.querySelectorAll(".progress-dot");

    if (
        !experience ||
        !universeCanvas ||
        !particlesCanvas ||
        !universeCtx ||
        !particlesCtx ||
        sceneElements.some(scene => !scene)
    ) {
        console.error(
            "BETWEEN TWO YEARS: Required HTML elements are missing."
        );
        return;
    }

    /* =========================================
       STATE
    ========================================= */

    const state = {
        initialized: false,
        started: false,
        running: false,
        currentScene: 0,
        soundEnabled: false,

        width: 0,
        height: 0,
        pixelRatio: 1,

        animationFrame: null,
        sceneTimer: null,

        lastFrame: 0,
        elapsed: 0,

        stars: [],
        particles: [],

        modules: new Map()
    };

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const isMobile = () => window.innerWidth < 700;

    const random = (min, max) =>
        Math.random() * (max - min) + min;

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    /* =========================================
       CANVAS SETUP
    ========================================= */

    function resizeCanvas(canvas, context) {
        const ratio = state.pixelRatio;

        canvas.width = Math.round(state.width * ratio);
        canvas.height = Math.round(state.height * ratio);

        canvas.style.width = `${state.width}px`;
        canvas.style.height = `${state.height}px`;

        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function resize() {
        state.width = window.innerWidth;
        state.height = window.innerHeight;

        state.pixelRatio = Math.min(
            window.devicePixelRatio || 1,
            isMobile() ? 1.5 : CONFIG.maxPixelRatio
        );

        resizeCanvas(universeCanvas, universeCtx);
        resizeCanvas(particlesCanvas, particlesCtx);

        createStars();
        createUniverseParticles();

        dispatch("resize", {
            width: state.width,
            height: state.height,
            pixelRatio: state.pixelRatio
        });
    }

    /* =========================================
       STAR FIELD
    ========================================= */

    function createStars() {
        state.stars = [];

        for (
            let i = 0;
            i < CONFIG.universe.starCount;
            i++
        ) {
            state.stars.push({
                x: Math.random() * state.width,
                y: Math.random() * state.height,

                size: random(0.4, 1.7),
                opacity: random(0.15, 0.75),

                phase: random(0, Math.PI * 2),
                speed: random(0.3, 1.4),

                gold: Math.random() > 0.55
            });
        }
    }

    function drawStars(time) {
        for (const star of state.stars) {
            const twinkle =
                Math.sin(time * star.speed + star.phase) * 0.25;

            const opacity = clamp(
                star.opacity + twinkle,
                0.08,
                0.9
            );

            universeCtx.beginPath();

            universeCtx.fillStyle = star.gold
                ? `rgba(229, 193, 130, ${opacity})`
                : `rgba(255, 250, 240, ${opacity})`;

            universeCtx.arc(
                star.x,
                star.y,
                star.size,
                0,
                Math.PI * 2
            );

            universeCtx.fill();

            if (star.size > 1.3) {
                universeCtx.beginPath();

                universeCtx.fillStyle =
                    `rgba(243, 223, 183, ${opacity * 0.12})`;

                universeCtx.arc(
                    star.x,
                    star.y,
                    star.size * 4,
                    0,
                    Math.PI * 2
                );

                universeCtx.fill();
            }
        }
    }

    /* =========================================
       ASCII UNIVERSE PARTICLES
    ========================================= */

    function createUniverseParticles() {
        state.particles = [];

        const count = isMobile()
            ? CONFIG.universe.mobileParticles
            : CONFIG.universe.desktopParticles;

        for (let i = 0; i < count; i++) {
            state.particles.push(createParticle(true));
        }
    }

    function createParticle(initial = false) {
        const characters =
            CONFIG.universe.backgroundCharacters;

        return {
            x: random(0, state.width),

            y: initial
                ? random(0, state.height)
                : state.height + random(5, 80),

            size: random(9, 16),

            speed: random(0.12, 0.55),
            drift: random(-0.15, 0.15),

            opacity: random(0.12, 0.55),

            rotation: random(-0.3, 0.3),
            rotationSpeed: random(-0.0005, 0.0005),

            character: characters[
                Math.floor(Math.random() * characters.length)
            ],

            gold: Math.random() > 0.5,

            phase: random(0, Math.PI * 2)
        };
    }

    function updateUniverseParticles(delta) {
        const multiplier = delta / 16.67;

        for (let i = 0; i < state.particles.length; i++) {
            const particle = state.particles[i];

            particle.y -= particle.speed * multiplier;
            particle.x += particle.drift * multiplier;

            particle.rotation +=
                particle.rotationSpeed * multiplier;

            if (particle.y < -30) {
                state.particles[i] = createParticle();
            }
        }
    }

    function drawUniverseParticles(time) {
        universeCtx.textAlign = "center";
        universeCtx.textBaseline = "middle";

        for (const particle of state.particles) {
            const wave = Math.sin(
                time * 0.6 + particle.phase
            );

            const opacity = clamp(
                particle.opacity + wave * 0.1,
                0.05,
                0.65
            );

            universeCtx.save();

            universeCtx.translate(
                particle.x,
                particle.y
            );

            universeCtx.rotate(particle.rotation);

            universeCtx.font =
                `${particle.size}px monospace`;

            universeCtx.fillStyle = particle.gold
                ? `rgba(216, 184, 121, ${opacity})`
                : `rgba(220, 221, 235, ${opacity * 0.8})`;

            universeCtx.fillText(
                particle.character,
                0,
                0
            );

            universeCtx.restore();
        }
    }

    /* =========================================
       FLOATING GOLD PARTICLES
    ========================================= */

    function drawAmbientParticles(time) {
        particlesCtx.clearRect(
            0,
            0,
            state.width,
            state.height
        );

        for (let i = 0; i < 32; i++) {
            const x =
                (i * 137.5 + time * 4) % state.width;

            const y =
                (
                    i * 83.7 +
                    Math.sin(time + i) * 30 +
                    state.height
                ) % state.height;

            const opacity =
                0.12 +
                (Math.sin(time * 0.8 + i) + 1) * 0.1;

            particlesCtx.beginPath();

            particlesCtx.fillStyle =
                `rgba(232, 202, 148, ${opacity})`;

            particlesCtx.arc(
                x,
                y,
                1.1 + Math.sin(time + i) * 0.5,
                0,
                Math.PI * 2
            );

            particlesCtx.fill();
        }
    }

    /* =========================================
       RENDER LOOP
    ========================================= */

    function render(timestamp) {
        if (!state.running || document.hidden) return;

        if (!state.lastFrame) {
            state.lastFrame = timestamp;
        }

        const delta = Math.min(
            timestamp - state.lastFrame,
            40
        );

        state.lastFrame = timestamp;
        state.elapsed += delta;

        const time = state.elapsed * 0.001;

        universeCtx.clearRect(
            0,
            0,
            state.width,
            state.height
        );

        drawStars(time);
        updateUniverseParticles(delta);
        drawUniverseParticles(time);
        drawAmbientParticles(time);

        state.animationFrame =
            requestAnimationFrame(render);
    }

    function startRendering() {
        if (state.running) return;

        state.running = true;
        state.lastFrame = 0;

        state.animationFrame =
            requestAnimationFrame(render);
    }

    function stopRendering() {
        state.running = false;

        if (state.animationFrame !== null) {
            cancelAnimationFrame(state.animationFrame);
            state.animationFrame = null;
        }
    }

    /* =========================================
       MODULE REGISTRY
    ========================================= */

    function registerModule(name, module) {
        if (!name || !module) return;

        if (state.modules.has(name)) {
            console.warn(
                `BETWEEN TWO YEARS: Module "${name}" already registered.`
            );
            return;
        }

        state.modules.set(name, module);

        if (
            state.initialized &&
            typeof module.init === "function"
        ) {
            try {
                module.init(api);
            } catch (error) {
                console.error(
                    `Could not initialize ${name}:`,
                    error
                );
            }
        }

        console.log(`Module registered: ${name}`);
    }

    function callModule(name, method, ...args) {
        const module = state.modules.get(name);

        if (
            module &&
            typeof module[method] === "function"
        ) {
            try {
                return module[method](...args);
            } catch (error) {
                console.error(
                    `Error in ${name}.${method}:`,
                    error
                );
            }
        }
    }

    function dispatch(eventName, detail = {}) {
        window.dispatchEvent(
            new CustomEvent(`bty:${eventName}`, {
                detail
            })
        );
    }

    /* =========================================
       SCENE MANAGEMENT
    ========================================= */

    const sceneNames = [
        "universe",
        "journey",
        "transformation",
        "new-year",
        "wish",
        "ending"
    ];

    function updateProgress(index) {
        progressDots.forEach((dot, i) => {
            dot.classList.toggle(
                "active",
                i === index
            );
        });
    }

    function showScene(index) {
        index = clamp(
            index,
            0,
            sceneElements.length - 1
        );

        const previousScene = state.currentScene;

        sceneElements.forEach((scene, i) => {
            scene.classList.toggle(
                "active",
                i === index
            );
        });

        state.currentScene = index;

        updateProgress(index);

        const name = sceneNames[index];

        dispatch("scenechange", {
            previous: sceneNames[previousScene],
            current: name,
            index
        });

        handleSceneModules(name);

        console.log(`Scene: ${name}`);
    }

    /* =========================================
       VISUAL MODULE CONTROL
    ========================================= */

    function handleSceneModules(scene) {
        const actions = {
            universe: {
                flower: "stop",
                butterflies: "stop",
                fireworks: "stop"
            },

            journey: {
                flower: "stop",
                butterflies: "start",
                fireworks: "stop"
            },

            transformation: {
                flower: "start",
                butterflies: "start",
                fireworks: "stop"
            },

            "new-year": {
                flower: "stop",
                butterflies: "stop",
                fireworks: "start"
            },

            wish: {
                flower: "start",
                butterflies: "start",
                fireworks: "stop"
            },

            ending: {
                flower: "stop",
                butterflies: "stop",
                fireworks: "stop"
            }
        };

        const sceneActions = actions[scene];

        if (!sceneActions) return;

        for (
            const [moduleName, method]
            of Object.entries(sceneActions)
        ) {
            callModule(moduleName, method, scene);
        }

        dispatch("visuals", {
            scene,
            actions: sceneActions
        });
    }

    /* =========================================
       CINEMATIC TIMELINE
    ========================================= */

    function clearSceneTimer() {
        if (state.sceneTimer !== null) {
            clearTimeout(state.sceneTimer);
            state.sceneTimer = null;
        }
    }

    function getSceneDuration(index) {
        const durations = {
            1: CONFIG.scenes.journey,
            2: CONFIG.scenes.transformation,
            3: CONFIG.scenes.newYear,
            4: CONFIG.scenes.wish,
            5: CONFIG.scenes.ending
        };

        const duration = durations[index] || 0;

        return reducedMotion
            ? duration * 0.65
            : duration;
    }

    function scheduleScene(index) {
        clearSceneTimer();

        if (!state.started || index >= sceneNames.length) {
            return;
        }

        const duration = getSceneDuration(index);

        if (!duration) return;

        state.sceneTimer = setTimeout(() => {
            state.sceneTimer = null;

            if (!state.started) return;

            if (index === sceneNames.length - 1) {
                dispatch("complete");
                return;
            }

            advanceScene();
        }, duration);
    }

    function advanceScene() {
        if (!state.started) return;

        const next = state.currentScene + 1;

        if (next >= sceneNames.length) {
            clearSceneTimer();
            return;
        }

        showScene(next);
        scheduleScene(next);
    }

    /* =========================================
       START EXPERIENCE
    ========================================= */

    function startExperience() {
        if (state.currentScene !== 0 || state.started) {
            return;
        }

        clearSceneTimer();

        state.started = true;
        state.elapsed = 0;

        startRendering();

        showScene(1);
        scheduleScene(1);

        dispatch("start");
    }

    /* =========================================
       REPLAY EXPERIENCE
    ========================================= */

    function replayExperience() {
        clearSceneTimer();
        stopRendering();

        state.started = false;
        state.elapsed = 0;
        state.currentScene = 0;

        for (const name of state.modules.keys()) {
            callModule(name, "reset");
        }

        universeCtx.clearRect(
            0,
            0,
            state.width,
            state.height
        );

        particlesCtx.clearRect(
            0,
            0,
            state.width,
            state.height
        );

        createStars();
        createUniverseParticles();

        showScene(0);

        dispatch("replay");
    }

    /* =========================================
       SOUND CONTROL
    ========================================= */

    function toggleSound() {
        state.soundEnabled = !state.soundEnabled;

        soundButton.setAttribute(
            "aria-pressed",
            String(state.soundEnabled)
        );

        if (soundIcon) {
            soundIcon.textContent =
                state.soundEnabled ? "♫" : "♪";
        }

        dispatch("soundchange", {
            enabled: state.soundEnabled
        });
    }

    /* =========================================
       LOADING SCREEN
    ========================================= */

    function hideLoadingScreen() {
        if (!loadingScreen) return;

        if (loadingProgress) {
            loadingProgress.style.width = "100%";
        }

        setTimeout(() => {
            loadingScreen.classList.add("hidden");
        }, 350);
    }

    /* =========================================
       MODULE INITIALIZATION
    ========================================= */

    function initializeModules() {
        for (const [name, module] of state.modules) {
            if (typeof module.init !== "function") {
                continue;
            }

            try {
                module.init(api);
            } catch (error) {
                console.error(
                    `Could not initialize ${name}:`,
                    error
                );
            }
        }
    }

    /* =========================================
       PUBLIC API
    ========================================= */

    const api = {
        config: CONFIG,

        getState() {
            return {
                currentScene: sceneNames[state.currentScene],
                index: state.currentScene,
                running: state.running,
                started: state.started,
                soundEnabled: state.soundEnabled
            };
        },

        getCanvas(name) {
            const canvases = {
                universe: universeCanvas,
                scene: sceneCanvas,
                particles: particlesCanvas
            };

            return canvases[name] || null;
        },

        getDimensions() {
            return {
                width: state.width,
                height: state.height,
                pixelRatio: state.pixelRatio
            };
        },

        register: registerModule,
        dispatch,
        showScene,

        start: startExperience,
        replay: replayExperience
    };

    window.BTY = api;

    /* =========================================
       EVENT LISTENERS
    ========================================= */

    enterButton?.addEventListener(
        "click",
        startExperience
    );

    replayButton?.addEventListener(
        "click",
        replayExperience
    );

    soundButton?.addEventListener(
        "click",
        toggleSound
    );

    window.addEventListener(
        "resize",
        resize,
        { passive: true }
    );

    document.addEventListener(
        "visibilitychange",
        () => {
            if (document.hidden) {
                stopRendering();
                clearSceneTimer();
                return;
            }

            if (state.started) {
                startRendering();
                scheduleScene(state.currentScene);
            }
        }
    );

    /* =========================================
       INITIALIZATION
    ========================================= */

    function initialize() {
        if (state.initialized) return;

        resize();

        initializeModules();

        state.initialized = true;

        hideLoadingScreen();

        dispatch("ready");

        console.log(
            "%cBETWEEN TWO YEARS",
            "color: #d8b879; font-size: 18px; letter-spacing: 5px;"
        );

        console.log("The universe is ready.");
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }

})();
