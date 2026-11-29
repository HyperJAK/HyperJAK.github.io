# CLAUDE.md

Personal portfolio of James Abou Khalil (JAK, GitHub `HyperJAK`), full-stack developer, live at https://hyperjak.github.io.
GitHub Pages builds it from `main` with its default Jekyll step, which only copies the files: there is no front matter, no Liquid and no Actions workflow.

## Hard rules

- **No build step.** Plain HTML, CSS and vanilla JS. No frameworks, npm or bundlers. The only external resource is Google Fonts.
- **Keep the design.** Dark theme, orange/amber/lime accents, current fonts and layout, unless the user asks for a change.
- **The avatar loads live from GitHub** by account id: `https://avatars.githubusercontent.com/u/63348015?v=4&s=…`. `assets/img/avatar.png` is only the `onerror` fallback.
- **Don't invent facts.** Roles, companies, dates, numbers and bio claims come from the user, the CV or the repos.
- **No confidential work details.** LibanJus projects are described generically: what was built and the stack, never client data or source links.
- **Keep the live data live.** Don't hard-code star counts, stats or activity.

## Where things live

| Path | What |
| --- | --- |
| `assets/js/data.js` | **Content:** projects (bento cards), archive list, filters, hero rotating words, language colors, contact links |
| `index.html` | Page structure and fixed copy: hero, toolbox chips, Career timeline, About bio, contact, meta/OG tags, shared SVG gradients |
| `assets/js/main.js` | Rendering, `ART` illustrations, hero dot field, filters, reveal animations, live GitHub data, command menu (Ctrl/⌘+K or `/`) |
| `assets/css/style.css` | All styles. Design tokens in `:root` at the top; Career timeline and private-card styles at the bottom |
| `404.html` | Self-contained not-found page (absolute `/assets/...` paths, fine because this is a user site served at the root) |

### Project cards (`data.js` → `projects`)

Fields: `repo`, `name`, `lang`, `size`, `art`, `cats`, optional `url`, `private`, `badge`, `badgeWarm`, `highlights`, `links`, plus `desc` and `tags`.

- `repo` is a repo under `HyperJAK`; it drives the card link and the live star count.
- `url` overrides the card link (collaborations under another account, a demo video). Cards with `url` show no star count.
- `private: true` means no public link: the card is not clickable and shows a "Private" tag instead of the arrow.
- `size`: `"xl"` (2×2), `"tall"` (1×2), `"wide"` (2×1) or `""` (1×1). The desktop grid has 4 columns with `grid-auto-flow: dense`. **Order matters.** The current order tiles a clean 4×4: xl, tall, 1, 1, wide, 1, 1, 1, 1, wide. Re-check for holes when adding or removing cards.
- `art`: a key of `ART` in `main.js` (`mesh`, `phone`, `camera`, `receipt`, `api`, `weather`, `layers`, `network`, `lock`, `wave`). Art is inline SVG using the classes `.s` (gradient stroke), `.d` (dim stroke), `.f` (dim fill), `.node`, `.fl`/`.fo`, `.hl-path`, `.wire`, `.packet-l`/`.packet-o`, `.x`.
- `cats`: ids from `filters` (`web`, `mobile`, `backend`, `desktop`). Filter counts are computed.

## Live data (fetched on every visit, `gh()` in `main.js`)

Star counts on cards, About stats (repos, stars, languages; years is computed from `githubSince`), the Toolbox language bar, the terminal activity feed and the hero "Latest push" chip.
Responses are cached in `sessionStorage` for 10 minutes. The page uses 2 unauthenticated GitHub API requests.
Fallbacks: `data-target` values on the stats in `index.html`, `FALLBACK_LANGS` in `main.js`, and the static chip text in `index.html`.

## Gotchas (don't reintroduce)

- `.nav` is `position: fixed; left: 50%`, so it needs `width: max-content`.
- At ≤720px the bento is one column. `.card.xl`, `.card.tall` and `.card.wide` must reset `grid-column`/`grid-row` there.
- `.about-text p` styles must exclude `.kicker`.
- The rotating text in the About badge (`.orbit`) must fit a ~314px circle: about 37 characters.
- A gradient stroke (`.s`) on a single perfectly straight horizontal or vertical path renders nothing. Combine it with other segments or use `.d`.
- "Abou Khalil" is long: the mobile hero title is capped at 14.5vw so it doesn't overflow at 375px.

## Preview, check, deploy

1. Preview from the repo root: `python -m http.server 8080`, then open http://localhost:8080.
2. Check at 375, 768 and 1440 widths: no horizontal scroll, no console errors, filters and command menu work.
3. Push to `main`. GitHub Pages is live within about a minute.

## Copy style

Short, concrete and plain. Describe what a project does and why it's interesting, without hype words.
