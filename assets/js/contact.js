import { siteProfile } from "./site.js";

document.getElementById("socials").innerHTML = siteProfile.socials
  .filter((social) => social.label !== "LinkedIn")
  .map((social) => `<li><a href="${social.url}" target="_blank" rel="noreferrer">${social.label}</a></li>`)
  .join("");
