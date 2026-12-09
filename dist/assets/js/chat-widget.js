/* Chat Widget - Floating bubble for all pages
   Reads current page content and sends it as context to the Workers AI proxy.
   No password required; AI is restricted to page-related questions only. */

(function () {
  "use strict";

  // Ask AI Worker (Custom Domain; *.workers.dev is DNS-poisoned in mainland China).
  var WORKER_URL = "https://ask-ai.uci.kazuha.me";

  // Don't load on the standalone chat page
  if (location.pathname.replace(/\/$/, "").endsWith("/tools/ask-ai")) return;

  /* ---------- helpers ---------- */
  var pageContextTruncated = false;

  // Sign-in from /tools/ask-ai/ (SSO or access code), if still valid; the worker uses
  // it to pick the signed-in default model. Visitors without one are unaffected.
  function readAskAiToken() {
    try {
      var tok = localStorage.getItem("kazuha_chat_token");
      if (!tok) return null;
      var p = JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return p.exp && p.exp > Date.now() / 1000 ? tok : null;
    } catch (e) { return null; }
  }

  // --- Turnstile pass (bot check, invisible) ---
  // The worker wants a pass for page questions and question-bank grading once its
  // TURNSTILE_SECRET is set: an invisible Turnstile check, traded at POST /pass for a
  // pass that lasts an hour (kept in sessionStorage). Nothing is shown to people;
  // Cloudflare's script loads only when a pass is needed. Shared with the question
  // banks through window.kzhAskAiPass.
  var TURNSTILE_SITE_KEY = "0x4AAAAAAGiulvJaBOerZLbA";
  var PASS_KEY = "kzh-ask-ai-pass";
  var turnstileReady = null;
  var passPending = null;

  function cachedPass() {
    try {
      var p = JSON.parse(sessionStorage.getItem(PASS_KEY) || "null");
      return p && typeof p.pass === "string" && p.exp > Date.now() / 1000 + 60 ? p : null;
    } catch (e) { return null; }
  }

  function loadTurnstile() {
    if (!turnstileReady) {
      turnstileReady = new Promise(function (resolve, reject) {
        if (window.turnstile) return resolve(window.turnstile);
        var s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true;
        s.onload = function () { window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile")); };
        s.onerror = function () { turnstileReady = null; reject(new Error("The bot check couldn't load.")); };
        document.head.appendChild(s);
      });
    }
    return turnstileReady;
  }

  function turnstileToken() {
    return loadTurnstile().then(function (ts) {
      return new Promise(function (resolve, reject) {
        var box = document.createElement("div");
        box.style.cssText = "position:fixed;left:0;bottom:0;width:0;height:0;overflow:hidden;";
        document.body.appendChild(box);
        var id = null;
        var done = function (fn, v) {
          clearTimeout(timer);
          try { if (id !== null) ts.remove(id); } catch (e) {}
          box.remove();
          fn(v);
        };
        var timer = setTimeout(function () { done(reject, new Error("The bot check timed out. Please try again.")); }, 20000);
        try {
          id = ts.render(box, {
            sitekey: TURNSTILE_SITE_KEY,
            action: "ask-ai",
            callback: function (tok) { done(resolve, tok); },
            "error-callback": function () { done(reject, new Error("The bot check failed. Please reload the page.")); return true; },
          });
        } catch (e) {
          done(reject, new Error("The bot check failed. Please reload the page."));
        }
      });
    });
  }

  // A pass ("" when the worker doesn't ask for one); force = ignore the cached one.
  function getPass(force) {
    var c = !force && cachedPass();
    if (c) return Promise.resolve(c.pass);
    if (!passPending) {
      passPending = fetch(WORKER_URL + "/pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ probe: true }),
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j && j.enforced === true; });
      })
        .then(function (enforced) {
          // Not enforced (or a worker without /pass): send no pass.
          if (!enforced) return { pass: "", exp: Date.now() / 1000 + 3600 };
          return turnstileToken().then(function (tok) {
            return fetch(WORKER_URL + "/pass", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ turnstile: tok }),
            }).then(function (r) {
              return r.json().catch(function () { return {}; }).then(function (j2) {
                if (!r.ok || !j2.pass) throw new Error(j2.error || "The bot check failed.");
                return { pass: j2.pass, exp: j2.exp };
              });
            });
          });
        })
        .then(function (p) {
          try { sessionStorage.setItem(PASS_KEY, JSON.stringify(p)); } catch (e) {}
          return p.pass;
        })
        .finally(function () { passPending = null; });
    }
    return passPending;
  }
  window.kzhAskAiPass = { get: getPass };

  function getPageContext() {
    var el =
      document.querySelector("[data-ai-context]") ||
      document.querySelector(".markdown-body") ||
      document.getElementById("main") ||
      document.querySelector("main") ||
      document.body;
    // Closed <details> (answers on note pages) are not rendered, so innerText
    // would skip them: open them for the read and close them before the next paint.
    var closed = Array.prototype.slice.call(el.querySelectorAll("details:not([open])"));
    closed.forEach(function (d) { d.open = true; });
    // A question bank's folded stem (bk-stem-min) hides its figure and lines: unfold it for the read too.
    var folded = el.classList.contains("bk-stem-min");
    if (folded) el.classList.remove("bk-stem-min");
    var text = (el.innerText || el.textContent || "").trim();
    if (folded) el.classList.add("bk-stem-min");
    closed.forEach(function (d) { d.open = false; });
    text = text.replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ");
    pageContextTruncated = text.length > 32000;
    return text.slice(0, 32000);
  }

  /* ---------- inject styles ---------- */
  var css = document.createElement("style");
  css.textContent = [
    /* --- Bubble (theme-aware: Bento card pill) --- */
    "#cw-bubble {",
    "  position:fixed;",
    "  bottom:32px;",
    "  right:32px;",
    "  display:inline-flex;",
    "  align-items:center;",
    "  gap:6px;",
    "  height:auto;",
    "  padding:10px 18px 10px 14px;",
    "  border-radius:999px;",
    "  background:var(--card,#ffffff);",
    "  color:var(--uci-blue,#0064A4);",
    "  border:1px solid var(--hairline,rgba(15,23,42,0.08));",
    "  cursor:pointer;",
    "  font-family:'Inter','Noto Sans SC','Source Sans Pro',Helvetica,sans-serif;",
    "  font-size:15px;",
    "  font-weight:700;",
    "  line-height:1;",
    "  letter-spacing:0.04em;",
    "  box-shadow:0 4px 18px rgba(15,23,42,0.08);",
    "  z-index:99999;",
    "  text-transform:uppercase;",
    "  white-space:nowrap;",
    "  transition:filter .18s ease, box-shadow .18s ease, transform .18s ease;",
    "}",
    "html[data-theme=\"dark\"] #cw-bubble {",
    "  color:#58a6ff;",
    "  box-shadow:0 4px 18px rgba(0,0,0,0.4);",
    "}",
    "#cw-btn-group > * {",
    "  height:auto !important;",
    "  line-height:1 !important;",
    "  font-family:'Inter','Noto Sans SC','Source Sans Pro',Helvetica,sans-serif !important;",
    "  font-size:15px !important;",
    "  font-weight:700 !important;",
    "  padding:10px 18px 10px 14px !important;",
    "  gap:6px !important;",
    "  letter-spacing:0.04em !important;",
    "}",
    "#cw-btn-group > * svg {",
    "  width:16px !important;",
    "  height:16px !important;",
    "}",
    "#cw-bubble:hover, #cw-bubble:active, #cw-bubble:focus-visible {",
    "  filter:brightness(0.96);",
    "  transform:translateY(-1px);",
    "  box-shadow:0 6px 22px rgba(15,23,42,0.12);",
    "}",
    "html[data-theme=\"dark\"] #cw-bubble:hover,",
    "html[data-theme=\"dark\"] #cw-bubble:active,",
    "html[data-theme=\"dark\"] #cw-bubble:focus-visible {",
    "  filter:brightness(1.08);",
    "  box-shadow:0 6px 22px rgba(0,0,0,0.5);",
    "}",
    "#cw-bubble svg {",
    "  width:16px;",
    "  height:16px;",
    "  stroke:currentColor;",
    "  fill:none;",
    "  stroke-width:2.8;",
    "  stroke-linecap:round;",
    "  stroke-linejoin:round;",
    "  flex-shrink:0;",
    "}",

    /* --- Panel --- */
    "#cw-panel {",
    "  position:fixed; bottom:calc(32px + 46px); right:32px; width:380px; max-height:580px;",
    "  background:rgba(20,24,31,.97); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px);",
    "  border:1px solid rgba(255,255,255,.06);",
    "  border-radius:16px; z-index:99999;",
    "  box-shadow:0 12px 48px rgba(0,0,0,.5), 0 0 1px rgba(255,255,255,.05);",
    "  display:none; flex-direction:column; overflow:hidden;",
    "  font-family:'Inter','Noto Sans SC','Source Sans Pro',Helvetica,sans-serif;",
    "  animation:cw-slideUp .2s ease;",
    "}",
    "#cw-panel.open { display:flex; }",
    "@keyframes cw-slideUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }",

    /* --- Header --- */
    "#cw-header {",
    "  padding:12px 12px 12px 18px; display:flex; justify-content:space-between; align-items:center; gap:10px;",
    "  border-bottom:1px solid rgba(88,166,255,.08);",
    "  background:linear-gradient(180deg, rgba(88,166,255,.04) 0%, transparent 100%);",
    "}",
    "#cw-header .cw-title {",
    "  color:#c8d6e0; font-size:13.5px; font-weight:600; letter-spacing:.3px;",
    "}",
    "#cw-header .cw-title { display:flex; align-items:center; min-width:0; white-space:nowrap; }",
    "#cw-header .cw-title-text { overflow:hidden; text-overflow:ellipsis; }",
    "#cw-header .cw-actions { display:flex; gap:4px; align-items:center; flex:none; }",
    "#cw-header .cw-badge {",
    "  font-size:9px; color:#0f172a; font-weight:600;",
    "  margin-left:8px; letter-spacing:.5px; text-transform:uppercase;",
    "  background:rgba(255,255,255,.85); padding:2px 6px; border-radius:4px;",
    "  flex:none;",
    "}",
    "#cw-close, #cw-expand {",
    "  all:unset; box-sizing:border-box; width:28px; height:28px; border-radius:6px; cursor:pointer;",
    "  display:inline-flex; align-items:center; justify-content:center; font-size:16px;",
    "  color:rgba(88,166,255,.5); transition:color .15s, background .15s;",
    "}",
    "#cw-close svg, #cw-expand svg { display:block; }",
    "#cw-close:hover, #cw-expand:hover { color:#58a6ff; background:rgba(88,166,255,.1); }",
    /* Expanded: centered modal over a dimmed backdrop, for long answers */
    "#cw-backdrop { position:fixed; inset:0; z-index:99998; background:rgba(0,0,0,.4); display:none; }",
    "#cw-backdrop.show { display:block; }",
    "#cw-panel.cw-expanded {",
    "  top:50%; left:50%; right:auto; bottom:auto; transform:translate(-50%,-50%);",
    "  width:min(880px, calc(100vw - 32px)); height:min(86vh, 960px); max-height:none; animation:none;",
    "}",
    "#cw-panel.cw-expanded #cw-messages { min-height:0; max-height:none; padding:18px 24px; }",
    "#cw-panel.cw-expanded .cw-msg { font-size:14.5px; }",
    "#cw-new {",
    "  all:unset; box-sizing:border-box; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;",
    "  height:28px; min-width:28px; padding:0 6px; border-radius:6px;",
    "  font-size:12.5px; font-weight:600; line-height:1; letter-spacing:.3px; white-space:nowrap;",
    "  color:#58a6ff; transition:color .15s, background .15s;",
    "}",
    "#cw-new svg { display:block; flex:none; font-size:16px; }",
    "#cw-new .cw-new-label { display:none; margin-left:.4em; }",
    "#cw-new:hover { color:#79c0ff; background:rgba(88,166,255,.1); }",
    "#cw-panel.cw-expanded #cw-new { padding:0 10px; background:rgba(88,166,255,.14); border:1px solid rgba(88,166,255,.35); }",
    "#cw-panel.cw-expanded #cw-new .cw-new-label { display:inline; }",
    "html[data-theme=\"light\"] #cw-new { color:#0064A4; }",
    "html[data-theme=\"light\"] #cw-new:hover { background:rgba(0,100,164,.08); }",
    "html[data-theme=\"light\"] #cw-panel.cw-expanded #cw-new { background:rgba(0,100,164,.08); border-color:rgba(0,100,164,.3); }",

    /* --- Messages --- */
    "#cw-messages {",
    "  flex:1; overflow-y:auto; padding:14px 16px;",
    "  display:flex; flex-direction:column; gap:10px;",
    "  min-height:400px; max-height:520px;",
    "}",
    "#cw-messages::-webkit-scrollbar { width:4px; }",
    "#cw-messages::-webkit-scrollbar-track { background:transparent; }",
    "#cw-messages::-webkit-scrollbar-thumb { background:rgba(88,166,255,.15); border-radius:4px; }",

    ".cw-msg {",
    "  max-width:82%; padding:9px 13px; border-radius:12px;",
    "  font-size:13.5px; line-height:1.55; word-wrap:break-word; white-space:pre-wrap;",
    "}",
    ".cw-msg.user {",
    "  align-self:flex-end; background:rgba(88,166,255,.14);",
    "  color:#e8f4fa; border-bottom-right-radius:4px; border:1px solid rgba(88,166,255,.28);",
    "}",
    ".cw-msg.assistant {",
    "  align-self:flex-start; background:rgba(255,255,255,.04);",
    "  color:#cbd5e1; border-bottom-left-radius:4px; border:1px solid rgba(255,255,255,.06);",
    "}",
    ".cw-msg.assistant a { color:#58a6ff; text-decoration:underline; text-underline-offset:2px; }",
    ".cw-msg.assistant a:hover { color:#79c0ff; }",
    ".cw-msg.assistant { white-space:normal; }",
    ".cw-msg.assistant strong { color:#e2ecf0; font-weight:600; }",
    ".cw-msg.assistant em { font-style:italic; color:#b8d8e8; }",
    ".cw-msg.assistant h1,.cw-msg.assistant h2,.cw-msg.assistant h3,.cw-msg.assistant h4 { color:#e2ecf0; margin:6px 0 2px; }",
    ".cw-msg.assistant h1 { font-size:15px; } .cw-msg.assistant h2 { font-size:14px; } .cw-msg.assistant h3 { font-size:13.5px; }",
    ".cw-msg.assistant ul,.cw-msg.assistant ol { margin:3px 0; padding-left:1.3em; }",
    ".cw-msg.assistant li { margin:1px 0; }",
    ".cw-msg.assistant hr { border:none; border-top:1px solid rgba(88,166,255,.12); margin:6px 0; }",
    ".cw-msg.assistant blockquote { border-left:2px solid rgba(88,166,255,.25); padding:1px 0 1px 10px; margin:4px 0; color:rgba(88,166,255,.5); font-style:italic; }",
    ".cw-msg.assistant blockquote p { margin:0; }",
    ".cw-msg.assistant del { text-decoration:line-through; opacity:.6; }",
    ".cw-msg.assistant table { border-collapse:collapse; margin:4px 0; font-size:12px; }",
    ".cw-msg.assistant th,.cw-msg.assistant td { border:1px solid rgba(88,166,255,.12); padding:4px 8px; }",
    ".cw-msg.assistant th { background:rgba(88,166,255,.06); font-weight:700; }",
    ".cw-msg.assistant p { margin:3px 0; }",
    ".cw-msg.assistant pre.cw-code {",
    "  display:block; background:rgba(0,0,0,.3); border:1px solid rgba(88,166,255,.1);",
    "  border-radius:6px; padding:8px 10px; margin:4px 0; font-size:12px;",
    "  font-family:'SF Mono','Fira Code',Consolas,monospace; overflow-x:auto;",
    "  white-space:pre; line-height:1.5; color:#c8d6e0;",
    "}",
    ".cw-msg.assistant pre.cw-code code {",
    "  font-family:inherit; font-size:inherit; background:none; padding:0;",
    "  border:none; color:inherit; white-space:pre; display:block;",
    "}",
    ".cw-msg.assistant .cw-inline-code {",
    "  background:rgba(0,0,0,.25); padding:1px 5px; border-radius:3px; font-size:12.5px;",
    "  font-family:'SF Mono','Fira Code',Consolas,monospace; color:#58a6ff; border:none;",
    "}",
    ".cw-msg.assistant .katex-display { margin:6px 0; overflow-x:auto; overflow-y:hidden; }",
    ".cw-msg.assistant .katex { font-size:1em; }",
    ".cw-msg.user img {",
    "  max-width:180px; max-height:120px; border-radius:6px; margin-top:6px; display:block;",
    "  border:1px solid rgba(255,255,255,.18); object-fit:cover;",
    "}",
    ".cw-msg.user .cw-file-badge {",
    "  display:flex; align-items:center; gap:5px; margin-top:6px;",
    "  padding:5px 10px; border-radius:6px; font-size:11px; font-weight:600;",
    "  background:rgba(255,255,255,.1); color:rgba(255,255,255,.85);",
    "  border:1px solid rgba(255,255,255,.12);",
    "}",
    ".cw-msg.user .cw-file-badge svg { width:12px; height:12px; flex-shrink:0; opacity:.7; }",
    "#cw-file-preview {",
    "  display:none; padding:6px 16px; border-top:1px solid rgba(88,166,255,.08);",
    "  align-items:center; gap:8px;",
    "}",
    "#cw-file-preview.active { display:flex; }",
    "#cw-file-preview img { max-height:40px; max-width:80px; border-radius:4px; border:1px solid rgba(88,166,255,.15); object-fit:cover; }",
    "#cw-file-preview .cw-file-icon {",
    "  width:32px; height:32px; min-width:32px; border-radius:4px;",
    "  background:rgba(88,166,255,.08); border:1px solid rgba(88,166,255,.15);",
    "  display:flex; align-items:center; justify-content:center;",
    "  color:rgba(88,166,255,.6); font-size:9px; font-weight:700; text-transform:uppercase;",
    "}",
    "#cw-file-preview .cw-file-name { flex:1; font-size:11px; color:rgba(88,166,255,.4); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }",
    "#cw-file-remove { all:unset; box-sizing:border-box; cursor:pointer; color:rgba(88,166,255,.4); font-size:16px; line-height:1; transition:color .15s; }",
    "#cw-file-remove:hover { color:#f5a0a0; }",
    "#cw-file-upload {",
    "  all:unset; box-sizing:border-box; cursor:pointer; color:rgba(88,166,255,.35);",
    "  width:42px; height:42px; min-width:42px; display:flex; align-items:center; justify-content:center;",
    "  border-radius:10px; border:1px solid rgba(88,166,255,.1); transition:all .15s; flex-shrink:0;",
    "}",
    "#cw-file-upload:hover { color:rgba(88,166,255,.7); border-color:rgba(88,166,255,.25); background:rgba(88,166,255,.06); }",
    "#cw-file-upload svg { width:16px; height:16px; }",
    ".cw-msg.error {",
    "  align-self:flex-start; background:rgba(220,80,80,.12);",
    "  color:#f5a0a0; border-bottom-left-radius:4px; border:1px solid rgba(220,80,80,.15);",
    "}",
    ".cw-msg.system-hint {",
    "  align-self:center; color:rgba(88,166,255,.35); font-size:12px;",
    "  background:none; border:none; padding:4px; text-align:center;",
    "}",
    /* Thinking indicator: shimmering label until the first token, then a small "Thought for Ns" note */
    ".cw-msg.cw-think { display:flex; flex-direction:column; gap:6px; }",
    ".cw-think-label {",
    "  font-weight:500; color:transparent; -webkit-background-clip:text; background-clip:text;",
    "  background-image:linear-gradient(90deg, rgba(88,166,255,.35) 0%, rgba(88,166,255,.95) 50%, rgba(88,166,255,.35) 100%);",
    "  background-size:200% 100%; animation:cw-shimmer 1.6s linear infinite;",
    "}",
    "@keyframes cw-shimmer { from{background-position:100% 0} to{background-position:-100% 0} }",
    ".cw-thought { align-self:flex-start; font-size:12px; color:rgba(88,166,255,.6); margin-bottom:-4px; padding:0 2px; }",

    /* --- Input --- */
    "#cw-input-row {",
    "  display:flex; align-items:center; gap:8px;",
    "  padding:10px 14px; border-top:1px solid rgba(88,166,255,.08);",
    "}",
    "#cw-input-row button {",
    "  line-height:1 !important; box-shadow:none !important;",
    "  text-transform:none !important; letter-spacing:normal !important;",
    "}",
    "#cw-input {",
    "  all:unset; box-sizing:border-box;",
    "  flex:1; border:1px solid rgba(88,166,255,.1); background:rgba(255,255,255,.04);",
    "  color:#d4ecf5; padding:11px 14px; border-radius:10px; height:42px !important; min-height:42px;",
    "  font-size:13.5px; font-family:inherit; transition:border-color .15s;",
    "}",
    "#cw-input:focus { border-color:rgba(88,166,255,.3); }",
    "#cw-input::placeholder { color:rgba(88,166,255,.25); }",
    "#cw-send {",
    "  all:unset; box-sizing:border-box;",
    "  background:rgba(88,166,255,.12); border:1px solid rgba(88,166,255,.2);",
    "  color:#58a6ff; cursor:pointer; min-width:42px; min-height:42px; width:42px; height:42px;",
    "  border-radius:10px; display:flex; align-items:center; justify-content:center;",
    "  transition:all .15s; flex-shrink:0;",
    "}",
    "#cw-send:hover { background:rgba(88,166,255,.2); border-color:rgba(88,166,255,.35); }",
    "#cw-send:disabled { opacity:.3; cursor:default; }",
    "#cw-send svg { width:18px; height:18px; fill:currentColor; }",

    /* --- Light theme overrides --- */
    "html[data-theme=\"light\"] #cw-panel {",
    "  background:rgba(255,255,255,.97); border:1px solid rgba(15,23,42,.08);",
    "  box-shadow:0 12px 48px rgba(15,23,42,.14), 0 0 1px rgba(15,23,42,.08);",
    "}",
    "html[data-theme=\"light\"] #cw-header {",
    "  border-bottom:1px solid rgba(15,23,42,.06);",
    "  background:linear-gradient(180deg, rgba(0,100,164,.03) 0%, transparent 100%);",
    "}",
    "html[data-theme=\"light\"] #cw-header .cw-title { color:#1e2136; }",
    "html[data-theme=\"light\"] #cw-header .cw-badge { color:#fff; background:#1e2136; }",
    "html[data-theme=\"light\"] #cw-close, html[data-theme=\"light\"] #cw-expand { color:rgba(15,23,42,.45); }",
    "html[data-theme=\"light\"] #cw-close:hover, html[data-theme=\"light\"] #cw-expand:hover { color:#0064A4; background:rgba(0,100,164,.08); }",
    "html[data-theme=\"light\"] #cw-backdrop { background:rgba(15,23,42,.28); }",
    "html[data-theme=\"light\"] #cw-messages::-webkit-scrollbar-thumb { background:rgba(15,23,42,.15); }",
    "html[data-theme=\"light\"] .cw-msg.user {",
    "  background:rgba(0,100,164,.08); color:#1e2136; border:1px solid rgba(0,100,164,.15);",
    "}",
    "html[data-theme=\"light\"] .cw-msg.assistant {",
    "  background:rgba(15,23,42,.04); color:#1e2136; border:1px solid rgba(15,23,42,.06);",
    "}",
    "html[data-theme=\"light\"] .cw-msg.assistant a { color:#0064A4; }",
    "html[data-theme=\"light\"] .cw-msg.assistant a:hover { color:#004577; }",
    "html[data-theme=\"light\"] .cw-msg.assistant strong { color:#0f172a; }",
    "html[data-theme=\"light\"] .cw-msg.assistant em { color:#334155; }",
    "html[data-theme=\"light\"] .cw-msg.assistant h1,",
    "html[data-theme=\"light\"] .cw-msg.assistant h2,",
    "html[data-theme=\"light\"] .cw-msg.assistant h3,",
    "html[data-theme=\"light\"] .cw-msg.assistant h4 { color:#0f172a; }",
    "html[data-theme=\"light\"] .cw-msg.assistant hr { border-top-color:rgba(15,23,42,.1); }",
    "html[data-theme=\"light\"] .cw-msg.assistant blockquote {",
    "  border-left-color:rgba(0,100,164,.3); color:#64748b;",
    "}",
    "html[data-theme=\"light\"] .cw-msg.assistant th,",
    "html[data-theme=\"light\"] .cw-msg.assistant td { border-color:rgba(15,23,42,.1); }",
    "html[data-theme=\"light\"] .cw-msg.assistant th { background:rgba(15,23,42,.04); }",
    "html[data-theme=\"light\"] .cw-msg.assistant pre.cw-code {",
    "  background:rgba(15,23,42,.05); border:1px solid rgba(15,23,42,.08); color:#1e2136;",
    "}",
    "html[data-theme=\"light\"] .cw-msg.assistant .cw-inline-code {",
    "  background:rgba(0,100,164,.08); color:#0064A4;",
    "}",
    "html[data-theme=\"light\"] .cw-msg.user img { border-color:rgba(15,23,42,.1); }",
    "html[data-theme=\"light\"] .cw-msg.user .cw-file-badge {",
    "  background:rgba(0,100,164,.1); color:#0064A4; border-color:rgba(0,100,164,.2);",
    "}",
    "html[data-theme=\"light\"] .cw-msg.error {",
    "  background:rgba(220,80,80,.08); color:#b91c1c; border:1px solid rgba(220,80,80,.2);",
    "}",
    "html[data-theme=\"light\"] .cw-msg.system-hint { color:rgba(15,23,42,.4); }",
    "html[data-theme=\"light\"] .cw-think-label { background-image:linear-gradient(90deg, rgba(0,100,164,.35) 0%, rgba(0,100,164,.95) 50%, rgba(0,100,164,.35) 100%); }",
    "html[data-theme=\"light\"] .cw-thought { color:rgba(15,23,42,.45); }",
    "html[data-theme=\"light\"] #cw-input-row { border-top:1px solid rgba(15,23,42,.06); }",
    "html[data-theme=\"light\"] #cw-input {",
    "  background:#f1f5f9; border:1px solid rgba(15,23,42,.14); color:#1e2136;",
    "}",
    "html[data-theme=\"light\"] #cw-input:focus { border-color:rgba(0,100,164,.5); background:#fff; }",
    "html[data-theme=\"light\"] #cw-input::placeholder { color:rgba(15,23,42,.4); }",
    "html[data-theme=\"light\"] #cw-send {",
    "  background:rgba(0,100,164,.16); border:1px solid rgba(0,100,164,.32); color:#0064A4;",
    "}",
    "html[data-theme=\"light\"] #cw-send:hover { background:rgba(0,100,164,.26); border-color:rgba(0,100,164,.5); }",
    "html[data-theme=\"light\"] #cw-file-upload {",
    "  color:rgba(15,23,42,.55); border:1px solid rgba(15,23,42,.18);",
    "}",
    "html[data-theme=\"light\"] #cw-file-upload:hover {",
    "  color:#0064A4; border-color:rgba(0,100,164,.4); background:rgba(0,100,164,.1);",
    "}",
    "html[data-theme=\"light\"] #cw-file-preview { border-top:1px solid rgba(15,23,42,.06); }",
    "html[data-theme=\"light\"] #cw-file-preview img { border-color:rgba(15,23,42,.1); }",
    "html[data-theme=\"light\"] #cw-file-preview .cw-file-icon {",
    "  background:rgba(15,23,42,.05); border:1px solid rgba(15,23,42,.1); color:rgba(15,23,42,.5);",
    "}",
    "html[data-theme=\"light\"] #cw-file-preview .cw-file-name { color:rgba(15,23,42,.5); }",
    "html[data-theme=\"light\"] #cw-file-remove { color:rgba(15,23,42,.4); }",
    "html[data-theme=\"light\"] #cw-file-remove:hover { color:#dc2626; }",

    /* --- Mobile --- */
    "@media(max-width:768px) {",
    "  #cw-bubble { bottom:1rem; right:1rem; font-size:13px !important; padding:8px 14px 8px 10px !important; }",
    "  #cw-btn-group { bottom:1rem !important; right:1rem !important; gap:8px !important; }",
    "  #cw-btn-group > * { font-size:13px !important; padding:8px 14px 8px 10px !important; }",
    /* Phones: a full-screen sheet. Height follows the visual viewport (set in JS) so the
       input stays above the on-screen keyboard; 16px text keeps iOS from zooming on focus. */
    "  #cw-panel, #cw-panel.cw-expanded {",
    "    top:0; left:0; right:0; bottom:auto; transform:none; width:100%; height:100dvh; max-height:none;",
    "    border:none; border-radius:0; animation:cw-slideUp .2s ease; background:#14181f;",
    "  }",
    "  html[data-theme=\"light\"] #cw-panel { background:#fff; border:none; }",
    "  #cw-header { padding:10px 8px 10px 16px; }",
    "  #cw-header .cw-title { font-size:15px; }",
    "  #cw-expand { display:none !important; }",
    "  #cw-new, #cw-close { height:40px; min-width:40px; font-size:18px; }",
    "  #cw-new svg { font-size:18px; }",
    "  #cw-messages { min-height:0; max-height:none; padding:14px 12px; }",
    "  .cw-msg { max-width:88%; font-size:15px; }",
    "  #cw-input-row { padding:10px 12px; }",
    "  #cw-input { font-size:16px; height:44px !important; }",
    "  #cw-send, #cw-file-upload { width:44px; height:44px; min-width:44px; min-height:44px; }",
    "  html.cw-sheet-open, html.cw-sheet-open body { overflow:hidden; }",
    "  html.cw-sheet-open #cw-btn-group, html.cw-sheet-open #cw-bubble { display:none !important; }",
    "  #cw-backdrop { display:none !important; }",
    "}"
  ].join("\n");
  document.head.appendChild(css);

  /* ---------- KaTeX (on-demand) ---------- */
  var KATEX_CSS = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css";
  var KATEX_JS  = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js";
  var KATEX_AR  = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js";
  var katexReady = null;

  function loadKatex() {
    if (!katexReady) {
      katexReady = new Promise(function (resolve) {
        var link = document.createElement("link");
        link.rel = "stylesheet"; link.href = KATEX_CSS; link.crossOrigin = "anonymous";
        document.head.appendChild(link);
        var s1 = document.createElement("script");
        s1.src = KATEX_JS; s1.crossOrigin = "anonymous";
        s1.onload = function () {
          var s2 = document.createElement("script");
          s2.src = KATEX_AR; s2.crossOrigin = "anonymous";
          s2.onload = resolve;
          document.head.appendChild(s2);
        };
        document.head.appendChild(s1);
      });
    }
    return katexReady;
  }

  // Pre-load KaTeX if needed, render inline via katex.renderToString
  function tryRenderMath(latex, displayMode) {
    if (typeof katex === "undefined") return null;
    try {
      return katex.renderToString(latex, { displayMode: displayMode, throwOnError: false });
    } catch (e) { return null; }
  }

  function renderMathInline(text) {
    // Display math: $$ ... $$ or \[ ... \]
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, function (_, m) {
      var r = tryRenderMath(m, true); return r || "$$" + m + "$$";
    });
    text = text.replace(/\\\[([\s\S]+?)\\\]/g, function (_, m) {
      var r = tryRenderMath(m, true); return r || "\\[" + m + "\\]";
    });
    // Inline math: $ ... $ or \( ... \)
    text = text.replace(/(?<!\$)\$(?!\$)(.+?)\$(?!\$)/g, function (_, m) {
      var r = tryRenderMath(m, false); return r || "$" + m + "$";
    });
    text = text.replace(/\\\((.+?)\\\)/g, function (_, m) {
      var r = tryRenderMath(m, false); return r || "\\(" + m + "\\)";
    });
    return text;
  }

  /* ---------- SVG icons ---------- */
  var chatIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var sendIcon = '<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>';
  var attachIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';

  /* ---------- build DOM ---------- */
  var bubble = document.createElement("button");
  bubble.id = "cw-bubble";
  bubble.innerHTML = chatIcon + " Ask AI";
  bubble.title = "Ask about this page";
  document.body.appendChild(bubble);

  // Fade in & group with TOP button
  window.addEventListener("load", function () {
    var topBtn = document.getElementById("back-to-top");
    if (topBtn) {
      // Create a flex wrapper for both buttons
      var wrapper = document.createElement("div");
      wrapper.id = "cw-btn-group";
      wrapper.style.cssText = "position:fixed;bottom:2rem;right:2rem;display:flex;align-items:stretch;gap:10px;z-index:99999;";
      // Move TOP and ASK AI into wrapper
      var hadVisible = topBtn.classList.contains("visible");
      topBtn.classList.remove("visible");
      topBtn.style.position = "static";
      topBtn.style.bottom = "auto";
      topBtn.style.right = "auto";
      bubble.style.position = "static";
      bubble.style.bottom = "auto";
      bubble.style.right = "auto";
      wrapper.appendChild(topBtn);
      wrapper.appendChild(bubble);
      document.body.appendChild(wrapper);
      // If page is already scrolled, show TOP immediately without animation
      if (hadVisible || window.scrollY > 80) {
        topBtn.style.transition = "none";
        topBtn.classList.add("visible");
        // Restore transition after paint
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            topBtn.style.transition = "";
          });
        });
      }
    }
  });

  var panel = document.createElement("div");
  panel.id = "cw-panel";
  panel.innerHTML =
    '<div id="cw-header">' +
      '<span class="cw-title"><span class="cw-title-text">Ask about this page</span><span class="cw-badge">Beta</span></span>' +
      '<div class="cw-actions">' +
        '<button id="cw-new" title="New chat" aria-label="New chat"><svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/></svg><span class="cw-new-label">New Chat</span></button>' +
        '<button id="cw-expand" title="Expand" aria-label="Expand"><svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg></button>' +
        '<button id="cw-close" title="Close" aria-label="Close"><svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>' +
      '</div>' +
    '</div>' +
    '<div id="cw-messages">' +
      '<div class="cw-msg system-hint" id="cw-hint"></div>' +
    '</div>' +
    '<div id="cw-file-preview">' +
      '<div id="cw-file-visual"></div>' +
      '<span class="cw-file-name" id="cw-file-name"></span>' +
      '<button id="cw-file-remove" title="Remove">&times;</button>' +
    '</div>' +
    '<div id="cw-input-row">' +
      '<button id="cw-file-upload" title="Attach file">' + attachIcon + '</button>' +
      '<input id="cw-input" type="text" placeholder="Type a question..." autocomplete="off" />' +
      '<button id="cw-send" title="Send">' + sendIcon + '</button>' +
      '<input type="file" id="cw-file-input" accept="image/*,.pdf,.txt,.md,.csv,.json,.js,.py,.java,.c,.cpp,.h,.html,.css,.xml,.yaml,.yml,.log" style="display:none" />' +
    '</div>';
  document.body.appendChild(panel);

  var backdrop = document.createElement("div");
  backdrop.id = "cw-backdrop";
  document.body.appendChild(backdrop);

  var messagesEl = document.getElementById("cw-messages");
  var inputEl = document.getElementById("cw-input");
  var sendBtn = document.getElementById("cw-send");
  var closeBtn = document.getElementById("cw-close");
  var newBtn = document.getElementById("cw-new");
  var expandBtn = document.getElementById("cw-expand");
  var EXPAND_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
  var COLLAPSE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
  var fileUploadBtn = document.getElementById("cw-file-upload");
  var fileInput = document.getElementById("cw-file-input");
  var filePreviewBar = document.getElementById("cw-file-preview");
  var fileVisual = document.getElementById("cw-file-visual");
  var fileName = document.getElementById("cw-file-name");
  var fileRemoveBtn = document.getElementById("cw-file-remove");

  /* ---------- state ---------- */
  var chatHistory = [];
  var isStreaming = false;
  var pendingFile = null;

  /* ---------- hint ---------- */
  function getHintHtml() {
    getPageContext(); // ensure pageContextTruncated is set
    var msg = "AI can make mistakes. Please double-check responses." +
      '<br><span class="cw-privacy">Protected from bots by Cloudflare Turnstile, which runs invisibly (<a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Turnstile Privacy Addendum</a>).</span>';
    if (pageContextTruncated) msg += "<br>This article is too long for AI to read in full. Answers about later sections may be incomplete.";
    return '<div class="cw-msg system-hint">' + msg + '</div>';
  }
  // Set initial hint
  var hintEl = document.getElementById("cw-hint");
  if (hintEl) { getPageContext(); hintEl.outerHTML = getHintHtml(); }

  /* ---------- toggle ---------- */
  var phoneMq = window.matchMedia("(max-width:768px)");
  // On a phone the panel is a full-screen sheet: lock the page behind it and keep it
  // the size of the visual viewport, so the on-screen keyboard doesn't cover the input.
  function fitSheet() {
    var vv = window.visualViewport;
    if (!panel.classList.contains("open") || !phoneMq.matches || !vv) {
      panel.style.height = ""; panel.style.top = "";
      return;
    }
    // Keep the newest message in view when the keyboard shrinks the sheet, unless
    // the reader has scrolled up to an older one.
    var atBottom = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 40;
    panel.style.height = vv.height + "px";
    panel.style.top = vv.offsetTop + "px";
    if (atBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  // The expanded modal is a desktop view: leave it when the window becomes phone-sized.
  function onPhoneChange() {
    if (phoneMq.matches && panel.classList.contains("cw-expanded")) setExpanded(false);
    fitSheet();
  }
  if (phoneMq.addEventListener) phoneMq.addEventListener("change", onPhoneChange);
  else if (phoneMq.addListener) phoneMq.addListener(onPhoneChange);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitSheet);
    window.visualViewport.addEventListener("scroll", fitSheet);
  }
  function setOpen(open) {
    // Get the pass while the reader types (no-op when one is cached).
    if (open) getPass(false).catch(function () {});
    panel.classList.toggle("open", open);
    bubble.classList.toggle("open", open);
    document.documentElement.classList.toggle("cw-sheet-open", open);
    if (!open) setExpanded(false);
    fitSheet();
    // Phones: don't pop the keyboard up over the sheet the moment it opens.
    if (open && !phoneMq.matches) inputEl.focus();
  }
  bubble.addEventListener("click", function () {
    setOpen(!panel.classList.contains("open"));
  });
  function setExpanded(on) {
    panel.classList.toggle("cw-expanded", on);
    backdrop.classList.toggle("show", on);
    expandBtn.innerHTML = on ? COLLAPSE_ICON : EXPAND_ICON;
    expandBtn.title = on ? "Collapse" : "Expand";
    expandBtn.setAttribute("aria-label", expandBtn.title);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  expandBtn.addEventListener("click", function () {
    setExpanded(!panel.classList.contains("cw-expanded"));
  });
  backdrop.addEventListener("click", function () { setExpanded(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (panel.classList.contains("cw-expanded")) setExpanded(false);
    else if (panel.classList.contains("open") && phoneMq.matches) setOpen(false);
  });
  closeBtn.addEventListener("click", function () { setOpen(false); });
  newBtn.addEventListener("click", function () {
    chatHistory = [];
    cwClearFile();
    messagesEl.innerHTML = getHintHtml();
    inputEl.focus();
  });

  /* ---------- file upload ---------- */
  var MAX_FILE_SIZE = 8 * 1024 * 1024;
  var TEXT_EXTS = ["txt","md","csv","json","js","ts","tsx","jsx","py","java","c","cpp","h","html","css","xml","yaml","yml","log","sh","bat","sql","r","go","rs"];

  function cwGetExt(name) { return (name.split(".").pop() || "").toLowerCase(); }
  function cwIsText(file) { return file.type.startsWith("text/") || TEXT_EXTS.indexOf(cwGetExt(file.name)) !== -1; }
  function cwIsImage(file) { return file.type.startsWith("image/"); }
  function cwIsPdf(file) { return file.type === "application/pdf" || cwGetExt(file.name) === "pdf"; }

  function cwClearFile() {
    pendingFile = null;
    filePreviewBar.classList.remove("active");
    fileVisual.innerHTML = "";
    fileName.textContent = "";
  }

  function cwShowPreview(pf) {
    pendingFile = pf;
    fileName.textContent = pf.name;
    if (pf.type === "image") {
      fileVisual.innerHTML = '<img src="' + pf.dataUrl + '" alt="preview" />';
    } else {
      fileVisual.innerHTML = '<div class="cw-file-icon">' + pf.ext.toUpperCase() + '</div>';
    }
    filePreviewBar.classList.add("active");
    inputEl.focus();
  }

  function cwHandleFile(file) {
    if (!file || file.size > MAX_FILE_SIZE) return;
    var ext = cwGetExt(file.name);
    if (cwIsImage(file) || cwIsPdf(file)) {
      var reader = new FileReader();
      reader.onload = function (e) {
        cwShowPreview({ type: cwIsImage(file) ? "image" : "pdf", dataUrl: e.target.result, name: file.name, ext: ext });
      };
      reader.readAsDataURL(file);
    } else if (cwIsText(file)) {
      var reader = new FileReader();
      reader.onload = function (e) {
        var content = e.target.result;
        if (content.length > 30000) content = content.slice(0, 30000) + "\n...(truncated)";
        cwShowPreview({ type: "text", textContent: content, name: file.name, ext: ext });
      };
      reader.readAsText(file);
    }
  }

  fileUploadBtn.addEventListener("click", function () { fileInput.click(); });

  fileInput.addEventListener("change", function () {
    cwHandleFile(this.files && this.files[0]);
    this.value = "";
  });

  fileRemoveBtn.addEventListener("click", cwClearFile);

  // Paste image from clipboard
  panel.addEventListener("paste", function (e) {
    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (var i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        var file = items[i].getAsFile();
        if (!file || file.size > MAX_FILE_SIZE) continue;
        e.preventDefault();
        var reader = new FileReader();
        reader.onload = function (ev) {
          cwShowPreview({ type: "image", dataUrl: ev.target.result, name: "pasted-image.png", ext: "png" });
        };
        reader.readAsDataURL(file);
        break;
      }
    }
  });

  /* ---------- markdown renderer (marked.js) ---------- */
  var cwMarkedReady = false;
  function escHtml(v) {
  	return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  (function() {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js";
    s.onload = function() {
      marked.setOptions({ breaks: true, gfm: true });
      var renderer = new marked.Renderer();
      renderer.code = function(token) {
        var lang = escHtml((token.lang || "").trim());
        var escaped = token.text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
        return '<pre class="cw-code"' + (lang ? ' data-lang="' + lang + '"' : '') + '><code>' + escaped + '</code></pre>';
      };
      renderer.codespan = function(token) {
        return '<code class="cw-inline-code">' + token.text + '</code>';
      };
      // Model output is untrusted: raw HTML is shown as text, and links only go to
      // http(s), mailto or relative URLs (no javascript:).
      renderer.html = function(token) { return escHtml(token.text); };
      renderer.link = function(token) {
        var text = this.parser.parseInline(token.tokens);
        var href = String(token.href || "");
        if (/^\s*[a-z][a-z0-9+.-]*:/i.test(href) && !/^\s*(https?|mailto):/i.test(href)) return text;
        return '<a href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
      };
      marked.use({ renderer: renderer });
      cwMarkedReady = true;
    };
    document.head.appendChild(s);
  })();

  function renderMd(text) {
    var mathSlots = [];
    function stashMath(match, latex, display) {
      var r = tryRenderMath(latex, display);
      if (r) { mathSlots.push(r); return "\x00MATH" + (mathSlots.length - 1) + "\x00"; }
      mathSlots.push(escHtml(match));
      return "\x00MATH" + (mathSlots.length - 1) + "\x00";
    }
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, function(m, l) { return stashMath(m, l, true); });
    text = text.replace(/\\\[([\s\S]+?)\\\]/g, function(m, l) { return stashMath(m, l, true); });
    text = text.replace(/(?<!\$)\$(?!\$)(.+?)\$(?!\$)/g, function(m, l) { return stashMath(m, l, false); });
    text = text.replace(/\\\((.+?)\\\)/g, function(m, l) { return stashMath(m, l, false); });

    var s;
    if (cwMarkedReady) {
      s = marked.parse(text);
    } else {
      s = text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>");
    }
    s = s.replace(/\x00MATH(\d+)\x00/g, function(_, i) { return mathSlots[parseInt(i)]; });
    return s;
  }

  /* ---------- auto-scroll ----------
     Follow the stream only while pinned to the bottom. A distance check alone
     can't be escaped (each new chunk lands before the user scrolls far enough),
     so scrolling up by wheel/touch unpins and returning to the bottom re-pins. */
  var stickToBottom = true;
  messagesEl.addEventListener("wheel", function (e) { if (e.deltaY < 0) stickToBottom = false; }, { passive: true });
  messagesEl.addEventListener("touchmove", function () { stickToBottom = false; }, { passive: true });
  messagesEl.addEventListener("scroll", function () {
    if (messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 24) stickToBottom = true;
  });

  /* ---------- send message ---------- */
  function addMessage(role, text) {
    var div = document.createElement("div");
    div.className = "cw-msg " + role;
    if (text) {
      if (role === "assistant") {
        div.innerHTML = renderMd(text);
      } else {
        div.textContent = text;
      }
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function showTyping() {
    var div = document.createElement("div");
    div.className = "cw-msg assistant cw-think";
    div.innerHTML = '<div class="cw-think-label">Thinking</div>';
    div._start = Date.now();
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  // Answer started: replace the indicator with a small "Thought for Ns" note
  // (only when the wait was noticeable). Reasoning text is never shown.
  function finishThinking(typing) {
    var secs = Math.round((Date.now() - typing._start) / 1000);
    if (secs < 2) { typing.remove(); return; }
    var note = document.createElement("div");
    note.className = "cw-thought";
    note.textContent = "Thought for " + secs + "s";
    typing.replaceWith(note);
  }

  async function sendMessage() {
    var text = inputEl.value.trim();
    var file = pendingFile;
    if ((!text && !file) || isStreaming) return;
    stickToBottom = true;

    // Build user message display
    var userDiv = document.createElement("div");
    userDiv.className = "cw-msg user";
    if (text) { var ts = document.createElement("div"); ts.textContent = text; userDiv.appendChild(ts); }
    if (file) {
      if (file.type === "image") {
        var img = document.createElement("img");
        img.src = file.dataUrl; img.alt = file.name;
        userDiv.appendChild(img);
      } else {
        var badge = document.createElement("div");
        badge.className = "cw-file-badge";
        var sn = file.name.length > 20 ? file.name.slice(0, 10) + "..." + file.name.slice(-8) : file.name;
        badge.innerHTML = attachIcon + " <span>" + sn + "</span>";
        badge.title = file.name;
        userDiv.appendChild(badge);
      }
    }
    messagesEl.appendChild(userDiv);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    // Build content for API
    var msgContent;
    if (file) {
      msgContent = [];
      if (file.type === "text") {
        var fileText = "--- FILE: " + file.name + " ---\n" + file.textContent + "\n--- END FILE ---";
        msgContent.push({ type: "text", text: (text ? text + "\n\n" : "") + fileText });
      } else {
        if (text) msgContent.push({ type: "text", text: text });
        if (file.type === "image") msgContent.push({ type: "image_url", image_url: { url: file.dataUrl } });
        else if (file.type === "pdf") msgContent.push({ type: "document_url", document_url: file.dataUrl });
      }
    } else {
      msgContent = text;
    }
    chatHistory.push({ role: "user", content: msgContent });

    inputEl.value = "";
    cwClearFile();

    isStreaming = true;
    sendBtn.disabled = true;

    var typing = showTyping();
    var fullText = "";
    var katexLoading = false;

    try {
      var askAiToken = readAskAiToken();
      var sentPass = "";
      // retry: false = first try, true = the worker asked for a pass (a refused pass
      // is replaced). Signed-in readers send one too (only the owner needs none).
      var ask = async function (retry) {
        // A failed check sends none: the owner needs none, and others get the worker's error.
        var pass = "";
        try { pass = await getPass(retry && !!sentPass); } catch (e) {}
        sentPass = pass;
        return fetch(WORKER_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.assign({
            mode: "page",
            lang: document.documentElement.lang || "",
            context: getPageContext(),
            messages: chatHistory,
          }, askAiToken ? { token: askAiToken } : {}, pass ? { pass: pass } : {})),
        });
      };
      var res = await ask(false);
      // Pass expired, the IP changed, or a sign-in that isn't the owner's: once more with a fresh pass.
      if (res.status === 401) {
        var j401 = await res.clone().json().catch(function () { return {}; });
        if (j401.needPass) res = await ask(true);
      }

      if (!res.ok) {
        var err = await res.json().catch(function () {
          return { error: res.statusText };
        });
        throw new Error(err.error || "Request failed");
      }

      // Keep the typing indicator until the first token arrives (the model
      // can take several seconds before it starts writing).
      var assistantDiv = null;

      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buffer = "";

      while (true) {
        var result = await reader.read();
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });

        var lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (var i = 0; i < lines.length; i++) {
          var line = lines[i].trim();
          if (!line.startsWith("data: ")) continue;
          var data = line.slice(6);
          if (data === "[DONE]") continue;
          try {
            var json = JSON.parse(data);
            var d = (json.choices && json.choices[0] && json.choices[0].delta) || {};
            var delta = d.content;
            if (delta) {
              if (!assistantDiv) { finishThinking(typing); assistantDiv = addMessage("assistant", ""); }
              fullText += delta;
              // Preload KaTeX on first sign of math
              if (!katexLoading && /\$|\\[(\[]/.test(fullText)) {
                katexLoading = true; loadKatex();
              }
              assistantDiv.innerHTML = renderMd(fullText);
              if (stickToBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
            }
          } catch (e) { /* skip */ }
        }
      }

      if (!assistantDiv) { finishThinking(typing); assistantDiv = addMessage("assistant", ""); }
      // Final re-render to catch any math that arrived after KaTeX loaded
      assistantDiv.innerHTML = fullText ? renderMd(fullText) : "(No response)";
      chatHistory.push({ role: "assistant", content: fullText });
    } catch (e) {
      typing.remove();
      var errDiv = addMessage("error", "Error: " + e.message);
    }

    isStreaming = false;
    sendBtn.disabled = false;
    inputEl.focus();
  }

  sendBtn.addEventListener("click", sendMessage);
  inputEl.addEventListener("keydown", function (e) {
    // Enter while an IME (e.g. Chinese pinyin) is composing picks a candidate; don't send.
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

})();
