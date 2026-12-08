
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

let revealRunning = false;
let animationFrame = null;

async function playBirthdayReveal() {
    if (revealRunning) return;
    revealRunning = true;

    const button = document.getElementById("unlock-button");
    const countdown = document.getElementById("countdown-scene");
    const birthday = document.getElementById("birthday-scene");
    const universe = document.getElementById("universe");

    if (!button || !countdown || !birthday || !universe) return;

    button.disabled = true;
    countdown.hidden = true;
    birthday.hidden = false;
    birthday.innerHTML = "";

    const canvas = document.createElement("canvas");
    canvas.id = "ascii-show";
    birthday.appendChild(canvas);

    const ctx = canvas.getContext("2d");

    let width, height;
    let particles = [];
    let phase = "rain";
    let phaseStart = performance.now();

    const chars = " .:*+@#%&01アイウエオカキクケコ";
    const randomChar = () =>
        chars[Math.floor(Math.random() * chars.length)];

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    // Create the 3D star atmosphere with Three.js.
    let renderer, starScene, camera, stars;

    if (window.THREE) {
        starScene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(
            70, width / height, 0.1, 1000
        );
        camera.position.z = 50;

        renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true
        });

        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.domElement.className = "ascii-stars";
        birthday.prepend(renderer.domElement);

        const positions = [];

        for (let i = 0; i < 1400; i++) {
            positions.push(
                (Math.random() - 0.5) * 150,
                (Math.random() - 0.5) * 100,
                (Math.random() - 0.5) * 100
            );
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(positions, 3)
        );

        stars = new THREE.Points(
            geometry,
            new THREE.PointsMaterial({
                color: 0x9cecff,
                size: 0.16,
                transparent: true,
                opacity: 0.8
            })
        );

        starScene.add(stars);
    }

    function animateStars() {
        if (renderer && stars) {
            stars.rotation.y += 0.0005;
            stars.rotation.x += 0.0002;
            renderer.render(starScene, camera);
        }
    }

    // Create falling characters.
    function createRain() {
        particles = [];

        const amount = Math.min(
            1200,
            Math.floor(width * height / 350)
        );

        for (let i = 0; i < amount; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height - height,
                speed: 1 + Math.random() * 5,
                char: randomChar(),
                size: 9 + Math.random() * 8,
                opacity: 0.3 + Math.random() * 0.7,
                targetX: 0,
                targetY: 0,
                settled: false
            });
        }
    }

    // Find positions where characters should assemble.
    function createTextTargets(text) {
        const offscreen = document.createElement("canvas");
        const octx = offscreen.getContext("2d");

        offscreen.width = width;
        offscreen.height = height;

        const fontSize = Math.min(width * 0.12, height * 0.19);

        octx.fillStyle = "#fff";
        octx.textAlign = "center";
        octx.textBaseline = "middle";
        octx.font = `900 ${fontSize}px monospace`;

        const lines = text.split("\n");
        const lineHeight = fontSize * 1.25;
        const startY = height / 2 -
            ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {
            octx.fillText(
                line,
                width / 2,
                startY + index * lineHeight
            );
        });

        const data = octx.getImageData(
            0, 0, width, height
        ).data;

        const points = [];

        for (let y = 0; y < height; y += 5) {
            for (let x = 0; x < width; x += 5) {
                const index = (y * width + x) * 4;

                if (data[index + 3] > 100) {
                    points.push({ x, y });
                }
            }
        }

        return points;
    }

    function assembleText() {
        const targets = createTextTargets("HAPPY\nSWEET 16");

        particles.forEach((particle, index) => {
            const target = targets[index % targets.length];

            particle.targetX = target.x;
            particle.targetY = target.y;
            particle.settled = false;
        });

        phase = "assemble";
        phaseStart = performance.now();
    }

    // ASCII rose made from a parametric flower shape.
    function drawRose(progress) {
        const centerX = width / 2;
        const centerY = height / 2;
        const maxRadius = Math.min(width, height) * 0.34;

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const count = Math.floor(1600 * progress);

        for (let i = 0; i < count; i++) {
            const angle = i * 0.055;
            const petal = Math.sin(angle * 5);
            const radius = maxRadius * (0.25 + petal * 0.35);

            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;

            ctx.fillStyle =
                i % 3 === 0 ? "#ff9acb" : "#f4c4ed";

            ctx.font = "12px monospace";
            ctx.globalAlpha = 0.45 + Math.random() * 0.5;
            ctx.fillText(randomChar(), x, y);
        }

        ctx.globalAlpha = 1;

        // Stem and leaves.
        ctx.fillStyle = "#83e8b0";
        ctx.font = "15px monospace";

        for (let i = 0; i < 18 * progress; i++) {
            ctx.fillText(
                randomChar(),
                centerX + Math.sin(i * 0.1) * 18,
                centerY + 35 + i * 8
            );
        }
    }

    // Draw a butterfly from ASCII characters.
    function drawButterfly(x, y, scale, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.scale(scale, scale);

        const wing = "@#%*+";
        ctx.font = "13px monospace";
        ctx.textAlign = "center";

        for (let i = 0; i < 5; i++) {
            const offset = i * 7;

            ctx.fillStyle =
                i % 2 ? "#ffb8e8" : "#8deaff";

            ctx.fillText(
                wing[i],
                -12 - offset * 0.4,
                -offset
            );

            ctx.fillText(
                wing[i],
                12 + offset * 0.4,
                -offset
            );

            ctx.fillText(
                wing[i],
                -12 - offset * 0.4,
                offset
            );

            ctx.fillText(
                wing[i],
                12 + offset * 0.4,
                offset
            );
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillText("|", 0, 0);
        ctx.restore();
    }

    createRain();

    function draw(now) {
        ctx.clearRect(0, 0, width, height);
        animateStars();

        if (phase === "rain") {
            ctx.fillStyle = "#8deaff";
            ctx.font = "13px monospace";

            particles.forEach(p => {
                p.y += p.speed;

                if (p.y > height) {
                    p.y = -10;
                    p.x = Math.random() * width;
                    p.char = randomChar();
                }

                ctx.globalAlpha = p.opacity;
                ctx.fillText(p.char, p.x, p.y);
            });

            ctx.globalAlpha = 1;

            if (now - phaseStart > 3500) {
                assembleText();
            }
        }

        else if (phase === "assemble") {
            let complete = true;

            particles.forEach(p => {
                p.x += (p.targetX - p.x) * 0.055;
                p.y += (p.targetY - p.y) * 0.055;

                if (
                    Math.abs(p.targetX - p.x) > 2 ||
                    Math.abs(p.targetY - p.y) > 2
                ) {
                    complete = false;
                }

                ctx.fillStyle = "#8deaff";
                ctx.globalAlpha = 0.9;
                ctx.font = `${p.size}px monospace`;
                ctx.fillText(p.char, p.x, p.y);
            });

            ctx.globalAlpha = 1;

            if (complete && now - phaseStart > 3000) {
                phase = "rose";
                phaseStart = now;
            }
        }

        else if (phase === "rose") {
            const progress = Math.min(
                1, (now - phaseStart) / 5000
            );

            drawRose(progress);

            if (progress >= 1) {
                phase = "butterflies";
                phaseStart = now;
            }
        }

        else if (phase === "butterflies") {
            const elapsed = (now - phaseStart) / 1000;

            drawRose(1);

            for (let i = 0; i < 12; i++) {
                const x = ((elapsed * 100 + i * 100) % (width + 150)) - 75;
                const y = height / 2 +
                    Math.sin(elapsed * 2 + i) * height * 0.22;

                drawButterfly(
                    x, y,
                    0.7 + Math.sin(elapsed * 5 + i) * 0.15,
                    Math.sin(elapsed * 2 + i) * 0.25
                );
            }
        }

        animationFrame = requestAnimationFrame(draw);
    }

    animationFrame = requestAnimationFrame(draw);
           }
