# HyperJAK.github.io

Personal portfolio of James Abou Khalil (JAK), live at **https://hyperjak.github.io**.

Hand-written HTML, CSS and vanilla JavaScript. No framework and no build step: GitHub Pages serves the files as they are, and the page renders itself from `content.json`.

## What's inside

| Path | What it is |
| --- | --- |
| `content.json` | **All the copy:** hero, projects, archive, toolbox, career, about, contact |
| `admin.html` | The editor: sign in with a GitHub token, edit everything, drag to reorder, publish |
| `index.html` | Page skeleton, meta tags and shared SVG gradients |
| `assets/js/main.js` | Rendering, card illustrations, the interactive hero, live GitHub data, the command menu |
| `assets/css/style.css` | All styles. Colors and fonts are tokens at the top of the file |
| `assets/img/` | Favicon, plus a saved copy of the avatar used only if GitHub's can't load |
| `404.html` | Custom not-found page |

## Features

- Interactive dot-field hero that reacts to the cursor (pauses when off-screen, static with reduced motion)
- Bento project grid with filters, cursor spotlight borders and subtle 3D tilt
- Projects follow GitHub: a repo that is public gets a link and its live star count; a private or missing repo shows as Private. Projects set to "Always private" stay private
- Live data from the public GitHub API: star counts (your repos and collaborations), repo and language stats across your repos and collaborations, recent activity (cached for 2 minutes per visit, with built-in fallbacks)
- Command menu: press `Ctrl K`, `⌘ K` or `/`
- Download a CV made from the page (the **CV** button, or `/#cv`): an ATS-friendly PDF in one click, or pick the sections, projects, style (ATS, professional, site design) and format (PDF, Word .docx, text). No libraries: the PDF and .docx are written in the browser
- Responsive down to small phones, keyboard accessible, honours `prefers-reduced-motion`

## Editing

Open **/admin.html** on the live site. Sign in with a fine-grained GitHub token that can only write to this repo (Contents: Read and write). Every section is a form: rename anything, add or delete projects, jobs and toolbox cards, drag projects between the featured grid and the archive. Changes are saved as a draft on your device and shown in a live preview. **Publish** commits `content.json`, and GitHub Pages updates in about a minute.

You can also edit `content.json` by hand. Text fields understand `**bold**`, `*accent*` and `[text](url)`.

## Run locally

```bash
python -m http.server 8080
```

Then open http://localhost:8080.
