import { createSign } from "node:crypto";
import { execFileSync } from "node:child_process";
import { digest, redactText, Unavailable } from "./util.mjs";

const PAGE = 25000;
const MAX_ROWS = 250000;
const GOOGLE_CAP = 50000;
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const LIVE = { search: "https://www.googleapis.com", inspect: "https://searchconsole.googleapis.com", token: "https://oauth2.googleapis.com" };

export function hosts(override = process.env.SCORECARD_GOOGLE_API) {
  if (!override) return LIVE;
  const { protocol, hostname, origin } = new URL(override);
  if (protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(hostname)) throw new Unavailable("bad-endpoint", "SCORECARD_GOOGLE_API may only point at this machine", "Unset SCORECARD_GOOGLE_API.");
  return { search: origin, inspect: origin, token: origin };
}

export function readCredential(ref, env = process.env) {
  if (!ref) throw new Unavailable("no-credentials", "search.credentials is not set", "Name a Keychain service or a CI secret in search.credentials, or export the reports into search.imports.");
  if (ref.env) {
    if (!env[ref.env]) throw new Unavailable("no-credentials", `the environment has no ${ref.env}`, `Set ${ref.env} from the CI secret store.`);
    return env[ref.env];
  }
  try { return execFileSync("security", ["find-generic-password", "-s", ref.keychain, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { throw new Unavailable("no-credentials", `the Keychain has no readable item for ${ref.keychain}`, `Add it with: security add-generic-password -s ${ref.keychain} -a search-console -w`); }
}

const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function assertion(key, audience, now) {
  const at = Math.floor(now / 1000);
  const body = `${part({ alg: "RS256", typ: "JWT" })}.${part({ iss: key.client_email, scope: SCOPE, aud: audience, iat: at, exp: at + 3600 })}`;
  return `${body}.${createSign("RSA-SHA256").update(body).sign(key.private_key, "base64url")}`;
}

export async function accessToken(secret, at = hosts(), send = fetch) {
  if (!secret.startsWith("{")) return secret;
  let key;
  try { key = JSON.parse(secret); } catch { throw new Unavailable("bad-credentials", "the stored credential is not valid JSON", "Store the whole service account or authorized user file."); }
  const form = key.type === "service_account"
    ? { grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: assertion(key, LIVE.token + "/token", Date.now()) }
    : { grant_type: "refresh_token", client_id: key.client_id, client_secret: key.client_secret, refresh_token: key.refresh_token };
  const reply = await send(at.token + "/token", { method: "POST", body: new URLSearchParams(form), signal: AbortSignal.timeout(30000) }).catch((e) => { throw offline(e); });
  if (!reply.ok) throw new Unavailable("auth", `Google refused the credential (HTTP ${reply.status})`, "Sign in again or replace the stored credential.");
  return (await reply.json().catch((e) => { throw offline(e); })).access_token;
}

const offline = (error) => new Unavailable("network", `Google did not answer: ${redactText(error.cause?.code ?? error.name ?? "network error")}`, "Check the connection and run again, or use --offline with exports.");

async function failure(reply) {
  const body = await reply.json().catch(() => ({}));
  const text = redactText(String(body.error?.message ?? "no message")).slice(0, 200);
  const codes = JSON.stringify([body.error?.status, body.error?.errors?.map((e) => e.reason)]);
  if (reply.status === 429 || /quota|rateLimit|RESOURCE_EXHAUSTED/i.test(codes)) return new Unavailable("quota", `Google's request limit was reached: ${text}`, "Wait 15 minutes, then run again.");
  if (reply.status === 401 || reply.status === 403) return new Unavailable("auth", `Google refused access (HTTP ${reply.status}): ${text}`, "Give the account read access to this property, or replace the credential.");
  if (reply.status === 400) return new Unavailable("unsupported", `Google does not support this request: ${text}`, "Use an export for this part, or leave it out.");
  return new Unavailable("api", `Google answered HTTP ${reply.status}: ${text}`, "Run again later.");
}

export const requestKey = (property, body) => digest({ property, scope: "overall", dataState: "final", aggregationType: "auto", ...body });

export function client({ property, token, at = hosts(), send = fetch }) {
  const cache = new Map(), log = [];
  const post = async (url, body) => {
    const reply = await send(url, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) }).catch((e) => { throw offline(e); });
    if (!reply.ok) throw await failure(reply);
    return reply.json().catch((e) => { throw offline(e); });
  };
  const read = async (request) => {
    const body = { scope: "overall", dataState: "final", aggregationType: "auto", ...request };
    const rows = [];
    let first = null;
    while (rows.length < MAX_ROWS) {
      const reply = await post(`${at.search}/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`, { ...body, rowLimit: PAGE, startRow: rows.length });
      first ??= reply;
      const page = reply.rows ?? [];
      rows.push(...page);
      if (page.length < PAGE) break;
    }
    log.push({ scope: body.scope, dimensions: body.dimensions ?? [], start: body.startDate, end: body.endDate, rows: rows.length });
    return { rows, truncated: rows.length >= GOOGLE_CAP, aggregation: first.responseAggregationType ?? null, firstIncomplete: first.metadata?.first_incomplete_date ?? first.metadata?.firstIncompleteDate ?? null };
  };
  return {
    log,
    query(request) {
      const key = requestKey(property, request);
      if (!cache.has(key)) cache.set(key, read(request));
      return cache.get(key);
    },
    async inspect(url, language) {
      const reply = await post(`${at.inspect}/v1/urlInspection/index:inspect`, { inspectionUrl: url, siteUrl: property, languageCode: language });
      const r = reply.inspectionResult?.indexStatusResult ?? {};
      return { url, verdict: r.verdict ?? null, coverage: r.coverageState ?? null, robots: r.robotsTxtState ?? null, indexing: r.indexingState ?? null, fetch: r.pageFetchState ?? null, lastCrawl: r.lastCrawlTime ?? null, googleCanonical: r.googleCanonical ?? null, userCanonical: r.userCanonical ?? null };
    },
  };
}
