# HyperJAK.github.io

Personal portfolio of James Abou Khalil (JAK), live at **https://hyperjak.github.io**.

Hand-written HTML, CSS and vanilla JavaScript. No framework and no build step: GitHub Pages serves the files as they are.

## What's inside

| Path | What it is |
| --- | --- |
| `index.html` | The page: hero, work, toolbox, career, about, contact |
| `assets/js/data.js` | **The content.** Projects, archive, filters, hero words. Edit this to change what the site shows |
| `assets/js/main.js` | Rendering, card illustrations, the interactive hero, live GitHub data, the command menu |
| `assets/css/style.css` | All styles. Colors and fonts are tokens at the top of the file |
| `assets/img/` | Favicon, plus a saved copy of the avatar used only if GitHub's can't load |
| `404.html` | Custom not-found page |

## Features

- Interactive dot-field hero that reacts to the cursor (pauses when off-screen, static with reduced motion)
- Bento project grid with filters, cursor spotlight borders and subtle 3D tilt
- Private and collaboration projects: `private: true` cards show a "Private" tag and no link; `url` points a card anywhere else
- Live data from the public GitHub API: star counts, repo and language stats, recent activity (cached for 10 minutes per visit, with built-in fallbacks)
- Command menu: press `Ctrl K`, `⌘ K` or `/`
- Responsive down to small phones, keyboard accessible, honours `prefers-reduced-motion`

## Editing

- **Add or change a project:** add an entry to `projects` in `assets/js/data.js`. `size` controls the bento tile (`xl`, `tall`, `wide` or empty), `art` picks one of the illustrations in `ART` in `main.js`, and `cats` puts it under filters.
- **Change the career timeline or bio:** edit the Career and About sections in `index.html`.
- **Change colors:** edit `--orange`, `--amber` and `--lime` at the top of `style.css`.

## Run locally

```bash
python -m http.server 8080
```

Then open http://localhost:8080.
