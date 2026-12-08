
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    console.log("JAIDAA — Birthday Universe 2027");

    const $ = (id) => document.getElementById(id);

    const scenes = {
        home: $("home-section"),
        reveal: $("reveal-section"),
        photos: $("photos-section"),
        memories: $("memories-section"),
        letter: $("letter-section"),
        final: $("final-section")
    };

    let revealStarted = false;
    let memoriesStarted = false;
    let letterStarted = false;

    // --------------------------------
    // Scene controller
    // --------------------------------

    function showScene(name) {
        const target = scenes[name];

        if (!target) {
            console.error(`Unknown scene: ${name}`);
            return false;
        }

        Object.entries(scenes).forEach(([key, scene]) => {
            if (!scene) return;

            const isActive = key === name;

            scene.classList.toggle("active", isActive);
            scene.classList.remove("fade-out");
        });

        console.log("Scene:", name);

        return true;
    }

    // --------------------------------
    // Initialize systems
    // --------------------------------

    function initializeSystems() {
        const systems = [
            ["ASCII", window.initializeAscii],
            ["Flower", window.initializeFlower],
            ["Countdown", window.initializeCountdown]
        ];

        systems.forEach(([name, initialize]) => {
            if (typeof initialize !== "function") {
                console.warn(`${name} system is unavailable.`);
                return;
            }

            try {
                initialize();
            } catch (error) {
                console.error(`${name} initialization failed:`, error);
            }
        });
    }

    initializeSystems();

    // --------------------------------
    // Countdown completion
    // --------------------------------

    window.addEventListener("birthday:started", () => {
        const countdown = $("countdown");
        const message = $("countdown-message");
        const unlock = $("unlock-button");

        countdown?.classList.add("hidden");

        if (message) {
            message.textContent = "INITIALIZING SOMETHING SPECIAL...";
            message.classList.add("visible");
        }

        if (unlock) {
            unlock.classList.remove("visible");
            unlock.disabled = false;
        }

        window.setTimeout(() => {
            if (message) {
                message.classList.remove("visible");
            }

            unlock?.classList.add("visible");
        }, 2500);
    });

    // --------------------------------
    // Birthday reveal
    // --------------------------------

    $("unlock-button")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;

        if (revealStarted) return;

        if (typeof window.playBirthdayReveal !== "function") {
            console.error("Birthday reveal system is unavailable.");
            return;
        }

        revealStarted = true;
        button.disabled = true;

        showScene("reveal");

        try {
            window.initializeButterflies?.();

            await window.playBirthdayReveal();

        } catch (error) {
            console.error("Birthday reveal failed:", error);

            revealStarted = false;
            button.disabled = false;

            showScene("home");
        }
    });

    // --------------------------------
    // Photo sequence
    // --------------------------------

    window.startPhotoSequence = async () => {
        showScene("photos");

        if (typeof window.playBirthdayPhotoSequence === "function") {
            try {
                await window.playBirthdayPhotoSequence();
            } catch (error) {
                console.error("Photo sequence failed:", error);
                window.enterMemories();
            }
        } else {
            console.warn("Photo sequence unavailable. Skipping to memories.");
            window.enterMemories();
        }
    };

    // --------------------------------
    // Memory constellation
    // --------------------------------

    window.enterMemories = () => {
        if (memoriesStarted) return;

        memoriesStarted = true;

        showScene("memories");

        try {
            window.initializeMemories?.();
        } catch (error) {
            console.error("Memory constellation failed:", error);
        }
    };

    // --------------------------------
    // Personal letter
    // --------------------------------

    $("read-letter")?.addEventListener("click", () => {
        if (letterStarted) return;

        letterStarted = true;

        showScene("letter");

        try {
            window.showBirthdayLetter?.();
        } catch (error) {
            console.error("Birthday letter failed:", error);
            letterStarted = false;
        }
    });

    // --------------------------------
    // Close memory message
    // --------------------------------

    $("close-memory")?.addEventListener("click", () => {
        window.closeMemoryMessage?.();
    });

    // --------------------------------
    // Final scene
    // --------------------------------

    window.showFinalScene = () => {
        showScene("final");
    };

    console.log("Birthday universe initialized.");
});
