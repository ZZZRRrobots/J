

/* =================================
   JAIDAA BIRTHDAY 2027
   COUNTDOWN SYSTEM
================================= */

// June 3, 2027 — midnight in Egypt (UTC+3)
const birthdayDate = new Date(
    "2027-06-03T00:00:00+03:00"
).getTime();

let countdownInterval = null;

function updateCountdown() {
    const now = Date.now();
    const distance = birthdayDate - now;

    const days = document.getElementById("days");
    const hours = document.getElementById("hours");
    const minutes = document.getElementById("minutes");
    const seconds = document.getElementById("seconds");

    const button = document.getElementById("unlock-button");
    const intro = document.getElementById("intro-text");
    const waiting = document.getElementById("waiting-message");
    const countdown = document.getElementById("countdown-container");

    // Birthday has arrived!
    if (distance <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;

        if (days) days.textContent = "000";
        if (hours) hours.textContent = "00";
        if (minutes) minutes.textContent = "00";
        if (seconds) seconds.textContent = "00";

        if (intro) {
            intro.textContent = "TODAY IS YOUR DAY";
        }

        if (waiting) {
            waiting.textContent = "Your universe is ready...";
        }

        if (countdown) {
            countdown.style.display = "none";
        }

        if (button) {
            button.hidden = false;
        }

        return;
    }

    // Calculate remaining time
    const remainingDays = Math.floor(
        distance / (1000 * 60 * 60 * 24)
    );

    const remainingHours = Math.floor(
        (distance / (1000 * 60 * 60)) % 24
    );

    const remainingMinutes = Math.floor(
        (distance / (1000 * 60)) % 60
    );

    const remainingSeconds = Math.floor(
        (distance / 1000) % 60
    );

    // Update the screen
    if (days) {
        days.textContent = String(remainingDays).padStart(3, "0");
    }

    if (hours) {
        hours.textContent = String(remainingHours).padStart(2, "0");
    }

    if (minutes) {
        minutes.textContent = String(remainingMinutes).padStart(2, "0");
    }

    if (seconds) {
        seconds.textContent = String(remainingSeconds).padStart(2, "0");
    }
}

// Start countdown
function initializeCountdown() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }

    updateCountdown();

    countdownInterval = setInterval(updateCountdown, 1000);
}
