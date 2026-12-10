
(() => {
    'use strict';

    const canvas = document.getElementById('universe');
    const ctx = canvas?.getContext('2d');

    if (!canvas || !ctx) {
        console.error('Universe canvas not found.');
        return;
    }

    const controller = {
        scene: 0,
        running: false,
        started: false,
        soundEnabled: false,
        dispatch(name, detail = {}) {
            window.dispatchEvent(new CustomEvent(`bty:${name}`, {
                detail
            }));
        }
    };

    window.BTY = controller;

    const scenes = [
        'universe',
        'journey',
        'transformation',
        'new-year',
        'wish',
        'ending'
    ];

    const sceneDurations = {
        1: 10000,
        2: 10000,
        3: 9000,
        4: 12000,
        5: 10000
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationId = null;
    let sceneTimer = null;
    let lastFrame = 0;
    let stars = [];
    let particles = [];
    let elapsed = 0;

    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    function random(min, max) {
        return Math.random() * (max - min) + min;
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        createStars();
    }

    function createStars() {
        const amount = Math.min(
            Math.floor((width * height) / 6500),
            180
        );

        stars = Array.from({ length: amount }, () => ({
            x: random(0, width),
            y: random(0, height),
            size: random(0.4, 1.6),
            alpha: random(0.2, 0.9),
            speed: random(0.1, 0.5),
            phase: random(0, Math.PI * 2)
        }));
    }

    function createParticles() {
        particles = Array.from({ length: 35 }, () => ({
            x: random(0, width),
            y: random(0, height),
            size: random(0.5, 1.5),
            speed: random(0.1, 0.35),
            alpha: random(0.1, 0.45)
        }));
    }

    function drawBackground() {
        ctx.fillStyle = '#050711';
        ctx.fillRect(0, 0, width, height);

        const gradient = ctx.createRadialGradient(
            width * 0.5,
            height * 0.45,
            0,
            width * 0.5,
            height * 0.45,
            Math.max(width, height) * 0.75
        );

        gradient.addColorStop(0, 'rgba(25, 30, 55, 0.45)');
        gradient.addColorStop(0.5, 'rgba(10, 14, 30, 0.2)');
        gradient.addColorStop(1, 'rgba(2, 4, 12, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    function drawStars(time) {
        for (const star of stars) {
            const twinkle = reducedMotion
                ? 1
                : 0.65 + Math.sin(
                    time * 0.001 * star.speed + star.phase
                ) * 0.3;

            ctx.globalAlpha = star.alpha * twinkle;
            ctx.fillStyle = '#e9e7ff';

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1;
    }

    function drawParticles() {
        for (const particle of particles) {
            particle.y -= particle.speed;

            if (particle.y < -5) {
                particle.y = height + 5;
                particle.x = random(0, width);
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
        if (!controller.running) return;

        animationId = requestAnimationFrame(animate);

        if (time - lastFrame < 30) return;

        lastFrame = time;

        drawBackground();
        drawStars(time);
        drawParticles();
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

    function getSceneDuration(index) {
        return sceneDurations[index] ?? 10000;
    }

    function setScene(index) {
        if (index < 0 || index >= scenes.length) return;

        clearTimeout(sceneTimer);

        controller.scene = index;

        document.body.dataset.scene = scenes[index];

        document.querySelectorAll('[data-scene]').forEach(element => {
            if (element === document.body) return;

            element.classList.toggle(
                'active',
                element.dataset.scene === scenes[index]
            );
        });

        handleSceneModules(scenes[index]);

        controller.dispatch('scene-change', {
            scene: scenes[index],
            index
        });

        if (index > 0 && index < scenes.length - 1) {
            sceneTimer = setTimeout(() => {
                if (controller.started) {
                    setScene(index + 1);
                }
            }, getSceneDuration(index));
        }

        if (index === scenes.length - 1) {
            controller.dispatch('complete');
        }
    }

    function handleSceneModules(scene) {
        const actions = {
            universe: {
                flower: 'reset',
                butterflies: 'stop',
                fireworks: 'reset'
            },

            journey: {
                flower: 'stop',
                butterflies: 'start',
                fireworks: 'stop'
            },

            transformation: {
                flower: 'start',
                butterflies: 'start',
                fireworks: 'stop'
            },

            'new-year': {
                flower: 'stop',
                butterflies: 'stop',
                fireworks: 'start'
            },

            wish: {
                flower: 'start',
                butterflies: 'start',
                fireworks: 'stop'
            },

            ending: {
                flower: 'reset',
                butterflies: 'stop',
                fireworks: 'reset'
            }
        };

        const sceneActions = actions[scene];
        if (!sceneActions) return;

        for (const [moduleName, action] of Object.entries(sceneActions)) {
            const module = window[moduleName + 'Module'];

            if (module && typeof module[action] === 'function') {
                module[action]();
            }
        }
    }

    function startExperience() {
        if (controller.started) return;

        controller.started = true;

        document.body.classList.add('experience-started');

        const loading = document.getElementById('loading');
        if (loading) loading.classList.add('hidden');

        const intro = document.getElementById('intro');
        if (intro) intro.classList.add('hidden');

        startUniverse();
        setScene(1);
    }

    function resetExperience() {
        clearTimeout(sceneTimer);

        controller.started = false;
        controller.scene = 0;

        stopUniverse();

        handleSceneModules('universe');

        document.body.classList.remove('experience-started');

        const loading = document.getElementById('loading');
        if (loading) loading.classList.add('hidden');

        document.querySelectorAll('[data-scene]').forEach(element => {
            if (element === document.body) return;
            element.classList.remove('active');
        });

        const intro = document.getElementById('intro');
        if (intro) intro.classList.remove('hidden');

        document.body.dataset.scene = 'universe';

        drawBackground();
        drawStars(0);
        drawParticles();
    }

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

    function bindControls() {
        document.getElementById('enter-button')
            ?.addEventListener('click', startExperience);

        document.getElementById('replay-button')
            ?.addEventListener('click', resetExperience);

        document.getElementById('sound-toggle')
            ?.addEventListener('click', toggleSound);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopUniverse();
        } else if (controller.started) {
            startUniverse();
        }
    });

    window.addEventListener('resize', resize);

    function initialize() {
        resize();
        createParticles();
        bindControls();

        drawBackground();
        drawStars(0);
        drawParticles();

        const loading = document.getElementById('loading');

        if (loading) {
            requestAnimationFrame(() => {
                loading.classList.add('hidden');
            });
        }
    }

    initialize();
})();
