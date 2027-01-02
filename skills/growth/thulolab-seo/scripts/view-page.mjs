#!/usr/bin/env node
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { article: { type: "boolean" }, out: { type: "string", default: ".logs/pages" }, widths: { type: "string", default: "390,1280" }, record: { type: "string" }, check: { type: "string" } } });
const [from, ...paths] = positionals;
if (!from || (!paths.length && !values.check)) {
  console.error("usage: view-page.mjs dist/ /path/ [/path/ ...] | view-page.mjs http://localhost:8787 /path/ [--article] [--out folder] [--widths 390,1280] [--record look.json] | view-page.mjs dist/ --check look.json");
  process.exit(2);
}
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const remote = /^https?:/.test(from);
if (!values.check && !existsSync(CHROME)) throw new Error(`no browser at ${CHROME}. Set CHROME`);
if (!remote && !existsSync(from)) throw new Error(`no build at ${from}`);

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const find = (path) => {
  const file = join(from, decodeURIComponent(path.split(/[?#]/)[0]));
  return [file, join(file, "index.html"), file + ".html"].find((one) => existsSync(one) && statSync(one).isFile());
};
const digest = (path) => (path ? createHash("sha256").update(readFileSync(path)).digest("hex") : null);
if (values.check) {
  const { ok, folder, pages, pictures, faults } = JSON.parse(readFileSync(values.check, "utf8"));
  const wrong = [...(ok ? [] : ["the look itself failed: " + faults.join("; ")]), ...(pages.length && pictures.length ? [] : ["it names no page or no picture"])];
  for (const { path, built } of pages) if (!built || built !== digest(find(path))) wrong.push(`${path} is not the page that was looked at`);
  for (const { name, sha256 } of pictures) {
    const file = join(folder, name), width = Number(/-(\d+)-(?:top|section(?:-\d+)?)\.png$/.exec(name)?.[1]);
    if (!existsSync(file) || digest(file) !== sha256) wrong.push(`${file} is gone or was changed`);
    else if (readFileSync(file).readUInt32BE(16) !== width) wrong.push(`${file} is not as wide as it says`);
  }
  console.log(wrong.length ? `${wrong.join("\n")}\nFAILED: ${wrong.length} faults. Run view-page.mjs with --record again and look at the new pictures` : `unchanged: ${pages.length} pages, ${pictures.length} pictures`);
  process.exit(wrong.length ? 1 : 0);
}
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
const cleared = async (folder) => {
  for (let left = 25; ; left -= 1) {
    try {
      return rmSync(folder, { recursive: true, force: true });
    } catch (error) {
      if (!left) return console.error(`${folder} could not be deleted (${error.code}). Delete it by hand.`);
      await new Promise((done) => setTimeout(done, 200));
    }
  }
};
const profile = mkdtempSync(join(tmpdir(), "view-page-"));
const browser = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--use-mock-keychain", "--password-store=basic", "--hide-scrollbars", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { stdio: "ignore" });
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
    if (!remote && !find(path)) {
      expect(where, false, `no such page in ${from}, so nothing was looked at. Pass the folder that holds the site's index.html`);
      continue;
    }
    let timer;
    const ready = new Promise((done, fail) => ((loaded = done), (timer = setTimeout(() => fail(new Error(where + " did not load in 20 seconds. Open it in a browser: one of its files may never finish, or the browser at " + CHROME + " is stuck")), 20000))));
    await send("Page.navigate", { url: base + path });
    await ready.finally(() => clearTimeout(timer));
    const seen = await run(async () => {
      await document.fonts.ready;
      for (const image of document.images) image.loading = "eager";
      await Promise.all([...document.images].map((image) => image.decode().catch(() => 0)));
      return {
        h1: [...document.querySelectorAll("h1")].filter((one) => one.getBoundingClientRect().height > 0).length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        tables: innerWidth < 1000 ? [] : [...document.querySelectorAll("main table, article table")].map((table) => [table.rows[0]?.innerText.trim().replace(/\s+/g, " ").slice(0, 40), Math.max(table.scrollWidth - table.clientWidth, table.scrollWidth - table.parentElement.clientWidth)]).filter(([, hidden]) => hidden > 1),
        broken: [...document.images].filter((image) => !image.naturalWidth).map((image) => image.getAttribute("src")),
        lost: [...document.querySelectorAll('a[href^="#"]')].map((link) => link.getAttribute("href")).filter((href) => href.length > 1 && !document.getElementById(decodeURIComponent(href.slice(1)))),
        raw: (document.body.innerText.match(/\{\{|\}\}|\]\(\/|\[object |\*\*\w/g) ?? []).length,
        links: [...new Set([...document.querySelectorAll('main a[href^="/"], article a[href^="/"]')].map((link) => link.getAttribute("href").split("#")[0]))],
      };
    });
    expect(where, seen.h1 === 1, `${seen.h1} visible h1`);
    expect(where, seen.overflow <= 0, `the page is ${seen.overflow}px wider than the screen`);
    for (const [heads, hidden] of seen.tables) expect(where, false, `the table "${heads}" hides ${hidden}px behind a sideways scroll. Let its cells wrap, or cut a column`);
    expect(where, !seen.broken.length, "pictures that do not load: " + seen.broken.join(", "));
    expect(where, !seen.lost.length, "links to a missing section: " + seen.lost.join(", "));
    expect(where, !seen.raw, `${seen.raw} pieces of raw markup in the text`);
    expect(where, !errors.length, "script errors: " + errors.join(" | "));
    for (const link of seen.links) {
      const status = remote ? (await fetch(base + link)).status : find(link) ? 200 : 404;
      expect(where, status === 200, `${link} answers ${status}`);
    }
    await shot(name + "-top");
    const inspect = await run(() => {
      const root = document.querySelector("main article, article") ?? document.querySelector("main");
      if (!root) return { missing: true };
      const visible = node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && node.getClientRects().length;
      const heads = [...root.querySelectorAll("h2")].filter(h => !h.closest("nav, aside, footer") && visible(h));
      const nav = root.querySelector("nav[data-toc]");
      const folded = nav?.querySelector("details:not([open]) > summary");
      if (folded && visible(folded)) folded.click();
      const faults = [];
      const fold = nav?.querySelector("details:not([open])");
      fold?.querySelector("summary")?.click();
      if (fold && !fold.open) faults.push("the folded contents list does not open with a tap");
      const links = [...(nav ?? root).querySelectorAll('a[href^="#"]')].filter(visible);
      const menus = [...root.querySelectorAll("nav")].filter(one => visible(one) && one.querySelectorAll('a[href^="#"]').length > 2);
      if (menus.length > 1) faults.push(menus.length + " lists of places on this page. Keep one, and give each thing worth finding its own h2");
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
      return { count: heads.length, nav: !!nav, faults, links: links.map(link => link.hash).filter(hash => hash && document.getElementById(decodeURIComponent(hash.slice(1)))) };
    });
    if (values.article) {
      expect(where, !inspect.missing, "article needs main or article");
      if (inspect.count >= 4) expect(where, inspect.nav, "add a nav[data-toc] for this multi-section article");
    }
    for (const fault of inspect.faults ?? []) expect(where, false, fault);
    const targets = inspect.nav ? inspect.links : (inspect.links ?? []).slice(0, 1);
    for (const [index, hash] of targets.entries()) {
      const jump = async (hash, toc) => {
        const root = document.querySelector("main article, article") ?? document.querySelector("main");
        const link = [...(toc ? root.querySelector("nav[data-toc]") : root).querySelectorAll("a")].find(a => a.hash === hash && a.getClientRects().length);
        if (!link) return false;
        link.click();
        const deadline = performance.now() + 6000;
        for (let lastTop, frames = 0; performance.now() < deadline; ) {
          await new Promise(done => (requestAnimationFrame(done), setTimeout(done, 100)));
          const target = document.getElementById(decodeURIComponent(hash.slice(1)));
          if (!target) return false;
          const heading = target.matches("section") ? target.querySelector("h2") ?? target : target;
          const rect = heading.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(12, rect.height / 2));
          const landed = rect.top >= -1 && rect.top < innerHeight && rect.height && (!toc || (location.hash === hash && heading.contains(hit)));
          frames = landed && lastTop === rect.top ? frames + 1 : 0;
          if (frames >= 3) return true;
          lastTop = rect.top;
        }
        return false;
      };
      const inView = await run(jump, hash, inspect.nav);
      expect(where, inView, `tapping ${hash} does not reveal the destination`);
      await shot(name + "-section" + (inspect.nav ? "-" + (index + 1) : ""));
    }
    if (inspect.nav) console.log(`${where}: checked ${targets.length} contents links`);
  }
} finally {
  socket?.close();
  server.closeAllConnections();
  server.close();
  if (browser.exitCode === null) await new Promise((done) => (browser.once("exit", done), browser.kill()));
  await cleared(profile);
}
if (values.record) {
  const pictures = readdirSync(evidence).filter((name) => name.endsWith(".png")).sort().map((name) => ({ name, sha256: digest(join(evidence, name)) }));
  writeFileSync(values.record, JSON.stringify({ version: 1, at: new Date().toISOString(), ok: !failures.length, folder: evidence, pages: paths.map((path) => ({ path, built: remote ? null : digest(find(path)) })), pictures, faults: failures }, null, 2) + "\n");
}
for (const line of failures) console.log(line);
console.log(`${failures.length ? "FAILED" : "seen"}: ${paths.length} pages, ${failures.length} faults. Open the pictures in ${evidence}`);
process.exitCode = failures.length ? 1 : 0;