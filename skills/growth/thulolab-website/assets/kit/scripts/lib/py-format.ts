export function pyStr(value: unknown): string {
  if (value === null || value === undefined) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  return String(value);
}

export function pyRepr(value: unknown): string {
  if (value === null || value === undefined) return "None";
  if (typeof value !== "string") return pyStr(value);
  const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
  const escaped = value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t");
  return quote + (quote === "'" ? escaped.replace(/'/g, "\\'") : escaped) + quote;
}

export function pyList(values: unknown[]): string {
  return "[" + values.map(pyRepr).join(", ") + "]";
}

export function pyCounts(counts: Map<string, number>): string {
  return "{" + [...counts].map(([k, v]) => pyRepr(k) + ": " + v).join(", ") + "}";
}

const BACKSLASH = String.fromCharCode(92);

export function pyJson(value: unknown): string {
  return JSON.stringify(value, null, 1).replace(/[^\x00-\x7f]/g, (c) => BACKSLASH + "u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
}
