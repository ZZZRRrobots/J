
document.addEventListener("DOMContentLoaded", () => {
    console.log("JAIDAA — Birthday Universe 2027");

    // Start the background ASCII universe.
    if (window.initializeAscii) {
        window.initializeAscii();
    }

    // Initialize the 3D lily.
    if (window.initializeFlower) {
        window.initializeFlower();
    }

    // Prepare the butterfly canvas.
    if (window.initializeButterflies) {
        window.initializeButterflies();
    }

    // Prepare the interactive memories.
    if (window.initializeMemories) {
        window.initializeMemories();
    }

    // Start the countdown.
    if (window.initializeCountdown) {
        window.initializeCountdown();
    }

    // Birthday unlock button.
    const unlockButton = document.getElementById("unlock-button");

    if (unlockButton) {
        unlockButton.addEventListener("click", async () => {
            unlockButton.disabled = true;
            await window.playBirthdayReveal?.();
            unlockButton.disabled = false;
        });
    }

    // When the countdown reaches zero.
    window.addEventListener("birthday:started", () => {
        const countdown = document.getElementById("countdown");
        const message = document.getElementById("countdown-message");
        const unlock = document.getElementById("unlock-button");

        if (countdown) countdown.classList.add("hidden");

        if (message) {
            message.textContent = "INITIALIZING SOMETHING SPECIAL...";
            message.classList.add("visible");
        }

        setTimeout(() => {
            if (message) message.classList.remove("visible");
            if (unlock) unlock.classList.add("visible");
        }, 2500);
    });

    // Read the letter.
    const letterButton = document.getElementById("read-letter");

    if (letterButton) {
        letterButton.addEventListener("click", () => {
            window.showBirthdayLetter?.();
        });
    }

    // Close a memory message.
    const closeMemory = document.getElementById("close-memory");

    if (closeMemory) {
        closeMemory.addEventListener("click", () => {
            window.closeMemoryMessage?.();
        });
    }

    console.log("Birthday universe initialized.");
});
