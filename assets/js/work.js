import { projects } from "../../data/projects.js?v=202612231200";
import { asset, initTabs, pictureFor, teamLabel, tintFor } from "./site.js?v=202612231200";

// Order on the page. Projects not named here follow at the end.
const order = ["robo-arm", "john-stm", "solid-connections", "mecanum-wheel-study", "holoassist", "holoassist-ai", "self-driving-car", "test-bench-vehicle", "matlab-welding-robot", "forestguard", "helical-heat-exchanger"];
const rank = (project) => (order.includes(project.slug) ? order.indexOf(project.slug) : order.length);
const list = [...projects].sort((a, b) => rank(a) - rank(b));

// Short versions for this page. Other projects use their summary.
const intros = {
  "robo-arm": "Each finger curls all three joints from one linear actuator. I solved the linkage in Python and checked every link with FEA. Four fingers now close in CAD, with the palm and thumb in progress.",
  "john-stm": "A battery-powered clock, timer and desk toy. I designed the circuit board in Altium and the enclosure in SolidWorks. The board has been ordered; bring-up is waiting on the right parts.",
  "solid-connections": "A wearable that counts steps and tells walking from running, tested at under 5% step-count error on one-minute walks and runs. I led integration in a team of four and wrote the routine that classifies walking pace.",
  "mecanum-wheel-study": "I could not afford the $90 set my class was buying, so I designed a mostly printable wheel that students can make themselves. The first print of the rebuilt version is done."
};

const nav = document.getElementById("picker");
const stage = document.getElementById("stage");
nav.innerHTML = list.map((project) => `<li><a href="#${project.slug}">${project.title.split(":")[0]}</a></li>`).join("");
stage.innerHTML = list
  .map((project) => {
    const picture = pictureFor(project);
    return `<article class="show${picture.cut ? " cut" : picture.whole ? " whole" : ""}" data-panel="${project.slug}" style="--tint:${tintFor(project.slug)}" hidden>
      <div class="show-text"><h2>${project.title}</h2><p class="meta">${teamLabel(project)}, ${project.year}</p>
        <p>${intros[project.slug] || project.summary}</p>
        <div class="actions"><a class="btn btn-solid" href="projects/${project.slug}.html">Open project</a></div></div>
      <a class="show-art" href="projects/${project.slug}.html" tabindex="-1" aria-hidden="true"><img src="${asset(picture.src)}" alt="" loading="lazy"></a>
    </article>`;
  })
  .join("");
initTabs(nav, [...stage.children], (id) => {
  // Keep the chosen name in view in the sideways list on phones.
  const link = nav.querySelector(`a[href="#${id}"]`);
  nav.scrollLeft = link.offsetLeft - nav.offsetLeft - 18;
}, { keepScroll: true });

// Work follows the opening screen, so a link to a project scrolls down to it.
const work = document.getElementById("work");
if (window.location.hash.length > 1) {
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
