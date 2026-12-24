

export function setupEffects() {
  const lights = document.querySelectorAll(".forest-lights i");

  lights.forEach((light, index) => {
    light.style.animationDelay = `${index * .2}s`;
  });

  const gift = document.querySelector(".gift");

  if (gift) {
    gift.addEventListener("pointerenter", () => {
      if (!gift.classList.contains("opened")) {
        gift.style.transform = "scale(1.08) rotate(-2deg)";
      }
    });

    gift.addEventListener("pointerleave", () => {
      if (!gift.classList.contains("opened")) {
        gift.style.transform = "";
      }
    });
  }
}
