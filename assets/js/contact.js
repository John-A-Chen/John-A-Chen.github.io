import { siteProfile } from "./site.js?v=202612241912";

document.getElementById("socials").innerHTML = siteProfile.socials
  .filter((social) => social.label !== "LinkedIn")
  .map((social) => `<li><a href="${social.url}" target="_blank" rel="noreferrer">${social.label}</a></li>`)
  .join("");

document.getElementById("contact-map").src = siteProfile.mapEmbedUrl;
document.getElementById("contact-place").textContent = siteProfile.contactSubheading;
