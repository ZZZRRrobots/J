

/* =================================
   JAIDAA BIRTHDAY 2027
   CINEMATIC BIRTHDAY REVEAL
================================= */

const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));


async function playBirthdayReveal() {
    const universe = document.getElementById("universe");
    const countdownScene = document.getElementById("countdown-scene");
    const birthdayScene = document.getElementById("birthday-scene");

    if (!universe || !countdownScene || !birthdayScene) return;

    const button = document.getElementById("unlock-button");
    button.disabled = true;

    // Create the transition layer
    const layer = document.createElement("div");
    layer.id = "birthday-transition";
    universe.appendChild(layer);

    // Phase 1: Everything gets sucked inward
    countdownScene.classList.add("suction");

    const characters = document.querySelectorAll(".ascii-char");

    characters.forEach((char, index) => {
        char.style.setProperty("--delay", `${Math.random() * 0.6}s`);
        char.classList.add("sucked-in");
    });

    await sleep(1600);

    // Phase 2: Central explosion
    layer.classList.add("explosion");

    const explosionCharacters = "@#*+.:01%&$";
    
    for (let i = 0; i < 180; i++) {
        const particle = document.createElement("span");

        particle.className = "explosion-char";
        particle.textContent =
            explosionCharacters[
                Math.floor(Math.random() * explosionCharacters.length)
            ];

        const angle = Math.random() * Math.PI * 2;
        const distance = 100 + Math.random() * 450;

        particle.style.setProperty(
            "--x",
            `${Math.cos(angle) * distance}px`
        );

        particle.style.setProperty(
            "--y",
            `${Math.sin(angle) * distance}px`
        );

        particle.style.animationDelay = `${Math.random() * 0.4}s`;

        layer.appendChild(particle);
    }

    await sleep(1300);

    // Phase 3: ASCII rain
    layer.innerHTML = "";
    layer.classList.remove("explosion");
    layer.classList.add("ascii-rain");

    const rainCharacters = "01@#$%&*+.:";

    for (let i = 0; i < 65; i++) {
        const column = document.createElement("span");

        column.className = "rain-column";

        let text = "";

        for (let j = 0; j < 18; j++) {
            text += rainCharacters[
                Math.floor(Math.random() * rainCharacters.length)
            ] + "\n";
        }

        column.textContent = text;
        column.style.left = `${(i / 65) * 100}%`;
        column.style.animationDelay = `${Math.random() * 1.5}s`;
        column.style.animationDuration = `${1.5 + Math.random() * 2}s`;

        layer.appendChild(column);
    }

    await sleep(2500);

    // Phase 4: HAPPY SWEET 16
    layer.innerHTML = "";
    layer.className = "birthday-title";

    const title = document.createElement("pre");

    title.textContent = `
  _   _   ___   ___   ___  __   __
 | | | | / _ \\ | _ \\ | _ \\ \\ \\ / /
 | |_| || (_) ||  _/ |   /  \\ V /
  \\___/  \\___/ |_|   |_|_\\   |_|

  ____  __        __   ___   ___
 / ___| \\ \\      / /  | __| | __|
 \\___ \\  \\ \\ /\\ / /   | _|  | _|
  ___) |  \\ V  V /    | |___| |___
 |____/    \\_/\\_/     |_____|_____|

             1 6
    `;

    layer.appendChild(title);

    await sleep(3500);

    // Phase 5: Prepare for butterfly scene
    birthdayScene.hidden = false;
    birthdayScene.classList.add("scene-enter");

    layer.classList.add("title-fade");

    await sleep(1200);

    layer.remove();

    // Remove the old countdown scene
    countdownScene.hidden = true;

    return true;
}
