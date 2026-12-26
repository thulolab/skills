#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { article: { type: "boolean" }, out: { type: "string", default: ".logs/pages" }, widths: { type: "string", default: "390,1280" } } });
const [from, ...paths] = positionals;
if (!from || !paths.length) {
  console.error("usage: view-page.mjs dist/ /path/ [/path/ ...] | view-page.mjs http://localhost:8787 /path/ [--article] [--out folder] [--widths 390,1280]");
  process.exit(2);
}
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const remote = /^https?:/.test(from);
if (!existsSync(CHROME)) throw new Error(`no browser at ${CHROME}. Set CHROME`);
if (!remote && !existsSync(from)) throw new Error(`no build at ${from}`);

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const find = (path) => {
  const file = join(from, decodeURIComponent(path.split(/[?#]/)[0]));
  return [file, join(file, "index.html"), file + ".html"].find((one) => existsSync(one) && statSync(one).isFile());
};
const failures = [];
const expect = (where, ok, message) => {
  if (!ok) failures.push(`${where}: ${message}`);
};

const server = createServer((request, response) => {
  const file = find(request.url);
  response.writeHead(file ? 200 : 404, { "Content-Type": TYPES[extname(file ?? "")] ?? "application/octet-stream" });
  response.end(file ? readFileSync(file) : "not found");
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = remote ? from.replace(/\/$/, "") : `http://127.0.0.1:${server.address().port}`;
const profile = mkdtempSync(join(tmpdir(), "view-page-"));
const browser = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
const evidence = join(values.out, new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(evidence, { recursive: true });
let socket;
try {
  const portFile = join(profile, "DevToolsActivePort");
  for (let wait = 0; !existsSync(portFile); wait++) {
    if (wait > 150) throw new Error("the browser did not start in 30 seconds");
    await new Promise((done) => setTimeout(done, 200));
  }
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  socket = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json()).webSocketDebuggerUrl);
  await new Promise((done, fail) => ((socket.onopen = done), (socket.onerror = fail)));
  let id = 0;
  const waiting = new Map();
  const errors = [];
  let loaded = () => {};
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { done, fail } = waiting.get(message.id);
      waiting.delete(message.id);
      message.error ? fail(new Error(message.error.message)) : done(message.result);
    } else if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    else if (message.method === "Page.loadEventFired") loaded();
  };
  const send = (method, params = {}) => new Promise((done, fail) => (waiting.set(++id, { done, fail }), socket.send(JSON.stringify({ id, method, params }))));
  const run = async (task, ...args) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: `(${task})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const shot = async (name) => writeFileSync(join(evidence, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  await send("Page.enable");
  await send("Runtime.enable");
  for (const path of paths) for (const width of values.widths.split(",").map(Number)) {
    const where = `${path} at ${width}`;
    const name = (path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home") + "-" + width;
    errors.length = 0;
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
    let timer;
    const ready = new Promise((done, fail) => ((loaded = done), (timer = setTimeout(() => fail(new Error(where + " did not load in 20 seconds")), 20000))));
    await send("Page.navigate", { url: base + path });
    await ready.finally(() => clearTimeout(timer));
    const seen = await run(async () => {
      await document.fonts.ready;
      for (const image of document.images) image.loading = "eager";
      await Promise.all([...document.images].map((image) => image.decode().catch(() => 0)));
      return {
        h1: [...document.querySelectorAll("h1")].filter((one) => one.getBoundingClientRect().height > 0).length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        broken: [...document.images].filter((image) => !image.naturalWidth).map((image) => image.getAttribute("src")),
        lost: [...document.querySelectorAll('a[href^="#"]')].map((link) => link.getAttribute("href")).filter((href) => href.length > 1 && !document.getElementById(decodeURIComponent(href.slice(1)))),
        raw: (document.body.innerText.match(/\{\{|\}\}|\]\(\/|\[object |\*\*\w/g) ?? []).length,
        links: [...new Set([...document.querySelectorAll('main a[href^="/"], article a[href^="/"]')].map((link) => link.getAttribute("href").split("#")[0]))],
      };
    });
    expect(where, seen.h1 === 1, `${seen.h1} visible h1`);
    expect(where, seen.overflow <= 0, `the page is ${seen.overflow}px wider than the screen`);
    expect(where, !seen.broken.length, "pictures that do not load: " + seen.broken.join(", "));
    expect(where, !seen.lost.length, "links to a missing section: " + seen.lost.join(", "));
    expect(where, !seen.raw, `${seen.raw} pieces of raw markup in the text`);
    expect(where, !errors.length, "script errors: " + errors.join(" | "));
    for (const link of seen.links) {
      const status = remote ? (await fetch(base + link)).status : find(link) ? 200 : 404;
      expect(where, status === 200, `${link} answers ${status}`);
    }
    await shot(name + "-top");
    const inspect = await run((articleMode) => {
      const root = document.querySelector("main article, article") ?? document.querySelector("main");
      if (!root) return { missing: true };
      const visible = node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && node.getClientRects().length;
      const heads = [...root.querySelectorAll("h2")].filter(h => !h.closest("nav, aside, footer") && visible(h));
      const nav = root.querySelector("nav[data-toc]");
      const faults = [];
      const links = [...(nav ?? root).querySelectorAll('a[href^="#"]')].filter(visible);
      if (nav) {
        const label = nav.getAttribute("aria-label") || document.getElementById(nav.getAttribute("aria-labelledby"))?.textContent;
        if (!visible(nav) || !label?.trim()) faults.push("contents needs a visible, named nav");
        if (heads.length && !(nav.compareDocumentPosition(heads[0]) & Node.DOCUMENT_POSITION_FOLLOWING)) faults.push("place contents before the first section");
        const ids = [...document.querySelectorAll("[id]")].map(node => node.id);
        if (links.length !== heads.length) faults.push("contents must link to each main h2 once");
        heads.forEach((heading, index) => {
          const target = heading.id || heading.closest("section[id]")?.id;
          if (!target || ids.filter(id => id === target).length !== 1) faults.push("missing or duplicate section id: " + heading.textContent);
          if (!links[index]?.innerText.trim() || decodeURIComponent(links[index].hash.slice(1)) !== target) faults.push("contents order or label: " + heading.textContent);
        });
      }
      const choices = [];
      const scope = root.querySelector("[data-article-body]") ?? root;
      if (articleMode) {
        const notes = new Set();
        const menu = scope.querySelectorAll("nav[data-choices]");
        for (const group of menu) {
          const entries = [...group.querySelectorAll('a[href^="#"]')].filter(visible);
          if (!group.getAttribute("aria-label")?.trim() && !document.getElementById(group.getAttribute("aria-labelledby"))?.textContent.trim()) faults.push("name the choice list");
          if (entries.length < 2) faults.push("choice list needs at least two visible options");
          const branches = [];
          for (let node = group.nextElementSibling; node && !node.matches("h2, nav[data-choices]"); node = node.nextElementSibling) {
            if (node.matches("h3")) branches.push(node);
          }
          if (branches.length !== entries.length) faults.push("match each choice to one h3");
          entries.forEach((link, index) => {
            const id = decodeURIComponent(link.hash.slice(1));
            const heading = branches[index];
            if (!heading || !id || heading.id !== id || document.getElementById(id) !== heading || !link.innerText.trim()) {
              faults.push("choice does not match its heading: " + link.hash);
              return;
            }
            choices.push(link.hash);
            const parts = [];
            for (let node = heading.nextElementSibling; node && !node.matches("h2,h3"); node = node.nextElementSibling) {
              if (!visible(node) || !node.matches("p:not([data-prayer]),ul,ol")) continue;
              const note = node.innerText.replace(/\s+/g, " ").trim().toLowerCase();
              if (note) parts.push(note);
            }
            if (parts.length < 2) faults.push("choice needs separate context and application: " + id);
            const key = parts.join(" ");
            if (key && notes.has(key)) faults.push("reused explanation: " + id);
            notes.add(key);
          });
        }
        for (const h of heads) {
          let quotes = 0, indexed = false;
          for (let n = h.nextElementSibling; n && !n.matches("h2"); n = n.nextElementSibling) {
            if (n.matches("blockquote[data-scripture]")) quotes++;
            if (n.matches("nav[data-choices]")) indexed = true;
          }
          if (quotes >= 3 && !indexed) faults.push("give the verse collection a choice list: " + h.id);
        }
      }
      const shortcuts = [...root.querySelectorAll("nav[data-shortcuts] a")].filter(visible);
      if (articleMode && choices.length >= 3 && heads.length >= 4) {
        if (shortcuts.length !== choices.length || shortcuts.some((a, i) => !a.innerText.trim() || a.hash !== choices[i] || !(a.compareDocumentPosition(heads[0]) & Node.DOCUMENT_POSITION_FOLLOWING))) {
          faults.push("surface each situation before the first section in nav[data-shortcuts]");
        }
      }
      return { count: heads.length, nav: !!nav, faults, choices, shortcuts: shortcuts.map(a => a.hash), links: links.map(link => link.hash).filter(hash => hash && document.getElementById(decodeURIComponent(hash.slice(1)))) };
    }, values.article);
    if (values.article) {
      expect(where, !inspect.missing, "article needs main or article");
      if (inspect.count >= 4) expect(where, inspect.nav, "add a nav[data-toc] for this multi-section article");
    }
    for (const fault of inspect.faults ?? []) expect(where, false, fault);
    const mainLinks = inspect.nav ? inspect.links : (inspect.links ?? []).slice(0, 1);
    const targets = mainLinks.concat(inspect.choices ?? [], inspect.shortcuts ?? []);
    if (inspect.shortcuts?.length) {
      await run(() => document.querySelector("nav[data-shortcuts]").scrollIntoView({block: "center", behavior: "instant"}));
      await shot(name + "-menu");
    }
    for (const [index, hash] of targets.entries()) {
      const choice = index >= mainLinks.length;
      const shortcut = index >= mainLinks.length + (inspect.choices?.length ?? 0);
      const jump = async (hash, toc, choice, shortcut) => {
        const root = document.querySelector("main article, article") ?? document.querySelector("main");
        const link = [...root.querySelectorAll(shortcut ? "nav[data-shortcuts] a" : choice ? "nav[data-choices] a" : toc ? "nav[data-toc] a" : "a")].find(a => a.hash === hash && a.getClientRects().length);
        if (!link) return false;
        link.click();
        const deadline = performance.now() + 5000;
        let lastTop, frames = 0;
        do {
          await new Promise(done => requestAnimationFrame(done));
          const target = document.getElementById(decodeURIComponent(hash.slice(1)));
          if (!target) return false;
          const heading = target.matches("section") ? target.querySelector("h2") ?? target : target;
          const rect = heading.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(12, rect.height / 2));
          const landed = rect.top >= -1 && rect.top < innerHeight && rect.height &&
            ((!toc && !choice) || (location.hash === hash && heading.contains(hit)));
          frames = landed && lastTop === rect.top ? frames + 1 : 0;
          if (frames >= 3) return true;
          lastTop = rect.top;
        } while (performance.now() < deadline);
        return false;
      };
      const inView = await run(jump, hash, inspect.nav, choice, shortcut);
      expect(where, inView, `tapping ${hash} does not reveal the destination`);
      if (!shortcut) await shot(choice ? name + "-choice-" + (index - mainLinks.length + 1) : name + "-section" + (inspect.nav ? "-" + (index + 1) : ""));
    }
    if (inspect.nav || inspect.choices?.length) console.log(`${where}: checked ${mainLinks.length} contents links and ${inspect.choices.length} choices, ${inspect.shortcuts.length} shortcuts`);
  }
} finally {
  socket?.close();
  server.closeAllConnections();
  server.close();
  if (browser.exitCode === null) await new Promise((done) => (browser.once("exit", done), browser.kill()));
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
for (const line of failures) console.log(line);
console.log(`${failures.length ? "FAILED" : "seen"}: ${paths.length} pages, ${failures.length} faults. Open the pictures in ${evidence}`);
process.exitCode = failures.length ? 1 : 0;
