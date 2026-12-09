/* Bring-your-own-key calls, shared by the Ask AI page and the question banks.
 * Keys are saved by the Ask AI page (sessionStorage, or localStorage when remembered,
 * under "kzh-ask-ai-keys") and sent from the browser straight to the provider, never
 * to this site's server. OpenAI-compatible providers use /chat/completions; Claude
 * uses Anthropic's Messages API (raw HTTP: this file has no build step to bundle the
 * SDK), with the header Anthropic requires for calls made from a browser.
 *
 * window.kzhByok = {
 *   PROVIDERS, KEYS_KEY, normalizeBase(url), loadKeys(), label(entry),
 *   request(entry, { system?, messages, stream?, maxTokens?, reasoning? }) -> Response (throws on network/CORS),
 *   reasoningLevels(entry) -> the reasoning values this key can take ("" = provider default),
 *   readStream(entry, response, onText(delta), onUsage?({ input, output })) -> Promise<full text>,
 *   complete(entry, { system?, messages, maxTokens? }) -> Promise<text>,
 *   providerError(response) -> Promise<string>
 * }
 * messages: [{ role: "user" | "assistant", content: string | [{type:"text",text} | {type:"image_url",image_url:{url}}] }]
 */
(function () {
  "use strict";
  var ANTHROPIC_VERSION = "2026-10-21";
  var PROVIDERS = {
    openai: { name: "OpenAI", base: "https://api.openai.com/v1", ph: "gpt-4o-mini" },
    anthropic: { name: "Claude", base: "https://api.anthropic.com/v1", ph: "claude-opus-5-5", kind: "anthropic",
      models: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2"] },
    deepseek: { name: "DeepSeek", base: "https://api.deepseek.com/v1", ph: "deepseek-flash" },
    openrouter: { name: "OpenRouter", base: "https://openrouter.ai/api/v1", ph: "openrouter/auto" },
    custom: { name: "Custom", base: "", ph: "model name" }
  };
  var KEYS_KEY = "kzh-ask-ai-keys";

  // https only (http on localhost); no credentials, query or fragment. "" when invalid.
  function normalizeBase(u) {
    u = (u || "").trim();
    var url;
    try { url = new URL(u); } catch (e) { return ""; }
    var local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
    if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return "";
    if (url.username || url.password || url.search || url.hash) return "";
    return u.replace(/\/+$/, "");
  }

  function loadKeys() {
    var out = [];
    [[window.sessionStorage, false], [window.localStorage, true]].forEach(function (pair) {
      var arr = [];
      try { arr = JSON.parse(pair[0].getItem(KEYS_KEY) || "[]"); } catch (e) {}
      if (!Array.isArray(arr)) return;
      arr.forEach(function (e) {
        if (!e || typeof e.id !== "string" || typeof e.key !== "string" || typeof e.model !== "string" || !Object.prototype.hasOwnProperty.call(PROVIDERS, e.provider)) return;
        var base = normalizeBase(e.baseUrl);
        if (!base) return;
        out.push({ id: e.id, provider: e.provider, baseUrl: base, key: e.key, model: e.model, remember: pair[1] });
      });
    });
    return out;
  }

  function label(e) {
    var host = e.provider === "custom" ? (function () { try { return new URL(e.baseUrl).host; } catch (x) { return "custom"; } })() : PROVIDERS[e.provider].name;
    return e.model + " · " + host;
  }

  var isAnthropic = function (e) { return PROVIDERS[e.provider] && PROVIDERS[e.provider].kind === "anthropic"; };

  // Reasoning: "" (the provider's default), "off" (answer without thinking) or an effort
  // "low" | "medium" | "high" | "max". Each provider spells it differently; a model that
  // doesn't take the setting answers with a provider error, shown to the reader.
  var LEVELS = ["", "off", "low", "medium", "high", "max"];
  // Claude models whose thinking can't be turned off (effort is their only control).
  var alwaysThinks = function (m) { return /^claude-(opus-5-5|fable|mythos)/.test(m); };
  function reasoningLevels(entry) {
    if (isAnthropic(entry) && alwaysThinks(entry.model)) return LEVELS.filter(function (l) { return l !== "off"; });
    return LEVELS.slice();
  }
  function anthropicReasoning(body, model, level) {
    if (level === "off") {
      if (alwaysThinks(model)) return;
      // Sonnet 5.5 refuses "disabled"; "between_tools" is its no-thinking mode.
      body.thinking = { type: /^claude-sonnet-5-5/.test(model) ? "between_tools" : "disabled" };
    } else if (level) {
      body.output_config = { effort: level };
    }
  }
  function openaiReasoning(body, provider, level) {
    if (!level) return;
    if (provider === "openrouter") {
      body.reasoning = level === "off" ? { enabled: false } : { effort: level === "max" ? "high" : level };
    } else if (provider === "deepseek") {
      body.thinking = { type: level === "off" ? "disabled" : "enabled" };
      if (level !== "off") body.reasoning_effort = level === "max" ? "max" : "high";
    } else {
      body.reasoning_effort = level === "off" ? "none" : level === "max" ? "xhigh" : level;
    }
  }

  // OpenAI-style message parts -> Anthropic content blocks.
  function toAnthropic(messages) {
    return messages.map(function (m) {
      // Anthropic refuses empty or whitespace-only text.
      if (!Array.isArray(m.content)) return { role: m.role, content: String(m.content || "").trim() ? String(m.content) : "(empty)" };
      var blocks = [];
      m.content.forEach(function (p) {
        if (!p) return;
        if (p.type === "text") { if ((p.text || "").trim()) blocks.push({ type: "text", text: p.text }); }
        else if (p.type === "image_url" && p.image_url && p.image_url.url) {
          var u = p.image_url.url, mm = /^data:([^;,]+);base64,(.*)$/.exec(u);
          blocks.push(mm ? { type: "image", source: { type: "base64", media_type: mm[1], data: mm[2] } }
                         : { type: "image", source: { type: "url", url: u } });
        }
      });
      return { role: m.role, content: blocks.length ? blocks : "(empty)" };
    });
  }

  function request(entry, opts) {
    var stream = !!opts.stream;
    if (isAnthropic(entry)) {
      var body = { model: entry.model, max_tokens: opts.maxTokens || 32000, messages: toAnthropic(opts.messages), stream: stream };
      if (opts.system) body.system = opts.system;
      anthropicReasoning(body, entry.model, opts.reasoning || "");
      return fetch(entry.baseUrl + "/messages", {
        method: "POST",
        headers: {
          "x-api-key": entry.key,
          "anthropic-version": ANTHROPIC_VERSION,
          "anthropic-dangerous-direct-browser-access": "true",
          "content-type": "application/json"
        },
        body: JSON.stringify(body)
      });
    }
    var headers = { "Authorization": "Bearer " + entry.key, "Content-Type": "application/json" };
    if (entry.provider === "openrouter") { headers["HTTP-Referer"] = location.origin; headers["X-Title"] = "Kazuha Ask AI"; }
    var msgs = opts.system ? [{ role: "system", content: opts.system }].concat(opts.messages) : opts.messages;
    var b = { model: entry.model, messages: msgs, stream: stream };
    // Token counts in the stream's last chunk (custom servers may not know the option).
    if (stream && entry.provider !== "custom") b.stream_options = { include_usage: true };
    // OpenAI's reasoning models only take max_completion_tokens (its other models take both).
    if (opts.maxTokens) b[entry.provider === "openai" ? "max_completion_tokens" : "max_tokens"] = opts.maxTokens;
    openaiReasoning(b, entry.provider, opts.reasoning || "");
    return fetch(entry.baseUrl + "/chat/completions", { method: "POST", headers: headers, body: JSON.stringify(b) });
  }

  // Reads an SSE stream, calling onText for each piece of answer text (reasoning and
  // thinking are skipped). Resolves with the whole text.
  async function readStream(entry, res, onText, onUsage) {
    var anth = isAnthropic(entry);
    var usage = { input: 0, output: 0 }, sawUsage = false;
    var num = function (v) { return typeof v === "number" && isFinite(v) && v >= 0 ? v : 0; };
    var reader = res.body.getReader(), decoder = new TextDecoder(), buffer = "", full = "";
    for (;;) {
      var r = await reader.read();
      if (r.done) break;
      buffer += decoder.decode(r.value, { stream: true });
      var lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (line.indexOf("data:") !== 0) continue;
        var data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        var j; try { j = JSON.parse(data); } catch (e) { continue; }
        var piece = "";
        if (anth) {
          if (j.type === "error") throw new Error("Provider error: " + ((j.error && j.error.message) || "stream failed"));
          if (j.type === "content_block_delta" && j.delta && j.delta.type === "text_delta") piece = j.delta.text || "";
          // Input (cached parts included) at the start, output so far in message_delta.
          var u = j.type === "message_start" ? j.message && j.message.usage : j.type === "message_delta" ? j.usage : null;
          if (u) {
            if (j.type === "message_start") usage.input = num(u.input_tokens) + num(u.cache_creation_input_tokens) + num(u.cache_read_input_tokens);
            if (u.output_tokens != null) usage.output = num(u.output_tokens);
            sawUsage = true;
          }
        } else {
          var d = (j.choices && j.choices[0] && j.choices[0].delta) || {};
          piece = typeof d.content === "string" ? d.content : "";
          if (j.usage && typeof j.usage === "object") {
            usage = { input: num(j.usage.prompt_tokens), output: num(j.usage.completion_tokens) };
            sawUsage = true;
          }
        }
        if (piece) { full += piece; if (onText) onText(piece); }
      }
    }
    if (sawUsage && onUsage) onUsage(usage);
    return full;
  }

  async function providerError(res) {
    var t = "";
    try { t = await res.text(); } catch (e) {}
    var msg = "";
    try {
      var j = JSON.parse(t);
      msg = (j.error && (j.error.message || (typeof j.error === "string" && j.error))) || j.message || "";
    } catch (e) {}
    if (!msg) msg = t.slice(0, 300) || res.statusText;
    return "Provider error " + res.status + ": " + msg;
  }

  // One non-streamed reply's text. Throws an Error with a readable message.
  async function complete(entry, opts) {
    var res;
    try { res = await request(entry, { system: opts.system, messages: opts.messages, maxTokens: opts.maxTokens || 4096, reasoning: opts.reasoning }); }
    catch (e) { throw new Error("Could not reach " + label(entry).split(" · ")[1] + " (network or CORS error)."); }
    if (!res.ok) throw new Error(await providerError(res));
    var j = await res.json();
    if (isAnthropic(entry)) {
      return (Array.isArray(j.content) ? j.content : []).filter(function (b) { return b && b.type === "text"; }).map(function (b) { return b.text; }).join("");
    }
    var m = j.choices && j.choices[0] && j.choices[0].message;
    return m && typeof m.content === "string" ? m.content : "";
  }

  window.kzhByok = { PROVIDERS: PROVIDERS, KEYS_KEY: KEYS_KEY, normalizeBase: normalizeBase, loadKeys: loadKeys, label: label,
    request: request, reasoningLevels: reasoningLevels, readStream: readStream, complete: complete, providerError: providerError };
})();
