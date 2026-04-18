const scene = document.querySelector(".throne-scene");
const king = document.getElementById("king");
const speech = document.getElementById("kingSpeech");

if (scene && king && speech) {
  setTimeout(() => {
    scene.classList.add("open");
  }, 350);

  setTimeout(() => {
    king.classList.add("arrive");
  }, 1100);

  setTimeout(() => {
    speech.classList.remove("hidden");
  }, 2600);
}
