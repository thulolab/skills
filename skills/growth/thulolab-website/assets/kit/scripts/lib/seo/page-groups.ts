export function largeNewGroups(urls: Iterable<string>, known: Iterable<string>, articles: Iterable<string>, approved: Record<string, string>, limit: number): [folder: string, pages: number][] {
  const before = new Set(known), written = new Set(articles);
  if (!before.size) return [];
  const folders = new Map<string, number>();
  for (const url of urls) {
    if (before.has(url) || written.has(url)) continue;
    const folder = url.replace(/[^/]+\/?$/, "");
    folders.set(folder, (folders.get(folder) ?? 0) + 1);
  }
  return [...folders].filter(([folder, n]) => n > limit && !approved[folder]?.trim()).sort(([a], [b]) => (a < b ? -1 : 1));
}
