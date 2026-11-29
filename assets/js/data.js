/*
  Site content. Edit this file to change what the portfolio shows.

  projects[]  – cards in the "Selected work" bento grid (order matters for the layout)
    repo      – GitHub repo name under your account (used for links and live star counts)
    url       – optional: link the card somewhere else (a collaborator's repo, a demo video)
    private   – optional: true when there is no public link; the card is not clickable
    size      – "xl" (2x2), "tall" (1x2), "wide" (2x1) or "" (1x1)
    art       – illustration key, see ART in main.js: mesh, phone, camera, receipt, api,
                weather, layers, network, lock, wave
    cats      – filter ids from filters[] (one card can be in several)
  archive[]   – smaller projects listed under the grid
*/
window.PORTFOLIO = {
  name: "James Abou Khalil",
  github: "HyperJAK",
  linkedin: "https://www.linkedin.com/in/james-abou-khalil/",
  linkedinHandle: "james-abou-khalil",
  email: "james.abou.khalil@gmail.com",
  githubSince: 2020,

  heroWords: ["web apps", "mobile apps", "local AI tools", "self-hosted services"],

  langColors: {
    Dart: "#00b4ab",
    Kotlin: "#a97bff",
    TypeScript: "#3178c6",
    JavaScript: "#f1e05a",
    "React Native": "#61dafb",
    "C#": "#3fb950",
    Java: "#b07219",
    Python: "#3572a5",
    PHP: "#7a86b8",
    CSS: "#a970ff",
    HTML: "#e34c26",
    "C++": "#f34b7d",
    Other: "#4a4a55",
  },

  filters: [
    { id: "all", label: "All" },
    { id: "web", label: "Web" },
    { id: "mobile", label: "Mobile" },
    { id: "backend", label: "Backend" },
    { id: "desktop", label: "Desktop & tools" },
  ],

  projects: [
    {
      repo: "dropmesh",
      name: "dropmesh",
      lang: "Dart",
      private: true,
      size: "xl",
      art: "mesh",
      cats: ["mobile", "desktop"],
      badge: "v0.3 · private beta",
      desc:
        "A privacy-first way to move files, folders and text between your own devices on the local network. No accounts, no cloud and no server in between: Android, iOS, Windows, macOS and Linux from one Flutter codebase.",
      highlights: [
        "Devices find each other over mDNS and pair with a six-digit code confirmed on both screens",
        "Ed25519 device identity and a signed X25519 handshake, keys kept in the OS secure store",
        "Encrypted, resumable transfers, Quick send tiles and a searchable history",
      ],
      tags: ["Flutter", "Dart", "Material 3", "Riverpod", "Drift / SQLite", "GitHub Actions"],
    },
    {
      repo: "bakamitai-app",
      url: "https://github.com/zahichemaly/bakamitai-app",
      name: "BakaMitai",
      lang: "Kotlin",
      size: "tall",
      art: "phone",
      cats: ["mobile"],
      badge: "Collaboration",
      badgeWarm: true,
      desc:
        "An Android app for the latest daily and weekly anime releases. Bookmark a show and get a push notification when a new episode drops. Being rewritten from scratch on a modern stack.",
      tags: ["Kotlin", "Jetpack Compose", "Material 3", "Clean Architecture", "MVI"],
    },
    {
      repo: "industrial-vms",
      name: "Industrial VMS",
      lang: "TypeScript",
      private: true,
      size: "",
      art: "camera",
      cats: ["web", "backend"],
      badge: "Work · LibanJus",
      desc: "A video management system for a facility's IP cameras: live streams and controls in the browser, on a Python API.",
      tags: ["React", "Vite", "FastAPI", "MediaMTX"],
    },
    {
      repo: "delivery-app",
      name: "Delivery App",
      lang: "React Native",
      private: true,
      size: "",
      art: "receipt",
      cats: ["mobile"],
      badge: "Work · LibanJus",
      desc: "An Android app for delivery staff that prints receipts straight to a Bluetooth thermal printer.",
      tags: ["Expo", "React Native", "Bluetooth"],
    },
    {
      repo: "E-LibraryAPI",
      name: "E-Library",
      lang: "C#",
      size: "wide",
      art: "api",
      cats: ["web", "backend"],
      badge: "Internship · IDS Fintech",
      desc:
        "A full-stack e-library built during my IDS Fintech internship: an ASP.NET Core API with dependency injection, the repository pattern and a code-first Entity Framework database with migrations and seeders, plus a Next.js front end for browsing, search and borrowing.",
      tags: ["ASP.NET Core", "Entity Framework", "Next.js", "REST"],
      links: [
        { label: "API", url: "https://github.com/HyperJAK/E-LibraryAPI" },
        { label: "Front end", url: "https://github.com/HyperJAK/E-Library-FrontEnd" },
      ],
    },
    {
      repo: "ITXI-project",
      url: "https://www.youtube.com/watch?v=J_9G2IGOMEw",
      name: "Weather & Shop",
      lang: "TypeScript",
      size: "",
      art: "weather",
      cats: ["web"],
      badge: "ITXI selection project",
      desc: "Angular app with a 7-day forecast for your location and product picks that match the weather, behind Firebase sign-in.",
      tags: ["Angular", "Firebase Auth", "Open-Meteo"],
    },
    {
      repo: "TaskManagementAPI",
      name: "Task Management",
      lang: "C#",
      size: "",
      art: "layers",
      cats: ["backend", "web"],
      desc: "A .NET task management API on MySQL, documented with Swagger, with a Next.js and Tailwind front end on top.",
      tags: [".NET", "MySQL", "Next.js"],
    },
    {
      repo: "TowersSearchAI",
      name: "TowersSearchAI",
      lang: "Java",
      size: "",
      art: "network",
      cats: ["desktop"],
      desc: "Compares several AI search algorithms as they find a path to a destination. Packaged as a runnable Maven jar.",
      tags: ["Java", "Search algorithms", "Maven"],
    },
    {
      repo: "MobileDevFinalProj-reactNative",
      name: "Secure Sign-in App",
      lang: "JavaScript",
      size: "",
      art: "lock",
      cats: ["mobile", "web"],
      desc: "A React web app and a React Native app sharing one Node.js server, with Auth0 sign-in (Google, Facebook, Apple) and layered protection for stored data.",
      tags: ["React", "React Native", "Node.js", "Auth0"],
    },
    {
      repo: "Music-Player-CSharp",
      name: "Music Player",
      lang: "C#",
      size: "wide",
      art: "wave",
      cats: ["desktop"],
      desc: "A Windows music player for local files, written in C# on top of the NAudio library and shipped as a beta release.",
      tags: ["C#", "NAudio", "Windows"],
      links: [
        { label: "Download", url: "https://github.com/HyperJAK/Music-Player-CSharp/releases", primary: true },
        { label: "Source", url: "https://github.com/HyperJAK/Music-Player-CSharp" },
      ],
    },
  ],

  archive: [
    { repo: "E-commerce-Website", name: "E-commerce Website", desc: "Online shop with a Laravel back end and MySQL", lang: "PHP" },
    { repo: "W4Kitchen-Website", name: "W4Kitchen", desc: "Restaurant website in Next.js and Tailwind CSS", lang: "JavaScript" },
    { repo: "CompSecFinalProj", name: "Security Testing", desc: "Security measures applied to a React and Node.js test site", lang: "JavaScript" },
    { repo: "GitPusher", name: "GitPusher", desc: "Pick a local folder and push it to a new GitHub repo", lang: "Python" },
    { repo: "PassGenerator", name: "PassGenerator", desc: "Small password generator for Windows", lang: "C#" },
    { repo: "CarDealership-Maven-Runnable", name: "Car Dealership", desc: "Java desktop app for a car dealership, packaged with Maven", lang: "Java" },
    { repo: "Lingua-Verifex", name: "Lingua-Verifex", desc: "UI for a theory-of-computation language checker", lang: "Java" },
    { repo: "Youtube-Downloader", name: "Youtube-Downloader", desc: "YouTube video downloader (deprecated)", lang: "Python" },
  ],
};
