/* Portfolio editor. Edits content.json and publishes it by committing through the GitHub API.
   No server: the GitHub token is the login, and GitHub decides whether it may write. */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const API = "https://api.github.com";
  const DRAFT_KEY = "jak-portfolio-draft"; // read by index.html?draft for the preview
  const TOKEN_KEY = "jak-admin-token";
  const REPO_KEY = "jak-admin-repo";

  const ART_KEYS = ["mesh", "phone", "camera", "receipt", "api", "weather", "layers", "network", "lock", "wave", "dashboard", "homelab", "savesync", "convert", "video", "books", "cart"];
  const FITS = [["icon", "Icon (small, centred)"], ["wide", "Wide (medium)"], ["full", "Full width"]];
  const MAX_SVG_KB = 300;
  const ICON_KEYS = ["server", "phone", "cloud", "chart", "chip", "compass", "code", "database", "brain", "tool"];
  const SIZES = [["", "Small (1×1)"], ["wide", "Wide (2×1)"], ["tall", "Tall (1×2)"], ["xl", "Large (2×2)"], ["full", "Full row (4×1)"]];
  const EVENT_TYPES = { push: "Pushes", create: "New repos & branches", release: "Releases", pr: "Pull requests", issue: "Issues", star: "Stars I give", fork: "Forks", public: "Repos made public" };
  const BTN_ICONS = [["none", "No icon"], ["arrow", "Arrow →"], ["link", "External ↗"], ["linkedin", "LinkedIn"], ["github", "GitHub"], ["email", "Email"], ["phone", "Phone"], ["calendar", "Calendar"], ["download", "Download"], ["file", "Document / CV"]];
  const STAT_TYPES = [["years", "Years since “Coding since”"], ["repos", "Original repos (live)"], ["stars", "Stars earned (live)"], ["langs", "Languages used (live)"]];

  let token = null;
  let repo = null; // "owner/name"
  let branch = "main";
  let user = null;
  let doc = null; // the content being edited
  let baseStr = ""; // JSON of the last published version
  let sha = null; // blob sha of content.json, needed to update it
  let section = "hero";
  let myRepos = []; // for the repo autocomplete
  const open = new Set(); // ids of expanded items

  /* ------------------------------------------------------------- helpers */

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(kid));
    return el;
  }

  const toast = (msg, bad) => {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.toggle("bad", !!bad);
    el.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("show"), bad ? 6000 : 3200);
  };

  const slug = (s) =>
    String(s || "item")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item";
  const uid = (s) => `${slug(s)}-${Math.random().toString(36).slice(2, 6)}`;

  const fullName = (r) =>
    String(r || "")
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
      .replace(/\.git$/i, "")
      .replace(/\/+$/, "")
      .split("/")
      .slice(0, 2)
      .join("/");

  const b64enc = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const b64dec = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

  async function api(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opts.headers || {}),
      },
      cache: "no-store",
    });
    const body = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((body && body.message) || `GitHub answered ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  /* ------------------------------------------------------------- sign in */

  async function boot() {
    let pub = null;
    try {
      pub = await (await fetch("content.json?v=" + Date.now(), { cache: "no-store" })).json();
    } catch {}
    const guess = pub && pub.site ? `${pub.site.github}/${pub.site.repo}` : "";
    $("#repo-input").value = localStorage.getItem(REPO_KEY) || guess;
    if (pub && pub.site) $("#login-avatar").src = `https://github.com/${pub.site.github}.png?size=128`;
    const name = (pub && pub.site && pub.site.repo) || "";
    $("#token-link").href =
      "https://github.com/settings/personal-access-tokens/new?name=" +
      encodeURIComponent("Portfolio editor") +
      "&description=" +
      encodeURIComponent("Edits content.json of " + name) +
      "&expires_in=365&contents=write";

    const saved = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
    if (saved) {
      token = saved;
      repo = fullName($("#repo-input").value);
      try {
        await signIn();
        return;
      } catch (err) {
        forget();
        showLogin(err.message);
        return;
      }
    }
    showLogin();
  }

  function showLogin(msg) {
    $("#app").hidden = true;
    $("#login").hidden = false;
    const e = $("#login-error");
    e.hidden = !msg;
    e.textContent = msg || "";
    $("#token-input").focus();
  }

  function forget() {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#login-btn");
    btn.disabled = true;
    btn.textContent = "Checking with GitHub…";
    token = $("#token-input").value.trim();
    repo = fullName($("#repo-input").value);
    try {
      await signIn();
      (($("#remember").checked) ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
      localStorage.setItem(REPO_KEY, repo);
      $("#token-input").value = "";
    } catch (err) {
      token = null;
      showLogin(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });

  async function signIn() {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("Repository should look like owner/name.");
    try {
      user = await api("/user");
    } catch (err) {
      throw new Error(err.status === 401 ? "GitHub didn't accept that token." : err.message);
    }
    let r;
    try {
      r = await api(`/repos/${repo}`);
    } catch (err) {
      throw new Error(err.status === 404 ? `Can't see ${repo}. Check the name and that the token has access to it.` : err.message);
    }
    if (!r.permissions || !r.permissions.push) throw new Error(`@${user.login} can't write to ${repo}.`);
    branch = r.default_branch;
    repo = r.full_name;
    await loadRemote();
    if (doc.site && doc.site.github && doc.site.github.toLowerCase() !== user.login.toLowerCase())
      throw new Error(`This editor only accepts @${doc.site.github}. You're signed in as @${user.login}.`);
    showEditor();
    loadMyRepos();
  }

  async function loadRemote() {
    let f;
    try {
      f = await api(`/repos/${repo}/contents/content.json?ref=${encodeURIComponent(branch)}`);
    } catch (err) {
      throw new Error(err.status === 404 ? `${repo} has no content.json on ${branch}.` : err.message);
    }
    sha = f.sha;
    const remote = migrate(JSON.parse(b64dec(f.content)));
    baseStr = JSON.stringify(remote);
    doc = remote;
  }

  async function loadMyRepos() {
    try {
      const list = await api("/user/repos?per_page=100&affiliation=owner,collaborator&sort=pushed");
      myRepos = list.map((r) => ({ fn: r.full_name, priv: r.private, lang: r.language, desc: r.description }));
      const dl = $("#repo-list") || document.body.appendChild(h("datalist", { id: "repo-list" }));
      dl.innerHTML = "";
      myRepos.forEach((r) => dl.append(h("option", { value: r.fn }, r.priv ? "private" : r.lang || "")));
    } catch {}
  }

  $("#signout-btn").addEventListener("click", () => {
    if (isDirty() && !confirm("Sign out? Your unpublished changes stay saved as a draft on this device.")) return;
    forget();
    location.reload();
  });

  /* -------------------------------------------------------------- editor */

  function showEditor() {
    $("#login").hidden = true;
    $("#app").hidden = false;
    $("#me-avatar").src = user.avatar_url;
    $("#me-avatar").title = "@" + user.login;
    const draft = localStorage.getItem(DRAFT_KEY);
    let draftStr = null;
    try {
      draftStr = draft ? JSON.stringify(JSON.parse(draft)) : null;
    } catch {}
    if (draftStr && draftStr !== baseStr) $("#draft-banner").hidden = false;
    else localStorage.setItem(DRAFT_KEY, baseStr);
    render();
    updateStatus();
    reloadPreview();
  }

  $("#restore-btn").addEventListener("click", () => {
    doc = migrate(JSON.parse(localStorage.getItem(DRAFT_KEY)));
    $("#draft-banner").hidden = true;
    render();
    changed();
  });
  $("#drop-draft-btn").addEventListener("click", () => {
    localStorage.setItem(DRAFT_KEY, baseStr);
    $("#draft-banner").hidden = true;
    reloadPreview();
  });

  const isDirty = () => doc && JSON.stringify(doc) !== baseStr;

  function updateStatus() {
    const dirty = isDirty();
    $("#status").textContent = dirty ? "Unpublished changes · saved on this device" : "All changes published";
    $("#status").classList.toggle("dirty", dirty);
    $("#publish-btn").disabled = !dirty;
    $("#discard-btn").disabled = !dirty;
  }

  let saveT, previewT;
  function changed() {
    updateStatus();
    clearTimeout(saveT);
    saveT = setTimeout(() => localStorage.setItem(DRAFT_KEY, JSON.stringify(doc)), 200);
    clearTimeout(previewT);
    previewT = setTimeout(reloadPreview, 700);
    renderSide();
  }

  addEventListener("beforeunload", (e) => {
    if (isDirty()) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
      e.preventDefault();
    }
  });

  $("#discard-btn").addEventListener("click", () => {
    if (!confirm("Throw away every change since the last publish?")) return;
    doc = JSON.parse(baseStr);
    localStorage.setItem(DRAFT_KEY, baseStr);
    render();
    changed();
  });

  $("#publish-btn").addEventListener("click", publish);
  async function publish() {
    const problems = validate();
    if (problems.length) return toast(problems[0], true);
    const btn = $("#publish-btn");
    btn.disabled = true;
    btn.textContent = "Publishing…";
    const body = JSON.stringify(doc, null, 2) + "\n";
    try {
      const res = await api(`/repos/${repo}/contents/content.json`, {
        method: "PUT",
        body: JSON.stringify({ message: "Update portfolio content", content: b64enc(body), sha, branch }),
      });
      sha = res.content.sha;
      baseStr = JSON.stringify(doc);
      localStorage.setItem(DRAFT_KEY, baseStr);
      toast("Published. The live site updates in about a minute.");
    } catch (err) {
      if (err.status === 409 || err.status === 422)
        toast("content.json changed on GitHub since you opened the editor. Your edits are kept as a draft: reload to merge them.", true);
      else toast("Couldn't publish: " + err.message, true);
    } finally {
      btn.textContent = "Publish";
      updateStatus();
    }
  }

  function validate() {
    const out = [];
    const ids = new Set();
    for (const it of [...doc.projects, ...doc.archive, ...doc.stack.cards, ...doc.career.items]) {
      if (!it.id || ids.has(it.id)) it.id = uid(it.name || it.title || it.role);
      ids.add(it.id);
    }
    [...doc.projects, ...doc.archive].forEach((p) => {
      if (!String(p.name || "").trim()) out.push("Every project needs a name.");
    });
    if ((doc.about.orbit || "").length > 40) out.push("The rotating badge text in About is too long (keep it under 38 characters).");
    return out;
  }

  /* -------------------------------------------------------------- preview */

  const frame = $("#preview-frame");
  function reloadPreview() {
    if ($("#layout").classList.contains("no-preview")) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(doc));
    let y = 0;
    try {
      y = frame.contentWindow.scrollY;
    } catch {}
    frame.onload = () => {
      try {
        frame.contentWindow.scrollTo({ top: y, behavior: "instant" });
      } catch {}
      // Keep what you're editing on screen: only jump if it scrolled out of view.
      setTimeout(() => focusPreview({ smooth: false, onlyIfHidden: true, flash: false }), 60);
    };
    frame.src = "index.html?draft&t=" + Date.now();
  }

  // What the preview should show: the open section, or the item you just opened.
  let previewTarget = { section: "hero", id: null };
  const SECTION_SEL = {
    site: "#home", nav: ".nav", hero: "#home", marquee: ".marquee", work: "#work", illustrations: "#work",
    stack: "#stack", career: "#experience", about: "#about", activity: ".term", contact: "#contact", export: ".nav",
  };
  function targetPreview(sectionId, itemId) {
    // An uploaded illustration has no element of its own: show the first card that uses it.
    if (sectionId === "illustrations" && itemId) {
      const user = [...doc.projects, ...doc.archive].find((p) => p.art === "u:" + itemId);
      itemId = user ? user.id : null;
    }
    previewTarget = { section: sectionId, id: itemId || null };
    focusPreview({ smooth: true, flash: !!itemId });
  }
  function focusPreview({ smooth = true, onlyIfHidden = false, flash = true, tries = 6 } = {}) {
    if ($("#layout").classList.contains("no-preview")) return;
    let d;
    try {
      d = frame.contentDocument;
    } catch {
      return;
    }
    const sel = previewTarget.id ? `[data-id="${CSS.escape(previewTarget.id)}"]` : SECTION_SEL[previewTarget.section] || "#home";
    let el = d && d.querySelector(sel);
    if (el && previewTarget.id && el.closest("[hidden]")) el = null; // e.g. filtered out or in a hidden section
    if (!el && previewTarget.id) el = d && d.querySelector(SECTION_SEL[previewTarget.section] || "#home");
    if (!el) {
      // The preview may still be rendering; try again shortly.
      if (tries > 0) setTimeout(() => focusPreview({ smooth, onlyIfHidden, flash, tries: tries - 1 }), 120);
      return;
    }
    const win = frame.contentWindow;
    const r = el.getBoundingClientRect();
    if (onlyIfHidden && r.top >= 0 && r.bottom <= win.innerHeight) return;
    if (onlyIfHidden && r.top < win.innerHeight && r.bottom > 0 && r.height > win.innerHeight * 0.6) return;
    const top = previewTarget.id
      ? win.scrollY + r.top - Math.max(80, (win.innerHeight - Math.min(r.height, win.innerHeight)) / 2)
      : win.scrollY + r.top - 20;
    win.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "instant" });
    if (flash && previewTarget.id)
      setTimeout(() => {
        el.classList.add("in");
        el.animate?.(
          [{ boxShadow: "0 0 0 3px rgba(157,107,255,.95)" }, { boxShadow: "0 0 0 3px rgba(157,107,255,0)" }],
          { duration: 1600, easing: "ease-out" }
        );
      }, smooth ? 450 : 0);
  }

  /* --------------------------------------------------- resizable preview */

  // Drag the preview's left edge to resize it. Double-click the handle to reset.
  const PW_KEY = "jak-admin-preview-width";
  const layoutEl = $("#layout");
  const split = h("div", { class: "split", role: "separator", "aria-orientation": "vertical", "aria-label": "Resize preview", tabindex: "0", title: "Drag to resize. Double-click to reset." });
  $("#preview").prepend(split);
  const clampPw = (w) => {
    const total = layoutEl.getBoundingClientRect().width;
    return Math.round(Math.min(Math.max(w, 320), Math.max(320, total - 220 - 340)));
  };
  const setPw = (w, save) => {
    if (w == null) {
      layoutEl.style.removeProperty("--pw");
      localStorage.removeItem(PW_KEY);
      return;
    }
    const v = clampPw(w);
    layoutEl.style.setProperty("--pw", v + "px");
    split.setAttribute("aria-valuenow", String(v));
    if (save) localStorage.setItem(PW_KEY, String(v));
  };
  const savedPw = parseInt(localStorage.getItem(PW_KEY), 10);
  if (savedPw) setPw(savedPw);
  split.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    split.setPointerCapture(e.pointerId);
    layoutEl.classList.add("resizing");
    const right = layoutEl.getBoundingClientRect().right;
    const move = (ev) => setPw(right - ev.clientX);
    const up = () => {
      layoutEl.classList.remove("resizing");
      split.removeEventListener("pointermove", move);
      split.removeEventListener("pointerup", up);
      split.removeEventListener("pointercancel", up);
      const v = parseInt(layoutEl.style.getPropertyValue("--pw"), 10);
      if (v) localStorage.setItem(PW_KEY, String(v));
    };
    split.addEventListener("pointermove", move);
    split.addEventListener("pointerup", up);
    split.addEventListener("pointercancel", up);
  });
  split.addEventListener("dblclick", () => setPw(null));
  split.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 80 : 24;
    const cur = $("#preview").getBoundingClientRect().width;
    if (e.key === "ArrowLeft") (e.preventDefault(), setPw(cur + step, true));
    else if (e.key === "ArrowRight") (e.preventDefault(), setPw(cur - step, true));
  });
  addEventListener("resize", () => {
    const v = parseInt(layoutEl.style.getPropertyValue("--pw"), 10);
    if (v) setPw(v);
  });

  $$("[data-device]").forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-device]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const d = b.dataset.device;
      $("#layout").classList.toggle("no-preview", d === "off");
      $("#preview").classList.toggle("mobile", d === "mobile");
      if (d !== "off") reloadPreview();
    })
  );

  /* ------------------------------------------------------- field builders */

  function wrap(label, control, hint) {
    return h("label", { class: "field" }, h("span", {}, label), control, hint ? h("small", { html: hint }) : null);
  }

  function text(obj, key, label, o = {}) {
    const input = o.multiline ? h("textarea", { rows: o.rows || 3 }) : h("input", { type: o.type || "text" });
    input.value = obj[key] ?? "";
    if (o.placeholder) input.placeholder = o.placeholder;
    if (o.list) input.setAttribute("list", o.list);
    input.spellcheck = !o.code;
    input.addEventListener("input", () => {
      obj[key] = input.value;
      o.onInput && o.onInput(input.value);
      changed();
    });
    if (o.onChange) input.addEventListener("change", () => o.onChange(input.value, input));
    const el = wrap(label, input, o.hint);
    if (o.max) {
      const n = h("small", { class: "count" });
      const upd = () => {
        n.textContent = `${input.value.length} / ${o.max}`;
        n.classList.toggle("over", input.value.length > o.max);
      };
      input.addEventListener("input", upd);
      upd();
      el.append(n);
    }
    return el;
  }

  function check(obj, key, label, o = {}) {
    const input = h("input", { type: "checkbox" });
    input.checked = obj[key] == null && o.def != null ? o.def : !!obj[key];
    input.addEventListener("change", () => {
      obj[key] = input.checked;
      changed();
      if (o.rerender) render();
    });
    return h("label", { class: "check" }, input, h("span", {}, label));
  }

  function select(obj, key, label, options, o = {}) {
    const sel = h("select", {});
    options.forEach(([v, l]) => sel.append(h("option", { value: v }, l)));
    sel.value = obj[key] ?? options[0][0];
    sel.addEventListener("change", () => {
      obj[key] = sel.value;
      o.onChange && o.onChange(sel.value);
      changed();
      if (o.rerender) render();
    });
    return wrap(label, sel, o.hint);
  }

  function multi(obj, key, label, options) {
    const box = h("div", { class: "pills" });
    obj[key] = obj[key] || [];
    options.forEach(([v, l]) => {
      const b = h("button", { type: "button", class: "pill", "aria-pressed": String(obj[key].includes(v)) }, l);
      b.addEventListener("click", () => {
        const on = obj[key].includes(v);
        obj[key] = on ? obj[key].filter((x) => x !== v) : [...obj[key], v];
        b.setAttribute("aria-pressed", String(!on));
        changed();
      });
      box.append(b);
    });
    return h("div", { class: "field" }, h("span", {}, label), box);
  }

  // Editable list of short strings: chips you can add, remove and drag into order.
  function chips(obj, key, label, o = {}) {
    obj[key] = obj[key] || [];
    const arr = obj[key];
    const box = h("div", { class: "chips-edit" });
    const input = h("input", { type: "text", placeholder: o.placeholder || "Type and press Enter", list: o.list || null });
    let dragI = null;
    const draw = () => {
      box.innerHTML = "";
      arr.forEach((v, i) => {
        const c = h(
          "span",
          { class: "chip", draggable: "true", title: "Drag to reorder" },
          v,
          h("button", { type: "button", "aria-label": `Remove ${v}`, onclick: () => (arr.splice(i, 1), draw(), changed()) }, "×")
        );
        c.addEventListener("dragstart", (e) => {
          dragI = i;
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", v);
        });
        c.addEventListener("dragover", (e) => dragI != null && e.preventDefault());
        c.addEventListener("drop", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (dragI == null || dragI === i) return;
          const [m] = arr.splice(dragI, 1);
          arr.splice(i, 0, m);
          dragI = null;
          draw();
          changed();
        });
        c.addEventListener("dragend", () => (dragI = null));
        box.append(c);
      });
      box.append(input);
    };
    const add = () => {
      const parts = input.value.split(o.split === false ? /\n/ : /,/).map((s) => s.trim()).filter(Boolean);
      if (!parts.length) return;
      arr.push(...parts);
      input.value = "";
      draw();
      changed();
      input.focus();
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        add();
      } else if (e.key === "Backspace" && !input.value && arr.length) {
        arr.pop();
        draw();
        changed();
        input.focus();
      }
    });
    input.addEventListener("blur", add);
    draw();
    return h("div", { class: "field" }, h("span", {}, label), box, o.hint ? h("small", { html: o.hint }) : null);
  }

  // A list of longer strings (paragraphs, highlights), each its own textarea.
  function paragraphs(obj, key, label, o = {}) {
    obj[key] = obj[key] || [];
    const arr = obj[key];
    const box = h("div", { class: "paras" });
    const draw = () => {
      box.innerHTML = "";
      arr.forEach((v, i) => {
        const ta = h("textarea", { rows: o.rows || 3 });
        ta.value = v;
        ta.addEventListener("input", () => {
          arr[i] = ta.value;
          changed();
        });
        box.append(
          h(
            "div",
            { class: "para" },
            ta,
            h(
              "div",
              { class: "para-tools" },
              h("button", { type: "button", title: "Move up", disabled: i === 0, onclick: () => (arr.splice(i - 1, 0, arr.splice(i, 1)[0]), draw(), changed()) }, "↑"),
              h("button", { type: "button", title: "Move down", disabled: i === arr.length - 1, onclick: () => (arr.splice(i + 1, 0, arr.splice(i, 1)[0]), draw(), changed()) }, "↓"),
              h("button", { type: "button", title: "Remove", class: "danger", onclick: () => (arr.splice(i, 1), draw(), changed()) }, "×")
            )
          )
        );
      });
      box.append(h("button", { type: "button", class: "add small", onclick: () => (arr.push(""), draw(), changed(), $$("textarea", box).pop().focus()) }, "+ " + (o.add || "Add")));
    };
    draw();
    return h("div", { class: "field" }, h("span", {}, label), box, o.hint ? h("small", { html: o.hint }) : null);
  }

  const MD_HINT = "Formatting: <code>**bold**</code>, <code>*accent*</code>, <code>[text](https://…)</code>";

  /* ------------------------------------------------- sortable item lists */

  let drag = null; // { arr, index, group }

  function itemList(cfg) {
    // cfg: { arr, group, title(it), meta(it), body(it, refresh), make(), addLabel, extraTools(it, arr, i) }
    const list = h("div", { class: "items", "data-group": cfg.group });
    cfg.arr.forEach((it, i) => list.append(itemCard(cfg, it, i)));
    if (!cfg.arr.length) list.append(h("p", { class: "empty" }, cfg.empty || "Nothing here yet. Drag something in or add one."));

    // Dropping on the list itself (below the last item, or into an empty list) appends.
    list.addEventListener("dragover", (e) => {
      if (!drag || drag.group !== cfg.group) return;
      e.preventDefault();
      list.classList.add("drop-end");
    });
    list.addEventListener("dragleave", (e) => !list.contains(e.relatedTarget) && list.classList.remove("drop-end"));
    list.addEventListener("drop", (e) => {
      list.classList.remove("drop-end");
      if (!drag || drag.group !== cfg.group) return;
      e.preventDefault();
      moveItem(drag.arr, drag.index, cfg.arr, cfg.arr.length, cfg);
    });

    const add = !cfg.make ? null : h("button", {
      type: "button",
      class: "add",
      onclick: () => {
        const it = cfg.make();
        cfg.arr.push(it);
        open.add(it.id);
        changed();
        render();
        requestAnimationFrame(() => $(`.item[data-id="${CSS.escape(it.id)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
      },
    }, "+ " + cfg.addLabel);
    return h("div", { class: "item-list" }, list, add);
  }

  function itemCard(cfg, it, i) {
    if (!it.id) it.id = uid(cfg.title(it));
    const isOpen = open.has(it.id);
    const titleEl = h("b", {}, cfg.title(it) || "Untitled");
    const metaEl = h("span", { class: "meta" }, cfg.meta ? cfg.meta(it) : "");
    const refresh = () => {
      titleEl.textContent = cfg.title(it) || "Untitled";
      metaEl.textContent = cfg.meta ? cfg.meta(it) : "";
    };
    const handle = h("span", { class: "handle", title: "Drag to move", "aria-hidden": "true" }, "⋮⋮");
    const arr = cfg.arr;
    const card = h(
      "div",
      { class: "item" + (isOpen ? " open" : ""), "data-id": it.id },
      h(
        "div",
        { class: "item-head" },
        handle,
        h("button", { type: "button", class: "item-title", "aria-expanded": String(isOpen), onclick: () => {
          const opening = !open.has(it.id);
          opening ? open.add(it.id) : open.delete(it.id);
          render();
          if (opening) targetPreview(section, it.id);
        } }, titleEl, metaEl),
        cfg.extraTools ? cfg.extraTools(it, arr, i) : null,
        h("button", { type: "button", class: "tool", title: "Move up", disabled: i === 0, onclick: () => moveItem(arr, i, arr, i - 1, cfg) }, "↑"),
        h("button", { type: "button", class: "tool", title: "Move down", disabled: i === arr.length - 1, onclick: () => moveItem(arr, i, arr, i + 2, cfg) }, "↓"),
        h("button", {
          type: "button",
          class: "tool danger",
          title: "Delete",
          onclick: () => {
            if (!confirm(cfg.deleteMessage ? cfg.deleteMessage(it) : `Delete “${cfg.title(it) || "this item"}”?`)) return;
            arr.splice(i, 1);
            if (cfg.onDelete) cfg.onDelete(it);
            changed();
            render();
          },
        }, "×")
      ),
      isOpen ? h("div", { class: "item-body" }, cfg.body(it, refresh)) : null
    );

    // Drag only from the handle, so text in inputs can still be selected.
    handle.addEventListener("mousedown", () => (card.draggable = true));
    card.addEventListener("dragstart", (e) => {
      if (!card.draggable) return e.preventDefault();
      drag = { arr, index: i, group: cfg.group };
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", it.id);
      requestAnimationFrame(() => card.classList.add("dragging"));
    });
    card.addEventListener("dragend", () => {
      card.draggable = false;
      card.classList.remove("dragging");
      drag = null;
      $$(".drop-before, .drop-after, .drop-end").forEach((el) => el.classList.remove("drop-before", "drop-after", "drop-end"));
    });
    card.addEventListener("dragover", (e) => {
      if (!drag || drag.group !== cfg.group) return;
      e.preventDefault();
      e.stopPropagation();
      const r = card.getBoundingClientRect();
      const after = e.clientY > r.top + r.height / 2;
      card.classList.toggle("drop-after", after);
      card.classList.toggle("drop-before", !after);
    });
    card.addEventListener("dragleave", () => card.classList.remove("drop-before", "drop-after"));
    card.addEventListener("drop", (e) => {
      if (!drag || drag.group !== cfg.group) return;
      e.preventDefault();
      e.stopPropagation();
      const after = card.classList.contains("drop-after");
      card.classList.remove("drop-before", "drop-after");
      moveItem(drag.arr, drag.index, arr, i + (after ? 1 : 0), cfg);
    });
    return card;
  }

  function moveItem(fromArr, fromI, toArr, toI, cfg) {
    if (toI < 0) return;
    if (fromArr === toArr && (toI === fromI || toI === fromI + 1)) return;
    const [it] = fromArr.splice(fromI, 1);
    if (fromArr === toArr && fromI < toI) toI--;
    toArr.splice(Math.min(toI, toArr.length), 0, it);
    if (cfg && cfg.normalize) cfg.normalize(it, toArr);
    changed();
    render();
  }

  /* ---------------------------------------------------------- sections */

  const SECTIONS = [
    { id: "site", label: "Site & links" },
    { id: "nav", label: "Top bar", items: () => ((doc.nav && doc.nav.items) || []).map((x) => [x.id, "Link: " + x.label]) },
    { id: "hero", label: "Hero" },
    { id: "marquee", label: "Scrolling strip" },
    { id: "work", label: "Things I've built", items: () => [...doc.projects.map((p) => [p.id, p.name]), ...doc.archive.map((a) => [a.id, a.name + " (archive)"])] },
    { id: "illustrations", label: "Illustrations", items: () => (doc.illustrations || []).map((a) => [a.id, a.name]) },
    { id: "stack", label: "Toolbox", items: () => doc.stack.cards.map((c) => [c.id, c.title]) },
    { id: "career", label: "Career", items: () => doc.career.items.map((x) => [x.id, x.org || x.role]) },
    { id: "about", label: "About", items: () => (doc.about.stats || []).map((x) => [x.id, "Stat: " + x.label]) },
    { id: "activity", label: "Recent activity" },
    { id: "contact", label: "Contact", items: () => (doc.contact.buttons || []).map((b) => [b.id, "Button: " + b.label]) },
    { id: "export", label: "CV download" },
  ];

  // Older content shapes, upgraded on load so every field has a home in the editor.
  function migrate(d) {
    if (Array.isArray(d.marquee)) d.marquee = { show: true, items: d.marquee };
    d.activity = d.activity || { show: true, title: "recent activity", rows: 7, repos: [], types: Object.keys(EVENT_TYPES), messages: true };
    d.about.stats = d.about.stats || [];
    d.hero.buttons = d.hero.buttons || [];
    d.hero = Object.assign({ showPhoto: false, photo: "", photoAlt: "" }, d.hero);
    d.site = Object.assign({ animateTitles: true }, d.site);
    d.contact.buttons = d.contact.buttons || [];
    d.illustrations = d.illustrations || [];
    d.export = Object.assign(
      { show: true, label: "CV", title: "Download my CV", intro: "Made from this page, so it's always up to date.", headline: "", location: "", phone: "", website: "", summary: "", fileName: "", style: "ats", page: "a4", sections: ["summary", "experience", "projects", "skills", "education"], projects: [] },
      d.export || {}
    );
    if (!d.nav || !Array.isArray(d.nav.items))
      d.nav = { showSearch: true, items: [["work", "Work"], ["stack", "Stack"], ["experience", "Career"], ["about", "About"], ["contact", "Contact"]].map(([t, l]) => ({ id: "nav-" + t, label: l, target: t, url: "" })) };
    return d;
  }

  function renderSide() {
    const side = $("#side");
    side.innerHTML = "";
    SECTIONS.forEach((s) => {
      const btn = h("button", { type: "button", class: "side-sec" + (section === s.id ? " active" : ""), onclick: () => go(s.id) }, s.label);
      side.append(btn);
      if (s.items && section === s.id) {
        const ul = h("div", { class: "side-items" });
        s.items().forEach(([id, label]) =>
          ul.append(h("button", { type: "button", class: "side-item" + (open.has(id) ? " active" : ""), onclick: () => go(s.id, id) }, label || "Untitled"))
        );
        side.append(ul);
      }
    });
    side.append(
      h("div", { class: "side-foot" },
        h("a", { href: `https://github.com/${repo}/commits/${branch}/content.json`, target: "_blank", rel: "noopener" }, "History of published edits ↗"),
        h("a", { href: "./", target: "_blank", rel: "noopener" }, "Open the live site ↗")
      )
    );
  }

  // Links inside hints can jump to another section: <a data-go="illustrations">.
  $("#editor").addEventListener("click", (e) => {
    const a = e.target.closest("[data-go]");
    if (!a) return;
    e.preventDefault();
    go(a.dataset.go);
  });

  function go(id, itemId) {
    section = id;
    if (itemId) open.add(itemId);
    render();
    const target = itemId ? $(`.item[data-id="${CSS.escape(itemId)}"]`) : $("#editor h2");
    target?.scrollIntoView({ block: itemId ? "center" : "start", behavior: "smooth" });
    targetPreview(id, itemId);
  }

  function render() {
    renderSide();
    const ed = $("#editor");
    const y = ed.scrollTop;
    ed.innerHTML = "";
    const R = { site: sSite, nav: sNav, hero: sHero, marquee: sMarquee, work: sWork, illustrations: sIllustrations, stack: sStack, career: sCareer, about: sAbout, activity: sActivity, contact: sContact, export: sExport }[section];
    ed.append(...[R()].flat(Infinity).filter(Boolean));
    ed.scrollTop = y;
  }

  const head = (title, sub) => [h("h2", {}, title), sub ? h("p", { class: "muted lead", html: sub }) : null];
  const group = (title, ...kids) => h("fieldset", { class: "group" }, h("legend", {}, title), ...kids);
  const row = (...kids) => h("div", { class: "row" }, ...kids);

  function sSite() {
    const s = doc.site;
    return [
      ...head("Site & links", "Your name, links and the facts the rest of the page is built from."),
      group(
        "Identity",
        row(text(s, "name", "Full name"), text(s, "shortName", "Short name (top bar)")),
        text(s, "title", "Browser tab title"),
        text(s, "description", "Search description", { multiline: true, rows: 2, max: 160, hint: "What Google and link previews show under your name." }),
        text(s, "footerNote", "Footer line")
      ),
      group(
        "Links",
        row(text(s, "github", "GitHub username", { code: true }), text(s, "repo", "This site's repo", { code: true, hint: "Used for the “Source code” link." })),
        text(s, "linkedin", "LinkedIn URL", { code: true }),
        text(s, "email", "Email", { type: "email", code: true }),
        h("small", { class: "muted", html: "Buttons can use <code>{linkedin}</code>, <code>{github}</code> and <code>mailto:{email}</code> as their link, so changing a link here updates every button." })
      ),
      group(
        "Stats",
        text(s, "codingSince", "Coding since", {
          type: "date",
          hint: "The “years” stat counts whole years from this date and goes up by itself every year. Pick which stats show in About.",
        })
      ),
      group(
        "Motion",
        check(s, "animateTitles", "Bring section titles in word by word", { def: true }),
        h("small", { class: "muted" }, "Each word rises and un-blurs when the title scrolls into view. Off: the whole title fades up instead. Visitors who ask their device for reduced motion never see either.")
      ),
    ];
  }

  // A section's on/off switch. Hidden sections leave the nav, the command menu and the numbering.
  const showToggle = (obj, what) => check(obj, "show", `Show ${what} on the site`, { invert: false, def: true });

  function num(obj, key, label, o = {}) {
    const input = h("input", { type: "number", min: o.min ?? 0, max: o.max ?? 99, step: 1 });
    input.value = obj[key] ?? o.def ?? "";
    input.addEventListener("input", () => {
      const v = parseInt(input.value, 10);
      obj[key] = Number.isFinite(v) ? v : o.def;
      changed();
    });
    return wrap(label, input, o.hint);
  }

  // Buttons (hero, contact): label, link, style, icon, new tab. Drag to reorder.
  function buttonsEditor(arr, groupName) {
    return itemList({
      arr,
      group: groupName,
      title: (b) => b.label,
      meta: (b) => `${b.style === "ghost" ? "outline" : "filled"} · ${b.url || "no link"}`,
      body: (b, refresh) => [
        row(text(b, "label", "Text", { onInput: refresh }), text(b, "url", "Link", { code: true, onInput: refresh, placeholder: "https://…, #work, mailto:{email}, tel:+961…" })),
        row(
          select(b, "style", "Style", [["primary", "Filled (white)"], ["ghost", "Outline"]], { onChange: refresh }),
          select(b, "icon", "Icon", BTN_ICONS)
        ),
        check(b, "newTab", "Open in a new tab"),
      ],
      make: () => ({ id: uid("button"), label: "New button", url: "", style: "ghost", icon: "link", newTab: true }),
      addLabel: "Add a button",
      empty: "No buttons. Add one.",
    });
  }

  // Where a top-bar link can go: a section of the page, or any link.
  const NAV_TARGETS = [
    ["work", "Things I've built"], ["stack", "Toolbox"], ["experience", "Career"], ["about", "About"],
    ["contact", "Contact"], ["home", "Top of the page"], ["custom", "A custom link"],
  ];
  const SECTION_FOR_TARGET = { work: "work", stack: "stack", experience: "career", about: "about", contact: "contact" };
  function sNav() {
    const n = doc.nav;
    const hiddenNote = (it) => {
      const sec = SECTION_FOR_TARGET[it.target];
      const obj = sec && doc[sec];
      return obj && obj.show === false ? "That section is hidden, so this link won't show until you turn the section back on." : "";
    };
    return [
      ...head("Top bar", "The floating bar at the top of the page. Drag links to reorder them. Links to hidden sections are left out automatically."),
      group(
        "Bar",
        row(text(doc.site, "shortName", "Name next to your photo"), h("div", { class: "field end" }, check(n, "showSearch", "Show the search button (Ctrl K)", { def: true })))
      ),
      h("h3", {}, "Links"),
      itemList({
        arr: n.items,
        group: "nav",
        title: (it) => it.label,
        meta: (it) => (it.target === "custom" ? it.url || "no link yet" : (NAV_TARGETS.find(([k]) => k === it.target) || [, ""])[1]),
        body: (it, refresh) => [
          row(
            text(it, "label", "Text", { onInput: refresh }),
            select(it, "target", "Goes to", NAV_TARGETS, { rerender: true, onChange: refresh })
          ),
          it.target === "custom"
            ? text(it, "url", "Link", { code: true, onInput: refresh, placeholder: "https://…, mailto:{email}, {github}", hint: "Opens in a new tab when it's a web address." })
            : null,
          hiddenNote(it) ? h("small", { class: "muted" }, hiddenNote(it)) : null,
        ],
        make: () => ({ id: uid("nav"), label: "New link", target: "custom", url: "" }),
        addLabel: "Add a link",
        empty: "No links. The bar shows only your photo and name.",
      }),
      h("p", { class: "muted small" }, "On phones the bar has room for about five short links; keep labels to one word."),
    ];
  }

  function sHero() {
    const x = doc.hero;
    return [
      ...head("Hero", "The first screen."),
      group(
        "Status chip",
        text(x, "status", "Text", { hint: MD_HINT }),
        text(x, "statusLink", "Link", { code: true, placeholder: "#work or https://…" }),
        check(x, "statusLive", "Replace it with my latest GitHub push when there is one")
      ),
      group("Name", text(x, "eyebrow", "Line above the name"), row(text(x, "firstName", "First line"), text(x, "lastName", "Second line (gradient)"))),
      group(
        "Photo",
        check(x, "showPhoto", "Show my photo next to the name (above it on phones)", { def: true }),
        text(x, "photo", "Image", { code: true, placeholder: "assets/img/portrait.webp", hint: "A path in this repo or an https:// link. Use a cut-out with a transparent background (PNG or WebP, about 1000px wide): it fades into the page at the bottom." }),
        text(x, "photoAlt", "Description for screen readers", { placeholder: `${x.firstName || ""} ${x.lastName || ""}`.trim() })
      ),
      group(
        "Sentence",
        text(x, "ledeBefore", "Starts with"),
        chips(x, "words", "Rotating words", { hint: "They swap every few seconds. Drag to reorder." }),
        text(x, "ledeAfter", "Ends with", { multiline: true, rows: 2 })
      ),
      h("h3", {}, "Buttons"),
      buttonsEditor(x.buttons, "hero-buttons"),
      text(x, "stackLine", "Bottom-right line"),
    ];
  }

  function sMarquee() {
    return [
      ...head("Scrolling strip", "The band of technologies under the hero."),
      showToggle(doc.marquee, "the strip"),
      chips(doc.marquee, "items", "Items", { hint: "Drag to reorder." }),
    ];
  }

  function sActivity() {
    const a = doc.activity;
    a.types = a.types || Object.keys(EVENT_TYPES);
    a.repos = a.repos || [];
    return [
      ...head("Recent activity", "The terminal under About. It reads your public GitHub events from the last 90 days, live on every visit."),
      showToggle(a, "the activity terminal"),
      group(
        "Display",
        row(text(a, "title", "Title", { placeholder: "recent activity" }), num(a, "rows", "Rows", { min: 1, max: 20, def: 7 })),
        check(a, "messages", "Show commit messages")
      ),
      group(
        "What to show",
        multi(a, "types", "Event types", Object.entries(EVENT_TYPES)),
        chips(a, "repos", "Only these repos", {
          placeholder: "owner/name or just name, Enter to add",
          hint: "Leave empty for all repos. Collaborations count too, e.g. <code>bakamitai-app</code>.",
        })
      ),
      h("p", { class: "muted small" }, "The hero's “Latest push” chip ignores this filter: it shows the latest push to any public repo you own or collaborate on, and updates within about 2 minutes. Pushes in this feed can show up hours late, because GitHub delivers its activity feed with a delay."),
    ];
  }

  const projectDefaults = (p) => {
    const d = { repo: "", visibility: "auto", knownPublic: false, url: "", lang: "", size: "", art: "layers", cats: [], badge: "", badgeWarm: false, desc: "", highlights: [], tags: [], links: [] };
    for (const [k, v] of Object.entries(d)) if (p[k] == null) p[k] = Array.isArray(v) ? [] : v;
    return p;
  };

  function repoField(p, refresh) {
    const status = h("small", { class: "repo-status" });
    const show = () => {
      const fn = fullName(p.repo);
      if (p.visibility === "private") status.textContent = "Always shown as Private, whatever GitHub says.";
      else if (!fn) status.textContent = p.url ? "No repo: the card links to the custom link." : "No repo: shown as Private.";
      else status.textContent = p.knownPublic ? "Public on GitHub: the card links to it and shows its stars." : "Private or not found on GitHub: shown as Private until it's public.";
    };
    const checkRepo = async () => {
      const fn = fullName(p.repo);
      p.repo = fn;
      show();
      if (!fn) return;
      status.textContent = "Checking GitHub…";
      try {
        const r = await api(`/repos/${fn}`);
        p.knownPublic = !r.private;
        if (!p.lang && r.language) p.lang = r.language;
        if (!p.desc && r.description) p.desc = r.description;
        if ((!p.name || p.name === "New project") && r.name) p.name = r.name;
        changed();
        render();
      } catch (err) {
        p.knownPublic = false;
        changed();
        show();
      }
    };
    const el = text(p, "repo", "GitHub repo", {
      code: true,
      list: "repo-list",
      placeholder: "owner/name or a github.com link (leave empty for private)",
      onChange: checkRepo,
    });
    el.append(status);
    show();
    return el;
  }

  /* ----------------------------------------- toolbox check for languages */

  // When a project's language (or a part of it, like Qt in C++/Qt) isn't listed in any
  // Toolbox card, offer to add it, with an editable name and a suggested card.
  const chipCards = () => (doc.stack.cards || []).filter((c) => c.type !== "languages");
  const norm = (s) => (window.LANGS ? LANGS.canonical(s) : String(s || "").trim());
  const partsOf = (s) => (window.LANGS ? LANGS.parts(s) : [String(s || "").trim()].filter(Boolean));
  function inToolbox(name) {
    const want = name.toLowerCase();
    return chipCards().some((c) => (c.chips || []).some((ch) => partsOf(ch).some((x) => x.toLowerCase() === want)));
  }
  function suggestCard(name) {
    const find = (re) => chipCards().find((c) => re.test(`${c.id} ${c.title}`));
    let pick = null;
    if (/react native|flutter|kotlin|swift|dart|jetpack|expo|android|ios|wpf|winforms|winui|qt|c\+\+/i.test(name)) pick = find(/mobile|desktop/i);
    else if (/docker|kubernetes|azure|aws|linux|shell|powershell|actions|devops|terraform|nginx|cloud/i.test(name)) pick = find(/infra|cloud|devops|delivery/i);
    else if (/llm|ai|arduino|sensor|printer|scanner|camera/i.test(name)) pick = find(/hardware|ai/i);
    return pick || find(/web|backend/i) || chipCards()[0];
  }
  function toolboxPrompt(p) {
    if (!p.lang || !chipCards().length) return null;
    const ignore = new Set((doc.stack.toolboxIgnore || []).map((x) => x.toLowerCase()));
    const missing = partsOf(p.lang).filter((x) => !inToolbox(x) && !ignore.has(x.toLowerCase()));
    if (!missing.length) return null;
    const input = h("input", { type: "text" });
    input.value = missing.join(", ");
    const sel = h("select", {});
    chipCards().forEach((c) => sel.append(h("option", { value: c.id }, c.title)));
    sel.value = suggestCard(missing[0]).id;
    return h(
      "div",
      { class: "notice" },
      h("p", {}, h("b", {}, missing.join(", ")), ` ${missing.length > 1 ? "aren't" : "isn't"} in your Toolbox yet. Add ${missing.length > 1 ? "them" : "it"}?`),
      h(
        "div",
        { class: "notice-row" },
        wrap("Name", input, "Edit it before adding. Separate several with commas."),
        wrap("Toolbox card", sel),
        h("div", { class: "field end" },
          h("button", {
            type: "button",
            class: "btn small primary",
            onclick: () => {
              const card = doc.stack.cards.find((c) => c.id === sel.value);
              const items = input.value.split(",").map((s) => norm(s)).filter(Boolean);
              if (!card || !items.length) return;
              card.chips = card.chips || [];
              items.forEach((it) => card.chips.some((ch) => ch.toLowerCase() === it.toLowerCase()) || card.chips.push(it));
              changed();
              render();
              toast(`Added ${items.join(", ")} to ${card.title}.`);
            },
          }, "Add to Toolbox")
        )
      ),
      h("button", {
        type: "button",
        class: "linkish small",
        onclick: () => {
          doc.stack.toolboxIgnore = [...(doc.stack.toolboxIgnore || []), ...missing];
          changed();
          render();
        },
      }, "Don't ask about " + (missing.length > 1 ? "these" : "this one"))
    );
  }

  function projectBody(p, refresh, featured) {
    projectDefaults(p);
    // Not saved (non-enumerable): the drawing the dropdown showed before the last change.
    if (p._lastArt === undefined) Object.defineProperty(p, "_lastArt", { value: p.art, writable: true, enumerable: false, configurable: true });
    const filters = doc.work.filters || [];
    return [
      row(
        text(p, "name", "Title", { onInput: refresh }),
        text(p, "lang", "Language", {
          placeholder: "Filled from GitHub if empty",
          hint: "Spelling is tidied for you (react-native → React Native). Use / for a mix, e.g. C++/Qt.",
          onChange: (v) => {
            const tidy = window.LANGS ? LANGS.canonical(v) : v.trim();
            p.lang = tidy;
            changed();
            render();
          },
        })
      ),
      toolboxPrompt(p),
      row(
        repoField(p, refresh),
        select(p, "visibility", "Visibility", [["auto", "Public when the repo is public"], ["private", "Always private"]], { rerender: true })
      ),
      text(p, "url", "Custom link (optional)", { code: true, placeholder: "https://… a demo, a store page, a video", hint: "Used instead of the repo link. Ignored when the project is always private." }),
      text(p, "desc", featured ? "Description" : "One-line description", { multiline: featured, rows: 3, hint: MD_HINT }),
      featured
        ? [
            paragraphs(p, "highlights", "What it does / what I did", { add: "Add a point", rows: 2, hint: "Shown as a checklist under the description. Best on large cards." }),
            chips(p, "tags", "Tech tags"),
            row(text(p, "badge", "Badge", { placeholder: "e.g. v0.3 · private beta, Collaboration" }), h("div", { class: "field end" }, check(p, "badgeWarm", "Highlight the badge"))),
            multi(p, "cats", "Filters", filters.map((f) => [f.id, f.label])),
            row(select(p, "size", "Card size", SIZES), select(p, "art", "Illustration", artOptions(), {
              // Remember the last built-in drawing, so deleting an upload restores it.
              onChange: (v) => {
                const last = p._lastArt ?? "layers";
                if (!v.startsWith("u:")) p.artPrev = v;
                else if (!String(last).startsWith("u:")) p.artPrev = last;
                p._lastArt = v;
              }, hint: 'Upload your own under <a href="#" data-go="illustrations">Illustrations</a>.' })),
            linksEditor(p),
          ]
        : null,
    ];
  }

  function linksEditor(p) {
    p.links = p.links || [];
    const box = h("div", { class: "links-edit" });
    const draw = () => {
      box.innerHTML = "";
      p.links.forEach((l, i) => {
        box.append(
          h(
            "div",
            { class: "link-row" },
            text(l, "label", "Label"),
            text(l, "url", "URL", { code: true }),
            h("div", { class: "field end" }, check(l, "primary", "Main button")),
            h("button", { type: "button", class: "tool danger", title: "Remove link", onclick: () => (p.links.splice(i, 1), draw(), changed()) }, "×")
          )
        );
      });
      box.append(h("button", { type: "button", class: "add small", onclick: () => (p.links.push({ label: "Source", url: "", primary: false }), draw(), changed()) }, "+ Add a button"));
    };
    draw();
    return h("div", { class: "field" }, h("span", {}, "Buttons on the card"), box, h("small", {}, "Only shown when the project is public."));
  }

  function sWork() {
    const w = doc.work;
    const metaOf = (p) => [p.visibility === "private" ? "private" : fullName(p.repo) || (p.url ? "link" : "private"), p.lang].filter(Boolean).join(" · ");
    const base = {
      group: "work",
      title: (p) => p.name,
      meta: metaOf,
      normalize: (it, arr) => {
        if (arr === doc.projects) projectDefaults(it);
      },
    };
    const toOther = (it, arr, i) =>
      h("button", {
        type: "button",
        class: "tool text",
        title: arr === doc.projects ? "Move to the archive list" : "Move up to the featured grid",
        onclick: () => moveItem(arr, i, arr === doc.projects ? doc.archive : doc.projects, (arr === doc.projects ? doc.archive : doc.projects).length, base),
      }, arr === doc.projects ? "→ archive" : "→ featured");
    return [
      ...head("Things I've built", "Drag projects to reorder them, or between the featured grid and the archive list. A project without a public repo shows as Private."),
      group(
        "Section",
        showToggle(w, "this section"),
        row(text(w, "kicker", "Label"), text(w, "title", "Heading", { hint: "Wrap a word in *stars* for the accent." })),
        check(w, "showArchive", "Show the archive list", { def: true }),
        row(text(w, "archiveTitle", "Archive heading"), text(w, "archiveLink", "“All repositories” link text", { hint: "Leave empty to hide the link." }))
      ),
      group(
        "Filters",
        filtersEditor(w),
        h("small", { class: "muted" }, "Each project picks its filters. A filter with no projects is hidden.")
      ),
      h("h3", {}, "Featured grid"),
      h("p", { class: "muted small" }, "On desktop the grid has 4 columns. Mix card sizes so rows fill up, and check the preview."),
      itemList({
        ...base,
        arr: doc.projects,
        body: (p, refresh) => projectBody(p, refresh, true),
        make: () => projectDefaults({ id: uid("project"), name: "New project", visibility: "auto" }),
        addLabel: "Add a project",
        extraTools: toOther,
      }),
      h("h3", {}, "Archive list"),
      itemList({
        ...base,
        arr: doc.archive,
        body: (p, refresh) => projectBody(p, refresh, false),
        make: () => ({ id: uid("archive"), name: "New item", repo: "", visibility: "auto", knownPublic: false, lang: "", desc: "" }),
        addLabel: "Add to the archive",
        extraTools: toOther,
      }),
    ];
  }

  function filtersEditor(w) {
    w.filters = w.filters || [];
    const box = h("div", { class: "links-edit" });
    const draw = () => {
      box.innerHTML = "";
      w.filters.forEach((f, i) =>
        box.append(
          h(
            "div",
            { class: "link-row two" },
            text(f, "label", "Label", { onChange: () => render() }),
            h("button", {
              type: "button",
              class: "tool danger",
              title: "Remove filter",
              onclick: () => {
                w.filters.splice(i, 1);
                [...doc.projects].forEach((p) => (p.cats = (p.cats || []).filter((c) => c !== f.id)));
                changed();
                render();
              },
            }, "×")
          )
        )
      );
      box.append(
        h("button", {
          type: "button",
          class: "add small",
          onclick: () => {
            w.filters.push({ id: uid("filter"), label: "New filter" });
            changed();
            render();
          },
        }, "+ Add a filter")
      );
    };
    draw();
    return box;
  }

  function sStack() {
    const k = doc.stack;
    return [
      ...head("Toolbox", "Cards of skills and tools. A “Live language bar” card is counted from GitHub on every visit; each one can look at a different set of repos."),
      group("Section", showToggle(k, "this section"), row(text(k, "kicker", "Label"), text(k, "title", "Heading")), text(k, "sub", "Text beside the heading", { multiline: true, rows: 2, hint: MD_HINT })),
      itemList({
        arr: k.cards,
        group: "stack",
        title: (c) => c.title,
        meta: (c) => (c.type === "languages" ? `live languages · ${{ all: "all repos", own: "my repos", collab: "collaborations", picked: (c.repos || []).length + " picked repos" }[c.source || "all"]}` : `${(c.chips || []).length} items`),
        body: (c, refresh) => [
          row(text(c, "title", "Title", { onInput: refresh }), select(c, "icon", "Icon", ICON_KEYS.map((x) => [x, x]))),
          row(
            select(c, "type", "Kind", [["chips", "List of skills"], ["languages", "Live language bar"]], { rerender: true }),
            h("div", { class: "field end" }, check(c, "wide", "Wide card (2 columns)"))
          ),
          text(c, "desc", "Short description"),
          c.type === "languages"
            ? langSettings(c, refresh)
            : chips(c, "chips", "Skills", { hint: "Drag to reorder. Paste a comma-separated list to add many." }),
        ],
        make: () => ({ id: uid("card"), type: "chips", icon: "code", wide: false, title: "New card", desc: "", chips: [] }),
        addLabel: "Add a card",
      }),
    ];
  }

  function langSettings(c, refresh) {
    c.source = c.source || "all";
    c.repos = c.repos || [];
    c.exclude = c.exclude || [];
    return group(
      "Language bar settings",
      row(
        select(c, "source", "Count languages from", [["portfolio", "GitHub repos + every project on this page"], ["all", "My repos + collaborations"], ["own", "Only my repos"], ["collab", "Only collaborations"], ["picked", "Only the repos I pick"]], { rerender: true, onChange: refresh }),
        num(c, "max", "Max languages shown", { min: 2, max: 12, def: 7, hint: "The rest are grouped as Other." })
      ),
      c.source === "picked" ? chips(c, "repos", "Repos", { list: "repo-list", placeholder: "owner/name or just name, Enter to add", hint: "Only public repos can be counted." }) : null,
      c.source === "picked" ? null : check(c, "forks", "Also count my forks"),
      chips(c, "exclude", "Leave out these languages", { placeholder: "e.g. CSS, HTML" }),
      text(c, "note", "Note under the bar", { placeholder: "Empty = “Live from GitHub · primary language of N repos”" })
    );
  }

  function sCareer() {
    const c = doc.career;
    return [
      ...head("Career", "Jobs, internships and education, newest first. Drag to reorder."),
      group("Section", showToggle(c, "this section"), row(text(c, "kicker", "Label"), text(c, "title", "Heading")), text(c, "sub", "Text beside the heading", { hint: MD_HINT })),
      itemList({
        arr: c.items,
        group: "career",
        title: (x) => [x.role, x.org].filter(Boolean).join(" · "),
        meta: (x) => x.when,
        body: (x, refresh) => [
          row(text(x, "role", "Role", { onInput: refresh }), text(x, "org", "Company or school", { onInput: refresh })),
          row(text(x, "when", "Dates", { placeholder: "e.g. Jun – Jul 2024", onInput: refresh }), h("div", { class: "field end" }, check(x, "current", "Current (pulsing dot)"))),
          check(x, "education", "Education (goes under Education in the downloadable CV, not Experience)", { def: (x.tags || []).some((t) => /^education$/i.test(t)) }),
          text(x, "desc", "What I did", { multiline: true, rows: 3, hint: MD_HINT }),
          chips(x, "tags", "Tags"),
        ],
        make: () => ({ id: uid("job"), when: "", current: false, role: "New role", org: "", desc: "", tags: [] }),
        addLabel: "Add an entry",
      }),
    ];
  }

  function sAbout() {
    const a = doc.about;
    return [
      ...head("About", "The photo is your GitHub profile picture, so changing it on GitHub changes it here."),
      group("Section", showToggle(a, "this section"), row(text(a, "kicker", "Label"), text(a, "title", "Heading"))),
      paragraphs(a, "paragraphs", "Paragraphs", { add: "Add a paragraph", rows: 5, hint: MD_HINT }),
      group(
        "Photo",
        text(a, "orbit", "Rotating badge text", { max: 37, hint: "It runs around a circle, so keep it short and end with a separator like “ • ”." }),
        text(a, "portraitTag", "Caption on the photo")
      ),
      h("h3", {}, "Stats"),
      h("p", { class: "muted small" }, "Numbers are counted live; you choose which ones show, their order and their labels. Up to 4 fit in a row."),
      itemList({
        arr: a.stats,
        group: "stats",
        title: (x) => x.label,
        meta: (x) => (STAT_TYPES.find(([k]) => k === x.type) || [, ""])[1],
        body: (x, refresh) => [row(select(x, "type", "Number", STAT_TYPES, { onChange: refresh }), text(x, "label", "Label", { onInput: refresh }))],
        make: () => ({ id: uid("stat"), type: "repos", label: "Original repos" }),
        addLabel: "Add a stat",
        empty: "No stats shown.",
      }),
    ];
  }

  /* ------------------------------------------------------ illustrations */

  // Built-in drawings plus every uploaded SVG ("u:<id>"), for the project dropdown.
  const artOptions = () => [
    ...ART_KEYS.map((k) => [k, k]),
    ...(doc.illustrations || []).map((a) => ["u:" + a.id, "Uploaded: " + (a.name || a.id)]),
  ];

  const svgDataUrl = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  const kb = (s) => Math.ceil(new Blob([s]).size / 1024);

  // Check that the text is an SVG and strip anything that could run code or load other
  // files. The site shows uploads as <img>, which never runs scripts, so this is a second line.
  function cleanSvg(text) {
    const doc2 = new DOMParser().parseFromString(String(text || "").trim(), "image/svg+xml");
    const svg = doc2.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== "svg" || doc2.getElementsByTagName("parsererror").length)
      throw new Error("That isn't a valid SVG file.");
    svg.querySelectorAll("script, foreignObject, iframe, object, embed").forEach((n) => n.remove());
    svg.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((a) => {
        const name = a.name.toLowerCase();
        const v = a.value.trim().toLowerCase();
        if (name.startsWith("on")) el.removeAttribute(a.name);
        else if ((name === "href" || name === "xlink:href") && !(v.startsWith("#") || v.startsWith("data:image/"))) el.removeAttribute(a.name);
      });
    });
    [...svg.attributes].forEach((a) => a.name.toLowerCase().startsWith("on") && svg.removeAttribute(a.name));
    // An <img> needs a viewBox (or a size) to scale; build one from width/height if missing.
    if (!svg.getAttribute("viewBox")) {
      const w = parseFloat(svg.getAttribute("width"));
      const hgt = parseFloat(svg.getAttribute("height"));
      if (w && hgt) svg.setAttribute("viewBox", `0 0 ${w} ${hgt}`);
    }
    if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    const out = new XMLSerializer().serializeToString(svg);
    if (kb(out) > MAX_SVG_KB) throw new Error(`That SVG is ${kb(out)} KB. Keep illustrations under ${MAX_SVG_KB} KB (simplify it or export it with fewer points).`);
    return out;
  }

  function addIllustration(name, text) {
    const svg = cleanSvg(text);
    const base = String(name || "illustration").replace(/\.svg$/i, "").trim() || "Illustration";
    const it = { id: uid(base), name: base, fit: "wide", svg };
    doc.illustrations.push(it);
    open.add(it.id);
    return it;
  }

  const usedBy = (a) => [...doc.projects, ...doc.archive].filter((p) => p.art === "u:" + a.id);

  function sIllustrations() {
    doc.illustrations = doc.illustrations || [];
    const file = h("input", { type: "file", accept: ".svg,image/svg+xml", multiple: true, hidden: true });
    file.addEventListener("change", async () => {
      const added = [];
      for (const f of file.files) {
        try {
          added.push(addIllustration(f.name, await f.text()).name);
        } catch (err) {
          toast(`${f.name}: ${err.message}`, true);
        }
      }
      if (added.length) {
        changed();
        render();
        toast(`Added ${added.join(", ")}. Pick it in a project's Illustration dropdown.`);
      }
    });
    const paste = h("textarea", { rows: 4, placeholder: "<svg viewBox=\"0 0 200 120\" …>…</svg>", spellcheck: "false", class: "code" });
    const pasteName = h("input", { type: "text", placeholder: "Name, e.g. Admin dashboard" });
    const drop = h(
      "div",
      { class: "dropzone" },
      h("p", {}, h("b", {}, "Drop SVG files here"), " or ", h("button", { type: "button", class: "linkish", onclick: () => file.click() }, "choose files")),
      h("small", {}, `Up to ${MAX_SVG_KB} KB each. Scripts and external links are removed.`),
      file
    );
    drop.addEventListener("dragover", (e) => {
      if ([...(e.dataTransfer?.types || [])].includes("Files")) {
        e.preventDefault();
        drop.classList.add("over");
      }
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", async (e) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      drop.classList.remove("over");
      const added = [];
      for (const f of e.dataTransfer.files) {
        if (!/\.svg$/i.test(f.name) && f.type !== "image/svg+xml") {
          toast(`${f.name} isn't an SVG.`, true);
          continue;
        }
        try {
          added.push(addIllustration(f.name, await f.text()).name);
        } catch (err) {
          toast(`${f.name}: ${err.message}`, true);
        }
      }
      if (added.length) {
        changed();
        render();
        toast(`Added ${added.join(", ")}.`);
      }
    });

    return [
      ...head("Illustrations", "Upload your own SVGs. Each one is added to the Illustration dropdown of every project under Things I've built."),
      drop,
      group(
        "Or paste SVG code",
        wrap("Name", pasteName),
        wrap("SVG code", paste),
        h("button", {
          type: "button",
          class: "btn small primary",
          onclick: () => {
            try {
              addIllustration(pasteName.value || "Pasted illustration", paste.value);
              changed();
              render();
              toast("Added. Pick it in a project's Illustration dropdown.");
            } catch (err) {
              toast(err.message, true);
            }
          },
        }, "Add illustration")
      ),
      h("h3", {}, "Your illustrations"),
      itemList({
        arr: doc.illustrations,
        group: "illustrations",
        title: (a) => a.name,
        meta: (a) => {
          const n = usedBy(a).length;
          return `${(FITS.find(([k]) => k === a.fit) || FITS[1])[1].split(" ")[0]} · ${kb(a.svg || "")} KB · ${n ? `used by ${n}` : "not used yet"}`;
        },
        body: (a, refresh) => {
          const img = h("img", { class: "art-preview-img", src: svgDataUrl(a.svg), alt: "" });
          const users = usedBy(a);
          return [
            h("div", { class: "art-preview fit-" + (a.fit || "wide") }, img),
            row(text(a, "name", "Name", { onInput: refresh }), select(a, "fit", "Size on the card", FITS, { rerender: true })),
            h(
              "div",
              { class: "field" },
              h("span", {}, "Use it on"),
              h(
                "div",
                { class: "pills" },
                doc.projects.map((p) => {
                  const on = p.art === "u:" + a.id;
                  return h("button", {
                    type: "button",
                    class: "pill",
                    "aria-pressed": String(on),
                    title: on ? "Click to go back to a built-in drawing" : "Use this illustration on " + p.name,
                    onclick: () => {
                      // Remember the built-in drawing so switching back restores it.
                      if (!on && !String(p.art || "").startsWith("u:")) p.artPrev = p.art;
                      p.art = on ? p.artPrev || "layers" : "u:" + a.id;
                      changed();
                      render();
                    },
                  }, p.name);
                })
              ),
              h("small", {}, users.length ? `Shown on ${users.map((p) => p.name).join(", ")}.` : "Click a project to put this illustration on its card.")
            ),
            h("div", { class: "row-actions" },
              h("button", {
                type: "button",
                class: "btn small ghost",
                onclick: async () => {
                  const pick = h("input", { type: "file", accept: ".svg,image/svg+xml" });
                  pick.addEventListener("change", async () => {
                    try {
                      a.svg = cleanSvg(await pick.files[0].text());
                      changed();
                      render();
                      toast("Replaced. Every card using it updates.");
                    } catch (err) {
                      toast(err.message, true);
                    }
                  });
                  pick.click();
                },
              }, "Replace file"),
              h("a", { class: "btn small ghost", href: svgDataUrl(a.svg), download: (a.name || "illustration") + ".svg" }, "Download")
            ),
          ];
        },
        make: null,
        addLabel: null,
        empty: "No uploads yet. Drop an SVG above.",
        deleteMessage: (a) => {
          const n = usedBy(a).length;
          return `Delete “${a.name}”?${n ? ` ${n} project${n > 1 ? "s use" : " uses"} it and will switch to a built-in drawing.` : ""}`;
        },
        onDelete: (a) => usedBy(a).forEach((p) => (p.art = p.artPrev || "layers")),
      }),
      h("h3", {}, "Built-in drawings"),
      h("p", { class: "muted small" }, `${ART_KEYS.join(", ")}. These follow the site's colours automatically.`),
    ];
  }

  function sContact() {
    const c = doc.contact;
    return [
      ...head("Contact", "The closing section."),
      group("Section", showToggle(c, "this section"), text(c, "kicker", "Label"), text(c, "title", "Heading", { multiline: true, rows: 2, hint: "A new line breaks the heading. Wrap words in *stars* for the accent." }), text(c, "lede", "Text", { multiline: true, rows: 3, hint: MD_HINT })),
      h("h3", {}, "Buttons"),
      buttonsEditor(c.buttons, "contact-buttons"),
    ];
  }

  // The CV visitors download from the top bar (assets/js/cv.js). It is built from the rest of
  // the content, so this section only holds what the page doesn't already say.
  const CV_SECTIONS = [["summary", "Summary"], ["experience", "Experience"], ["projects", "Projects"], ["skills", "Skills"], ["education", "Education"], ["archive", "Other projects (archive)"]];
  function sExport() {
    const e = doc.export;
    return [
      ...head("CV download", "A <b>CV</b> button in the top bar (and <code>#cv</code> links) lets visitors download a CV made from this page: an ATS-friendly PDF in one click, or a designed PDF, Word or text file with the sections they pick."),
      showToggle(e, "the CV button"),
      group(
        "Button and panel",
        row(text(e, "label", "Button text", { placeholder: "CV" }), text(e, "title", "Panel heading", { placeholder: "Download my CV" })),
        text(e, "intro", "Line under the heading")
      ),
      group(
        "On the CV",
        text(e, "headline", "Headline under your name", { placeholder: doc.hero.eyebrow || "", hint: "Empty uses the line above your name in the hero." }),
        row(text(e, "location", "Location", { placeholder: "City, Country · open to remote" }), text(e, "phone", "Phone", { type: "tel", code: true })),
        text(e, "website", "Website", { code: true, placeholder: "https://…", hint: "Empty uses this site's address." }),
        text(e, "summary", "Summary", { multiline: true, rows: 4, hint: "Empty uses your About paragraphs. Formatting marks are removed on the CV." }),
        h("small", { class: "muted", html: "Email, LinkedIn and GitHub come from <a href='#' data-go='site'>Site &amp; links</a>. Experience and Education come from <a href='#' data-go='career'>Career</a> (tick “Education” on school entries); projects, archive and skills from their sections. Sections hidden on the site stay out of the CV." })
      ),
      group(
        "Defaults",
        text(e, "fileName", "File name", { code: true, placeholder: (doc.site.name || "").replace(/\s+/g, "-") + "-CV", hint: "Without the extension." }),
        row(
          select(e, "style", "Style for the Customize view", [["ats", "ATS-friendly"], ["pro", "Professional"], ["site", "Site design"]]),
          select(e, "page", "Paper", [["a4", "A4"], ["letter", "US Letter"]])
        ),
        multi(e, "sections", "Sections ticked by default", CV_SECTIONS),
        multi(e, "projects", "Projects ticked by default (none picked = all of them)", doc.projects.map((p) => [p.id, p.name || "Untitled"])),
        h("small", { class: "muted" }, "Every project with its highlights makes a long CV; recruiters skim one or two pages. The panel shows the page count as visitors tick and untick."),
        h("small", { class: "muted" }, "Visitors can change all of this in the panel; their choices are remembered on their device.")
      ),
    ];
  }

  boot();
})();
