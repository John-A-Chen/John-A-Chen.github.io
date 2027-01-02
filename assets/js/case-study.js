import { getProjectBySlug } from "../../data/projects.js?v=202701022320";
import { repoImages } from "../../data/repo-images.js?v=202701022320";
import { asset, followScroll, initFolds, pictureFor, siteProfile, teamLabel, tintFor } from "./site.js?v=202701022320";

const project = getProjectBySlug(document.body.dataset.projectSlug);
const page = document.getElementById("main-content");
const images = project ? collectImages() : [];
const videoId = (src) => src.match(/img\.youtube\.com\/vi\/([^/]+)/)?.[1];
// `names` in backticks become code.
const code = (text) => String(text || "").replace(/`([^`]+)`/g, "<code>$1</code>");

// Longer image lists start folded to this many.
const previewCount = 12;
const plain = (text) => String(text || "").replace(/"/g, "&quot;");

if (project) {
  render();
} else {
  page.innerHTML = `<section class="section"><h1>This project page is unavailable</h1><p class="actions"><a class="btn" href="../index.html#work">See all projects</a></p></section>`;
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
  // The main pictures only have the project title, so use the written caption when there is one.
  return all
    .filter((item, i) => i === all.findIndex((other) => other.src === item.src))
    .map((item) => all.find((other) => other.src === item.src && other.caption !== project.title) || item);
}

// Only names imported from a repository need tidying. Written captions are used as they are.
function captionOf(item) {
  const written = String(item.caption || item.alt || "");
  if (!/^Imported from repository:/i.test(written)) return written;
  const text = written
    .replace(/^Imported from repository:\s*/i, "")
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
// image is used once. A `figure` path in data/projects.js always wins, and
// `figure: null` leaves a step without a picture.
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
  steps.filter((step) => step.figure === undefined).forEach((step) => {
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

// CAD renders have a version with the backdrop cut away (tools/cad-renders/cutouts.py).
function cutOf(src) {
  const match = src.match(/projects\/([^/]+)\/cad\/([^/]+)\.\w+$/);
  return match && match[1] !== "warman-attempts" ? `assets/images/cut/${match[1]}/${match[2]}.webp` : "";
}

function zoom(index) {
  const item = images[index];
  const label = videoId(item.src) ? "Watch the video" : `Enlarge: ${captionOf(item)}`;
  return `<button type="button" class="zoom${cutOf(item.src) ? " is-cut" : ""}" data-image="${index}" aria-label="${plain(label)}"><img src="${asset(cutOf(item.src) || item.src)}" alt="${plain(item.alt || captionOf(item))}" loading="lazy"></button>`;
}

function render() {
  document.title = `${project.title} | ${siteProfile.name}`;
  const links = project.links || {};
  const external = (href, label, extra = "") =>
    href ? `<a class="btn${extra}" href="${href}" target="_blank" rel="noreferrer">${label}</a>` : "";
  const actions = [
    links.tool ? `<a class="btn btn-solid" href="${links.tool.href}">${links.tool.label.replace(/^Open G/, "Open the g").replace("Calculator", "calculator")}</a>` : "",
    links.calculator ? `<a class="btn" href="${links.calculator.href}">${links.calculator.label}</a>` : "",
    external(links.website, "Project website", links.tool ? "" : " btn-solid"),
    external(links.documentation, "Summary (PDF)"),
    external(links.repo, "Files on GitHub")
  ].join("");

  const process = project.process || [];
  const highlights = project.technicalHighlights || [];
  const figures = matchFigures([...process, ...highlights]);
  const steps = (items) => `<div class="steps">${items
    .map((step) => `<div class="step"><h3>${step.title}</h3><p>${code(step.body)}</p>${
      figures.has(step) ? `<figure>${zoom(figures.get(step))}<figcaption>${captionOf(images[figures.get(step)])}</figcaption></figure>` : ""
    }</div>`)
    .join("")}</div>`;
  const prose = (items = []) => items.map((text) => `<p>${code(text)}</p>`).join("");
  const list = (items = []) => `<ul class="lines">${items.map((text) => `<li>${code(text)}</li>`).join("")}</ul>`;
  const picture = pictureFor(project);

  const part = (title, body) => `<div><h3>${title}</h3>${body}</div>`;

  // Each one is a heading in the write-up and a link in the bar above it.
  // A "chapters" project is a written report: pictures sit inside the text, with no grid at the end.
  const figure = (src) => {
    const index = images.findIndex((item) => item.src === src);
    const item = (project.gallery || []).find((g) => g.src === src) || images[index];
    return index < 0 ? "" : `<figure>${zoom(index)}<figcaption>${captionOf(item)}</figcaption></figure>`;
  };
  const report = (items) => items
    .map((step) => `<div class="chapter"><h3>${step.title}</h3>${prose(step.text)}${
      step.figures?.length ? `<div class="figs">${step.figures.map(figure).join("")}</div>` : ""}</div>`)
    .join("");
  const chapters = (project.chapters || []).map((c) => ({ id: c.id, label: c.label, has: c.parts, body: report(c.parts) }));

  const sections = [
    { id: "background", label: "Background", has: project.overview, body: `<div class="columns">${part("What it is", prose(project.overview))}${part("Why I made it", prose(project.problem))}</div>` },
    { id: "my-part", label: "My part", has: project.role, body: `<div class="columns">${part("What I did", list(project.role))}${part("Built with", list(project.tools))}</div>` },
    ...chapters,
    { id: "process", label: "Process", has: process, body: steps(process) },
    { id: "details", label: project.detailsLabel || "Details", has: highlights, body: steps(highlights) },
    {
      id: "lessons", label: "Lessons", has: [...(project.lessonsLearned || []), ...(project.futureWork || [])], body: `<div class="columns">${
        project.lessonsLearned?.length ? part("What I learned", list(project.lessonsLearned)) : ""}${
        project.futureWork?.length ? part("What comes next", list(project.futureWork)) : ""}</div>`
    },
    { id: "images", label: "Images", has: project.chapters ? [] : images, body: `<ul class="grid" id="all-images">${images.map((_, i) => `<li${i >= previewCount && images.length > previewCount + 3 ? " hidden" : ""}>${zoom(i)}</li>`).join("")}</ul>${
      images.length > previewCount + 3 ? `<button type="button" class="more" aria-controls="all-images">Show all ${images.length} images</button>` : ""}` }
  ].filter((section) => section.has?.length);

  page.style.setProperty("--tint", tintFor(project.slug));
  page.innerHTML = `
    <nav class="tabs" id="tabs" aria-label="${plain(project.title)}"><a class="back" href="../index.html#${project.hidden ? "work" : project.slug}">All work</a><a href="#overview">Overview</a>${sections
      .map((section) => `<a href="#${section.id}">${section.label}</a>`)
      .join("")}</nav>
    <section id="overview" class="case-hero${picture.src ? "" : " no-image"}${picture.cut ? " cut" : ""}">
      <div>
        <h1>${project.title}</h1>
        <p>${project.subtitle}</p>
        <p class="meta">${teamLabel(project)}, ${project.year}<br>${project.status}</p>
        ${actions ? `<div class="actions">${actions}</div>` : ""}
      </div>
      ${picture.src ? `<img class="${picture.whole ? "whole" : ""}" src="${asset(picture.src)}" alt="${plain(picture.alt)}">` : ""}
    </section>
    <article class="doc">
      <header class="doc-bar"><span class="doc-file">${project.slug}.md</span><button type="button" id="fold-all">Fold all</button></header>
      ${sections.map((section) => `<details class="fold" id="${section.id}" open><summary><h2>${section.label}</h2></summary><div class="fold-body">${section.body}</div></details>`).join("")}
    </article>`;
  followScroll(page.querySelector(".tabs"));
  initFolds(page);

  // Pictures close to the panel's shape fill it; the rest are shown whole.
  page.querySelectorAll(".zoom:not(.is-cut) img").forEach((img) => {
    const fit = () => {
      const shape = img.naturalWidth / img.naturalHeight;
      img.classList.toggle("fills", shape > 1.2 && shape < 1.9);
    };
    if (img.complete && img.naturalWidth) fit();
    else img.addEventListener("load", fit, { once: true });
  });

  page.querySelector(".more")?.addEventListener("click", (event) => {
    const waiting = [...page.querySelectorAll("#all-images [hidden]")];
    waiting.forEach((item) => { item.hidden = false; });
    event.currentTarget.remove();
    waiting[0].querySelector("button").focus({ preventScroll: true });
  });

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
  viewer.style.setProperty("--tint", tintFor(project.slug));
  viewer.setAttribute("aria-label", "Image viewer");
  viewer.innerHTML = `<header><button type="button" data-step="-1">Previous</button><button type="button" data-close>Close</button><button type="button" data-step="1">Next</button></header><img alt=""><p aria-live="polite"></p>`;
  const show = (step) => {
    at = (at + step + stills.length) % stills.length;
    const picture = viewer.querySelector("img");
    picture.src = asset(cutOf(stills[at].src) || stills[at].src);
    picture.classList.toggle("is-cut", Boolean(cutOf(stills[at].src)));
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
