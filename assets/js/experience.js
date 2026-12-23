import { asset, followScroll, siteProfile } from "./site.js?v=202612231643";

const rows = (items) =>
  items
    .map((item) => `<li><h3>${item.title}</h3><p>${item.period}</p><p class="detail">${item.detail}</p></li>`)
    .join("");
const roles = (category) => rows(siteProfile.experienceTimeline.filter((role) => role.category === category));

document.getElementById("technical").innerHTML = roles("technical");
document.getElementById("other").innerHTML = roles("other");
document.getElementById("education-list").innerHTML = rows(siteProfile.educationTimeline);
document.getElementById("certifications").innerHTML = siteProfile.certifications
  .map(
    (item) => `<li><h3>${item.title}</h3><p>${item.note || ""}${
      item.credential ? ` <a href="${asset(item.credential)}" target="_blank" rel="noreferrer">View certificate</a>` : ""
    }</p></li>`
  )
  .join("");

followScroll(document.getElementById("tabs"));
