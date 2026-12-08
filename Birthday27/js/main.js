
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

    let revealStarted = false;
    let memoriesStarted = false;
    let letterStarted = false;

    // --------------------------------
    // Scene controller
    // --------------------------------

    function showScene(name) {
        const target = scenes[name];

        if (!target) return;

        Object.entries(scenes).forEach(([key, scene]) => {
            if (!scene) return;

            scene.classList.toggle("active", key === name);
        });

        console.log("Scene:", name);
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
        $("countdown")?.classList.add("hidden");

        const message = $("countdown-message");
        const unlock = $("unlock-button");

        if (message) {
            message.textContent =
                "INITIALIZING SOMETHING SPECIAL...";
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

    $("unlock-button")?.addEventListener("click", async (event) => {
        const button = event.currentTarget;

        if (revealStarted) return;

        revealStarted = true;
        button.disabled = true;

        showScene("reveal");

        window.initializeButterflies?.();

        try {
            await window.playBirthdayReveal?.();
        } catch (error) {
            console.error("Birthday reveal failed:", error);
            revealStarted = false;
            button.disabled = false;
        }
    });

    // --------------------------------
    // Multi-photo sequence
    // --------------------------------

    window.startPhotoSequence = async () => {
        showScene("photos");
        await window.playBirthdayPhotoSequence?.();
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
    // Personal letter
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
