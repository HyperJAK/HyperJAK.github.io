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
| `assets/css/style.css` | All styles. Design tokens in `:root` at the top; Career timeline and private-card styles at the bottom, then the CV panel (`.nav-cv`, `.cvx-*`) |
| `assets/js/cv.js` | CV download: builds a CV from content.json and writes it as an ATS PDF, a designed PDF (print), Word .docx or text. See "CV download" below |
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
- Hero portrait: `hero.showPhoto`, `hero.photo` (repo path or https URL; default `assets/img/portrait.webp`, a transparent cut-out), `hero.photoAlt`. Beside the name above 960px (absolute, behind the text, may sit in the margin past the container), above the status chip below that (the chip overlaps its faded bottom). A blacked-out copy (`.shade`) sits under the photo so the dot field doesn't show through the fade. Separate from the nav avatar, which stays the live GitHub one.
- `hero.buttons` and `contact.buttons`: `{ label, url, style: primary|ghost, icon, newTab }`. Links may use `{linkedin}`, `{github}`, `{email}` (filled from `site`). Icons live in `BTN_ICONS` in main.js and the list in admin.js.
- Toolbox cards with `type: "languages"` can repeat; each has `source` (all, own, collab, picked), `repos`, `forks`, `max`, `exclude`, `note`. They render by class (`.langcard[data-card]`), never by id.
- `nav`: `{ showSearch, items: [{ id, label, target, url }] }`. `target` is a section (`work`, `stack`, `experience`, `about`, `contact`, `home`) or `custom` with `url`. main.js renders the links before the pill/IntersectionObserver code reads them, drops links to hidden sections, and the command menu's "Go to" uses the same labels.
- Language names: `assets/js/langs.js` (loaded by both pages) has `LANGS.canonical()` (tidy spelling, `/` for mixes like C++/Qt) and `LANGS.languageOf()` (frameworks map to their language, tools like Docker return null). The editor tidies a project's `lang` on change and, when a part isn't in any Toolbox chips card, offers to add it (`toolboxPrompt()`; "don't ask" goes to `stack.toolboxIgnore`).
- Language cards with `source: "portfolio"` count one vote per project: GitHub repos (own + collab) plus every card and archive row, a repo counted once, the card's `lang` winning over GitHub's guess (`projectLanguages()` in main.js). The About "langs" stat uses the same count.
- `about.stats`: ordered `{ type: years|repos|stars|langs, label }`.
- `activity`: `title`, `rows`, `types`, `repos` (filter, owner/name or name), `messages`.
- `site.description` updates the meta description at runtime; `site.footerNote` is the footer line.
- `site.animateTitles` (default on): section titles (`.h2`) come in word by word. main.js wraps each word in `.w` (`--i` = its index), swaps `.reveal` for `.split`, and the reveal observer adds `.in`; each word goes from opacity 0, 0.6em down, blur 10px to rest in 0.55s, 50ms apart. An `<em>` accent is one piece, because a transform on words inside it would break its text gradient. Skipped with reduced motion; off = the old block fade-up. The hero title keeps its own masked line rise.
- New content fields need a `migrate()` default in admin.js if older content.json files won't have them.

### CV download (`assets/js/cv.js`, `content.json` → `export`)

A **CV** button in the top bar, the command menu, any `#cv` link and visiting `/#cv` open a panel. Three one-click buttons (ATS PDF, designed PDF, Word) and a Customize view: style (`ats`, `pro`, `site`), format (PDF, .docx, .txt), paper (A4, Letter), sections (tick and reorder), projects, details (highlights, tech, links), a live preview and a page count. Visitors' choices persist in localStorage `jak-cv-export`.

