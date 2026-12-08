
const Countdown = (() => {
    const TARGET_DATE = new Date("2027-06-03T00:00:00+03:00").getTime();

    let interval = null;
    let completed = false;

    function getElements() {
        return {
            days: document.getElementById("days"),
            hours: document.getElementById("hours"),
            minutes: document.getElementById("minutes"),
            seconds: document.getElementById("seconds")
        };
    }

    function updateDisplay() {
        const remaining = TARGET_DATE - Date.now();

        if (remaining <= 0) {
            complete();
            return;
        }

        const days = Math.floor(remaining / 86400000);
        const hours = Math.floor((remaining % 86400000) / 3600000);
        const minutes = Math.floor((remaining % 3600000) / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);

        const elements = getElements();

        if (elements.days) {
            elements.days.textContent = String(days).padStart(3, "0");
        }

        if (elements.hours) {
            elements.hours.textContent = String(hours).padStart(2, "0");
        }

        if (elements.minutes) {
            elements.minutes.textContent = String(minutes).padStart(2, "0");
        }

        if (elements.seconds) {
            elements.seconds.textContent = String(seconds).padStart(2, "0");
        }
    }

    function complete() {
        if (completed) return;

        completed = true;
        clearInterval(interval);

        const countdown = document.getElementById("countdown");
        const message = document.getElementById("countdown-message");

        if (countdown) {
            countdown.classList.add("countdown-complete");
        }

        if (message) {
            message.textContent = "THE WAIT IS OVER.";
        }

        // Notify the main website that the birthday has arrived.
        window.dispatchEvent(
            new CustomEvent("birthday:started")
        );
    }

    function initialize() {
        if (interval) clearInterval(interval);

        completed = false;
        updateDisplay();

        if (!completed) {
            interval = setInterval(updateDisplay, 1000);
        }
    }

    function destroy() {
        clearInterval(interval);
        interval = null;
    }

    return {
        initialize,
        destroy
    };
})();

window.initializeCountdown = Countdown.initialize;
window.destroyCountdown = Countdown.destroy;
