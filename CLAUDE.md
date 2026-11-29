# CLAUDE.md

Personal portfolio of James Abou Khalil (JAK, GitHub `HyperJAK`), full-stack developer, live at https://hyperjak.github.io.
GitHub Pages builds it from `main` with its default Jekyll step, which only copies the files: there is no front matter, no Liquid and no Actions workflow.
All copy lives in `content.json`; `index.html` is a skeleton that `main.js` fills in. The owner edits content in `/admin.html`, which commits `content.json` through the GitHub API with a fine-grained token.

## Hard rules

- **No build step.** Plain HTML, CSS and vanilla JS. No frameworks, npm or bundlers. The only external resource is Google Fonts.
- **Keep the design.** Dark mode, purple / indigo / blue accents (the owner's colors), current fonts and layout, unless the user asks for a change.
- **Content goes in content.json, not in HTML or JS.** Anything new that the owner might want to change must be a field in content.json and editable in admin.js.
- **Don't emphasise the current employer.** LibanJus stays in the Career list only, and work projects carry a neutral 'Work project' badge.
- **The avatar loads live from GitHub** by account id: `https://avatars.githubusercontent.com/u/63348015?v=4&s=…`. `assets/img/avatar.png` is only the `onerror` fallback.
- **Don't invent facts.** Roles, companies, dates, numbers and bio claims come from the user, the CV or the repos.
- **No confidential work details.** LibanJus projects are described generically: what was built and the stack, never client data or source links.
- **Keep the live data live.** Don't hard-code star counts, stats or activity.

## Where things live

| Path | What |
| --- | --- |
| `content.json` | **Content:** site facts and links, hero, marquee, work filters, projects, archive, toolbox cards, career, about, contact |
| `admin.html`, `assets/js/admin.js`, `assets/css/admin.css` | The editor: token sign-in (only the account in `site.github`, needs push access), form editors, drag and drop, live preview via `index.html?draft` (reads localStorage `jak-portfolio-draft`), publish via the Contents API. The preview follows the editor: `targetPreview()` scrolls the iframe to the open section or to the element with the open item's `data-id` (cards, archive rows, toolbox cards, career rows, stats, buttons all carry one; keep it on anything new). The preview column is resizable (`.split` handle, width in localStorage `jak-admin-preview-width`) |
| `index.html` | Skeleton with ids that main.js fills, meta/OG tags (static), shared SVG gradients |
| `assets/js/main.js` | Rendering, `ART` illustrations, hero dot field, filters, reveal animations, live GitHub data, command menu (Ctrl/⌘+K or `/`) |
| `assets/css/style.css` | All styles. Design tokens in `:root` at the top; Career timeline and private-card styles at the bottom |
| `404.html` | Self-contained not-found page (absolute `/assets/...` paths, fine because this is a user site served at the root) |

### Projects and archive (`content.json` → `projects`, `archive`)

Fields: `id`, `name`, `repo` (`owner/name`, any owner), `visibility` (`auto` or `private`), `knownPublic` (fallback until live data loads; the editor sets it), `url` (custom link), `lang` (empty = taken from GitHub), `size`, `art`, `cats`, `badge`, `badgeWarm`, `desc`, `highlights`, `tags`, `links`. Archive items use the same shape (only name, repo, visibility, lang, desc matter).

- `stateOf()` in main.js decides link, Private tag, stars and language. `visibility: "private"` always wins. With `auto`, a repo is public if it appears in `/users/{github}/repos?type=all` (owned + collaborator repos); otherwise the card shows Private.
- Cards update in place (`syncProjects()`) when live data arrives; don't re-render them, that would drop the reveal and tilt handlers.
- `size`: `"xl"` (2×2), `"tall"` (1×2), `"wide"` (2×1), `"full"` (a whole row, text left and art right; stacks at ≤720px) or `""` (1×1). 4 columns with `grid-auto-flow: dense`; the owner reorders freely, so the editor tells them to check the preview.
- `art`: a key of `ART` in `main.js` (`mesh`, `phone`, `camera`, `receipt`, `api`, `weather`, `layers`, `network`, `lock`, `wave`, `dashboard`, `homelab` (animated network scene for full-row cards), `savesync`, `convert`, `video`, `books`, `cart`), or `u:<id>` for an uploaded SVG. Adding built-in art means adding it to `ART_KEYS` in admin.js too.
- Uploaded illustrations live in `content.json` → `illustrations`: `{ id, name, fit: icon|wide|full, svg }`. The editor cleans them (`cleanSvg()`: drops scripts, event handlers, non-# links; adds a viewBox; max 300 KB) and the site renders them as `<img src=data:image/svg+xml>` (`artHTML()` in main.js), so their styles and ids can't leak and scripts never run. They don't follow the theme classes. `artPrev` on a project remembers the built-in drawing to restore when an upload is removed.
- `cats`: ids from `work.filters`. Empty filters are hidden.

### Other editable pieces

- Sections `work`, `stack`, `career`, `about`, `contact`, `marquee` and `activity` have `show`. Hidden sections drop out of the nav, the command menu and the kicker numbering. `about.show: false` hides only the bio; the section stays while the activity terminal is on.
- `hero.buttons` and `contact.buttons`: `{ label, url, style: primary|ghost, icon, newTab }`. Links may use `{linkedin}`, `{github}`, `{email}` (filled from `site`). Icons live in `BTN_ICONS` in main.js and the list in admin.js.
- Toolbox cards with `type: "languages"` can repeat; each has `source` (all, own, collab, picked), `repos`, `forks`, `max`, `exclude`, `note`. They render by class (`.langcard[data-card]`), never by id.
- `nav`: `{ showSearch, items: [{ id, label, target, url }] }`. `target` is a section (`work`, `stack`, `experience`, `about`, `contact`, `home`) or `custom` with `url`. main.js renders the links before the pill/IntersectionObserver code reads them, drops links to hidden sections, and the command menu's "Go to" uses the same labels.
- Language names: `assets/js/langs.js` (loaded by both pages) has `LANGS.canonical()` (tidy spelling, `/` for mixes like C++/Qt) and `LANGS.languageOf()` (frameworks map to their language, tools like Docker return null). The editor tidies a project's `lang` on change and, when a part isn't in any Toolbox chips card, offers to add it (`toolboxPrompt()`; "don't ask" goes to `stack.toolboxIgnore`).
- Language cards with `source: "portfolio"` count one vote per project: GitHub repos (own + collab) plus every card and archive row, a repo counted once, the card's `lang` winning over GitHub's guess (`projectLanguages()` in main.js). The About "langs" stat uses the same count.
- `about.stats`: ordered `{ type: years|repos|stars|langs, label }`.
- `activity`: `title`, `rows`, `types`, `repos` (filter, owner/name or name), `messages`.
- `site.description` updates the meta description at runtime; `site.footerNote` is the footer line.
- New content fields need a `migrate()` default in admin.js if older content.json files won't have them.

## Live data (fetched on every visit, `gh()` in `main.js`)

Star counts and visibility on cards and archive rows, About stats (original repos and stars = own non-fork repos; languages = own + collaborator non-fork repos; years = whole years since `site.codingSince`), the Toolbox language bar, the terminal activity feed and the hero "Latest push" chip (only when `hero.statusLive`).
Responses are cached in `sessionStorage` for 2 minutes. The page uses 2 unauthenticated GitHub API requests (60/hour per visitor IP), plus content.json with a per-minute cache buster.
Fallbacks: `data-target` values on the stats in `index.html`, `FALLBACK_LANGS` in `main.js`, `knownPublic` on projects, and `hero.status`.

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
4. To test admin.html locally without a token, stub `window.fetch` for api.github.com in the browser console (user, repo with permissions.push, contents) and submit the sign-in form. Clear localStorage afterwards.

## Copy style

Short, concrete and plain. Describe what a project does and why it's interesting, without hype words.