- One data shape, four renderers: `buildCV()` turns content into `{ name, headline, contacts, sections }`; `toHTML` (preview and print), `toPDF`, `toDOCX`, `toText` read only that.
- **ATS PDF** is written by hand (`toPDF`): Helvetica / Helvetica-Bold base-14 fonts in WinAnsiEncoding, one column, real text, link annotations. Characters outside WinAnsi are mapped (`WIN`, `SUBST`) or fall back to their base letter. It downloads directly, no dialog.
- **Designed PDFs** (`pro`, `site`) print a hidden iframe; the visitor picks "Save as PDF". The page title is set to the file name so Chrome names the PDF. `site` has `@page { margin: 0 }` with `box-decoration-break: clone` padding so the dark background covers every page (page margins would print white).
- **.docx** is a stored (uncompressed) zip written by `zip()`. Section titles use Heading 1, entries Heading 2, dates sit on a right tab stop. Word is strict about element order inside `w:rPr` / `w:pPr`; keep the order in `rPr()` / `p()`. Site design can't go to Word (the panel disables it).
- Sources: Summary = `export.summary` or the About paragraphs; Experience and Education = Career items (an item is Education when `education: true`, or, if that's unset, when it has an "Education" tag); Projects = `projects` (only public repos get links, via `stateOf()`); Other projects = `archive`; Skills = Toolbox chips cards plus a Languages line from project languages. Sections hidden on the site are left out of the CV.
- `export` fields: `show`, `label`, `title`, `intro`, `headline` (empty = hero eyebrow), `location`, `phone`, `website` (empty = this site), `summary`, `fileName`, `style`, `page`, `sections` (ticked by default, in order), `projects` (ticked by default; empty = all).
- `CVExport.build(opts)` returns the CV data and `CVExport.render.{html,pdf,docx,text}` the renderers, for testing from the console or Node.

## Live data (fetched on every visit, `gh()` in `main.js`)

Star counts and visibility on cards and archive rows, About stats (original repos and stars = own non-fork repos; languages = own + collaborator non-fork repos; years = whole years since `site.codingSince`), the Toolbox language bar, the terminal activity feed and the hero "Latest push" chip (only when `hero.statusLive`).
Responses are cached in `sessionStorage` for 2 minutes. The page uses 2 unauthenticated GitHub API requests (60/hour per visitor IP), plus content.json with a per-minute cache buster.
Fallbacks: `data-target` values on the stats in `index.html`, `FALLBACK_LANGS` in `main.js`, `knownPublic` on projects, and `hero.status`.

The events feed (`/users/{github}/events/public`) is slow and incomplete: GitHub documents delays of up to 6 hours, and in December 2026 whole days of pushes were missing while PR and issue events from the same minutes arrived. Its PushEvents also no longer carry `size` or `commits` (only `ref`, `head`, `before`, `push_id`, `repository_id`), so feed rows can't show a commit count or message. So the "Latest push" chip (`showLatestPush()`) takes the newest of `pushed_at` from the repo list (current within the 2-minute cache; any push by anyone to a public repo you own or collaborate on) and the newest PushEvent. Either source alone is enough if the other request fails.

## Gotchas (don't reintroduce)

- `.nav` is `position: fixed; left: 50%`, so it needs `width: max-content`.
- At ≤720px the bento is one column. `.card.xl`, `.card.tall` and `.card.wide` must reset `grid-column`/`grid-row` there.
- `.about-text p` styles must exclude `.kicker`.
- The rotating text in the About badge (`.orbit`) must fit a ~314px circle: about 37 characters.
- A gradient stroke (`.s`) on a single perfectly straight horizontal or vertical path renders nothing. Combine it with other segments or use `.d`.
- "Abou Khalil" is long: the mobile hero title is capped at 14.5vw so it doesn't overflow at 375px.
- Nothing may stick out past the screen edge on phones, not even for a moment in an animation: mobile browsers widen the layout viewport to fit it and the page zooms out and back in (issue #4). `body { overflow-x: hidden }` doesn't stop this. The About `.orbit` clips its spinning SVG (`overflow: hidden`) for this reason.
- `.stats` columns come from `--cols` / `--cols-sm` set by main.js. Don't set `grid-template-columns` inline: it would beat the phone rule.
- Phones have no Ctrl K button, so the footer `.kbd-hint` shows "Open menu" (`.hint-tap`) at ≤720px. It's the way into the editor on a phone that hasn't signed in yet. The "Edit site" button (`.edit-fab`) only shows once a token is stored on the device.

## Preview, check, deploy

1. Preview from the repo root: `python -m http.server 8080`, then open http://localhost:8080.
2. Check at 375, 768 and 1440 widths: no horizontal scroll, no console errors, filters and command menu work.
3. Push to `main`. GitHub Pages is live within about a minute.
4. To test admin.html locally without a token, stub `window.fetch` for api.github.com in the browser console (user, repo with permissions.push, contents) and submit the sign-in form. Clear localStorage afterwards.

## Copy style

Short, concrete and plain. Describe what a project does and why it's interesting, without hype words.
