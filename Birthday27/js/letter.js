
const Letter = (() => {
    const $ = (id) => document.getElementById(id);

    let timeoutIds = [];
    let showing = false;

    const paragraphs = [
        "Happy 16th Birthday, Jaidaa!",

        "I don't think a birthday message could ever fully express how much someone can mean to another person. I'm genuinely grateful that our paths crossed and that I got to know you.",

        "Some people make life a little brighter just by being themselves, and I'm glad I got to know you.",

        "I hope this new chapter brings you happiness, beautiful memories, new adventures, and everything you've been wishing for.",

        "Never forget how special you are, and never stop being yourself.",

        "You deserve a year as wonderful as the person you are."
    ];

    const ending =
        "Here's to 16, and to all the beautiful things still waiting for you. ❤️";

    function wait(ms) {
        return new Promise(resolve => {
            const id = setTimeout(resolve, ms);
            timeoutIds.push(id);
        });
    }

    async function show() {
        if (showing) return;

        showing = true;

        const content = $("letter-content");
        const endingElement = $("letter-ending");

        if (!content || !endingElement) {
            showing = false;
            return;
        }

        content.innerHTML = "";
        endingElement.textContent = "";
        endingElement.classList.remove("visible");

        // Opening line.
        const opening = document.createElement("p");

        opening.textContent =
            "After all the stars, butterflies, and little pieces of this universe, there's something I wanted to tell you.";

        content.appendChild(opening);

        await wait(1200);
        opening.classList.add("visible");

        await wait(1800);

        // Reveal each paragraph.
        for (const text of paragraphs) {
            const paragraph = document.createElement("p");

            paragraph.textContent = text;
            content.appendChild(paragraph);

            await wait(500);
            paragraph.classList.add("visible");

            await wait(1700);
        }

        // Reveal the ending.
        await wait(1000);

        endingElement.textContent = ending;
        endingElement.classList.add("visible");

        // Give the reader time before the final scene.
        await wait(12000);

        window.showFinalScene?.();

        showing = false;
    }

    function reset() {
        timeoutIds.forEach(clearTimeout);
        timeoutIds = [];
        showing = false;

        const content = $("letter-content");
        const endingElement = $("letter-ending");

        if (content) content.innerHTML = "";

        if (endingElement) {
            endingElement.textContent = "";
            endingElement.classList.remove("visible");
        }
    }

    return {
        show,
        reset
    };
})();

window.showBirthdayLetter = Letter.show;
window.resetBirthdayLetter = Letter.reset;
