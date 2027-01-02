import { appendFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { syncBuiltinESMExports } from "node:module";
import { Socket } from "node:net";

const table = JSON.parse(process.env.VERIFY_HOSTS ?? "{}");
const LOCAL = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const write = (url, refused) => { if (process.env.VERIFY_NET_LOG) appendFileSync(process.env.VERIFY_NET_LOG, JSON.stringify({ url, refused }) + "\n"); };
const unknown = (name) => Object.assign(new Error(`getaddrinfo ENOTFOUND ${name}. The verification harness lets no request leave this machine`), { code: "ENOTFOUND" });

const played = (address) => {
  const url = new URL(address);
  if (LOCAL.has(url.hostname)) return null;
  const to = table[url.origin];
  write(url.href, !to);
  if (!to) throw unknown(url.hostname);
  return { from: url.origin, asked: url.href, to: new URL(url.pathname + url.search, to) };
};

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const address = input instanceof Request ? input.url : String(input);
  let plan;
  try { plan = played(address); } catch (error) { throw new TypeError("fetch failed", { cause: error }); }
  if (!plan) return realFetch(input, init);
  const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : {}));
  headers.set("x-asked-origin", plan.from);
  const answer = await realFetch(plan.to, { ...init, headers, redirect: "manual" });
  const next = answer.headers.get("location");
  if (next && answer.status >= 300 && answer.status < 400 && init.redirect !== "manual") return globalThis.fetch(new URL(next, plan.asked), init);
  Object.defineProperty(answer, "url", { value: plan.asked });
  return answer;
};

for (const module of [http, https]) {
  const real = module.request;
  module.request = (input, ...rest) => {
    if (typeof input !== "string" && !(input instanceof URL)) return real(input, ...rest);
    const plan = table[new URL(input).origin] ? played(input) : null;
    if (!plan) return real(input, ...rest);
    const options = typeof rest[0] === "object" ? rest.shift() : {};
    return http.request(plan.to, { ...options, headers: { ...options.headers, "x-asked-origin": plan.from } }, ...rest);
  };
}
syncBuiltinESMExports();

const realConnect = Socket.prototype.connect;
Socket.prototype.connect = function connect(...args) {
  const given = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = given && typeof given === "object" ? given.host : typeof args[1] === "string" ? args[1] : undefined;
  if (host && !given?.path && !LOCAL.has(host)) {
    write(`${given.port === 443 ? "https" : "http"}://${host}:${given.port}/`, true);
    process.nextTick(() => this.destroy(unknown(host)));
    return this;
  }
  return realConnect.apply(this, args);
};
