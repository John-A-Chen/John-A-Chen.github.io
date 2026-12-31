import { siteProfile } from "../../data/site.js?v=202612311846";

const root = document.body.dataset.root || "";
const asset = (path) => (/^(https?:|data:)/.test(path) ? path : encodeURI(root + path));

document.documentElement.classList.add("js");
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});

// One background colour per project, shared by its cover and its page.
const tints = {
  "robo-arm": "#b9c9ec",
  "john-stm": "#b5dccb",
  "solid-connections": "#f3bfd6",
  "mecanum-wheel-study": "#f3c433",
  "test-bench-vehicle": "#b9c9ec",
  "helical-heat-exchanger": "#f0b48e",
  forestguard: "#b5dccb",
  holoassist: "#b9c9ec",
  "holoassist-ai": "#f3bfd6",
  "self-driving-car": "#f3c433",
  "matlab-welding-robot": "#b5dccb"
};
// The main picture for each project. "cut" pictures have no background and sit on the project's colour.
const home = (name) => `assets/images/home/${name}.webp`;
const cutOut = (name) => `assets/images/cut/${name}.webp`;
const pictures = {
  "robo-arm": { src: "assets/images/home/hand-wave.png?v=angle2", whole: true, alt: "Iteration 8 from the fingertips, showing the knuckle linkages and thumb" },
  "john-stm": { src: cutOut("john-stm/desk-cube"), cut: true, alt: "Render of the ivory desk cube with a coral top, a red pixel heart on its side and 10:09 on its screen" },
  "solid-connections": { src: cutOut("solid-connections/device-assembly-iso"), cut: true, alt: "CAD render of the pink step tracker with its small screen and side connector" },
  "mecanum-wheel-study": { src: cutOut("mecanum-wheel-study/wheel-assembly-latest-iso"), cut: true, alt: "CAD render of a mecanum wheel with black angled rollers around a grey hub" },
  "test-bench-vehicle": { src: cutOut("test-bench-vehicle/chassis-7-iso"), cut: true, alt: "CAD render of the four-wheeled test-bench chassis" },
  "helical-heat-exchanger": { src: cutOut("helical-heat-exchanger/final-assembly-iso"), cut: true, alt: "CAD render of a tube bundle wrapped by a helical baffle" },
  forestguard: { src: "assets/images/projects/forestguard/repo/images/12_gazebo_husky_between_trees.png", alt: "Simulated ground robot driving between trees" },
  "matlab-welding-robot": { src: home("welding-cell"), cut: true, alt: "Render of the simulated cell: a large orange KUKA arm holding work for a UR3e welding arm on a bench" }
};
const pictureFor = (project) =>
  pictures[project.slug] || { src: project.heroImage || project.thumbnail, alt: project.title, whole: true };

// Tabs that keep the address in step, so links and the back button work.
export function initTabs(nav, panels, onChange = () => {}, { keepScroll = false } = {}) {
  const links = [...nav.querySelectorAll("a[href^='#']")];
  const show = () => {
    let wanted = window.location.hash.slice(1);
    try {
      wanted = decodeURIComponent(wanted);
    } catch (error) {
      if (!(error instanceof URIError)) throw error;
      // An invalid fragment can still fall back to the first panel.
    }
    const link = links.find((item) => item.hash.slice(1) === wanted) || links[0];
    const id = link.hash.slice(1);
    links.forEach((item) => (item === link ? item.setAttribute("aria-current", "true") : item.removeAttribute("aria-current")));
    panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== id; });
    onChange(id);
    if (!keepScroll) window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", show);
  show();
}

// The button that folds or unfolds every section of a write-up.
export function initFolds(page) {
  const button = document.getElementById("fold-all");
  const folds = [...page.querySelectorAll(".fold")];
  const label = () => { button.textContent = folds.some((fold) => fold.open) ? "Fold all" : "Unfold all"; };
  button.addEventListener("click", () => {
    const open = !folds.some((fold) => fold.open);
    folds.forEach((fold) => { fold.open = open; });
  });
  folds.forEach((fold) => fold.addEventListener("toggle", label));
}

// Mark the section being read, and keep its link in view when the bar is wider than the screen.
export function followScroll(nav) {
  const links = [...nav.querySelectorAll("a[href^='#']")];
  const targets = links.map((link) => document.getElementById(link.hash.slice(1)));
  let current;
  const update = () => {
    const line = nav.getBoundingClientRect().bottom + 60;
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let at = atEnd ? targets.length - 1 : 0;
    if (!atEnd) targets.forEach((target, i) => { if (target.getBoundingClientRect().top <= line) at = i; });
    if (at === current) return;
    current = at;
    links.forEach((link, i) => (i === at ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    nav.scrollTo({ left: links[at].offsetLeft - nav.clientWidth / 2 + links[at].offsetWidth / 2 });
  };
  // A link to a folded section opens it.
  const reveal = () => {
    const target = targets.find((item) => `#${item.id}` === window.location.hash);
    if (!target) return;
    if (target.matches("details")) target.open = true;
    target.scrollIntoView({ behavior: "instant" });
  };
  links.forEach((link, i) => link.addEventListener("click", () => { if (targets[i].matches("details")) targets[i].open = true; }));
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("hashchange", reveal);
  reveal();
  update();
  // Text changes height when the fonts arrive, so land on the linked section again.
  const landed = window.scrollY;
  document.fonts?.ready.then(() => { if (window.scrollY === landed) reveal(); update(); });
}

const tintFor = (slug) => tints[slug] || "#d5dae6";
const teamLabel = (project) => (project.projectType === "Project" ? "Team project" : "Solo project");

export { siteProfile, root, asset, tintFor, pictureFor, teamLabel };
