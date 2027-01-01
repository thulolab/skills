import { ageInDays, digest, InvalidData, isDate, isMoment, redact } from "./util.mjs";

export const SCHEMA = 1;
export const POLICY = { version: 1, scoring: 1, search: 2, classifier: 1, links: 1, answers: 3, triage: 1, index: 1 };
export const SUPPORTED_POLICIES = new Set([1]);
export const STATUSES = ["complete", "partial", "unavailable", "invalid", "stale"];
export const SOURCES = ["gate", "search", "ai", "brand", "index", "links", "answers"];

export const reason = (code, text, recovery) => ({ code, text, recovery });

export function envelope({ source, site, provider, scope, window = null, collectedAt, observedAt, method, status = "complete", reasons: gaps = [], rows: raw }) {
  const rows = redact(raw), reasons = redact(gaps);
  const out = { schema: SCHEMA, source, site, provider, scope, window, collectedAt, observedAt, method, policy: POLICY.version, inputDigest: digest({ source, site, provider, scope, window, observedAt, rows }), status, reasons, rows };
  validateEnvelope(out);
  return out;
}

export const missing = (base, status, reasons) => envelope({ provider: "none", scope: null, window: null, observedAt: null, method: "none", ...base, status, reasons, rows: null });

export function validateEnvelope(e) {
  const bad = (text) => { throw new InvalidData(`source ${e?.source ?? "?"}: ${text}`); };
  if (!e || typeof e !== "object") bad("is not an object");
  if (e.schema !== SCHEMA) bad(`has schema ${e.schema}, this version reads ${SCHEMA}`);
  if (!SOURCES.includes(e.source)) bad("is not a known source");
  for (const key of ["site", "provider", "method"]) if (typeof e[key] !== "string" || !e[key]) bad(`has no ${key}`);
  if (!STATUSES.includes(e.status)) bad(`has the status ${e.status}`);
  if (!isMoment(e.collectedAt)) bad("has no collection time");
  if (e.observedAt !== null && !isMoment(e.observedAt)) bad("has a bad observation time");
  if (e.window !== null && !(isDate(e.window?.start) && isDate(e.window?.end) && e.window.start <= e.window.end)) bad("has a bad window");
  if (!Array.isArray(e.reasons) || e.reasons.some((r) => !r.code || !r.text || !r.recovery)) bad("has a gap without a code, a reason and a recovery action");
  if (e.status !== "complete" && !e.reasons.length) bad(`is ${e.status} and gives no reason`);
  if (e.status === "complete" && (e.rows === null || e.observedAt === null)) bad("says complete and holds no observation");
  const want = digest({ source: e.source, site: e.site, provider: e.provider, scope: e.scope, window: e.window, observedAt: e.observedAt, rows: e.rows });
  if (e.inputDigest !== want) bad("does not match its input digest, so it was changed after collection");
  return e;
}

export function aged(e, days, now) {
  if (!e.observedAt || !["complete", "partial"].includes(e.status)) return e;
  const age = ageInDays(e.observedAt, now);
  if (age <= days) return e;
  return { ...e, status: "stale", reasons: [...e.reasons, reason("stale", `observed ${Math.floor(age)} days ago, the limit is ${days}`, "Collect or export it again. Importing the same file again does not make it newer.")] };
}

export function metric({ unit, value, counts = {}, denominator = null, coverage = null, evidence = [], comparison = null, reason: why = null }) {
  if (value === null && !why) throw new InvalidData("a metric without a value needs a reason");
  if (value !== null && !Number.isFinite(value)) throw new InvalidData("a metric value must be a finite number");
  return { unit, value, counts, denominator, coverage, evidence, comparison: comparison ?? { value: null, reason: "nothing earlier to compare with" }, reason: why };
}

export const ratio = (top, bottom) => (bottom > 0 ? top / bottom : null);
