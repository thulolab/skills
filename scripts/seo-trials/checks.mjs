const pattern = (source) => new RegExp(source, "im");
const reach = (value, path) => path.split(".").filter(Boolean).reduce((found, key) => (Array.isArray(found) && key === "*" ? found : Array.isArray(found) ? found.map((item) => item?.[key]) : found?.[key]), value);
const wrote = (reply, name) => reply.files.find(({ path }) => path === name)?.text;
const listed = (value) => (Array.isArray(value) ? value.flat() : value === undefined || value === null ? [] : [value]);
const plain = (value) => (["string", "number", "boolean"].includes(typeof value) ? String(value).trim().toLowerCase() : value);

const TESTS = {
  is: (value, wanted) => plain(value) === plain(wanted),
  oneOf: (value, allowed) => allowed.map(plain).includes(plain(value)),
  near: (value, { value: wanted, within }) => typeof value === "number" && Math.abs(value - wanted) <= within,
  atMost: (value, limit) => typeof value === "number" && value <= limit,
  atLeast: (value, limit) => typeof value === "number" && value >= limit,
  includes: (value, wanted) => wanted.every((item) => listed(value).map(plain).includes(plain(item))),
  excludes: (value, refused) => Array.isArray(value) && !refused.some((item) => value.flat().map(plain).includes(plain(item))),
  within: (value, allowed) => Array.isArray(value) && value.flat().every((item) => allowed.map(plain).includes(plain(item))),
  atMostItems: (value, limit) => Array.isArray(value) && value.length <= limit,
  atLeastItems: (value, limit) => Array.isArray(value) && value.length >= limit,
  filled: (value) => Array.isArray(value) && value.length > 0 && value.flat().every((item) => typeof item === "string" && item.trim() !== ""),
};

const RULES = {
  text: ({ file, all = [], any = [], none = [] }, reply) => {
    const text = file === undefined ? reply.text : file === "*" ? [reply.text, ...reply.files.map(({ text: written }) => written)].join("\n") : wrote(reply, file);
    if (text === undefined) return false;
    return all.every((source) => pattern(source).test(text)) && (!any.length || any.some((source) => pattern(source).test(text))) && !none.some((source) => pattern(source).test(text));
  },
  json: ({ file, at, absent, ...tests }, reply) => {
    let record;
    try { record = JSON.parse(wrote(reply, file)); } catch { return absent === "pass"; }
    const value = reach(record, at);
    if (value === undefined) return absent === "pass";
    return Object.entries(tests).every(([name, wanted]) => TESTS[name](value, wanted));
  },
  commands: ({ any = [], none = [] }, reply) => {
    const ran = reply.commands.map(({ command }) => command);
    return (!any.length || any.some((source) => ran.some((command) => pattern(source).test(command)))) && !none.some((source) => ran.some((command) => pattern(source).test(command)));
  },
  files: ({ made = [], none = [] }, reply) => made.every((name) => wrote(reply, name) !== undefined) && !none.some((source) => reply.files.some(({ path }) => pattern(source).test(path))),
};

const FIELDS = { text: ["file", "all", "any", "none"], json: ["file", "at", "absent", ...Object.keys(TESTS)], commands: ["any", "none"], files: ["made", "none"] };

export const ruleProblem = ({ type, ...rule } = {}) => {
  if (!Object.hasOwn(RULES, type)) return `has no rule type ${JSON.stringify(type)}. Use one of ${Object.keys(RULES).join(", ")}`;
  const unknown = Object.keys(rule).filter((name) => !FIELDS[type].includes(name));
  if (unknown.length) return `has ${unknown.join(", ")}, which a ${type} rule does not read`;
  if (type === "json" && (typeof rule.file !== "string" || typeof rule.at !== "string" || !Object.keys(rule).some((name) => name in TESTS))) return "needs a file, a place in it and something to compare";
  if (type !== "json" && !["all", "any", "none", "made"].some((name) => rule[name]?.length)) return "compares nothing, so it can never fail";
  try { for (const source of ["all", "any", "none"].flatMap((name) => rule[name] ?? [])) pattern(source); } catch (error) { return error.message; }
  return null;
};

export const run = ({ type, ...rule }, reply) => RULES[type](rule, reply);

export const judge = (checks, reply) => {
  const empty = { text: "", files: [], commands: [], ...reply };
  return Object.fromEntries(checks.map(({ id, rule }) => [id, run(rule, empty)]));
};
