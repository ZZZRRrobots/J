
const Transitions = (() => {
    let running = false;

    const sleep = (ms) =>
        new Promise(resolve => setTimeout(resolve, ms));

    function get(id) {
        return document.getElementById(id);
    }

    function show(id) {
        const element = get(id);
        if (element) element.classList.add("active");
    }

    function hide(id) {
        const element = get(id);
        if (element) element.classList.remove("active");
    }

    function setText(id, text) {
        const element = get(id);
        if (element) element.textContent = text;
    }

    function createBurst() {
        const layer = get("ascii-burst");
        if (!layer) return;

        layer.replaceChildren();

        const characters = "01*.:+✦ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const amount = 100;

        for (let i = 0; i < amount; i++) {
            const particle = document.createElement("span");

            particle.className = "burst-particle";
            particle.textContent =
                characters[Math.floor(Math.random() * characters.length)];

            particle.style.setProperty("--x", `${Math.random() * 100}vw`);
            particle.style.setProperty("--y", `${Math.random() * 100}vh`);
            particle.style.setProperty("--delay", `${Math.random() * 0.6}s`);
            particle.style.setProperty("--angle", `${Math.random() * 360}deg`);

            layer.appendChild(particle);
        }
    }

    function createBirthdayText() {
        const container = get("birthday-title");
        if (!container) return;

        container.replaceChildren();

        const text = "HAPPY SWEET 16";

        for (const character of text) {
            const span = document.createElement("span");

            span.className = "birthday-character";
            span.textContent = character === " " ? "\u00a0" : character;

            container.appendChild(span);
        }
    }

    async function pullEverythingInward() {
        document.body.classList.add("universe-collapse");
        await sleep(1800);
    }

    async function explodeIntoCharacters() {
        createBurst();
        show("ascii-burst");

        document.body.classList.remove("universe-collapse");
        document.body.classList.add("universe-explosion");

        await sleep(1600);

        hide("ascii-burst");
        document.body.classList.remove("universe-explosion");
    }

    async function assembleBirthdayTitle() {
        createBirthdayText();
        show("birthday-title");

        const characters = document.querySelectorAll(
            ".birthday-character"
        );

        characters.forEach((character, index) => {
            character.style.setProperty(
                "--character-delay",
                `${index * 0.12}s`
            );

            character.classList.add("assemble");
        });

        await sleep(3200);
    }

    async function transformIntoButterflies() {
        const title = get("birthday-title");

        if (title) {
            title.classList.add("title-dissolve");
        }

        await sleep(900);

        if (title) {
            title.classList.remove("active");
        }

        show("butterfly-canvas");

        if (window.releaseButterflies) {
            window.releaseButterflies(24);
        }

        await sleep(4000);
    }

    async function playBirthdayReveal() {
        if (running) return;

        running = true;

        try {
            await pullEverythingInward();
            await explodeIntoCharacters();
            await assembleBirthdayTitle();
            await transformIntoButterflies();

            // Continue into the photo sequence.
            if (window.startPhotoSequence) {
                await window.startPhotoSequence();
            }
        } catch (error) {
            console.error("Birthday reveal failed:", error);
        } finally {
            running = false;
        }
    }

    return {
        playBirthdayReveal
    };
})();

window.playBirthdayReveal = Transitions.playBirthdayReveal;
