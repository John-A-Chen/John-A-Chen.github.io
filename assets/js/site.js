import { siteProfile } from "../../data/site.js";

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
  "holoassist-ai": "#f3bfd6"
};
// The main picture for each project. "cut" pictures sit on white and blend into the colour.
const home = (name) => `assets/images/home/${name}.webp`;
const pictures = {
  "robo-arm": { src: home("hand-point"), alt: "Robot hand with one finger pointing and three curled" },
  "john-stm": { src: home("desk-cube"), cut: true, alt: "CAD render of the desk cube with its screen and circuit board visible through a clear case" },
  "solid-connections": { src: home("step-tracker"), cut: true, alt: "CAD render of the pink step tracker with its small screen and side connector" },
  "mecanum-wheel-study": { src: home("mecanum-wheel"), cut: true, alt: "CAD render of a mecanum wheel with black angled rollers around a grey hub" },
  "test-bench-vehicle": { src: home("test-bench"), cut: true, alt: "CAD render of the four-wheeled test-bench chassis" },
  "helical-heat-exchanger": { src: home("heat-exchanger"), cut: true, alt: "CAD render of a tube bundle wrapped by a helical baffle" },
  forestguard: { src: "assets/images/projects/forestguard/repo/images/12_gazebo_husky_between_trees.png", alt: "Simulated ground robot driving between trees" },
  "matlab-welding-robot": { src: "assets/images/projects/matlab-welding-robot/repo/media/dsc03374.jpg", alt: "Photo from the welding robot project" }
};
const pictureFor = (project) =>
  pictures[project.slug] || { src: project.heroImage || project.thumbnail, alt: project.title, whole: true };

// Tabs that keep the address in step, so links and the back button work.
export function initTabs(nav, panels, onChange = () => {}, { keepScroll = false } = {}) {
  const links = [...nav.querySelectorAll("a[href^='#']")];
  const show = () => {
    const wanted = decodeURIComponent(window.location.hash.slice(1));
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

const tintFor = (slug) => tints[slug] || "#d5dae6";
const teamLabel = (project) => (project.projectType === "Project" ? "Team project" : "Solo project");

export { siteProfile, root, asset, tintFor, pictureFor, teamLabel };
