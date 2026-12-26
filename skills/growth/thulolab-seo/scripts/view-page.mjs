#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string", default: ".logs/pages" }, widths: { type: "string", default: "390,1280" } } });
const [from, ...paths] = positionals;
if (!from || !paths.length) {
  console.error("usage: view-page.mjs dist/ /path/ [/path/ ...] | view-page.mjs http://localhost:8787 /path/ [--out folder] [--widths 390,1280]");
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
  const run = async (task) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression: `(${task})()`, awaitPromise: true, returnByValue: true });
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
    const jumped = await run(async () => {
      const link = [...document.querySelectorAll('main a[href^="#"], article a[href^="#"]')].find((one) => document.getElementById(decodeURIComponent(one.hash.slice(1))));
      if (!link) return null;
      link.click();
      await new Promise((done) => setTimeout(done, 900));
      const top = document.getElementById(decodeURIComponent(link.hash.slice(1))).getBoundingClientRect().top;
      return { to: link.hash, inView: top > -5 && top < innerHeight };
    });
    if (jumped) {
      expect(where, jumped.inView, `tapping ${jumped.to} does not bring the section into view`);
      await shot(name + "-section");
    }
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
