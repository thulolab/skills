export function split(url: string): [string, string, string, string] {
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):(?:\/\/([^/?#]*))?([^?#]*)(?:\?([^#]*))?(?:#.*)?$/.exec(url);
  return m ? [m[1], m[2] ?? "", m[3], m[4] ?? ""] : ["", "", url, ""];
}

export function urljoin(base: string, ref: string | null | undefined): string {
  if (!ref) return base;
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(ref)) return ref;
  try { return new URL(ref, base).href; } catch { return ref; }
}

export function norm(url: string): string {
  const [scheme, netloc, path, query] = split(url);
  return scheme + "://" + netloc + (path || "/") + (query ? "?" + query : "");
}
