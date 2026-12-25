
import { createSnowfall } from "./snowfall.js";
import { createChristmasTree } from "./tree.js";
import { setupPresent } from "./presents.js";
import { setupEffects } from "./effects.js";

const scenes = [...document.querySelectorAll(".scene")];

let currentScene = 0;
let treeCleanup = null;

function stopTree() {
  if (treeCleanup) {
    treeCleanup();
    treeCleanup = null;
  }
}

function showScene(index) {
  if (index < 0 || index >= scenes.length) return;

  stopTree();

  scenes[currentScene].classList.remove("active");

  currentScene = index;

  scenes[currentScene].classList.add("active");

  if (index === 2) {
    const canvas = document.getElementById("treeCanvas");
    treeCleanup = createChristmasTree(canvas);
  }
}

function nextScene() {
  showScene(currentScene + 1);
}

document.getElementById("startBtn").addEventListener("click", nextScene);

document.querySelectorAll(".next-scene").forEach(button => {
  button.addEventListener("click", nextScene);
});

document.addEventListener("next-scene", nextScene);

document.getElementById("replayBtn").addEventListener("click", () => {
  stopTree();

  const gift = document.getElementById("giftBtn");
  const hint = document.getElementById("giftHint");
  const reveal = document.getElementById("giftReveal");

  gift.style.display = "";
  gift.classList.remove("opened");
  gift.style.transform = "";

  hint.style.display = "";
  hint.textContent = "Tap the present to open it.";

  reveal.classList.remove("visible");

  showScene(0);
});

createSnowfall(document.getElementById("snow"));

setupPresent();
setupEffects();
