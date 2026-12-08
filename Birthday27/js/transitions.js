
const Transitions = (() => {
    const sleep = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

    const $ = (id) => document.getElementById(id);

    let running = false;

    async function pullEverythingInward() {
        document.body.classList.add("universe-collapse");
        await sleep(1600);
    }

    async function explodeIntoCharacters() {
        document.body.classList.remove("universe-collapse");
        document.body.classList.add("universe-explosion");

        const burst = $("ascii-burst");

        if (burst) {
            burst.innerHTML = "";

            const characters = "01*+.:;@#$%&";

            for (let i = 0; i < 140; i++) {
                const particle = document.createElement("span");

                particle.className = "burst-particle";
                particle.textContent =
                    characters[Math.floor(Math.random() * characters.length)];

                particle.style.setProperty(
                    "--x",
                    `${(Math.random() - 0.5) * window.innerWidth * 1.5}px`
                );

                particle.style.setProperty(
                    "--y",
                    `${(Math.random() - 0.5) * window.innerHeight * 1.5}px`
                );

                particle.style.setProperty(
                    "--delay",
                    `${Math.random() * 0.6}s`
                );

                particle.style.setProperty(
                    "--angle",
                    `${Math.random() * 720 - 360}deg`
                );

                burst.appendChild(particle);
            }
        }

        await sleep(2600);
    }

    async function assembleBirthdayTitle() {
        const title = $("birthday-title");

        if (!title) return;

        title.innerHTML = "";

        const text = "HAPPY SWEET 16";

        [...text].forEach((character, index) => {
            const span = document.createElement("span");

            span.className = "birthday-character";
            span.textContent = character === " " ? "\u00A0" : character;

            span.style.animationDelay = `${index * 0.12}s`;

            title.appendChild(span);

            requestAnimationFrame(() => {
                span.classList.add("assemble");
            });
        });

        await sleep(text.length * 120 + 1200);
    }

    async function transformIntoButterflies() {
        const title = $("birthday-title");
        const canvas = $("butterfly-canvas");

        if (title) {
            title.style.transition = "opacity 1.2s ease";
            title.style.opacity = "0";
        }

        if (canvas) {
            canvas.style.opacity = "1";
        }

        window.releaseButterflies?.(24);

        await sleep(3500);
    }

    async function playBirthdayReveal() {
        if (running) return;

        running = true;

        try {
            await pullEverythingInward();
            await explodeIntoCharacters();
            await assembleBirthdayTitle();
            await transformIntoButterflies();

            if (window.startPhotoSequence) {
                await window.startPhotoSequence();
            } else {
                window.enterMemories?.();
            }
        } catch (error) {
            console.error("Reveal animation error:", error);
            throw error;
        } finally {
            running = false;
        }
    }

    return {
        playBirthdayReveal
    };
})();

window.playBirthdayReveal = Transitions.playBirthdayReveal;
