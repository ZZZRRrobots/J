const Memories = (() => {
    const canvas = document.getElementById("memory-canvas");
    const ctx = canvas?.getContext("2d");

    const messagePanel = document.getElementById("memory-message");
    const messageTitle = document.getElementById("memory-title");
    const messageText = document.getElementById("memory-text");

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let animationFrame = null;
    let initialized = false;

    const backgroundStars = [];

    // Starter wishes — we can personalize these later.
    const memories = [
        {
            title: "A LITTLE REMINDER",
            text: "You deserve happiness, kindness, and beautiful moments in the year ahead."
        },
        {
            title: "KEEP BEING YOU",
            text: "Your personality is part of what makes you special. Never feel you have to change it for anyone."
        },
        {
            title: "NEW ADVENTURES",
            text: "May this year bring you new places to discover, new things to learn, and memories to keep."
        },
        {
            title: "LITTLE VICTORIES",
            text: "Every step forward matters, even the small ones. Be proud of how far you've come."
        },
        {
            title: "A BRIGHT YEAR",
            text: "I hope your days are filled with laughter, peace, and people who appreciate you."
        },
        {
            title: "ONE MORE WISH",
            text: "Happy 16th birthday. I hope this chapter is full of things that make you genuinely happy."
        }
    ];

    const constellation = [
        { x: 0.25, y: 0.40 },
        { x: 0.39, y: 0.29 },
        { x: 0.55, y: 0.35 },
        { x: 0.69, y: 0.49 },
        { x: 0.58, y: 0.65 },
        { x: 0.39, y: 0.62 }
    ];

    function resize() {
        if (!canvas || !ctx) return;

        const rect = canvas.getBoundingClientRect();

        width = rect.width;
        height = rect.height;
        pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(width * pixelRatio);
        canvas.height = Math.floor(height * pixelRatio);

        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        backgroundStars.length = 0;

        for (let i = 0; i < 100; i++) {
            backgroundStars.push({
                x: Math.random() * width,
                y: Math.random() * height,
                size: Math.random() * 1.5 + 0.3,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    function getPoint(index) {
        return {
            x: constellation[index].x * width,
            y: constellation[index].y * height
        };
    }

    function drawBackground(time) {
        backgroundStars.forEach(star => {
            const glow = 0.25 + Math.sin(time * 0.001 + star.phase) * 0.2;

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(210, 200, 255, ${glow})`;
            ctx.fill();
        });
    }

    function drawConnections() {
        ctx.save();

        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(190, 160, 255, 0.35)";
        ctx.shadowColor = "rgba(180, 130, 255, 0.5)";
        ctx.shadowBlur = 8;

        ctx.beginPath();

        constellation.forEach((_, index) => {
            const point = getPoint(index);

            if (index === 0) {
                ctx.moveTo(point.x, point.y);
            } else {
                ctx.lineTo(point.x, point.y);
            }
        });

        const first = getPoint(0);
        ctx.lineTo(first.x, first.y);
        ctx.stroke();

        ctx.restore();
    }

    function drawConstellation(time) {
        constellation.forEach((_, index) => {
            const point = getPoint(index);
            const pulse = 1 + Math.sin(time * 0.002 + index) * 0.25;

            ctx.save();

            ctx.shadowColor = "#c9a5ff";
            ctx.shadowBlur = 18;

            ctx.beginPath();
            ctx.arc(point.x, point.y, 4 * pulse, 0, Math.PI * 2);
            ctx.fillStyle = "#f3ddff";
            ctx.fill();

            ctx.restore();
        });
    }

    function draw(time) {
        if (!ctx) return;

        ctx.clearRect(0, 0, width, height);

        drawBackground(time);
        drawConnections();
        drawConstellation(time);

        animationFrame = requestAnimationFrame(draw);
    }

    function showMessage(index) {
        const memory = memories[index];

        if (!memory || !messagePanel) return;

        messageTitle.textContent = memory.title;
        messageText.textContent = memory.text;

        messagePanel.classList.add("active");
    }

    function handlePointer(event) {
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        let closestIndex = -1;
        let closestDistance = 35;

        constellation.forEach((_, index) => {
            const point = getPoint(index);
            const distance = Math.hypot(point.x - x, point.y - y);

            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = index;
            }
        });

        if (closestIndex !== -1) {
            showMessage(closestIndex);
        }
    }

    function closeMessage() {
        messagePanel?.classList.remove("active");
    }

    function initialize() {
        if (!canvas || !ctx || initialized) return;

        initialized = true;

        resize();

        canvas.addEventListener("pointerup", handlePointer);
        window.addEventListener("resize", resize);

        animationFrame = requestAnimationFrame(draw);
    }

    function destroy() {
        if (!initialized) return;

        initialized = false;

        cancelAnimationFrame(animationFrame);

        canvas?.removeEventListener("pointerup", handlePointer);
        window.removeEventListener("resize", resize);

        closeMessage();
    }

    return {
        initialize,
        closeMessage,
        destroy
    };
})();

window.initializeMemories = () => Memories.initialize();
window.closeMemoryMessage = () => Memories.closeMessage();
window.destroyMemories = () => Memories.destroy();
