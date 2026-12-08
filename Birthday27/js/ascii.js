

/* =================================
   JAIDAA BIRTHDAY 2027
   ASCII ART ENGINE
================================= */

// ASCII JAIDAA
const jaidaaArt = `
     _   _    _    ___   ___   _   _ 
    | | / \\  | |  |_ _| / _ \\  / \\ / \\
    | |/ _ \\ | |   | | | | | |/ _ \\\\_/
    | / ___ \\| |___| | | |_| / ___ \\
    |_/_/   \\_\\_____|___|\\___/_/   \\_\\
`;

// ASCII Flower
const flowerArt = `
          .-.
       .-(   )-.
      (    *    )
       '-(   )-'
          '-'
           |
       \\   |   /
        \\  |  /
         \\ | /
          \\|/
           |
          / \\
         /   \\
`;

// Background character collection
const backgroundCharacters = [
    ".", "*", "+", ":", "'", "`",
    "0", "1", "#", "@", "%", "&",
    "~", "^", "·", "°"
];

// Generate random background characters
function generateAsciiBackground() {
    const background = document.getElementById("ascii-background");

    if (!background) return;

    background.innerHTML = "";

    const totalCharacters = window.innerWidth < 600 ? 90 : 180;

    for (let i = 0; i < totalCharacters; i++) {
        const character = document.createElement("span");

        character.className = "ascii-char";

        character.textContent =
            backgroundCharacters[
                Math.floor(Math.random() * backgroundCharacters.length)
            ];

        character.style.left = Math.random() * 100 + "%";
        character.style.top = Math.random() * 100 + "%";

        character.style.opacity = (Math.random() * 0.5 + 0.1).toFixed(2);
        character.style.fontSize = (Math.random() * 8 + 8) + "px";

        background.appendChild(character);
    }
}

// Initialize ASCII artwork
function initializeAscii() {
    const name = document.getElementById("ascii-name");
    const flower = document.getElementById("ascii-flower");

    if (name) name.textContent = jaidaaArt;
    if (flower) flower.textContent = flowerArt;

    generateAsciiBackground();
}

// Regenerate background on resize
let resizeTimeout;

window.addEventListener("resize", () => {
    clearTimeout(resizeTimeout);

    resizeTimeout = setTimeout(() => {
        generateAsciiBackground();
    }, 250);
});
