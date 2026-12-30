import { projects } from "../../data/projects.js?v=i8angle2";
import { asset, initTabs, pictureFor, teamLabel, tintFor } from "./site.js?v=i8angle2";

const hand = document.getElementById("hand");
const motion = document.getElementById("motion");
const updateMotion = () => {
  motion.textContent = hand.paused ? "Play animation" : "Pause animation";
};
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  hand.play().catch(updateMotion);
}
hand.addEventListener("play", updateMotion);
hand.addEventListener("pause", updateMotion);
motion.addEventListener("click", () => {
  if (hand.paused) hand.play().catch(updateMotion);
  else hand.pause();
});
updateMotion();
motion.hidden = false;

// Order on the page. Projects not named here follow at the end.
const order = ["robo-arm", "john-stm", "solid-connections", "mecanum-wheel-study", "holoassist", "holoassist-ai", "self-driving-car", "test-bench-vehicle", "matlab-welding-robot", "forestguard", "helical-heat-exchanger"];
const rank = (project) => (order.includes(project.slug) ? order.indexOf(project.slug) : order.length);
const list = [...projects].sort((a, b) => rank(a) - rank(b));

// Short versions for this page. Other projects use their summary.
const intros = {
  "robo-arm": "I wanted one motor to curl all three joints of a finger. Getting four of them into the palm left very little room for the thumb, so I designed my own 45 mm actuator.",
  "john-stm": "A desk clock and timer that changes when you turn it over, with a touchscreen and wireless charging. The circuit board is designed in Altium, the case in SolidWorks, and its program runs in a simulator. It isn’t built yet.",
  "solid-connections": "A wearable that counts steps and tells walking from running, tested at under 5% step-count error on one-minute walks and runs. I led integration in a team of four and wrote the routine that classifies walking pace.",
  "mecanum-wheel-study": "I could not afford the $90 set my class was buying, so I designed a mostly printable wheel that students can make themselves. The hub plates printed well. I’m still working on the rollers."
};

const nav = document.getElementById("picker");
const stage = document.getElementById("stage");
nav.innerHTML = list.map((project) => `<li><a href="#${project.slug}">${project.title.split(":")[0]}</a></li>`).join("");
stage.innerHTML = list
  .map((project) => {
    const picture = pictureFor(project);
    const art = project.slug === "robo-arm"
      ? `<picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="${asset('assets/images/home/hand-wave.png?v=angle2')}">
          <source type="image/webp" srcset="${asset('assets/images/home/hand-wave.webp?v=angle2')}">
          <img src="${asset('assets/images/home/hand-wave.gif?v=angle2')}" width="640" height="528" alt="" loading="lazy">
        </picture>`
      : `<img src="${asset(picture.src)}" alt="" loading="lazy">`;
    return `<article class="show${picture.cut ? " cut" : picture.whole ? " whole" : ""}" data-panel="${project.slug}" style="--tint:${tintFor(project.slug)}" hidden>
      <div class="show-text"><h2>${project.title}</h2><p class="meta">${teamLabel(project)}, ${project.year}</p>
        <p>${intros[project.slug] || project.summary}</p>
        <div class="actions"><a class="btn btn-solid" href="projects/${project.slug}.html">Open project</a></div></div>
      <a class="show-art" href="projects/${project.slug}.html" tabindex="-1" aria-hidden="true">${art}</a>
    </article>`;
  })
  .join("");
initTabs(nav, [...stage.children], (id) => {
  // Keep the chosen name in view in the sideways list on phones.
  const link = nav.querySelector(`a[href="#${id}"]`);
  nav.scrollLeft = link.offsetLeft - nav.offsetLeft - 18;
}, { keepScroll: true });

// Swipe the project itself. The picker keeps its native sideways scrolling.
const mobile = matchMedia("(max-width: 820px)");
let swipeStart = null;
stage.addEventListener("touchstart", (event) => {
  swipeStart = mobile.matches && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
// Claim horizontal movement before the browser starts a scroll gesture.
stage.addEventListener("touchmove", (event) => {
  if (!swipeStart || !event.cancelable) return;
  const { clientX, clientY } = event.touches[0];
  const dx = Math.abs(clientX - swipeStart.clientX);
  const dy = Math.abs(clientY - swipeStart.clientY);
  if (dx > 8 && dx > 1.5 * dy) event.preventDefault();
  else if (dy > 8) swipeStart = null;
}, { passive: false });
stage.addEventListener("touchcancel", () => {
  swipeStart = null;
});
stage.addEventListener("touchend", (event) => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || event.touches.length || !mobile.matches) return;

  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;

  // A swipe starting on the artwork should never open the project link.
  if (event.cancelable) event.preventDefault();
  const current = nav.querySelector("a[aria-current]").parentElement;
  const next = dx < 0 ? current.nextElementSibling : current.previousElementSibling;
  next?.querySelector("a").click();
}, { passive: false });

// Work follows the opening screen, so a link to a project scrolls down to it.
const work = document.getElementById("work");
nav.addEventListener("click", (event) => {
  if (event.target.closest("a") && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    work.scrollIntoView({ block: "start" });
  }
});
if (window.location.hash === "#work" || list.some(({ slug }) => window.location.hash === "#" + slug)) {
  const land = () => work.scrollIntoView({ behavior: "instant" });
  land();
  const landed = window.scrollY;
  document.fonts?.ready.then(() => { if (window.scrollY === landed) land(); });
}
const menuLink = document.querySelector('.bar nav a[href="#work"]');
new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) menuLink.setAttribute("aria-current", "true");
  else menuLink.removeAttribute("aria-current");
}, { rootMargin: "-50% 0px -50% 0px" }).observe(work);
