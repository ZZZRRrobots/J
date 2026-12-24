

export function setupPresent() {
  const gift = document.getElementById("giftBtn");
  const hint = document.getElementById("giftHint");
  const reveal = document.getElementById("giftReveal");
  const continueBtn = document.getElementById("giftContinue");

  let opened = false;

  gift.addEventListener("click", () => {
    if (opened) return;

    opened = true;

    gift.classList.add("opened");
    hint.textContent = "A little something, just for you...";

    setTimeout(() => {
      gift.style.display = "none";
      hint.style.display = "none";
      reveal.classList.add("visible");
    }, 650);
  });

  continueBtn.addEventListener("click", () => {
    document.dispatchEvent(new CustomEvent("next-scene"));
  });
}
