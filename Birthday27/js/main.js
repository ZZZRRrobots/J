
document.addEventListener("DOMContentLoaded", () => {
    initializeAscii();
    initializeUniverse();
    initializeParallax();
    initializeCountdown();

    const unlockButton = document.getElementById("unlock-button");

    unlockButton.addEventListener("click", async () => {
        await playBirthdayReveal();
    });
});
