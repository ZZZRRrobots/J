
(() => {
    'use strict';

    const canvas = document.getElementById('universe');
    const ctx = canvas?.getContext('2d');

    if (!canvas || !ctx) {
        console.error('BTY: Universe canvas not found.');
        return;
    }

    /* =========================================
       MAIN CONTROLLER
    ========================================= */

    const modules = {};

    const controller = {
        scene: 'universe',
        running: false,
        started: false,
        soundEnabled: false,

        getCanvas(id) {
            return document.getElementById(id);
        },

        getDimensions() {
            return {
                width: window.innerWidth,
                height: window.innerHeight,
                pixelRatio: Math.min(
                    window.devicePixelRatio || 1,
                    2
                )
            };
        },

        register(name, module) {
            modules[name] = module;

            if (typeof module.init === 'function') {
                try {
                    module.init(controller);
                    console.log(`BTY: ${name} module registered.`);
                } catch (error) {
                    console.error(`BTY: ${name} initialization failed:`, error);
                }
            }
        },

        dispatch(name, detail = {}) {
            window.dispatchEvent(
                new CustomEvent(`bty:${name}`, { detail })
            );
        }
    };

    window.BTY = controller;

    /* =========================================
       SCENE SETTINGS
    ========================================= */

    const sceneDurations = {
        journey: 9000,
        transformation: 10000,
        'new-year': 11000,
        wish: 14000
    };

    const sceneOrder = [
        'universe',
        'journey',
        'transformation',
        'new-year',
        'wish',
        'ending'
    ];

    let sceneTimer = null;

    /* =========================================
       UNIVERSE BACKGROUND
    ========================================= */

    let width = 0;
    let height = 0;
    let dpr = 1;

    let stars = [];
    let particles = [];

    let animationId = null;
    let lastFrame = 0;

    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    const random = (min, max) =>
        Math.random() * (max - min) + min;

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;

        dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        createStars();
        createParticles();

        drawUniverse(0);
    }

    function createStars() {
        const count = Math.min(
            Math.floor(width * height / 6000),
            200
        );

        stars = Array.from({ length: count }, () => ({
            x: random(0, width),
            y: random(0, height),
            size: random(0.4, 1.5),
            alpha: random(0.2, 0.85),
            speed: random(0.3, 1),
            phase: random(0, Math.PI * 2)
        }));
    }

    function createParticles() {
        particles = Array.from({ length: 35 }, () => ({
            x: random(0, width),
            y: random(0, height),
            size: random(0.5, 1.5),
            speed: random(0.1, 0.35),
            alpha: random(0.1, 0.4)
        }));
    }

    function drawUniverse(time) {
        ctx.clearRect(0, 0, width, height);

        const gradient = ctx.createRadialGradient(
            width * 0.5,
            height * 0.45,
            0,
            width * 0.5,
            height * 0.45,
            Math.max(width, height) * 0.8
        );

        gradient.addColorStop(0, '#17192c');
        gradient.addColorStop(0.5, '#0b0d19');
        gradient.addColorStop(1, '#050509');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        for (const star of stars) {
            const twinkle = reducedMotion
                ? 1
                : 0.7 + Math.sin(
                    time * 0.001 * star.speed + star.phase
                ) * 0.25;

            ctx.globalAlpha = star.alpha * twinkle;
            ctx.fillStyle = '#eee9ff';

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }

        for (const particle of particles) {
            if (!reducedMotion) {
                particle.y -= particle.speed;

                if (particle.y < -5) {
                    particle.y = height + 5;
                    particle.x = random(0, width);
                }
            }

            ctx.globalAlpha = particle.alpha;
            ctx.fillStyle = '#c9c7e9';

            ctx.beginPath();
            ctx.arc(
                particle.x,
                particle.y,
                particle.size,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }

        ctx.globalAlpha = 1;
    }

    function animate(time = 0) {
        if (!controller.running || document.hidden) return;

        animationId = requestAnimationFrame(animate);

        if (time - lastFrame < 30) return;

        lastFrame = time;
        drawUniverse(time);
    }

    function startUniverse() {
        if (controller.running) return;

        controller.running = true;
        lastFrame = 0;

        if (animationId !== null) {
            cancelAnimationFrame(animationId);
        }

        animationId = requestAnimationFrame(animate);
    }

    function stopUniverse() {
        controller.running = false;

        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    /* =========================================
       MODULE CONTROL
    ========================================= */

    function moduleAction(name, action, ...args) {
        const module = modules[name];

        if (module && typeof module[action] === 'function') {
            try {
                module[action](...args);
            } catch (error) {
                console.error(
                    `BTY: ${name}.${action} failed:`,
                    error
                );
            }
        }
    }

    function handleSceneModules(scene) {
        switch (scene) {
            case 'universe':
                moduleAction('flower', 'reset');
                moduleAction('butterflies', 'stop');
                moduleAction('fireworks', 'reset');
                break;

            case 'journey':
                moduleAction('flower', 'reset');
                moduleAction('butterflies', 'start', 'journey');
                moduleAction('fireworks', 'reset');
                break;

            case 'transformation':
                moduleAction('flower', 'start', 'transformation');
                moduleAction('butterflies', 'start', 'transformation');
                moduleAction('fireworks', 'reset');
                break;

            case 'new-year':
                moduleAction('flower', 'stop');
                moduleAction('butterflies', 'stop');
                moduleAction('fireworks', 'start', 'new-year');
                break;

            case 'wish':
                moduleAction('flower', 'start', 'wish');
                moduleAction('butterflies', 'start', 'wish');
                moduleAction('fireworks', 'stop');
                break;

            case 'ending':
                moduleAction('flower', 'reset');
                moduleAction('butterflies', 'stop');
                moduleAction('fireworks', 'reset');
                break;
        }
    }

    /* =========================================
       SCENE TRANSITIONS
    ========================================= */

    function updateProgress(index) {
        const dots = document.querySelectorAll('.progress-dot');

        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
        });
    }

    function setScene(scene) {
        const index = sceneOrder.indexOf(scene);

        if (index === -1) return;

        clearTimeout(sceneTimer);

        controller.scene = scene;

        document.body.dataset.scene = scene;

        document.querySelectorAll('.story-scene').forEach(element => {
            element.classList.toggle(
                'active',
                element.id === `scene-${scene}`
            );
        });

        updateProgress(index);
        handleSceneModules(scene);

        controller.dispatch('scene-change', {
            scene,
            index
        });

        const duration = sceneDurations[scene];

        if (duration) {
            sceneTimer = setTimeout(() => {
                if (!controller.started) return;

                const nextScene = sceneOrder[index + 1];

                if (nextScene) {
                    setScene(nextScene);
                }
            }, duration);
        }

        if (scene === 'ending') {
            controller.dispatch('complete');
        }
    }

    /* =========================================
       START BUTTON
    ========================================= */

    function startExperience() {
        if (controller.started) return;

        controller.started = true;

        document.body.classList.add('experience-started');

        startUniverse();

        setScene('journey');
    }

    /* =========================================
       REPLAY BUTTON
    ========================================= */

    function resetExperience() {
        clearTimeout(sceneTimer);

        controller.started = false;
        controller.soundEnabled = false;

        document.body.classList.remove('experience-started');

        stopUniverse();

        handleSceneModules('universe');

        const soundButton = document.getElementById('sound-toggle');

        if (soundButton) {
            soundButton.setAttribute('aria-pressed', 'false');
        }

        setScene('universe');

        drawUniverse(0);
        startUniverse();
    }

    /* =========================================
       SOUND BUTTON
    ========================================= */

    function toggleSound() {
        controller.soundEnabled = !controller.soundEnabled;

        const button = document.getElementById('sound-toggle');

        if (button) {
            button.setAttribute(
                'aria-pressed',
                String(controller.soundEnabled)
            );
        }

        controller.dispatch('sound-toggle', {
            enabled: controller.soundEnabled
        });
    }

    /* =========================================
       BUTTON CONNECTIONS
    ========================================= */

    function bindControls() {
        const enterButton = document.getElementById('enter-button');
        const replayButton = document.getElementById('replay-button');
        const soundButton = document.getElementById('sound-toggle');

        enterButton?.addEventListener('click', startExperience);
        replayButton?.addEventListener('click', resetExperience);
        soundButton?.addEventListener('click', toggleSound);
    }

    /* =========================================
       PAGE VISIBILITY
    ========================================= */

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopUniverse();
        } else {
            startUniverse();
        }
    });

    window.addEventListener('resize', resize, {
        passive: true
    });

    /* =========================================
       INITIALIZATION
    ========================================= */

    function initialize() {
        resize();
        bindControls();

        setScene('universe');

        const loadingScreen = document.getElementById('loading-screen');

        if (loadingScreen) {
            requestAnimationFrame(() => {
                loadingScreen.classList.add('hidden');
            });
        }

        startUniverse();

        console.log('BETWEEN TWO YEARS initialized.');
        console.log('Waiting for the Enter button.');
    }

    initialize();

})();
