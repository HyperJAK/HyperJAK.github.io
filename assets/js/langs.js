/* Language and tech names, shared by the site (main.js) and the editor (admin.js).
   canonical("react-native") → "React Native", canonical("c++/qt") → "C++/Qt"
   languageOf("Angular") → "TypeScript", languageOf("C++/Qt") → "C++", languageOf("Docker") → null */
(() => {
  "use strict";

  // Programming languages: these are what the language bar counts.
  const LANGUAGES = [
    "JavaScript", "TypeScript", "Python", "Java", "Kotlin", "C#", "C++", "C", "Dart", "PHP", "Go", "Rust",
    "Swift", "Ruby", "HTML", "CSS", "SCSS", "Shell", "PowerShell", "SQL", "Lua", "R", "Scala", "Elixir",
    "Haskell", "Assembly", "Objective-C", "Visual Basic", "GDScript", "MATLAB", "Groovy", "Perl", "Zig",
  ];
  // Frameworks, platforms and tools, with the language they're written in (null = not a language).
  const TECH = {
    React: "JavaScript", "React Native": "JavaScript", "Next.js": "JavaScript", "Node.js": "JavaScript",
    Express: "JavaScript", Vue: "JavaScript", Svelte: "JavaScript", Expo: "JavaScript", Electron: "JavaScript",
    Angular: "TypeScript", NestJS: "TypeScript",
    Flutter: "Dart",
    ".NET": "C#", "ASP.NET Core": "C#", WPF: "C#", WinForms: "C#", "WinUI 3": "C#", Unity: "C#", Blazor: "C#",
    Laravel: "PHP",
    FastAPI: "Python", Django: "Python", Flask: "Python",
    "Jetpack Compose": "Kotlin", Ktor: "Kotlin",
    Spring: "Java", JavaFX: "Java",
    Qt: "C++",
    "Tailwind CSS": "CSS", Bootstrap: "CSS",
    Docker: null, Kubernetes: null, Linux: null, Git: null, MySQL: null, PostgreSQL: null, MongoDB: null,
    Firebase: null, Azure: null, AWS: null, "Azure DevOps": null, "GitHub Actions": null, Figma: null, Jira: null,
  };
  // Other spellings people type.
  const ALIASES = {
    js: "JavaScript", ecmascript: "JavaScript", ts: "TypeScript", py: "Python", python3: "Python",
    csharp: "C#", "c sharp": "C#", cs: "C#", cpp: "C++", cplusplus: "C++", "c plus plus": "C++",
    golang: "Go", kt: "Kotlin", rb: "Ruby", sh: "Shell", bash: "Shell", zsh: "Shell", ps1: "PowerShell",
    reactjs: "React", rn: "React Native", reactnativejs: "React Native", nextjs: "Next.js", next: "Next.js",
    node: "Node.js", nodejs: "Node.js", expressjs: "Express", vuejs: "Vue", angularjs: "Angular",
    dotnet: ".NET", net: ".NET", aspnet: "ASP.NET Core", aspnetcore: "ASP.NET Core",
    compose: "Jetpack Compose", winui: "WinUI 3", winui3: "WinUI 3", tailwind: "Tailwind CSS",
    postgres: "PostgreSQL", mongo: "MongoDB", k8s: "Kubernetes", vb: "Visual Basic", vbnet: "Visual Basic",
    objc: "Objective-C", html5: "HTML", css3: "CSS",
  };

  const key = (s) => String(s || "").trim().toLowerCase().replace(/[\s._-]+/g, "");
  const index = new Map();
  [...LANGUAGES, ...Object.keys(TECH)].forEach((n) => index.set(key(n), n));
  Object.entries(ALIASES).forEach(([a, n]) => index.set(key(a), n));
  const LANG_SET = new Set(LANGUAGES);

  // One name ("python", "React-Native") → its usual spelling. Unknown names are only trimmed.
  const canonOne = (s) => {
    const t = String(s || "").trim().replace(/\s+/g, " ");
    return index.get(key(t)) || t;
  };
  // A name with parts ("c++/qt", "C# + WPF") → each part normalised, joined with "/".
  const canonical = (s) =>
    String(s || "")
      .split(/\s*(?:\/|,|&)\s*|\s+\+\s+/) // "C# + WPF" splits, "C++" doesn't
      .filter(Boolean)
      .map(canonOne)
      .join("/");
  const parts = (s) => canonical(s).split("/").filter(Boolean);
  // The programming language behind a name, or null when it's a tool (Docker, Azure…).
  const languageOf = (s) => {
    for (const p of parts(s)) {
      if (LANG_SET.has(p)) return p;
      if (Object.prototype.hasOwnProperty.call(TECH, p) && TECH[p]) return TECH[p];
    }
    return null;
  };

  window.LANGS = { canonical, parts, languageOf, isLanguage: (s) => LANG_SET.has(canonOne(s)) };
})();
