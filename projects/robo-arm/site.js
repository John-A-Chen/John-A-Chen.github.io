// Section bar, folding sections and full-size pictures for the robot hand write-ups.
import { followScroll, initFolds } from "../../assets/js/site.js?v=202612231143";

const nav = document.getElementById("tabs");
if (nav?.querySelector("a[href^='#']")) followScroll(nav);
if (document.getElementById("fold-all")) initFolds(document);

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll("video[autoplay]").forEach((video) => { video.autoplay = false; video.pause(); });
}

const box = document.createElement("dialog");
box.id = "lb";
box.innerHTML = '<img alt=""><p></p>';
document.body.append(box);
box.addEventListener("click", () => box.close());
const open = (img) => {
  const big = box.querySelector("img");
  big.src = img.currentSrc || img.src;
  big.alt = img.alt;
  box.querySelector("p").textContent = img.closest("figure").querySelector("figcaption")?.textContent || img.alt;
  box.showModal();
};
document.querySelectorAll("figure img").forEach((img) => {
  img.tabIndex = 0;
  img.setAttribute("role", "button");
  img.setAttribute("aria-label", `Enlarge: ${img.alt}`);
  img.addEventListener("click", () => open(img));
  img.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(img); }
  });
});
