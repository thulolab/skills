export const profilePins = () => {
  const rows = {};
  for (const tile of document.querySelectorAll('[data-test-id="pin"],[data-grid-item]')) {
    const link = tile.querySelector('a[href*="/pin/"]');
    const id = link?.getAttribute("href").match(/pin\/([^/]+)/)?.[1];
    const image = tile.querySelector("img");
    if (id) rows[id] = { id, image: image?.src, alt: image?.alt ?? "", text: tile.innerText.replace(/\s+/g, " ") };
  }
  window.scrollBy(0, 1200);
  return Object.values(rows);
};

export const searchPins = () => {
  const store = document.getElementById("__PWS_INITIAL_PROPS__");
  if (!store) return { error: document.title, pins: [] };
  const pins = Object.values(JSON.parse(store.textContent).initialReduxState.pins ?? {});
  return {
    pins: pins.map((pin) => ({
      id: pin.id,
      title: pin.grid_title || pin.title || "",
      alt: (pin.auto_alt_text ?? "").slice(0, 100),
      link: pin.link,
      domain: pin.domain,
      saves: pin.aggregated_pin_data?.aggregated_stats?.saves ?? 0,
      created: pin.created_at,
      image: (pin.images?.["474x"] ?? pin.images?.["736x"] ?? pin.images?.orig)?.url,
    })),
  };
};

export const risingTerms = async (calls) => {
  const found = {};
  for (const [keyword, endDate, preset, country] of calls) {
    const query = new URLSearchParams({ lookbackWindow: "3", country, trendsPreset: String(preset), endDate, keywordsToInclude: keyword });
    const response = await fetch("/top_trends_filtered/?" + query, { headers: { "X-Requested-With": "XMLHttpRequest" } });
    const values = response.status === 200 ? (await response.json()).values : [];
    found[[keyword, endDate, preset, country].join("|")] = {
      status: response.status,
      values: values.map((row) => [row.term, row.normalizedCount, row.wow_change?.value, row.mom_change?.value, row.yoy_change?.value, row.seasonality_score]),
    };
    if (response.status === 429) break;
    await new Promise((resolve) => setTimeout(resolve, 2200));
  }
  return found;
};

export const pinterestCurves = async ({ terms, country, endDate }) => {
  const list = terms.map((term) => encodeURIComponent(term).replaceAll("%20", "+")).join("%2C");
  const rest = "&country=" + country + "&end_date=" + endDate + "&days=365&aggregation=2&shouldMock=false&normalize_against_group=false&predicted_days=0";
  const response = await fetch("/metrics/?terms=" + list + rest, { headers: { "X-Requested-With": "XMLHttpRequest" } });
  if (response.status !== 200) return { error: response.status };
  return Object.fromEntries((await response.json()).map((row) => [row.term, row.counts.map((week) => [week.date.slice(0, 10), week.normalizedCount ?? 0])]));
};

export const googleTrends = async ({ terms, country, time }) => {
  const read = async (path, request, token) => {
    const query = new URLSearchParams({ hl: "en-US", tz: "0", req: JSON.stringify(request), ...(token ? { token } : {}) });
    const response = await fetch("/trends/api/" + path + "?" + query);
    if (response.status !== 200) throw new Error(path + " " + response.status);
    const text = await response.text();
    return JSON.parse(text.slice(text.indexOf("{")));
  };
  const wait = () => new Promise((resolve) => setTimeout(resolve, 1200));
  try {
    const items = terms.map((keyword) => ({ keyword, geo: country, time }));
    const { widgets } = await read("explore", { comparisonItem: items, category: 0, property: "" });
    const series = widgets.find((widget) => widget.id === "TIMESERIES");
    await wait();
    const curve = await read("widgetdata/multiline", series.request, series.token);
    const weeks = curve.default.timelineData.map((row) => [new Date(row.time * 1000).toISOString().slice(0, 10), ...row.value]);
    if (terms.length > 1) return { terms, weeks };
    const related = widgets.find((widget) => widget.id === "RELATED_QUERIES");
    if (!related) return { terms, weeks, rising: [] };
    await wait();
    const lists = await read("widgetdata/relatedsearches", related.request, related.token);
    return { terms, weeks, rising: (lists.default.rankedList[1]?.rankedKeyword ?? []).map((row) => [row.query, row.formattedValue]) };
  } catch (error) {
    return { error: error.message };
  }
};
