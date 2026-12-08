

const Letter = (() => {
    let timeoutIds = [];
    let isShowing = false;

    const LETTER = [
        "Happy 16th Birthday, Jaidaa!",
        "",
        "I don't think a birthday message could ever fully express how much someone can mean to another person. I'm genuinely grateful that our paths crossed and that I got to know you.",
        "",
        "Some people make life a little brighter just by being themselves, and I'm glad I got to know you.",
        "",
        "I hope this new chapter brings you happiness, beautiful memories, new adventures, and everything you've been wishing for.",
        "",
        "Never forget how special you are, and never stop being yourself.",
        "",
        "You deserve a year as wonderful as the person you are.",
        "",
        "Here's to 16, and to all the beautiful things still waiting for you. ❤️"
    ];

    function wait(ms) {
        return new Promise(resolve => {
            const id = setTimeout(resolve, ms);
            timeoutIds.push(id);
        });
    }

    function createParagraph(text) {
        const paragraph = document.createElement("p");
        paragraph.className = "letter-line";
        paragraph.textContent = text;
        return paragraph;
    }

    async function show() {
        if (isShowing) return;

        const container = document.getElementById("letter-content");

        if (!container) {
            console.warn("Letter container not found.");
            return;
        }

        isShowing = true;
        timeoutIds = [];
        container.replaceChildren();

        const opening = document.createElement("p");
        opening.className = "letter-opening";
        opening.textContent =
            "After all the stars, butterflies, and little pieces of this universe, there's something I wanted to tell you.";

        container.appendChild(opening);

        await wait(1800);

        for (const line of LETTER) {
            if (line === "") {
                const spacer = document.createElement("div");
                spacer.className = "letter-space";
                container.appendChild(spacer);
                continue;
            }

            const paragraph = createParagraph(line);
            container.appendChild(paragraph);

            await wait(1100);

            paragraph.classList.add("visible");

            await wait(550);
        }

        const ending = document.getElementById("letter-ending");

        if (ending) {
            ending.classList.add("visible");
        }

        isShowing = false;
    }

    function reset() {
        timeoutIds.forEach(clearTimeout);
        timeoutIds = [];
        isShowing = false;

        const container = document.getElementById("letter-content");

        if (container) {
            container.replaceChildren();
        }

        const ending = document.getElementById("letter-ending");

        if (ending) {
            ending.classList.remove("visible");
        }
    }

    return {
        show,
        reset
    };
})();

window.showBirthdayLetter = Letter.show;
window.resetBirthdayLetter = Letter.reset;
