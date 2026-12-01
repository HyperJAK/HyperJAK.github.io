/* James Abou Khalil · portfolio. Vanilla JS, no build step. Content lives in content.json. */
(async () => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* -------------------------------------------------------------- content */

  // content.json is the single source of truth. The editor (admin.html) writes a draft to
  // localStorage and previews it with ?draft.
  const DRAFT_KEY = "jak-portfolio-draft";
  async function loadContent() {
    if (new URLSearchParams(location.search).has("draft")) {
      try {
        const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
        if (d) return d;
      } catch {}
    }
    // The minute stamp gets past GitHub Pages' 10-minute CDN cache, so edits show up quickly.
    const res = await fetch("content.json?v=" + Math.floor(Date.now() / 60000), { cache: "no-cache" });
    if (!res.ok) throw new Error("content.json " + res.status);
    return res.json();
  }

  let C;
  try {
    C = await loadContent();
  } catch (err) {
    console.error(err);
    document.documentElement.classList.remove("js");
    $("#load-error")?.removeAttribute("hidden");
    return;
  }

  const S = C.site;
  const G = S.github;
  const GH = `https://github.com/${G}`;
  const LANG_COLORS = {
    Dart: "#00b4ab", Kotlin: "#a97bff", TypeScript: "#3178c6", JavaScript: "#f1e05a", "React Native": "#61dafb",
    "C#": "#3fb950", Java: "#b07219", Python: "#3572a5", PHP: "#7a86b8", CSS: "#c084fc", HTML: "#e34c26",
    "C++": "#f34b7d", C: "#555555", Go: "#00add8", Rust: "#dea584", Swift: "#f05138", Ruby: "#cc342d",
    Shell: "#89e051", PowerShell: "#5391fe", Vue: "#41b883", Svelte: "#ff3e00", Docker: "#2496ed", "C++/Qt": "#41cd52", Other: "#4a4a55",
  };
  const color = (lang) => LANG_COLORS[lang] || "#8b8b96";

  // Tiny inline markdown for editable copy: **bold**, *accent*, [text](url), new lines.
  const md = (s) =>
    esc(s)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) =>
        /^(https?:|mailto:|#)/i.test(u)
          ? `<a class="inline" href="${u}"${u.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}>${t}</a>`
          : t
      )
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");

  const fullName = (r) =>
    String(r || "")
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/\/+$/, "")
      .split("/")
      .slice(0, 2)
      .join("/");

  /* ---------------------------------------------------------------- icons */

  const svg = (d, extra = "") =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const I = {
    right: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    upRight: svg('<path d="M7 17 17 7M8 7h9v9"/>'),
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.3l-5.6 2.9 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>',
    hash: svg('<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/>'),
    code: svg('<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    download: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    github:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>',
    linkedin:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>',
  };

  /* ------------------------------------------------------------- card art */

  const ART = {
    mesh: `
<svg class="art-svg" viewBox="0 0 520 270" aria-hidden="true">
  <text x="260" y="12" text-anchor="middle">LOCAL NETWORK · NO CLOUD</text>
  <path class="d" d="M232 76h56a20 20 0 0 0 2-39.9a28 28 0 0 0-53.6-6a22 22 0 0 0-4.4 45.9z"/>
  <path class="x" d="M240 34l40 40m0-40-40 40" opacity=".7"/>
  <path class="d wire" d="M190 168C232 168 230 120 260 120S288 168 330 168"/>
  <circle class="packet-o" r="4"><animateMotion dur="2.4s" repeatCount="indefinite" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".45 0 .55 1" path="M190 168C232 168 230 120 260 120S288 168 330 168"/></circle>
  <circle class="packet-l" r="4"><animateMotion dur="2.4s" begin="-1.2s" repeatCount="indefinite" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".45 0 .55 1" path="M190 168C232 168 230 120 260 120S288 168 330 168"/></circle>
  <rect class="bg" x="236" y="98" width="48" height="40" rx="10"/>
  <rect class="s" x="236" y="98" width="48" height="40" rx="10"/>
  <rect class="s" x="251" y="117" width="18" height="13" rx="3"/><path class="s" d="M255 117v-4a5 5 0 0 1 10 0v4"/>
  <g>
    <rect class="bg" x="96" y="96" width="90" height="150" rx="16"/>
    <rect class="s" x="96" y="96" width="90" height="150" rx="16"/>
    <rect class="f" x="128" y="105" width="26" height="5" rx="2.5"/>
    <rect class="f" x="108" y="124" width="66" height="7" rx="3.5"/>
    <rect class="f" x="108" y="138" width="48" height="7" rx="3.5"/>
    <rect class="chip" x="106" y="196" width="70" height="22" rx="6"/>
    <text class="t-o" x="141" y="211" text-anchor="middle">482 913</text>
  </g>
  <g>
    <rect class="bg" x="330" y="112" width="150" height="100" rx="12"/>
    <rect class="s" x="330" y="112" width="150" height="100" rx="12"/>
    <circle class="f" cx="346" cy="126" r="3"/><circle class="f" cx="356" cy="126" r="3"/><circle class="f" cx="366" cy="126" r="3"/>
    <rect class="f" x="346" y="142" width="64" height="7" rx="3.5"/>
    <rect class="f" x="346" y="157" width="92" height="7" rx="3.5"/>
    <rect class="chip" x="346" y="180" width="70" height="22" rx="6"/>
    <text class="t-o" x="381" y="195" text-anchor="middle">482 913</text>
    <path class="d" d="M405 212v18M380 230h50"/>
  </g>
  <text x="141" y="264" text-anchor="middle">PHONE</text>
  <text x="405" y="252" text-anchor="middle">LAPTOP</text>
  <text class="t-l" x="260" y="162" text-anchor="middle">E2E</text>
</svg>`,

    phone: `
<svg class="art-svg icon-art phone-art" viewBox="0 0 240 300" aria-hidden="true">
  <rect class="bg" x="60" y="8" width="124" height="268" rx="22"/>
  <rect class="s" x="60" y="8" width="124" height="268" rx="22"/>
  <rect class="f" x="104" y="18" width="36" height="7" rx="3.5"/>
  <rect class="f" x="72" y="36" width="100" height="18" rx="9"/>
  <circle class="d" cx="83" cy="45" r="4"/><path class="d" d="m86 48 3 3"/>
  <rect x="72" y="62" width="30" height="11" rx="5.5" fill="rgba(168, 85, 247,.25)"/>
  <rect x="106" y="62" width="38" height="11" rx="5.5" fill="rgba(56, 189, 248,.2)"/>
  <rect class="f" x="148" y="62" width="24" height="11" rx="5.5"/>
  <rect x="72" y="82" width="48" height="66" rx="8" fill="url(#g-c1)"/>
  <rect x="124" y="82" width="48" height="66" rx="8" fill="url(#g-c2)"/>
  <rect class="f" x="72" y="153" width="38" height="5" rx="2.5"/>
  <rect class="f" x="124" y="153" width="30" height="5" rx="2.5"/>
  <rect x="72" y="166" width="48" height="66" rx="8" fill="url(#g-c3)"/>
  <rect x="124" y="166" width="48" height="66" rx="8" fill="url(#g-c4)"/>
  <rect class="f" x="72" y="237" width="34" height="5" rx="2.5"/>
  <rect class="f" x="124" y="237" width="40" height="5" rx="2.5"/>
  <rect class="f" x="102" y="262" width="40" height="4" rx="2"/>
  <g class="float"><rect class="chip" x="152" y="98" width="72" height="26" rx="13"/><text class="t-l" x="188" y="115" text-anchor="middle">EP 12 · NEW</text></g>
  <g class="float b"><rect class="chip" x="16" y="194" width="76" height="26" rx="13"/><text class="t-o" x="54" y="211" text-anchor="middle">NEXT 18:30</text></g>
</svg>`,

    camera: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <rect class="s" x="6" y="10" width="24" height="18" rx="4"/>
  <rect class="s" x="34" y="10" width="24" height="18" rx="4"/>
  <rect class="s" x="6" y="32" width="24" height="18" rx="4"/>
  <rect class="s" x="34" y="32" width="24" height="18" rx="4"/>
  <path class="d" d="M14 19h8M42 19h8M14 41h8"/>
  <circle class="fo blink" cx="53" cy="37" r="2.2"/>
  <path class="d" d="M24 56h16"/>
</svg>`,

    receipt: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <rect class="s" x="10" y="20" width="44" height="18" rx="5"/>
  <path class="s" d="M18 20V8h28v12"/>
  <path class="s" d="M18 38v18l4-3 4 3 4-3 4 3 4-3 4 3V38"/>
  <path class="d" d="M24 44h16M24 49h10"/>
  <circle class="fl blink" cx="47" cy="29" r="2"/>
</svg>`,

    api: `
<svg class="art-svg icon-art wide-art" viewBox="0 0 220 76" aria-hidden="true">
  <path class="d wire" d="M56 30h28M136 30h28"/>
  <rect class="s" x="8" y="8" width="48" height="44" rx="9"/>
  <path class="d" d="M8 18h48M16 28h24M16 36h30M16 44h18"/>
  <rect class="s" x="84" y="8" width="52" height="44" rx="9"/>
  <path class="s" d="m102 23-6 7 6 7M118 23l6 7-6 7"/>
  <path class="s" d="M164 14c0-4 22-4 22 0v32c0 4-22 4-22 0z"/>
  <path class="d" d="M164 14c0 4 22 4 22 0M164 26c0 4 22 4 22 0M164 36c0 4 22 4 22 0"/>
  <circle class="packet-l" r="3"><animateMotion dur="2s" repeatCount="indefinite" path="M56 30h28"/></circle>
  <circle class="packet-o" r="3"><animateMotion dur="2s" begin="-1s" repeatCount="indefinite" path="M136 30h28"/></circle>
  <text x="32" y="70" text-anchor="middle">NEXT.JS</text>
  <text x="110" y="70" text-anchor="middle">.NET API</text>
  <text x="175" y="70" text-anchor="middle">DB</text>
</svg>`,

    weather: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <circle class="s" cx="24" cy="22" r="9"/>
  <path class="s" d="M24 6v4M24 34v4M8 22h4M36 22h4M12.7 10.7l2.8 2.8M32.5 30.5l2.8 2.8M12.7 33.3l2.8-2.8M32.5 13.5l2.8-2.8"/>
  <path class="s" d="M28 54h20a8 8 0 0 0 1-15.9A11 11 0 0 0 28.4 36 8 8 0 0 0 28 54Z"/>
  <circle class="fl blink" cx="50" cy="12" r="2"/>
</svg>`,

    layers: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <path class="s" d="m32 8 24 12-24 12L8 20z"/>
  <path class="s" d="m8 32 24 12 24-12" opacity=".7"/>
  <path class="s" d="m8 44 24 12 24-12" opacity=".4"/>
  <circle class="fl blink" cx="32" cy="20" r="2"/>
</svg>`,

    network: `
<svg class="art-svg icon-art wide-art" viewBox="0 0 180 92" aria-hidden="true">
  <path class="d" d="M16 46 62 16l48 30 50 28M62 16l98 2"/>
  <path class="hl-path" d="m16 46 46 30 48-30 50-28"/>
  <circle class="packet-l" r="3"><animateMotion dur="2.8s" repeatCount="indefinite" path="m16 46 46 30 48-30 50-28"/></circle>
  <circle class="node" cx="16" cy="46" r="6"/><circle class="node" cx="62" cy="16" r="6"/><circle class="node" cx="62" cy="76" r="6"/>
  <circle class="node" cx="110" cy="46" r="6"/><circle class="fl" cx="160" cy="18" r="6.5"/>
  <circle class="node" cx="160" cy="74" r="6"/>
</svg>`,

    lock: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <rect class="s" x="12" y="28" width="40" height="28" rx="7"/>
  <path class="s" d="M20 28v-7a12 12 0 0 1 24 0v7"/>
  <circle class="s" cx="32" cy="40" r="4"/><path class="d" d="M32 44v5"/>
  <circle class="fl blink" cx="52" cy="14" r="2"/>
</svg>`,

    wave: `
<svg class="art-svg icon-art wide-art" viewBox="0 0 220 84" aria-hidden="true">
  <path class="d" d="M8 42h204"/>
  <path class="s" d="M8 42h14l6-16 8 34 8-46 8 52 8-38 8 26 8-18 8 10 8-4h12"/>
  <path class="hl-path" d="M110 14v56"/>
  <circle class="fl" cx="110" cy="14" r="3.5"/>
  <path class="d" d="M124 42h6l4-12 6 24 6-30 6 34 6-26 6 18 6-10 6 6h14" opacity=".6"/>
  <text x="8" y="82">00:58</text>
  <text x="212" y="82" text-anchor="end">03:41</text>
</svg>`,

    dashboard: `
<svg class="art-svg icon-art wide-art dash-art" viewBox="0 0 260 172" aria-hidden="true">
  <rect class="bg" x="4" y="4" width="252" height="164" rx="12"/>
  <rect class="s" x="4" y="4" width="252" height="164" rx="12"/>
  <path class="d" d="M4 24h252M60 24v144"/>
  <circle class="f" cx="16" cy="14" r="3"/><circle class="f" cx="26" cy="14" r="3"/><circle class="f" cx="36" cy="14" r="3"/>
  <rect class="f" x="96" y="10" width="100" height="8" rx="4"/>
  <circle class="d" cx="22" cy="40" r="7"/><rect class="f" x="34" y="37" width="18" height="6" rx="3"/>
  <rect x="12" y="56" width="40" height="10" rx="5" fill="rgba(168,85,247,.28)"/>
  <rect class="f" x="12" y="73" width="34" height="6" rx="3"/><rect class="f" x="12" y="87" width="40" height="6" rx="3"/>
  <rect class="f" x="12" y="101" width="28" height="6" rx="3"/><rect class="f" x="12" y="115" width="36" height="6" rx="3"/>
  <rect class="chip" x="70" y="34" width="54" height="30" rx="7"/>
  <rect class="chip" x="130" y="34" width="54" height="30" rx="7"/>
  <rect class="chip" x="190" y="34" width="56" height="30" rx="7"/>
  <rect class="f" x="77" y="41" width="22" height="4" rx="2"/><text class="t-l" x="77" y="58">1,284</text>
  <rect class="f" x="137" y="41" width="26" height="4" rx="2"/><text class="t-o" x="137" y="58">+18%</text>
  <rect class="f" x="197" y="41" width="18" height="4" rx="2"/><text class="t-l" x="197" y="58">99.9%</text>
  <rect class="chip" x="70" y="72" width="114" height="88" rx="8"/>
  <path d="M78 146 96 128 112 134 130 110 148 118 166 92 176 96V152H78Z" fill="url(#g-accent)" opacity=".14"/>
  <path class="s" d="M78 146 96 128 112 134 130 110 148 118 166 92 176 96"/>
  <circle class="fl blink" cx="166" cy="92" r="3.2"/>
  <rect class="chip" x="190" y="72" width="56" height="88" rx="8"/>
  <rect x="198" y="120" width="8" height="32" rx="2" fill="url(#g-c3)"/>
  <rect x="210" y="104" width="8" height="48" rx="2" fill="url(#g-c1)"/>
  <rect x="222" y="128" width="8" height="24" rx="2" fill="url(#g-c4)"/>
  <rect x="234" y="92" width="8" height="60" rx="2" fill="url(#g-c2)"/>
</svg>`,

    // PC on the LAN and the phone through a Cloudflare tunnel reach the home server,
    // which fans out to the self-hosted services. Packets travel every wire.
    homelab: `
<svg class="art-svg homelab-art" viewBox="0 0 560 260" aria-hidden="true">
  <path class="d wire" d="M116 67C170 67 190 92 232 98"/>
  <path class="d wire" d="M92 190C120 190 140 192 156 193"/>
  <path class="d wire" d="M206 186C220 186 222 160 232 156"/>
  <path class="d wire" d="M328 70C358 70 358 37 388 37"/>
  <path class="d wire" d="M328 92C358 92 358 73 388 73"/>
  <path class="d wire" d="M328 114C358 114 358 109 388 109"/>
  <path class="d wire" d="M328 136C358 136 358 145 388 145"/>
  <path class="d wire" d="M328 158C358 158 358 181 388 181"/>
  <path class="d wire" d="M328 180C358 180 358 217 388 217"/>
  <path class="d" d="M542 73c12 0 12 36 0 36"/>

  <circle class="packet-l" r="3"><animateMotion dur="2.4s" repeatCount="indefinite" path="M116 67C170 67 190 92 232 98"/></circle>
  <circle class="packet-o" r="3"><animateMotion dur="2.4s" begin="-1.2s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear" path="M116 67C170 67 190 92 232 98"/></circle>
  <circle class="packet-l" r="3"><animateMotion dur="3s" repeatCount="indefinite" path="M92 190C120 190 140 192 156 193C170 193 190 188 206 186C220 186 222 160 232 156"/></circle>
  <circle class="packet-o" r="2.6"><animateMotion dur="2.2s" begin="-.4s" repeatCount="indefinite" path="M328 70C358 70 358 37 388 37"/></circle>
  <circle class="packet-l" r="2.6"><animateMotion dur="2.6s" begin="-1.1s" repeatCount="indefinite" path="M328 114C358 114 358 109 388 109"/></circle>
  <circle class="packet-o" r="2.6"><animateMotion dur="2s" begin="-.7s" repeatCount="indefinite" path="M328 136C358 136 358 145 388 145"/></circle>
  <circle class="packet-l" r="2.6"><animateMotion dur="2.8s" begin="-1.6s" repeatCount="indefinite" path="M328 180C358 180 358 217 388 217"/></circle>

  <g>
    <rect class="bg" x="24" y="36" width="92" height="62" rx="8"/>
    <rect class="s" x="24" y="36" width="92" height="62" rx="8"/>
    <rect class="f" x="34" y="48" width="44" height="6" rx="3"/><rect class="f" x="34" y="60" width="64" height="6" rx="3"/><rect class="f" x="34" y="72" width="36" height="6" rx="3"/>
    <path class="d" d="M70 98v10M54 110h32"/>
    <text x="70" y="128" text-anchor="middle">MY PC · LAN</text>
  </g>
  <g>
    <rect class="bg" x="46" y="150" width="46" height="82" rx="10"/>
    <rect class="s" x="46" y="150" width="46" height="82" rx="10"/>
    <rect class="f" x="61" y="156" width="16" height="4" rx="2"/>
    <rect x="54" y="168" width="30" height="22" rx="4" fill="url(#g-c2)" opacity=".75"/>
    <rect class="f" x="54" y="196" width="30" height="5" rx="2.5"/><rect class="f" x="54" y="206" width="20" height="5" rx="2.5"/>
    <text x="69" y="250" text-anchor="middle">PHONE · ANYWHERE</text>
  </g>
  <g>
    <path class="bg" d="M156 206h50a14 14 0 0 0 1-28 20 20 0 0 0-38-4 16 16 0 0 0-13 32z"/>
    <path class="s" d="M156 206h50a14 14 0 0 0 1-28 20 20 0 0 0-38-4 16 16 0 0 0-13 32z"/>
    <path class="d" d="M176 194v-8a5 5 0 0 1 10 0v8M172 194h18v-0.01"/>
    <text x="183" y="226" text-anchor="middle">CLOUDFLARE</text>
    <text x="183" y="238" text-anchor="middle">TUNNEL</text>
  </g>
  <g>
    <rect class="bg" x="232" y="46" width="96" height="152" rx="10"/>
    <rect class="s" x="232" y="46" width="96" height="152" rx="10"/>
    <rect class="chip" x="242" y="58" width="76" height="36" rx="6"/>
    <rect class="chip" x="242" y="104" width="76" height="36" rx="6"/>
    <rect class="chip" x="242" y="150" width="76" height="36" rx="6"/>
    <circle class="fl blink" cx="254" cy="76" r="3"/><circle class="fo blink b" cx="264" cy="76" r="3"/>
    <circle class="fl blink c" cx="254" cy="122" r="3"/><circle class="fl blink" cx="264" cy="122" r="3"/>
    <circle class="fo blink b" cx="254" cy="168" r="3"/><circle class="fl blink c" cx="264" cy="168" r="3"/>
    <rect class="f" x="278" y="70" width="30" height="4" rx="2"/><rect class="f" x="278" y="79" width="20" height="4" rx="2"/>
    <rect class="f" x="278" y="116" width="30" height="4" rx="2"/><rect class="f" x="278" y="125" width="24" height="4" rx="2"/>
    <rect class="f" x="278" y="162" width="30" height="4" rx="2"/><rect class="f" x="278" y="171" width="16" height="4" rx="2"/>
    <text x="280" y="216" text-anchor="middle">HOME SERVER</text>
    <text x="280" y="228" text-anchor="middle">DOCKER · LINUX</text>
  </g>
  <g>
    <rect class="chip" x="388" y="24" width="154" height="26" rx="8"/>
    <text x="400" y="41"><tspan class="t-l">IMMICH</tspan><tspan dx="8">PHOTOS</tspan></text>
    <rect class="chip" x="388" y="60" width="154" height="26" rx="8"/>
    <text x="400" y="77"><tspan class="t-o">PTERODACTYL</tspan><tspan dx="8">PANEL</tspan></text>
    <rect class="chip" x="388" y="96" width="154" height="26" rx="8"/>
    <text x="400" y="113"><tspan class="t-l">MINECRAFT</tspan><tspan dx="8">:25565</tspan></text>
    <rect class="chip" x="388" y="132" width="154" height="26" rx="8"/>
    <text x="400" y="149"><tspan class="t-o">COCKPIT</tspan><tspan dx="8">:9090</tspan></text>
    <rect class="chip" x="388" y="168" width="154" height="26" rx="8" stroke-dasharray="4 4"/>
    <text x="400" y="185"><tspan>CS 1.6 · CS:S</tspan><tspan dx="8" class="t-o">TRIED</tspan></text>
    <rect class="chip" x="388" y="204" width="154" height="26" rx="8"/>
    <text x="400" y="221"><tspan class="t-l">NOTESNOOK</tspan><tspan dx="8">· N8N</tspan></text>
  </g>
</svg>`,

    savesync: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <path class="s" d="M22 22h20a6 6 0 0 0 .5-12 9 9 0 0 0-17.2 1.4A5.4 5.4 0 0 0 22 22z"/>
  <path class="d" d="M29 13v6m-2.4-2.4L29 19l2.4-2.4M36 19v-6m-2.4 2.4L36 13l2.4 2.4"/>
  <path class="s" d="M12 44c0-8 5-13 12-13h16c7 0 12 5 12 13 0 7-5 10-9 7l-5-4H26l-5 4c-4 3-9 0-9-7z"/>
  <path class="d" d="M22 38v8M18 42h8"/>
  <circle class="fl blink" cx="42" cy="39" r="2.2"/><circle class="fo blink b" cx="46.5" cy="43.5" r="2.2"/>
</svg>`,

    convert: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <path class="s" d="M8 13a3 3 0 0 1 3-3h12l5 5v18a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z"/>
  <path class="d" d="M13 20h10M13 25h8M13 30h10"/>
  <path class="s" d="M36 31a3 3 0 0 1 3-3h12l5 5v18a3 3 0 0 1-3 3H39a3 3 0 0 1-3-3z"/>
  <path class="d" d="M41 38h10M41 43h6M41 48h10"/>
  <path class="s" d="M30 16c8 0 13 3 14 10m-3-2.5 3 3 3-3"/>
  <path class="s" d="M34 49c-8 0-13-3-14-10m3 2.5-3-3-3 3"/>
  <circle class="fl blink" cx="44" cy="26" r="1.8"/>
</svg>`,

    video: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <rect class="s" x="6" y="8" width="52" height="38" rx="6"/>
  <path class="hl-path" d="M17 38 31 20l15 10"/>
  <path class="d" d="M25 28a8 8 0 0 1 9-1"/>
  <circle class="fl" cx="17" cy="38" r="2.4"/><circle class="fo" cx="31" cy="20" r="2.4"/><circle class="fl" cx="46" cy="30" r="2.4"/>
  <path class="d" d="M6 55h52"/>
  <path class="hl-path" d="M6 55h24"/>
  <rect class="fo blink" x="29" y="51" width="3" height="8" rx="1.5"/>
</svg>`,

    books: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <path class="d" d="M5 54h54"/>
  <rect class="s" x="9" y="16" width="10" height="38" rx="2"/>
  <rect class="s" x="21" y="22" width="10" height="32" rx="2"/>
  <path class="s" d="M34 53.5 42 21l9 2.2-8 32.3z"/>
  <path class="d" d="M12 22h4M12 26h4M24 28h4M24 32h4"/>
  <path class="fo blink" d="M51 10h6v12l-3-2.5-3 2.5z"/>
</svg>`,

    cart: `
<svg class="art-svg icon-art" viewBox="0 0 64 64" aria-hidden="true">
  <path class="s" d="M5 12h8l7 28h30l6-20H16"/>
  <circle class="s" cx="24" cy="49" r="4"/><circle class="s" cx="46" cy="49" r="4"/>
  <rect class="f" x="22" y="25" width="9" height="9" rx="2"/><rect class="f" x="34" y="23" width="9" height="11" rx="2"/>
  <circle class="fl blink" cx="52" cy="12" r="2.4"/>
</svg>`,
  };

  // Illustrations uploaded in the editor live in content.json → illustrations and are
  // referenced as "u:<id>". They render as <img> so their own styles and ids can't leak
  // into the page, and any script inside them never runs.
  const CUSTOM_ART = new Map((C.illustrations || []).filter((a) => a && a.svg).map((a) => [a.id, a]));
  const artHTML = (key) => {
    if (key && key.startsWith("u:")) {
      const a = CUSTOM_ART.get(key.slice(2));
      if (a)
        return `<img class="art-img fit-${esc(a.fit || "wide")}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(a.svg)}" alt="" decoding="async">`;
    }
    return ART[key] || ART.layers;
  };

  /* ------------------------------------------------------------ rendering */

  // Live GitHub data (filled in later). Map of "owner/name" (lowercase) -> repo summary.
  let LIVE = null;

  // How a project or archive item should look right now.
  //   visibility "private": always private, no link, no stars.
  //   visibility "auto": public if GitHub lists the repo publicly (falls back to knownPublic
  //   until the live data arrives); a custom url links even without a repo.
  function stateOf(p) {
    const fn = fullName(p.repo);
    const live = fn && LIVE ? LIVE.get(fn.toLowerCase()) : null;
    if (p.visibility === "private") return { href: null, priv: true, stars: 0, lang: p.lang || "" };
    const pub = fn ? (LIVE ? !!live : !!p.knownPublic) : false;
    const href = pub ? `https://github.com/${live ? live.fn : fn}` : p.url || null;
    return {
      href: p.url && pub ? p.url : href,
      priv: !pub && !p.url,
      stars: live ? live.s : 0,
      lang: p.lang || (live && live.l) || "",
    };
  }

  const ICONS = {
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 9.6 4.2 4.2 0 0 0 7 18Z"/>',
    chart: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>',
    chip: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    brain: '<path d="M9 3a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h1V3zM15 3a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h-1V3z"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  };
  const iconSvg = (k) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.code}</svg>`;

  // Page chrome and metadata.
  document.title = S.title || S.name;
  $("#nav-name").textContent = S.shortName || S.name;
  $(".nav-logo").setAttribute("aria-label", `${S.name}, back to top`);
  $("#footer-name").textContent = S.name;
  if (S.footerNote != null) $("#footer-note").textContent = S.footerNote;
  if (S.description) $('meta[name="description"]')?.setAttribute("content", S.description);

  // Sections can be switched off in the editor. Hidden sections drop out of the nav,
  // the command menu and the numbering.
  const SECTION_OF = { work: C.work, stack: C.stack, experience: C.career, about: C.about, contact: C.contact };
  // About holds the activity terminal too, so it stays while either part is on.
  const shown = (id) =>
    id === "about"
      ? C.about.show !== false || (C.activity || {}).show !== false
      : !SECTION_OF[id] || SECTION_OF[id].show !== false;
  $(".about-grid").hidden = C.about.show === false;
  Object.keys(SECTION_OF).forEach((id) => {
    $("#" + id).hidden = !shown(id);
  });
  const order = Object.keys(SECTION_OF).filter(shown);
  const kicker = (id, label) =>
    `<p class="kicker"><span class="num">${String(order.indexOf(id) + 1).padStart(2, "0")}</span><span class="lbl">${esc(label)}</span></p>`;

  // Buttons (hero and contact) are lists in content.json: label, link, style, icon.
  const BTN_ICONS = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>',
  };
  // {email} and {github} and {linkedin} in a link are replaced with the values from Site & links.
  const fillLink = (u) =>
    String(u || "")
      .replace("{email}", S.email || "")
      .replace("{linkedin}", S.linkedin || "")
      .replace("{github}", GH)
      .trim();
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|#|\/|\.\/)/i.test(u) ? u : u ? "https://" + u : "#");
  const buttonsHTML = (list, big) =>
    (list || [])
      .filter((b) => b.label)
      .map((b) => {
        const url = safeUrl(fillLink(b.url));
        const ext = b.newTab ?? /^https?:/i.test(url);
        const icon = BTN_ICONS[b.icon] || "";
        const after = b.icon === "arrow" || b.icon === "link";
        return `<a class="btn ${b.style === "ghost" ? "btn-ghost" : "btn-primary"}${big ? " btn-lg" : ""} magnetic" data-id="${esc(b.id || "")}" href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${after ? "" : icon}${esc(b.label)}${after ? icon : ""}</a>`;
      })
      .join("");

  // Top bar: links come from content.json → nav. Each one opens a section ("work", "stack",
  // "experience", "about", "contact", "home") or a custom link. A link to a hidden section is
  // left out, so the bar never points at something that isn't on the page.
  const NAV_SECTIONS = { home: "Top", work: "Work", stack: "Stack", experience: "Career", about: "About", contact: "Contact" };
  const NAV =
    C.nav && Array.isArray(C.nav.items)
      ? C.nav
      : { showSearch: true, items: ["work", "stack", "experience", "about", "contact"].map((t) => ({ label: NAV_SECTIONS[t], target: t })) };
  const isSectionTarget = (t) => Object.prototype.hasOwnProperty.call(NAV_SECTIONS, t);
  const navItems = (NAV.items || []).filter((it) => it.label && (isSectionTarget(it.target) ? it.target === "home" || shown(it.target) : it.url));
  $(".nav-links").innerHTML =
    '<span class="nav-pill" aria-hidden="true"></span>' +
    navItems
      .map((it) => {
        if (isSectionTarget(it.target)) return `<a href="#${it.target}" data-id="${esc(it.id || "")}">${esc(it.label)}</a>`;
        const url = safeUrl(fillLink(it.url));
        const ext = /^https?:/i.test(url);
        return `<a href="${esc(url)}" data-id="${esc(it.id || "")}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(it.label)}</a>`;
      })
      .join("");
  $(".nav-links").hidden = !navItems.length;
  $(".nav-k").hidden = NAV.showSearch === false;

  // CV download (assets/js/cv.js): a button in the top bar, set up in content.json → export.
  const CVX = C.export || {};
  const cvOn = CVX.show !== false && !!window.CVExport;
  $(".nav-cv").hidden = !cvOn;
  $("#nav-cv-label").textContent = CVX.label || "CV";
  $(".nav-cv").setAttribute("aria-label", CVX.title || "Download my CV");

  // Hero.
  const H = C.hero;
  const status = $("#live-status");
  $(".txt", status).innerHTML = md(H.status);
  $("#hero-eyebrow").textContent = H.eyebrow;
  const title = $(".hero-title");
  title.setAttribute("aria-label", `${H.firstName} ${H.lastName}`);
  title.innerHTML = `<span class="line" aria-hidden="true"><span class="word">${esc(H.firstName)}</span></span><span class="line" aria-hidden="true"><span class="word grad">${esc(H.lastName)}</span></span>`;
  $("#hero-lede").innerHTML = `${esc(H.ledeBefore)} <span class="swap"><span class="swap-word">${esc((H.words || [""])[0])}</span></span> ${esc(H.ledeAfter)}`;
  if (H.statusLink) status.href = safeUrl(fillLink(H.statusLink));
  $("#hero-cta").innerHTML = buttonsHTML(H.buttons, false);
  $("#hero-stack").textContent = H.stackLine;

  // Portrait: a transparent cut-out beside the name (on top of it on small screens).
  const photo = $("#hero-photo");
  // A site path (assets/img/…) or an http(s) URL; other schemes are ignored.
  const photoSrc = /^[a-z][a-z0-9+.-]*:/i.test(H.photo || "") && !/^https?:/i.test(H.photo) ? "" : (H.photo || "").trim();
  const photoOn = H.showPhoto !== false && !!photoSrc;
  photo.hidden = !photoOn;
  $("#home").classList.toggle("has-photo", photoOn);
  if (photoOn) {
    const img = $(".photo", photo);
    $(".shade", photo).src = photoSrc;
    img.alt = H.photoAlt || `${H.firstName} ${H.lastName}`;
    img.onerror = () => {
      photo.hidden = true;
      $("#home").classList.remove("has-photo");
    };
    img.src = photoSrc;
  }

  // Marquee (older content stored it as a plain list).
  const MQ = Array.isArray(C.marquee) ? { show: true, items: C.marquee } : C.marquee || { show: false, items: [] };
  $(".marquee-group").innerHTML = (MQ.items || []).map((m) => `<span class="marquee-item">${esc(m)}</span>`).join("");
  $(".marquee").hidden = MQ.show === false || !(MQ.items || []).length;

  // Work.
  const W = C.work;
  $("#work-head").innerHTML = `${kicker("work", W.kicker)}<h2 class="h2 reveal">${md(W.title)}</h2>`;
  $("#archive-title").textContent = W.archiveTitle;
  $("#archive-all").href = `${GH}?tab=repositories`;

  const cardHTML = (p, i) => {
    const st = stateOf(p);
    const links = (p.links || [])
      .filter((l) => l.url && st.href)
      .map(
        (l) =>
          `<a class="mini-btn${l.primary ? " primary" : ""}" href="${esc(l.url)}" target="_blank" rel="noopener">${l.primary ? I.download : I.github}${esc(l.label)}</a>`
      )
      .join("");
    return `
<article class="card spot reveal ${p.size || ""}${st.href ? "" : " no-link"}" data-id="${esc(p.id)}" data-cats="${esc((p.cats || []).join(" "))}" style="--d:${((i % 4) * 0.07).toFixed(2)}s">
  <a class="card-link" href="${esc(st.href || "#")}" target="_blank" rel="noopener" aria-label="Open ${esc(p.name)}"${st.href ? "" : " hidden"}></a>
  <div class="card-top">
    <span class="lang"${st.lang ? "" : " hidden"}><i class="dot" style="--c:${color(st.lang)}"></i><span class="lang-name">${esc(st.lang)}</span></span>
    <span class="card-top-r">
      <span class="stars" title="GitHub stars"${st.stars > 0 ? "" : " hidden"}>${I.star}<b>${st.stars}</b></span>
      <span class="lock-tag" title="Private repository"${st.priv ? "" : " hidden"}>Private</span>
      <span class="arrow" aria-hidden="true"${st.href ? "" : " hidden"}>${I.right}</span>
    </span>
  </div>
  <div class="card-art">${artHTML(p.art)}</div>
  <div class="card-body">
    ${p.badge ? `<span class="badge${p.badgeWarm ? " warm" : ""}">${esc(p.badge)}</span>` : ""}
    <h3>${esc(p.name)}</h3>
    <p>${md(p.desc)}</p>
    ${p.highlights && p.highlights.length ? `<ul class="hl">${p.highlights.map((h) => `<li>${md(h)}</li>`).join("")}</ul>` : ""}
    <div class="tags">${(p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    <div class="card-actions"${links ? "" : " hidden"}>${links}</div>
  </div>
</article>`;
  };

  const grid = $("#projects");
  grid.innerHTML = C.projects.map(cardHTML).join("");

  const filters = [{ id: "all", label: "All" }, ...(W.filters || [])];
  const filtersEl = $("#filters");
  filtersEl.innerHTML = filters
    .map((f) => {
      const n = f.id === "all" ? C.projects.length : C.projects.filter((p) => (p.cats || []).includes(f.id)).length;
      return n || f.id === "all"
        ? `<button class="filter" type="button" data-filter="${esc(f.id)}" aria-pressed="${f.id === "all"}">${esc(f.label)}<span class="count">${n}</span></button>`
        : "";
    })
    .join("");

  const archiveHTML = (a) => {
    const st = stateOf(a);
    return `
<li class="reveal"><a class="archive-row${st.href ? "" : " is-private"}" data-id="${esc(a.id)}"${st.href ? ` href="${esc(st.href)}" target="_blank" rel="noopener"` : ""}>
  <span class="name">${esc(a.name)}</span>
  <span class="desc">${md(a.desc)}</span>
  <span class="lang"><i class="dot" style="--c:${color(st.lang)}"></i><span class="lang-name">${esc(st.priv ? "Private" : st.lang)}</span></span>
  ${I.upRight}
</a></li>`;
  };
  $("#archive").innerHTML = (C.archive || []).map(archiveHTML).join("");
  $(".archive").hidden = W.showArchive === false || !(C.archive || []).length;
  $("#archive-all").textContent = W.archiveLink || "All repositories ↗";
  $("#archive-all").hidden = W.archiveLink === "";

  // Update cards and archive rows in place once live GitHub data arrives
  // (stars, public/private, language), without re-rendering them.
  function syncProjects() {
    C.projects.forEach((p) => {
      const el = grid.querySelector(`.card[data-id="${CSS.escape(p.id)}"]`);
      if (!el) return;
      const st = stateOf(p);
      const link = $(".card-link", el);
      link.hidden = !st.href;
      if (st.href) link.href = st.href;
      el.classList.toggle("no-link", !st.href);
      $(".arrow", el).hidden = !st.href;
      $(".lock-tag", el).hidden = !st.priv;
      const stars = $(".stars", el);
      $("b", stars).textContent = st.stars;
      stars.hidden = !(st.stars > 0);
      const lang = $(".lang", el);
      lang.hidden = !st.lang;
      $(".lang-name", lang).textContent = st.lang;
      $(".dot", lang).style.setProperty("--c", color(st.lang));
      $(".card-actions", el).hidden = !st.href || !(p.links || []).length;
    });
    (C.archive || []).forEach((a) => {
      const row = $(`#archive [data-id="${CSS.escape(a.id)}"]`);
      if (!row) return;
      const st = stateOf(a);
      row.classList.toggle("is-private", !st.href);
      if (st.href) {
        row.href = st.href;
        row.target = "_blank";
        row.rel = "noopener";
      } else row.removeAttribute("href");
      $(".lang-name", row).textContent = st.priv ? "Private" : st.lang;
      $(".dot", row).style.setProperty("--c", color(st.lang));
    });
  }

  // Toolbox.
  const K = C.stack;
  $("#stack-head").innerHTML = `<div>${kicker("stack", K.kicker)}<h2 class="h2 reveal">${md(K.title)}</h2></div><p class="section-sub reveal">${md(K.sub)}</p>`;
  $("#stack-grid").innerHTML = (K.cards || [])
    .map((c, i) => {
      const d = `style="--d:${((i % 3) * 0.08).toFixed(2)}s"`;
      const head = `<div class="stack-ic">${iconSvg(c.icon)}</div><h3>${esc(c.title)}</h3>`;
      if (c.type === "languages")
        return `<article class="stack-card langcard${c.wide ? " wide" : ""} spot reveal" data-card="${esc(c.id)}" data-id="${esc(c.id)}" ${d}>${head}${c.desc ? `<p>${md(c.desc)}</p>` : ""}
          <div class="langbar" role="img" aria-label="Share of primary languages across GitHub repositories"></div>
          <ul class="legend"></ul>
          <p class="src-note"${c.note === "" ? " hidden" : ""}>${esc(c.note || "Primary language of each public repo on GitHub")}</p></article>`;
      return `<article class="stack-card${c.wide ? " wide" : ""} spot reveal" data-id="${esc(c.id)}" ${d}>${head}${c.desc ? `<p>${md(c.desc)}</p>` : ""}
        <div class="chips">${(c.chips || []).map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div></article>`;
    })
    .join("");

  // Career.
  const R = C.career;
  $("#career-head").innerHTML = `<div>${kicker("experience", R.kicker)}<h2 class="h2 reveal">${md(R.title)}</h2></div>${R.sub ? `<p class="section-sub reveal">${md(R.sub)}</p>` : ""}`;
  $("#career-list").innerHTML = (R.items || [])
    .map(
      (x, i) => `
<li class="xp spot reveal" data-id="${esc(x.id || "")}" style="--d:${(i * 0.06).toFixed(2)}s">
  <span class="xp-when">${x.current ? '<span class="pulse" aria-hidden="true"></span>' : ""}${esc(x.when)}</span>
  <div class="xp-main">
    <h3>${esc(x.role)}${x.org ? ` <span>· ${esc(x.org)}</span>` : ""}</h3>
    ${x.desc ? `<p>${md(x.desc)}</p>` : ""}
  </div>
  <div class="xp-tags">${(x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
</li>`
    )
    .join("");
  if (!(R.items || []).length) $("#experience").hidden = true;

  // About.
  const A = C.about;
  $("#about-head").innerHTML = `${kicker("about", A.kicker)}<h2 class="h2 reveal">${md(A.title)}</h2>`;
  $("#about-body").innerHTML = (A.paragraphs || [])
    .map((p, i) => `<p class="reveal"${i === 0 ? ' style="margin-top:32px"' : ""}>${md(p)}</p>`)
    .join("");
  $("#orbit-text").textContent = A.orbit;
  $("#portrait-tag-text").textContent = A.portraitTag;
  $("#portrait-img").alt = `${S.name}'s avatar`;
  const STAT_DEFAULT = { years: 5, repos: 21, stars: 24, langs: 7 };
  const stats = A.stats || [];
  $(".stats").innerHTML = stats
    .map((x) => `<div class="stat spot" data-id="${esc(x.id || "")}"><b data-stat="${esc(x.type)}" data-target="${STAT_DEFAULT[x.type] ?? 0}"${x.type === "years" ? ' data-suffix="+"' : ""}>${STAT_DEFAULT[x.type] ?? 0}${x.type === "years" ? "+" : ""}</b><span>${esc(x.label)}</span></div>`)
    .join("");
  $(".stats").hidden = !stats.length;
  // Columns go through CSS variables, not an inline grid-template-columns, so the
  // stylesheet's phone rule can still drop to two columns.
  $(".stats").style.setProperty("--cols", Math.max(1, Math.min(stats.length, 4)));
  $(".stats").style.setProperty("--cols-sm", Math.max(1, Math.min(stats.length, 2)));

  const ACT = C.activity || {};
  $(".term").hidden = ACT.show === false;
  $("#term-title").textContent = `~/${G} · ${ACT.title || "recent activity"}`;

  // Contact.
  const T = C.contact;
  $("#contact-kicker").outerHTML = kicker("contact", T.kicker);
  $("#contact-title").innerHTML = md(T.title);
  $("#contact-lede").innerHTML = md(T.lede);
  $("#contact-actions").innerHTML = buttonsHTML(T.buttons, true);

  // Seamless marquee: clone the group once.
  const group = $(".marquee-group");
  if (group) {
    const clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    group.parentNode.appendChild(clone);
  }

  // Keyboard hint labels.
  $$("[data-mod]").forEach((el) => (el.textContent = isMac ? "⌘" : "Ctrl"));
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* -------------------------------------------------------------- filters */

  filtersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (!btn || btn.getAttribute("aria-pressed") === "true") return;
    $$(".filter", filtersEl).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    applyFilter(btn.dataset.filter);
  });

  function applyFilter(cat) {
    const cards = $$(".card", grid);
    const first = new Map(cards.map((c) => [c, c.hidden ? null : c.getBoundingClientRect()]));
    cards.forEach((c) => {
      c.hidden = !(cat === "all" || c.dataset.cats.split(" ").includes(cat));
    });
    if (reduce) return;
    cards.forEach((c) => {
      if (c.hidden) return;
      c.classList.add("in");
      const f = first.get(c);
      const l = c.getBoundingClientRect();
      if (!f) {
        c.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], {
          duration: 550,
          easing: "cubic-bezier(.22,1,.36,1)",
        });
        return;
      }
      const dx = f.left - l.left;
      const dy = f.top - l.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: 650,
        easing: "cubic-bezier(.22,1,.36,1)",
      });
    });
  }

  /* ----------------------------------------------------------- scrambler */

  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%+=/<>";
  function scramble(el) {
    if (reduce || el.dataset.scrambled) return;
    el.dataset.scrambled = "1";
    const final = el.textContent;
    const q = [...final].map((ch, i) => ({ ch, end: (8 + i * 1.8 + Math.random() * 10) | 0 }));
    let frame = 0;
    let n = 0;
    const tick = () => {
      if (n++ % 2) return requestAnimationFrame(tick);
      let out = "";
      let done = 0;
      for (const c of q) {
        if (c.ch === " " || frame >= c.end) {
          out += c.ch;
          done++;
        } else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      frame += 2;
      if (done < q.length) requestAnimationFrame(tick);
      else el.textContent = final;
    };
    tick();
  }

  /* ---------------------------------------------------------- title words */

  // Section titles come in word by word (issue #9): each word starts 0.6em low, blurred
  // and transparent, and settles 50ms after the one before when the title scrolls into
  // view. An *accent* (<em>) moves as one piece so its gradient stays continuous. The
  // spaces stay real text nodes, so the title reads normally to screen readers.
  // `site.animateTitles: false` keeps the plain fade-up instead.
  if (S.animateTitles !== false && !reduce) {
    $$(".h2").forEach((h) => {
      let i = 0;
      const unit = (el) => (el.classList.add("w"), el.style.setProperty("--i", i++), el);
      const split = (node) => {
        for (const n of [...node.childNodes]) {
          if (n.nodeType === Node.TEXT_NODE) {
            const frag = document.createDocumentFragment();
            for (const part of n.textContent.split(/(\s+)/)) {
              if (!part) continue;
              if (/^\s+$/.test(part)) frag.append(part);
              else {
                const w = unit(document.createElement("span"));
                w.textContent = part;
                frag.append(w);
              }
            }
            n.replaceWith(frag);
          } else if (n.nodeType === Node.ELEMENT_NODE && n.tagName !== "BR") {
            n.tagName === "EM" ? unit(n) : split(n);
          }
        }
      };
      split(h);
      // .split replaces the block fade-up (.reveal) on these titles.
      if (!h.classList.replace("reveal", "split")) h.classList.add("split");
    });
  }

  /* --------------------------------------------------------------- reveal */

  let statsShown = false;
  const revealIO = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target;
        revealIO.unobserve(el);
        el.classList.add("in");
        if (el.matches(".kicker")) scramble($(".lbl", el) || el);
        if (el.matches(".stats")) {
          statsShown = true;
          $$("[data-stat]", el).forEach((s) => countTo(s, +s.dataset.target, 0));
        }
        if (el.matches(".reveal")) {
          const delay = parseFloat(getComputedStyle(el).getPropertyValue("--d")) || 0;
          setTimeout(() => el.classList.remove("reveal", "in"), 1100 + delay * 1000);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0 }
  );
  $$(".reveal, .split, .kicker, .stats, .langbar").forEach((el) => revealIO.observe(el));

  // Hero intro.
  requestAnimationFrame(() => {
    $(".hero-title")?.classList.add("in");
    $$(".hero-anim").forEach((el) => el.classList.add("in"));
    setTimeout(() => scramble($(".eyebrow .lbl")), 350);
  });

  /* ------------------------------------------------------------ word swap */

  (function heroSwap() {
    const box = $(".swap");
    const word = $(".swap-word");
    if (!box || !word) return;
    const words = H.words || [];
    let i = 0;
    const fit = () => (box.style.width = word.getBoundingClientRect().width + "px");
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    if (reduce || words.length < 2) return;
    setInterval(() => {
      if (document.hidden) return;
      word.classList.add("out");
      setTimeout(() => {
        i = (i + 1) % words.length;
        word.textContent = words[i];
        word.classList.remove("out");
        word.classList.add("pre");
        fit();
        void word.offsetWidth;
        word.classList.remove("pre");
      }, 430);
    }, 2800);
  })();

  /* ---------------------------------------------------------- hero field */

  (function field() {
    const canvas = $("#field");
    const hero = $("#home");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let dots = [];
    let raf = 0;
    let running = false;
    let visible = true;
    let t = 0;
    const P = { x: -1e4, y: -1e4, tx: 0, ty: 0, active: false, last: 0 };
    const G = [110, 110, 124];
    const O = [168, 85, 247];
    const L = [56, 189, 248];
    const grays = Array.from({ length: 51 }, (_, k) => `rgba(150,150,166,${(k / 50).toFixed(2)})`);

    function build() {
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 120 && dots.length) return;
      w = r.width;
      h = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const gap = w < 720 ? 22 : 28;
      const cols = Math.ceil(w / gap) + 2;
      const rows = Math.ceil(h / gap) + 2;
      const ox = (w - (cols - 1) * gap) / 2;
      const oy = (h - (rows - 1) * gap) / 2;
      dots = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) dots.push({ x: ox + i * gap, y: oy + j * gap, ox: 0, oy: 0 });
      if (P.x < -1e3) {
        P.x = P.tx = w * 0.7;
        P.y = P.ty = h * 0.45;
      }
    }

    function draw() {
      t += 0.012;
      if (!P.active || performance.now() - P.last > 2500) {
        P.active = false;
        P.tx = w * (0.62 + 0.26 * Math.sin(t * 0.55));
        P.ty = h * (0.48 + 0.3 * Math.sin(t * 0.83 + 1.2));
      }
      P.x += (P.tx - P.x) * 0.09;
      P.y += (P.ty - P.y) * 0.09;

      ctx.clearRect(0, 0, w, h);
      const R = Math.max(150, Math.min(260, w * 0.2));
      const R2 = R * R;
      for (let n = 0; n < dots.length; n++) {
        const d = dots[n];
        const wave = Math.sin(d.x * 0.0065 + t * 1.4) * Math.cos(d.y * 0.008 - t * 1.1);
        const vx = d.x - P.x;
        const vy = d.y - P.y;
        const dist2 = vx * vx + vy * vy;
        let k = 0;
        let tx = 0;
        let ty = 0;
        if (dist2 < R2) {
          const dist = Math.sqrt(dist2) || 1;
          k = 1 - dist / R;
          const push = k * k * 30;
          tx = (vx / dist) * push;
          ty = (vy / dist) * push;
        }
        d.ox += (tx - d.ox) * 0.16;
        d.oy += (ty - d.oy) * 0.16;
        const x = d.x + d.ox + wave * 1.5;
        const y = d.y + d.oy;
        const a = Math.min(1, 0.09 + (wave + 1) * 0.075 + k * 0.85);

        if (k > 0.02) {
          const m = Math.min(1, Math.max(0, x / w));
          const mix = Math.min(1, k * 1.7);
          const cr = G[0] + (O[0] + (L[0] - O[0]) * m - G[0]) * mix;
          const cg = G[1] + (O[1] + (L[1] - O[1]) * m - G[1]) * mix;
          const cb = G[2] + (O[2] + (L[2] - O[2]) * m - G[2]) * mix;
          ctx.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.9 + k * 2.2, 0, 6.2832);
          ctx.fill();
        } else if (wave > 0.93) {
          ctx.fillStyle = `rgba(168, 85, 247,${((wave - 0.93) * 6).toFixed(3)})`;
          ctx.fillRect(x - 1, y - 1, 2, 2);
        } else {
          ctx.fillStyle = grays[Math.round(a * 50)];
          ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
      }
      if (running) raf = requestAnimationFrame(draw);
    }

    const start = () => {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    build();
    if (reduce) return draw();

    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      visible && !document.hidden ? start() : stop();
    }).observe(hero);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
    let rt;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(build, 150);
    });
    addEventListener(
      "pointermove",
      (e) => {
        const r = canvas.getBoundingClientRect();
        P.tx = e.clientX - r.left;
        P.ty = e.clientY - r.top;
        P.active = true;
        P.last = performance.now();
      },
      { passive: true }
    );
  })();

  /* ------------------------------------------------- nav, progress, glow */

  const links = $$(".nav-links a");
  const pill = $(".nav-pill");
  function movePill(a) {
    if (!pill) return;
    if (!a) return (pill.style.opacity = "0");
    pill.style.opacity = "1";
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  const sectionIO = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        let active;
        links.forEach((l) => {
          const on = l.getAttribute("href") === "#" + en.target.id;
          l.classList.toggle("active", on);
          if (on) active = l;
        });
        movePill(active);
      }
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  ["home", ...order].forEach((id) => {
    const s = document.getElementById(id);
    if (s) sectionIO.observe(s);
  });
  addEventListener("resize", () => movePill($(".nav-links a.active")));

  const progress = $(".progress");
  let scrollTick = false;
  addEventListener(
    "scroll",
    () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
        scrollTick = false;
      });
    },
    { passive: true }
  );

  /* -------------------------------------- spotlight, tilt, magnetic buttons */

  if (fine && !reduce) {
    const glow = $(".glow");
    const spots = $$(".spot");
    let mx = 0;
    let my = 0;
    let pending = false;
    addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          glow.classList.add("on");
          glow.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
          for (const el of spots) {
            const r = el.getBoundingClientRect();
            if (r.bottom < -300 || r.top > innerHeight + 300) continue;
            el.style.setProperty("--mx", `${mx - r.left}px`);
            el.style.setProperty("--my", `${my - r.top}px`);
          }
        });
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => glow.classList.remove("on"));

    $$(".card").forEach((card) => {
      const amt = card.classList.contains("xl") ? 2.5 : 5;
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(1100px) rotateX(${(-py * amt).toFixed(2)}deg) rotateY(${(px * amt).toFixed(2)}deg)`;
      });
      card.addEventListener("pointerleave", () => (card.style.transform = ""));
    });

    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.2}px, ${y * 0.3}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* --------------------------------------------------------------- stats */

  function countTo(el, to, from) {
    const start = from ?? (+el.dataset.val || 0);
    el.dataset.val = to;
    const suffix = el.dataset.suffix || "";
    if (reduce) return (el.textContent = to + suffix);
    const t0 = performance.now();
    const dur = 1600;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(start + (to - start) * e) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function setStat(key, value) {
    if (!Number.isFinite(value)) return;
    $$(`[data-stat="${key}"]`).forEach((el) => {
      el.dataset.target = value;
      if (statsShown) countTo(el, value);
    });
  }
  // Whole years since codingSince, so it ticks up by itself every year.
  const since = new Date(S.codingSince || "2021-09-01");
  setStat("years", Math.max(0, Math.floor((Date.now() - since.getTime()) / (365.25 * 864e5))));

  /* ---------------------------------------------------------- language bar */

  const FALLBACK_LANGS = { JavaScript: 7, "C#": 4, Java: 4, Python: 2, CSS: 2, Kotlin: 1, "C++": 1 };
  const langCards = () =>
    $$(".langcard").map((el) => ({ el, cfg: (C.stack.cards || []).find((c) => c.id === el.dataset.card) || {} }));
  function renderLangs(card, counts) {
    const { el, cfg } = card;
    const bar = $(".langbar", el);
    const legend = $(".legend", el);
    const skip = new Set((cfg.exclude || []).map((x) => x.toLowerCase()));
    let entries = Object.entries(counts)
      .filter(([l]) => !skip.has(l.toLowerCase()))
      .sort((a, b) => b[1] - a[1]);
    const max = Math.max(2, Math.min(12, +cfg.max || 7));
    if (entries.length > max) {
      const rest = entries.slice(max - 1).reduce((s, [, n]) => s + n, 0);
      entries = [...entries.slice(0, max - 1), ["Other", rest]];
    }
    const total = entries.reduce((s, [, n]) => s + n, 0) || 1;
    bar.innerHTML = entries
      .map(([l, n], i) => `<span class="seg" style="--w:${n};--c:${color(l)};--d:${(i * 0.08).toFixed(2)}s" title="${esc(l)}: ${n}"></span>`)
      .join("");
    legend.innerHTML = entries
      .map(([l, n]) => `<li><i class="dot" style="--c:${color(l)}"></i>${esc(l)} <b>${Math.round((n / total) * 100)}%</b></li>`)
      .join("");
  }

  // "Languages I use": one vote per project. Every GitHub repo counts once, every card and
  // archive row on this page counts once, and a repo that is both is counted once. A
  // language set on the card wins over GitHub's guess (e.g. a Laravel repo GitHub calls
  // CSS counts as PHP). Frameworks count as their language (Angular → TypeScript); tools
  // like Docker don't count.
  const LANG = window.LANGS || { languageOf: (s) => s || null };
  function projectLanguages(repoList) {
    const votes = new Map();
    (repoList || []).forEach((r) => {
      const l = LANG.languageOf(r.l);
      if (l) votes.set(r.fn.toLowerCase(), l);
    });
    [...C.projects, ...(C.archive || [])].forEach((p) => {
      const fn = fullName(p.repo).toLowerCase();
      const l = LANG.languageOf(p.lang) || (fn && votes.get(fn)) || null;
      if (l) votes.set(fn || "site:" + p.id, l);
      else if (fn) votes.delete(fn); // the card says it isn't a language project (e.g. Docker)
    });
    return votes;
  }
  const countVotes = (votes) => {
    const o = {};
    votes.forEach((l) => (o[l] = (o[l] || 0) + 1));
    return o;
  };
  const siteOnly = countVotes(projectLanguages([]));
  langCards().forEach((card) => renderLangs(card, card.cfg.source === "portfolio" && Object.keys(siteOnly).length ? siteOnly : FALLBACK_LANGS));
  setStat("langs", Object.keys(siteOnly).length || 7);

  /* ------------------------------------------------------- GitHub (live) */

  async function gh(path, map) {
    const key = "gh:" + path;
    try {
      const c = JSON.parse(sessionStorage.getItem(key) || "null");
      if (c && Date.now() - c.t < 2 * 60 * 1000) return c.v;
    } catch {}
    const res = await fetch("https://api.github.com" + path, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error("GitHub API " + res.status);
    let v = await res.json();
    if (map) v = map(v);
    try {
      sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
    } catch {}
    return v;
  }

  const shortAgo = (iso) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "now";
    if (s < 3600) return Math.floor(s / 60) + "m";
    if (s < 86400) return Math.floor(s / 3600) + "h";
    if (s < 604800) return Math.floor(s / 86400) + "d";
    if (s < 2629800) return Math.floor(s / 604800) + "w";
    if (s < 31557600) return Math.floor(s / 2629800) + "mo";
    return Math.floor(s / 31557600) + "y";
  };
  const rtf = typeof Intl !== "undefined" && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;
  const longAgo = (iso) => {
    const s = (new Date(iso).getTime() - Date.now()) / 1000;
    const units = [["year", 31557600], ["month", 2629800], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [u, sec] of units) if (Math.abs(s) >= sec) return rtf ? rtf.format(Math.round(s / sec), u) : shortAgo(iso) + " ago";
    return "just now";
  };

  // The hero's "Latest push" chip. Two sources, newest wins:
  // - `pushed_at` on the repo list below: updated the moment anything is pushed to a public
  //   repo you own or collaborate on (any branch, PR merges and editor publishes included);
  // - PushEvents from the events feed (your pushes anywhere public), which GitHub delivers
  //   late (documented up to 6h) and sometimes not at all, so it can't be the only source.
  let repoPush = null;
  let latestPush = null;
  function showLatestPush() {
    const chip = $("#live-status");
    const push = [repoPush, latestPush].filter((p) => p && p.repo && p.at).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
    if (!push || !chip || C.hero.statusLive === false) return;
    const name = push.repo.split("/").pop();
    chip.href = `https://github.com/${push.repo}`;
    $(".txt", chip).innerHTML = `Latest push to <b>${esc(name)}</b> · ${esc(longAgo(push.at))}`;
  }

  // One request returns every public repo you own or collaborate on: stars, language,
  // fork flag, last push. Anything missing from it is private (or gone), so cards switch to "Private".
  gh(`/users/${G}/repos?per_page=100&type=all&sort=pushed`, (list) =>
    list.map((r) => ({ fn: r.full_name, o: r.owner.login, s: r.stargazers_count, l: r.language, f: r.fork, p: r.pushed_at }))
  )
    .then((repos) => {
      LIVE = new Map(repos.map((r) => [r.fn.toLowerCase(), r]));
      syncProjects();
      const pushed = repos.filter((r) => r.p).sort((a, b) => new Date(b.p) - new Date(a.p))[0];
      if (pushed) repoPush = { repo: pushed.fn, at: pushed.p };
      showLatestPush();
      const mine = (r) => r.o.toLowerCase() === G.toLowerCase();
      const own = repos.filter((r) => !r.f && mine(r));
      const collab = repos.filter((r) => !r.f && !mine(r));
      setStat("repos", own.length);
      setStat("stars", own.reduce((s, r) => s + r.s, 0));
      const count = (list) => {
        const langs = {};
        list.forEach((r) => r.l && (langs[r.l] = (langs[r.l] || 0) + 1));
        return langs;
      };
      // About → "Languages": same count as the "Languages I use" bar.
      setStat("langs", Object.keys(countVotes(projectLanguages([...own, ...collab]))).length);
      // Each language card picks its own repos: all, only mine, only collaborations, or a hand-picked list.
      langCards().forEach((card) => {
        const { cfg, el } = card;
        if (cfg.source === "portfolio") {
          const votes = projectLanguages(cfg.forks ? [...own, ...collab, ...repos.filter((r) => r.f && mine(r))] : [...own, ...collab]);
          const langs = countVotes(votes);
          if (Object.keys(langs).length) renderLangs(card, langs);
          const note = $(".src-note", el);
          if (note && !cfg.note)
            note.textContent = `Primary language of ${votes.size} projects: my GitHub repos plus the work on this page`;
          return;
        }
        const picked = new Set((cfg.repos || []).map((r) => fullName(r).toLowerCase()));
        const pickedNames = new Set((cfg.repos || []).map((r) => fullName(r).split("/").pop().toLowerCase()));
        const list =
          cfg.source === "own" ? own
          : cfg.source === "collab" ? collab
          : cfg.source === "picked" ? repos.filter((r) => picked.has(r.fn.toLowerCase()) || pickedNames.has(r.fn.split("/")[1].toLowerCase()))
          : [...own, ...collab];
        const langs = count(cfg.forks ? (cfg.source === "picked" ? list : list.concat(repos.filter((r) => r.f && mine(r)))) : list);
        if (Object.keys(langs).length) renderLangs(card, langs);
        const note = $(".src-note", el);
        if (note && !cfg.note)
          note.textContent = `Live from GitHub · primary language of ${list.length} repo${list.length === 1 ? "" : "s"}`;
      });
    })
    .catch(() => {});

  // Which events show, and from which repos, comes from content.json → activity.
  const TYPE_KEYS = { push: "PushEvent", create: "CreateEvent", release: "ReleaseEvent", pr: "PullRequestEvent", issue: "IssuesEvent", star: "WatchEvent", fork: "ForkEvent", public: "PublicEvent" };
  const EVENT_TYPES = new Set((ACT.types || Object.keys(TYPE_KEYS)).map((t) => TYPE_KEYS[t]).filter(Boolean));
  const ACT_REPOS = (ACT.repos || []).map((r) => fullName(r).toLowerCase()).filter(Boolean);
  const actRepoOk = (full) => {
    if (!ACT_REPOS.length) return true;
    const f = String(full || "").toLowerCase();
    return ACT_REPOS.some((r) => (r.includes("/") ? f === r : f.split("/")[1] === r));
  };
  const ACT_ROWS = Math.max(1, Math.min(20, +ACT.rows || 7));
  gh(`/users/${G}/events/public?per_page=100`, (list) =>
    list
      .filter((e) => EVENT_TYPES.has(e.type) || e.type === "PushEvent")
      .slice(0, 80)
      .map((e) => {
        const p = e.payload || {};
        return {
          type: e.type,
          repo: e.repo && e.repo.name,
          at: e.created_at,
          size: p.size ?? p.distinct_size ?? (p.commits ? p.commits.length : null),
          ref: p.ref,
          refType: p.ref_type,
          msg: p.commits && p.commits.length ? p.commits[p.commits.length - 1].message : null,
          tag: p.release && p.release.tag_name,
          action: p.action,
          num: p.number,
          merged: p.pull_request && p.pull_request.merged,
        };
      })
  )
    .then((events) => {
      // The feed isn't strictly in date order, so take the newest push by date.
      latestPush = events.filter((e) => e.type === "PushEvent").sort((a, b) => new Date(b.at) - new Date(a.at))[0] || null;
      showLatestPush();
      // Labels, assignments and edits on pull requests and issues are noise here:
      // keep only opened, closed, reopened and merged.
      const meaningful = (e) =>
        !["PullRequestEvent", "IssuesEvent"].includes(e.type) || ["opened", "closed", "reopened", "merged"].includes(e.action);
      renderActivity(events.filter((e) => EVENT_TYPES.has(e.type) && actRepoOk(e.repo) && meaningful(e)));
    })
    .catch(() => renderActivity(null));

  function repoLink(full) {
    const name = full && full.startsWith(G + "/") ? full.slice(G.length + 1) : full;
    return `<a href="https://github.com/${esc(full)}" target="_blank" rel="noopener">${esc(name)}</a>`;
  }

  function eventLine(e) {
    const repo = repoLink(e.repo);
    const branch = e.ref ? String(e.ref).replace("refs/heads/", "") : "";
    switch (e.type) {
      case "PushEvent": {
        const n = Number(e.size) || 0;
        const commits = n ? `${n} commit${n > 1 ? "s" : ""} to ` : "to ";
        const msg = e.msg && ACT.messages !== false ? ` <span class="msg">— ${esc(String(e.msg).split("\n")[0].slice(0, 90))}</span>` : branch ? ` <span class="msg">(${esc(branch)})</span>` : "";
        return `<span class="verb">push</span> ${commits}${repo}${msg}`;
      }
      case "CreateEvent":
        if (e.refType === "repository") return `<span class="verb o">create</span> new repository ${repo}`;
        return `<span class="verb o">${esc(e.refType || "create")}</span> ${esc(e.ref || "")} in ${repo}`;
      case "ReleaseEvent":
        return `<span class="verb o">release</span> ${esc(e.tag || "")} of ${repo}`;
      case "PullRequestEvent":
        return `<span class="verb">pr</span> ${e.merged ? "merged" : esc(e.action || "")} #${esc(e.num || "")} in ${repo}`;
      case "IssuesEvent":
        return `<span class="verb">issue</span> ${esc(e.action || "")} in ${repo}`;
      case "WatchEvent":
        return `<span class="verb o">star</span> ${repo}`;
      case "ForkEvent":
        return `<span class="verb o">fork</span> ${repo}`;
      case "PublicEvent":
        return `<span class="verb o">open-source</span> ${repo}`;
      default:
        return "";
    }
  }

  function renderActivity(events) {
    const list = $("#activity");
    if (!list) return;
    // The feed prints oldest first (newest right above the prompt), so the command pipes
    // the newest-first listing through `tac` (reverse the lines) to match.
    const head = `<li><span class="t">~</span><span class="ev cmd"><span class="prompt">$</span> gh activity --user ${esc(G)}${ACT_REPOS.length ? ` --repo ${esc(ACT_REPOS.join(","))}` : ""} <span class="nw">| tac</span></span></li>`;
    const tail = (d) => `<li style="--d:${d}s"><span class="t">~</span><span class="ev"><span class="prompt">$</span> <span class="caret"></span></span></li>`;
    if (!events || !events.length) {
      list.innerHTML =
        head +
        `<li style="--d:.1s"><span class="t">!</span><span class="ev">${events ? "No recent public activity here." : "GitHub didn't answer just now."} Everything is on <a href="${GH}" target="_blank" rel="noopener">github.com/${esc(G)}</a></span></li>` +
        tail(0.2);
      return;
    }
    // Take the newest N events, then print them oldest first so the latest one sits
    // at the bottom, right above the prompt, like a real terminal.
    events = events.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
    const rows = events
      .map((e) => [e, eventLine(e)])
      .filter(([, line]) => line)
      .slice(0, ACT_ROWS)
      .reverse()
      .map(([e, line], i) => `<li style="--d:${(0.08 * (i + 1)).toFixed(2)}s"><span class="t">${shortAgo(e.at)}</span><span class="ev">${line}</span></li>`)
      .join("");
    list.innerHTML = head + rows + tail(0.7);
  }

  /* ------------------------------------------------------ command palette */

  const palette = $("#palette");
  const pInput = $("#palette-input");
  const pList = $("#palette-list");
  let lastFocus = null;
  let items = [];
  let sel = 0;

  const go = (hash) => {
    closePalette();
    const target = document.querySelector(hash);
    if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };
  const openUrl = (url) => {
    closePalette();
    window.open(url, "_blank", "noopener");
  };
  const toast = (msg) => {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("show"), 2200);
  };
  const copyLink = async () => {
    closePalette();
    const url = location.origin + location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard");
    } catch {
      toast(url);
    }
  };

  const buildCommands = () => [
    // "Go to" mirrors the top bar's section links (with their labels), then "Back to top".
    ...[
      ...navItems.filter((it) => isSectionTarget(it.target) && it.target !== "home").map((it) => [it.label, "#" + it.target]),
      ["Back to top", "#home"],
    ]
      .filter(([, h]) => shown(h.slice(1)) && !$(h)?.hidden)
      .map(([title, h]) => ({ group: "Go to", title, icon: I.hash, run: () => go(h) })),
    ...navItems
      .filter((it) => !isSectionTarget(it.target))
      .map((it) => ({ group: "Links", title: it.label, icon: I.upRight, run: () => openUrl(safeUrl(fillLink(it.url))) })),
    ...C.projects
      .map((p) => [p, stateOf(p)])
      .filter(([, st]) => st.href)
      .map(([p, st]) => ({ group: "Projects", title: p.name, hint: st.lang, icon: I.code, run: () => openUrl(st.href) })),
    { group: "Links", title: "GitHub profile", hint: `@${G}`, icon: I.github, run: () => openUrl(GH) },
    ...(S.linkedin ? [{ group: "Links", title: "LinkedIn", hint: S.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\//, "").replace(/\/$/, ""), icon: I.linkedin, run: () => openUrl(S.linkedin) }] : []),
    ...(S.email ? [{ group: "Links", title: "Email", hint: S.email, icon: I.copy, run: () => { closePalette(); location.href = "mailto:" + S.email; } }] : []),
    { group: "Links", title: "Source code of this site", icon: I.code, run: () => openUrl(`${GH}/${S.repo}`) },
    ...(cvOn ? [{ group: "Actions", title: CVX.title || "Download my CV", hint: "PDF · Word", icon: I.download, run: () => (closePalette(), window.CVExport.open()) }] : []),
    { group: "Actions", title: "Copy link to this site", icon: I.copy, run: copyLink },
    { group: "Actions", title: "Edit this site", hint: "admin", icon: I.code, run: () => (closePalette(), (location.href = "admin.html")) },
  ];

  let COMMANDS = buildCommands();

  function fuzzy(q, text) {
    const t = text.toLowerCase();
    if (!q) return 1;
    const idx = t.indexOf(q);
    if (idx > -1) return 100 - idx;
    let i = 0;
    for (const ch of t) if (ch === q[i] && ++i === q.length) return 1;
    return 0;
  }

  function renderPalette() {
    const q = pInput.value.trim().toLowerCase();
    items = COMMANDS.map((c) => {
      const meta = `${c.group} ${c.hint || ""}`.toLowerCase();
      return { c, s: Math.max(fuzzy(q, c.title), q && meta.includes(q) ? 0.5 : 0) };
    }).filter((x) => x.s > 0);
    if (q) items.sort((a, b) => b.s - a.s);
    items = items.map((x) => x.c);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    if (!items.length) {
      pList.innerHTML = `<div class="palette-empty">No results for “${esc(pInput.value)}”</div>`;
      pInput.removeAttribute("aria-activedescendant");
      return;
    }
    let html = "";
    let group = "";
    items.forEach((c, i) => {
      if (!q && c.group !== group) {
        group = c.group;
        html += `<div class="palette-group" role="presentation">${group}</div>`;
      }
      html += `<div class="palette-item" role="option" id="pi-${i}" data-i="${i}" aria-selected="${i === sel}">${c.icon}<span>${esc(c.title)}</span>${c.hint ? `<span class="hint">${esc(c.hint)}</span>` : q ? `<span class="hint">${esc(c.group)}</span>` : ""}</div>`;
    });
    pList.innerHTML = html;
    pInput.setAttribute("aria-activedescendant", `pi-${sel}`);
  }

  function select(i) {
    if (!items.length) return;
    sel = (i + items.length) % items.length;
    $$(".palette-item", pList).forEach((el) => el.setAttribute("aria-selected", String(+el.dataset.i === sel)));
    pInput.setAttribute("aria-activedescendant", `pi-${sel}`);
    $(`#pi-${sel}`)?.scrollIntoView({ block: "nearest" });
  }

  function openPalette() {
    if (!palette.hidden) return;
    lastFocus = document.activeElement;
    COMMANDS = buildCommands();
    palette.hidden = false;
    pInput.value = "";
    sel = 0;
    renderPalette();
    pInput.focus();
    document.documentElement.style.overflow = "hidden";
  }
  function closePalette() {
    if (palette.hidden) return;
    palette.hidden = true;
    document.documentElement.style.overflow = "";
    lastFocus?.focus?.({ preventScroll: true });
  }

  pInput.addEventListener("input", () => {
    sel = 0;
    renderPalette();
  });
  pInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") (e.preventDefault(), select(sel + 1));
    else if (e.key === "ArrowUp") (e.preventDefault(), select(sel - 1));
    else if (e.key === "Enter") (e.preventDefault(), items[sel]?.run());
    else if (e.key === "Tab") e.preventDefault();
  });
  pList.addEventListener("click", (e) => {
    const it = e.target.closest(".palette-item");
    if (it) items[+it.dataset.i]?.run();
  });
  pList.addEventListener("pointermove", (e) => {
    const it = e.target.closest(".palette-item");
    if (it && +it.dataset.i !== sel) select(+it.dataset.i);
  });
  palette.addEventListener("click", (e) => e.target === palette && closePalette());
  $$("[data-open-palette]").forEach((b) => b.addEventListener("click", openPalette));

  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      palette.hidden ? openPalette() : closePalette();
    } else if (e.key === "/" && !typing && palette.hidden && !$("#cvx:not([hidden])")) {
      e.preventDefault();
      openPalette();
    } else if (e.key === "Escape" && !palette.hidden) {
      closePalette();
    }
  });

  // The CV reads the same content and the same live repo state as the cards.
  if (cvOn) window.CVExport.init({ C, stateOf, shown, toast });
  else
    document.addEventListener("click", (e) => {
      if (e.target.closest('a[href="#cv"]')) e.preventDefault();
    });

  /* ---------------------------------------------------------- edit button */

  // Only on a device where the owner has signed in to the editor (it keeps the token there),
  // and never inside the editor's own preview.
  let signedIn = false;
  try {
    signedIn = !!(localStorage.getItem("jak-admin-token") || sessionStorage.getItem("jak-admin-token"));
  } catch {}
  if (signedIn && window.top === window.self) {
    const edit = document.createElement("a");
    edit.className = "edit-fab";
    edit.href = "admin.html";
    edit.innerHTML = `${I.code}<span>Edit site</span>`;
    edit.title = "Open the editor (only you see this button)";
    document.body.appendChild(edit);
  }

  /* ------------------------------------------------------------- console */

  console.log(
    "%c● ●%c  Hey, fellow dev.\n\nThis site is hand-written HTML, CSS and vanilla JS.\nSource: " + `${GH}/${S.repo}`,
    "color:#38bdf8;font-size:18px;font-weight:bold",
    "color:#a855f7;font-size:13px"
  );
})();
