import { asset, initTabs, siteProfile } from "./site.js";

const rows = (items) =>
  items
    .map((item) => `<li><h3>${item.title}</h3><p>${item.period}</p><p class="detail">${item.detail}</p></li>`)
    .join("");
const roles = (category) => rows(siteProfile.experienceTimeline.filter((role) => role.category === category));

document.getElementById("technical").innerHTML = roles("technical");
document.getElementById("other").innerHTML = roles("other");
document.getElementById("education").innerHTML = rows(siteProfile.educationTimeline);
document.getElementById("certifications").innerHTML = siteProfile.certifications
  .map(
    (item) => `<li><h3>${item.title}</h3><p>${item.note || ""}${
      item.credential ? ` <a href="${asset(item.credential)}" target="_blank" rel="noreferrer">View certificate</a>` : ""
    }</p></li>`
  )
  .join("");

initTabs(document.getElementById("tabs"), [...document.querySelectorAll("[data-panel]")]);
