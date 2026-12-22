import { getProjectBySlug } from "../../data/projects.js";
import { repoImages } from "../../data/repo-images.js";
import { asset, initTabs, pictureFor, siteProfile, teamLabel, tintFor } from "./site.js";

const project = getProjectBySlug(document.body.dataset.projectSlug);
const page = document.getElementById("main-content");
const images = project ? collectImages() : [];
const videoId = (src) => src.match(/img\.youtube\.com\/vi\/([^/]+)/)?.[1];
const plain = (text) => String(text || "").replace(/"/g, "&quot;");

if (project) {
  render();
} else {
  page.innerHTML = `<section class="section"><h1>Project not found</h1><p class="actions"><a class="btn" href="../portfolio.html">See all projects</a></p></section>`;
}

// Hero first, then hand-picked images, then the ones imported from the repository.
function collectImages() {
  const hidden = project.hiddenImages || [];
  const all = [
    { src: project.heroImage, caption: project.title },
    { src: project.thumbnail, caption: project.title },
    ...(project.gallery || []),
    ...(repoImages[project.slug] || []).filter((item) => item?.src && !hidden.some((part) => item.src.includes(part)))
  ].filter((item) => item?.src);
  return all.filter((item, i) => i === all.findIndex((other) => other.src === item.src));
}

function captionOf(item) {
  const text = String(item.caption || item.alt || "")
    .replace(/^Imported from repository:\s*/i, "")
    .replace(/^[\w-]+\s+repo image:\s*/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\.(png|jpe?g|gif|webp)$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function words(text) {
  return (String(text || "").toLowerCase().match(/[a-z]{4,}/g) || []).map((word) => word.replace(/s$/, ""));
}

// Give each step the image whose caption shares the most words with it. An
// image is used once. A `figure` path in data/projects.js always wins.
function matchFigures(steps) {
  const chosen = new Map();
  const used = new Set([0]);
  steps.forEach((step) => {
    const index = step.figure ? images.findIndex((item) => item.src === step.figure) : -1;
    if (index >= 0) {
      chosen.set(step, index);
      used.add(index);
    }
  });
  const scores = [];
  steps.filter((step) => !chosen.has(step)).forEach((step) => {
    const title = new Set(words(step.title));
    const body = new Set(words(step.body));
    images.forEach((item, index) => {
      const score = [...new Set(words(`${item.src.split("/").pop()} ${captionOf(item)}`))]
        .reduce((sum, word) => sum + (title.has(word) ? 3 : body.has(word) ? 1 : 0), 0);
      if (score > 1) scores.push({ step, index, score });
    });
  });
  scores.sort((a, b) => b.score - a.score).forEach(({ step, index }) => {
    if (!chosen.has(step) && !used.has(index)) {
      chosen.set(step, index);
      used.add(index);
    }
  });
  return chosen;
}

function zoom(index, className = "") {
  const item = images[index];
  const label = videoId(item.src) ? "Watch the video" : `Enlarge: ${captionOf(item)}`;
  return `<button type="button" class="zoom" data-image="${index}" aria-label="${plain(label)}"><img class="${className}" src="${asset(item.src)}" alt="${plain(item.alt || captionOf(item))}"${index ? ' loading="lazy"' : ""}></button>`;
}

function render() {
  document.title = `${project.title} | ${siteProfile.name}`;
  const links = project.links || {};
  const external = (href, label, extra = "") =>
    href ? `<a class="btn${extra}" href="${href}" target="_blank" rel="noreferrer">${label}</a>` : "";
  const actions = [
    links.tool ? `<a class="btn btn-solid" href="${links.tool.href}">${links.tool.label.replace(/^Open G/, "Open the g").replace("Calculator", "calculator")}</a>` : "",
    external(links.website, "Project website", links.tool ? "" : " btn-solid"),
    external(links.repo, "Files on GitHub")
  ].join("");

  const process = project.process || [];
  const highlights = project.technicalHighlights || [];
  const figures = matchFigures([...process, ...highlights]);
  const steps = (items) => items
    .map((step) => `<div class="step"><div><h3>${step.title}</h3><p>${step.body}</p></div>${
      figures.has(step) ? `<figure>${zoom(figures.get(step))}<figcaption>${captionOf(images[figures.get(step)])}</figcaption></figure>` : ""
    }</div>`)
    .join("");
  const prose = (items = []) => items.map((text) => `<p>${text}</p>`).join("");
  const list = (items = []) => `<ul class="lines">${items.map((text) => `<li>${text}</li>`).join("")}</ul>`;
  const picture = pictureFor(project);

  const tabs = [
    {
      id: "overview", label: "Overview", body: `
        <section class="case-hero${picture.src ? "" : " no-image"}${picture.cut ? " cut" : ""}">
          <div>
            <h1>${project.title}</h1>
            <p>${project.subtitle}</p>
            <p class="meta">${teamLabel(project)}, ${project.year}<br>${project.status}</p>
            ${actions ? `<div class="actions">${actions}</div>` : ""}
          </div>
          ${picture.src ? `<img class="${picture.whole ? "whole" : ""}" src="${asset(picture.src)}" alt="${plain(picture.alt)}">` : ""}
        </section>`
    },
    {
      id: "background", label: "Background", has: project.overview, body: `<div class="columns">
        <div><h2>What it is</h2><div class="prose">${prose(project.overview)}</div></div>
        <div><h2>Why I made it</h2><div class="prose">${prose(project.problem)}</div></div></div>`
    },
    {
      id: "my-part", label: "My part", has: project.role, body: `<div class="columns">
        <div><h2>What I did</h2>${list(project.role)}</div>
        <div><h2>Built with</h2>${list(project.tools)}</div></div>`
    },
    { id: "process", label: "Process", has: process, body: `<h2>How the design evolved</h2>${steps(process)}` },
    { id: "details", label: "Details", has: highlights, body: `<h2>Engineering details</h2>${steps(highlights)}` },
    {
      id: "lessons", label: "Lessons", has: [...(project.lessonsLearned || []), ...(project.futureWork || [])], body: `<div class="columns">
        ${project.lessonsLearned?.length ? `<div><h2>What I learned</h2>${list(project.lessonsLearned)}</div>` : ""}
        ${project.futureWork?.length ? `<div><h2>What comes next</h2>${list(project.futureWork)}</div>` : ""}</div>`
    },
    { id: "images", label: "Images", has: images, body: `<h2>Images</h2><ul class="grid">${images.map((_, i) => `<li>${zoom(i)}</li>`).join("")}</ul>` }
  ].filter((tab) => !tab.has || tab.has.length);

  page.style.setProperty("--tint", tintFor(project.slug));
  page.innerHTML = `
    <nav class="tabs" id="tabs" aria-label="${plain(project.title)}"><a class="back" href="../portfolio.html#${project.slug}">All work</a>${tabs
      .map((tab) => `<a href="#${tab.id}">${tab.label}</a>`)
      .join("")}</nav>
    ${tabs.map((tab) => `<div data-panel="${tab.id}"${tab.id === "overview" ? "" : ' class="section"'} hidden>${tab.body}</div>`).join("")}`;
  initTabs(page.querySelector(".tabs"), [...page.querySelectorAll("[data-panel]")]);

  page.addEventListener("click", (event) => {
    const button = event.target.closest("[data-image]");
    if (button) openImage(Number(button.dataset.image));
  });
}

function openImage(index) {
  const video = videoId(images[index].src);
  if (video) {
    window.open(`https://www.youtube.com/watch?v=${video}`, "_blank", "noopener,noreferrer");
    return;
  }
  const stills = images.filter((item) => !videoId(item.src));
  let at = stills.indexOf(images[index]);
  const viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.setAttribute("aria-label", "Image viewer");
  viewer.innerHTML = `<header><button type="button" data-step="-1">Previous</button><button type="button" data-close>Close</button><button type="button" data-step="1">Next</button></header><img alt=""><p aria-live="polite"></p>`;
  const show = (step) => {
    at = (at + step + stills.length) % stills.length;
    viewer.querySelector("img").src = asset(stills[at].src);
    viewer.querySelector("p").textContent = `${captionOf(stills[at])} (${at + 1} of ${stills.length})`;
  };
  viewer.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) viewer.close();
    const step = event.target.closest("[data-step]");
    if (step) show(Number(step.dataset.step));
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(-1);
    if (event.key === "ArrowRight") show(1);
  });
  viewer.addEventListener("close", () => viewer.remove());
  document.body.append(viewer);
  viewer.showModal();
  show(0);
}
