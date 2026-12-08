
const Countdown = (() => {

    const TARGET_DATE = new Date(
        "2027-06-03T00:00:00+03:00"
    ).getTime();

    let interval = null;
    let completed = false;

    const IDS = ["days", "hours", "minutes", "seconds"];

    function getElements() {
        return {
            days: document.getElementById("days"),
            hours: document.getElementById("hours"),
            minutes: document.getElementById("minutes"),
            seconds: document.getElementById("seconds")
        };
    }

    function updateAscii(element) {
        if (
            element &&
            typeof window.renderAsciiText === "function"
        ) {
            window.renderAsciiText(
                element,
                element.textContent.trim(),
                {
                    step: 4,
                    fontFamily: "Georgia, serif"
                }
            );
        }
    }

    function setDisplay(days, hours, minutes, seconds) {
        const elements = getElements();

        const values = {
            days: String(days).padStart(3, "0"),
            hours: String(hours).padStart(2, "0"),
            minutes: String(minutes).padStart(2, "0"),
            seconds: String(seconds).padStart(2, "0")
        };

        IDS.forEach(id => {
            const element = elements[id];

            if (!element) return;

            element.textContent = values[id];
            updateAscii(element);
        });
    }

    function updateDisplay() {
        const remaining = TARGET_DATE - Date.now();

        if (remaining <= 0) {
            setDisplay(0, 0, 0, 0);
            complete();
            return;
        }

        const days = Math.floor(
            remaining / 86400000
        );

        const hours = Math.floor(
            (remaining % 86400000) / 3600000
        );

        const minutes = Math.floor(
            (remaining % 3600000) / 60000
        );

        const seconds = Math.floor(
            (remaining % 60000) / 1000
        );

        setDisplay(days, hours, minutes, seconds);
    }

    function complete() {
        if (completed) return;

        completed = true;

        if (interval !== null) {
            clearInterval(interval);
            interval = null;
        }

        const countdown = document.getElementById("countdown");
        const message = document.getElementById("countdown-message");

        if (countdown) {
            countdown.classList.add("countdown-complete");
        }

        if (message) {
            message.textContent = "THE WAIT IS OVER.";
            message.classList.add("visible");
        }

        window.dispatchEvent(
            new CustomEvent("birthday:started")
        );
    }

    function initialize() {
        destroy();

        completed = false;

        const countdown = document.getElementById("countdown");

        if (countdown) {
            countdown.classList.remove("countdown-complete");
        }

        updateDisplay();

        if (!completed) {
            interval = setInterval(updateDisplay, 1000);
        }
    }

    function destroy() {
        if (interval !== null) {
            clearInterval(interval);
            interval = null;
        }
    }

    return {
        initialize,
        destroy
    };

})();

window.initializeCountdown = Countdown.initialize;
window.destroyCountdown = Countdown.destroy;
