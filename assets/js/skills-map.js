import { disciplines, jobs } from "../../data/skills.js?v=202612252100";

const W = 1280;
const H = 560;
const centres = { mechanical: [370, 370], electronics: [690, 170], robotics: [960, 400] };

function buildGraph(projects) {
  const nodes = [];
  const links = [];
  const byId = new Map();
  const add = (node) => {
    byId.set(node.id, node);
    nodes.push(node);
    return node;
  };
  disciplines.forEach((group) =>
    group.skills.forEach((skill) => {
      const node = add({ id: skill.name, label: skill.name, group: group.id, near: [] });
      skill.proof.forEach((id) => {
        const project = projects.find((item) => item.slug === id);
        if (!project && !jobs[id]) return;
        const proof = byId.get(id) || add({
          id, label: jobs[id] || project.title.split(":")[0], group: "work", near: [],
          href: project ? `projects/${id}.html` : "experience.html"
        });
        node.near.push(proof);
        proof.near.push(node);
        links.push([node, proof]);
      });
    })
  );
  return { nodes, links };
}

// A small force layout. It always starts from the same place, so the map looks
// the same on every visit. Boxes include their labels, so labels never overlap.
function layout({ nodes, links }) {
  const pen = document.createElement("canvas").getContext("2d");
  nodes.forEach((node, i) => {
    const isWork = node.group === "work";
    node.size = isWork ? 13 : 14 + Math.min(node.near.length, 9) * 2.4;
    node.font = isWork ? "500 16px" : "700 18px";
    pen.font = `${node.font} Archivo, "Segoe UI", sans-serif`;
    node.w = node.size + 8 + pen.measureText(node.label).width + 14;
    node.h = Math.max(node.size, 20) + 12;
    const [cx, cy] = centres[node.group] || [W / 2, H / 2];
    node.x = cx + Math.cos(i * 2.4) * (60 + i * 6);
    node.y = cy + Math.sin(i * 2.4) * (40 + i * 4);
  });
  const separate = () => {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ox = (a.w + b.w) / 2 - Math.abs(dx);
        const oy = (a.h + b.h) / 2 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (oy < ox) {
          const push = (oy / 2) * (dy < 0 ? -1 : 1);
          a.y -= push; b.y += push;
        } else {
          const push = (ox / 2) * (dx < 0 ? -1 : 1);
          a.x -= push; b.x += push;
        }
      }
    }
    nodes.forEach((node) => {
      node.x = Math.min(W - node.w / 2, Math.max(node.w / 2, node.x));
      node.y = Math.min(H - node.h / 2, Math.max(node.h / 2, node.y));
    });
  };
  for (let step = 0; step < 420; step += 1) {
    const heat = 1 - step / 420;
    links.forEach(([a, b]) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = ((d - 150) / d) * 0.035 * heat;
      a.x += dx * pull; a.y += dy * pull;
      b.x -= dx * pull; b.y -= dy * pull;
    });
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x || 0.1;
        const dy = (b.y - a.y || 0.1) * 1.5;
        const push = (9000 / (dx * dx + dy * dy + 400)) * heat;
        const d = Math.hypot(dx, dy);
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
    nodes.forEach((node) => {
      const [cx, cy] = centres[node.group] || [W / 2, H / 2];
      const pull = (node.group === "work" ? 0.006 : 0.02) * heat;
      node.x += (cx - node.x) * pull;
      node.y += (cy - node.y) * pull;
    });
    separate();
  }
  // Stretch the settled shape to fill the frame, then clear any last overlaps.
  const spread = (key, size, full) => {
    const low = Math.min(...nodes.map((node) => node[key] - node[size] / 2));
    const high = Math.max(...nodes.map((node) => node[key] + node[size] / 2));
    nodes.forEach((node) => {
      const t = (node[key] - node[size] / 2 - low) / (high - low - node[size]);
      node[key] = node[size] / 2 + t * (full - node[size]);
    });
  };
  spread("x", "w", W);
  spread("y", "h", H);
  for (let i = 0; i < 200; i += 1) separate();
}

export async function initSkillsMap(projects) {
  const map = document.getElementById("map");
  const info = document.getElementById("map-info");
  const list = document.getElementById("skill-list");
  const graph = buildGraph(projects);
  const byName = new Map(graph.nodes.map((node) => [node.id, node]));

  const toggle = document.getElementById("skill-view");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    const showingList = list.closest(".skills").classList.toggle("show-list");
    toggle.textContent = showingList ? "Show map" : "Show list";
  });

  list.innerHTML = disciplines
    .map((group) => `<section class="${group.id}"><h3>${group.label}</h3>${group.skills
      .map((skill) => `<details><summary>${skill.name}</summary><ul>${byName.get(skill.name).near
        .map((proof) => `<li><a href="${proof.href}">${proof.label}</a></li>`).join("")}</ul></details>`)
      .join("")}</section>`)
    .join("");

  try {
    await Promise.all([document.fonts.load("700 18px Archivo"), document.fonts.load("500 16px Archivo")]);
  } catch { /* the fallback font is measured instead */ }
  layout(graph);

  const dotX = (node) => node.x - node.w / 2 + 7 + node.size / 2;
  map.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Skills linked to the projects and jobs that use them"><g>
    ${graph.links.map(([a, b]) => `<line x1="${dotX(a)}" y1="${a.y}" x2="${dotX(b)}" y2="${b.y}"/>`).join("")}
    ${graph.nodes.map((node) => `<g role="button" tabindex="0" aria-pressed="false" class="${node.group}">
      <rect class="hit" x="${node.x - node.w / 2}" y="${node.y - node.h / 2}" width="${node.w}" height="${node.h}" fill-opacity="0"/>
      <rect class="dot" x="${dotX(node) - node.size / 2}" y="${node.y - node.size / 2}" width="${node.size}" height="${node.size}"/>
      <text x="${dotX(node) + node.size / 2 + 8}" y="${node.y}" style="font-size:${node.group === "work" ? 16 : 18}px;font-weight:${node.group === "work" ? 500 : 700};paint-order:stroke;stroke:#12151c;stroke-width:5px;stroke-linejoin:round">${node.label}</text>
    </g>`).join("")}</g></svg>`;

  const stage = map.querySelector("svg > g");
  const lines = [...map.querySelectorAll("line")];
  const buttons = [...map.querySelectorAll('g[role="button"]')];
  const hint = info.innerHTML;
  let picked = null;

  const show = (node) => {
    stage.classList.toggle("is-picking", Boolean(node));
    lines.forEach((line, i) => line.classList.toggle("on", Boolean(node) && graph.links[i].includes(node)));
    buttons.forEach((button, i) => {
      const other = graph.nodes[i];
      button.classList.toggle("off", Boolean(node) && other !== node && !node.near.includes(other));
      button.setAttribute("aria-pressed", String(other === picked));
    });
    if (!node) {
      info.innerHTML = hint;
      return;
    }
    const name = node.href ? `<a href="${node.href}">${node.label}</a>` : node.label;
    info.innerHTML = `<strong>${name}</strong>${node.near
      .map((other) => (other.href ? `<a href="${other.href}">${other.label}</a>` : `<span>${other.label}</span>`))
      .join("")}`;
  };
  buttons.forEach((button, i) => {
    const node = graph.nodes[i];
    const pick = () => {
      picked = picked === node ? null : node;
      show(picked);
    };
    button.addEventListener("click", pick);
    button.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        pick();
      }
    });
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch" && !picked) show(node);
    });
    button.addEventListener("pointerleave", () => {
      if (!picked) show(null);
    });
  });
  map.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      picked = null;
      show(null);
    }
  });
}
