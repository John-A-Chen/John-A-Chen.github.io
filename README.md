# John Alfred Chen Portfolio

Static GitHub Pages portfolio for mechatronics, robotics, CAD, and engineering case studies.

## Tech Stack

- Static `HTML`, `CSS`, `JavaScript`
- No backend
- No build step
- GitHub Pages compatible

## Run It Locally

From the repository root, run the command for your system.

- Windows: `python -m http.server 8000`
- macOS or Linux: `python3 -m http.server 8000`

Open http://localhost:8000. The site scripts need HTTP to load, so use that URL when previewing `index.html`.

## Site Structure

Short, separate pages; Work follows the opening screen on the home page.

- `index.html` - Home, scrolling into Work, one project at a time (`assets/js/work.js` holds the order and short intros)
- `portfolio.html` - Sends old Work links to the home page
- `skills.html` - Skills map; edit `data/skills.js`
- `experience.html` - Experience
- `contact.html` - Contact
- `projects/*.html` - Project pages: one scrolling write-up with a section bar, built by `assets/js/case-study.js`
- `projects/mecanum-geometry.html`, `projects/four-bar.html` (whole finger), `projects/single-four-bar.html` - Calculators; shared parts in `assets/js/calc-tools.js`
- `assets/js/finger-model.js` - The robot finger's geometry and forces, from the Hand 2 CAD
- `projects/robo-arm/` - The robot hand's detailed write-ups; they use the main `site.css` plus their own `site.css`
- `projects/john-stm.html` - The desk cube, written by hand; it shares the robot hand's `site.css` and `site.js`
- `assets/css/site.css` - Site style
- `assets/js/site.js` - Shared colours, main pictures and the section bar
- `data/site.js`, `data/projects.js`, `data/repo-images.js` - Content

## Project Images

The main picture for a project is set in `pictures` in `assets/js/site.js`; without one, `heroImage` is used.
CAD renders in a project's `cad/` folder are shown with the backdrop cut away: run `python tools/cad-renders/cutouts.py` after adding one.
The Images section shows `heroImage`, `thumbnail`, `gallery` and the entries in `data/repo-images.js`. The first 12 show straight away and the rest open with a button, so put the best ones first.
Give every image a short caption that says what is in it. In a process or highlight step, `figure` picks its picture and `figure: null` leaves it without one.
Keep images local and under about 200 KB (WebP, 1400 px wide at most), so pages load on a phone.

## Editing Projects

1. Update or create a project in `data/projects.js`.
2. Keep `slug` aligned with `projects/<slug>.html`.
3. Update `links` (`repo`, `cad`, `drawings`, `print`, `docs`, `media`).
4. Set `projectType` to `Solo` or `Project`.
5. Add image paths in `thumbnail`, `heroImage`, and/or `gallery`.

## Editing Profile And Contact

Edit `data/site.js` for:

- name, degree, tagline
- socials and external links
- contact email
- map embed URL (`mapEmbedUrl`)

## GitHub Pages Deploy

1. Run `python tools/stamp.py`, commit, then push to `main`. The stamp stops browsers mixing new pages with old styling.
2. Open repository Settings -> Pages.
3. Source: `Deploy from branch`.
4. Branch: `main`, folder: `/ (root)`.

No extra tooling required.

## Copyright

Copyright © 2026 John Chen. All rights reserved.

This repository is publicly viewable, but it is not licensed for reuse, redistribution, modification, or republication. No permission is granted to copy, deploy, rebrand, or reproduce this website or its contents without written permission.
