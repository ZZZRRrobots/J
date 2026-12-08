
document.addEventListener("DOMContentLoaded", () => {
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

    let currentScene = "home";
    let revealStarted = false;
    let memoriesStarted = false;
    let letterStarted = false;

    // --------------------------------
    // Scene controller
    // --------------------------------

    function showScene(name) {
        if (!scenes[name]) {
            console.warn("Unknown scene:", name);
            return;
        }

        Object.entries(scenes).forEach(([key, scene]) => {
            if (!scene) return;

            scene.classList.toggle("active", key === name);
            scene.classList.remove("fade-out");
        });

        currentScene = name;
        console.log("Current scene:", name);
    }

    // --------------------------------
    // Initial systems
    // --------------------------------

    window.initializeAscii?.();
    window.initializeFlower?.();
    window.initializeCountdown?.();

    // --------------------------------
    // Birthday countdown completion
    // --------------------------------

    window.addEventListener("birthday:started", () => {
        const countdown = $("countdown");
        const message = $("countdown-message");
        const unlock = $("unlock-button");

        if (countdown) countdown.classList.add("hidden");

        if (message) {
            message.textContent = "INITIALIZING SOMETHING SPECIAL...";
            message.classList.add("visible");
        }

        setTimeout(() => {
            message?.classList.remove("visible");
            unlock?.classList.add("visible");
        }, 2500);
    });

    // --------------------------------
    // Birthday reveal
    // --------------------------------

    const unlockButton = $("unlock-button");

    unlockButton?.addEventListener("click", async () => {
        if (revealStarted) return;

        revealStarted = true;
        unlockButton.disabled = true;

        showScene("reveal");

        window.initializeButterflies?.();

        try {
            await window.playBirthdayReveal?.();
        } catch (error) {
            console.error("Birthday reveal failed:", error);
            revealStarted = false;
            unlockButton.disabled = false;
        }
    });

    // --------------------------------
    // Photo sequence
    // --------------------------------

    window.startPhotoSequence = async () => {
        showScene("photos");

        if (!window.showBirthdayPhoto ||
            !window.transformPhotoToAscii) {
            console.warn("Photo system is not ready.");
            return;
        }

        window.showBirthdayPhoto(0);
        await window.transformPhotoToAscii();
    };

    // --------------------------------
    // Memories
    // --------------------------------

    window.enterMemories = () => {
        if (memoriesStarted) return;

        memoriesStarted = true;
        showScene("memories");
        window.initializeMemories?.();
    };

    // --------------------------------
    // Read personal letter
    // --------------------------------

    $("read-letter")?.addEventListener("click", () => {
        if (letterStarted) return;

        letterStarted = true;
        showScene("letter");
        window.showBirthdayLetter?.();
    });

    // --------------------------------
    // Close memory message
    // --------------------------------

    $("close-memory")?.addEventListener("click", () => {
        window.closeMemoryMessage?.();
    });

    // --------------------------------
    // Final screen
    // --------------------------------

    window.showFinalScene = () => {
        showScene("final");
    };

    console.log("Birthday universe initialized.");
});
