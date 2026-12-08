

/* =================================
   JAIDAA BIRTHDAY 2027
   LIVING ASCII UNIVERSE
================================= */

function initializeUniverse() {
    const characters = document.querySelectorAll(".ascii-char");

    characters.forEach((character) => {
        // Random movement distance
        const moveX = (Math.random() - 0.5) * 100;
        const moveY = (Math.random() - 0.5) * 100;

        // Random animation timing
        const duration = 5 + Math.random() * 12;
        const delay = Math.random() * -15;

        character.style.setProperty("--move-x", `${moveX}px`);
        character.style.setProperty("--move-y", `${moveY}px`);

        character.style.animationDuration = `${duration}s`;
        character.style.animationDelay = `${delay}s`;

        // Each character moves independently
        character.classList.add("floating");
    });
}

// Subtle mouse movement effect
function initializeParallax() {
    const background = document.getElementById("ascii-background");

    if (!background) return;

    window.addEventListener("pointermove", (event) => {
        const x = (event.clientX / window.innerWidth - 0.5) * 12;
        const y = (event.clientY / window.innerHeight - 0.5) * 12;

        background.style.transform = `translate(${x}px, ${y}px)`;
    });
}
