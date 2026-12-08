

const Memories = (() => {
    let canvas;
    let ctx;
    let width = 0;
    let height = 0;
    let animationId;
    let stars = [];
    let selectedStar = null;
    let lastFrame = 0;

    const messages = [
        {
            title: "A LITTLE WISH",
            text: "May this year bring you countless reasons to smile."
        },
        {
            title: "A LITTLE REMINDER",
            text: "Never forget how much light you bring into the world."
        },
        {
            title: "NEW ADVENTURES",
            text: "There are so many beautiful memories still waiting to be made."
        },
        {
            title: "SOMETHING SPECIAL",
            text: "Some people make ordinary moments feel unforgettable."
        },
        {
            title: "YOUR NEW CHAPTER",
            text: "May sixteen be filled with happiness, surprises, and wonderful discoveries."
        },
        {
            title: "ONE LAST WISH",
            text: "I hope life gives you more beautiful moments than you can count."
        }
    ];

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

        createStars();
    }

    function createStars() {
        stars = [];

        const centerX = width / 2;
        const centerY = height / 2;

        const radiusX = Math.min(width * 0.38, 260);
        const radiusY = Math.min(height * 0.28, 180);

        messages.forEach((message, index) => {
            const angle =
                (index / messages.length) * Math.PI * 2 -
                Math.PI / 2;

            stars.push({
                x: centerX + Math.cos(angle) * radiusX,
                y: centerY + Math.sin(angle) * radiusY,
                radius: random(3, 5),
                phase: random(0, Math.PI * 2),
                message,
                index
            });
        });

        // Additional background stars.
        for (let i = 0; i < 75; i++) {
            stars.push({
                x: random(0, width),
                y: random(0, height),
                radius: random(0.5, 1.7),
                phase: random(0, Math.PI * 2),
                background: true
            });
        }
    }

    function drawConnections(time) {
        const mainStars = stars.filter(star => !star.background);

        ctx.lineWidth = 0.8;
        ctx.strokeStyle = "rgba(190, 160, 230, 0.22)";

        ctx.beginPath();

        mainStars.forEach((star, index) => {
            const next = mainStars[(index + 1) % mainStars.length];

            ctx.moveTo(star.x, star.y);
            ctx.lineTo(next.x, next.y);
        });

        ctx.stroke();

        // A faint central glow.
        const glow = ctx.createRadialGradient(
            width / 2, height / 2, 0,
            width / 2, height / 2, 170
        );

        glow.addColorStop(0, "rgba(120, 90, 180, 0.09)");
        glow.addColorStop(1, "rgba(120, 90, 180, 0)");

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
    }

    function drawStar(star, time) {
        const pulse =
            0.65 + Math.sin(time * 0.002 + star.phase) * 0.35;

        const radius = star.radius * pulse;

        ctx.beginPath();
        ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);

        ctx.fillStyle = star.background
            ? `rgba(210, 195, 255, ${0.25 + pulse * 0.35})`
            : `rgba(255, 235, 255, ${0.65 + pulse * 0.35})`;

        ctx.shadowBlur = star.background ? 3 : 18;
        ctx.shadowColor = "#d6aaff";
        ctx.fill();

        ctx.shadowBlur = 0;

        if (!star.background) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, 12, 0, Math.PI * 2);

            ctx.strokeStyle = "rgba(220, 190, 255, 0.13)";
            ctx.stroke();
        }

        if (selectedStar === star) {
            ctx.beginPath();
            ctx.arc(star.x, star.y, 19 + pulse * 5, 0, Math.PI * 2);

            ctx.strokeStyle = "rgba(255, 225, 255, 0.65)";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    function render(time) {
        if (!ctx) return;

        if (time - lastFrame < 33) {
            animationId = requestAnimationFrame(render);
            return;
        }

        lastFrame = time;

        ctx.clearRect(0, 0, width, height);

        drawConnections(time);

        stars.forEach(star => {
            drawStar(star, time);
        });

        animationId = requestAnimationFrame(render);
    }

    function showMessage(star) {
        const panel = document.getElementById("memory-message");
        const title = document.getElementById("memory-title");
        const text = document.getElementById("memory-text");

        if (!panel || !title || !text) return;

        selectedStar = star;

        title.textContent = star.message.title;
        text.textContent = star.message.text;

        panel.classList.add("visible");
    }

    function handlePointer(event) {
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const star = stars.find(item => {
            if (item.background) return false;

            const distance = Math.hypot(
                item.x - x,
                item.y - y
            );

            return distance < 28;
        });

        if (star) {
            showMessage(star);
        }
    }

    function closeMessage() {
        const panel = document.getElementById("memory-message");

        if (panel) {
            panel.classList.remove("visible");
        }

        selectedStar = null;
    }

    function initialize() {
        canvas = document.getElementById("memory-canvas");

        if (!canvas) {
            console.warn("Memory canvas not found.");
            return;
        }

        ctx = canvas.getContext("2d");

        resize();

        canvas.addEventListener("pointerup", handlePointer);
        window.addEventListener("resize", resize);

        animationId = requestAnimationFrame(render);
    }

    function destroy() {
        cancelAnimationFrame(animationId);

        if (canvas) {
            canvas.removeEventListener("pointerup", handlePointer);
        }

        window.removeEventListener("resize", resize);
        closeMessage();
    }

    return {
        initialize,
        closeMessage,
        destroy
    };
})();

window.initializeMemories = Memories.initialize;
window.closeMemoryMessage = Memories.closeMessage;
window.destroyMemories = Memories.destroy;
