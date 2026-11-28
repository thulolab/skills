import { readFileSync } from "node:fs";

const configPath = process.argv[2];
if (!configPath) {
  console.error("Usage: node astro-localizations.mjs <config.json> > snapshot.json");
  process.exit(1);
}

const { shipped, priority = [] } = JSON.parse(readFileSync(configPath, "utf8"));

const localeCodes = {
  "Arabic": "ar-SA", "Catalan": "ca", "Chinese (Simplified)": "zh-Hans", "Simplified Chinese": "zh-Hans",
  "Chinese (Traditional)": "zh-Hant", "Croatian": "hr", "Czech": "cs", "Danish": "da", "Dutch": "nl-NL",
  "English (Australia)": "en-AU", "English (Canada)": "en-CA", "English (U.K.)": "en-GB",
  "English (U.S.)": "en-US", "Finnish": "fi", "French": "fr-FR", "French (Canada)": "fr-CA", "German": "de-DE",
  "Greek": "el", "Hebrew": "he", "Hindi": "hi", "Hungarian": "hu", "Indonesian": "id", "Italian": "it",
  "Japanese": "ja", "Korean": "ko", "Malay": "ms", "Norwegian": "no", "Polish": "pl",
  "Portuguese (Brazil)": "pt-BR", "Portuguese (Portugal)": "pt-PT", "Romanian": "ro", "Russian": "ru",
  "Slovak": "sk", "Spanish (Mexico)": "es-MX", "Spanish (Spain)": "es-ES", "Swedish": "sv", "Thai": "th",
  "Turkish": "tr", "Ukrainian": "uk", "Vietnamese": "vi",
};

const html = await (await fetch("https://tryastro.app/tools/localizations")).text();
const found = html.match(/const countries = (\[.*?\]);/s);
if (!found) {
  console.error("countries array not found: the page layout changed");
  process.exit(1);
}
const countries = JSON.parse(found[1]);

const have = new Set(shipped);
const unmapped = new Set();
const toCode = (name) => localeCodes[name] ?? (unmapped.add(name), name);

const storefronts = countries.map((country) => {
  const primary = toCode(country.defaultLanugage ?? country.defaultLanguage);
  const secondary = country.secondaryLanguages.map(toCode);
  const indexed = [primary, ...secondary];
  const covered = indexed.filter((locale) => have.has(locale));
  return {
    storefront: country.domain,
    country: country.country,
    primary,
    secondary,
    indexed_and_shipped: covered,
    indexed_and_missing: indexed.filter((locale) => !have.has(locale)),
    keyword_fields: covered.length,
    shows_native_primary: have.has(primary),
    priority: priority.includes(country.domain),
  };
});

const gaps = {};
for (const storefront of storefronts) {
  for (const locale of storefront.indexed_and_missing) {
    gaps[locale] ??= { locale, storefronts: [], as_primary: [], priority_storefronts: [] };
    gaps[locale].storefronts.push(storefront.storefront);
    if (locale === storefront.primary) gaps[locale].as_primary.push(storefront.storefront);
    if (storefront.priority) gaps[locale].priority_storefronts.push(storefront.storefront);
  }
}
const missingLocales = Object.values(gaps)
  .map((gap) => ({ ...gap, count: gap.storefronts.length }))
  .sort((a, b) => b.priority_storefronts.length - a.priority_storefronts.length || b.count - a.count);

const shippedLocales = shipped.map((locale) => {
  const where = storefronts.filter((s) => s.primary === locale || s.secondary.includes(locale));
  return {
    locale,
    indexed_in: where.map((s) => s.storefront),
    primary_in: where.filter((s) => s.primary === locale).map((s) => s.storefront),
    count: where.length,
  };
});

const output = {
  source: "tryastro.app/tools/localizations (Apple: App Store localizations reference)",
  pulled_at: new Date().toISOString(),
  shipped,
  unmapped_language_names: [...unmapped],
  summary: {
    storefronts: storefronts.length,
    native_primary: storefronts.filter((s) => s.shows_native_primary).length,
    fallback_only: storefronts.filter((s) => !s.shows_native_primary).map((s) => s.storefront),
    multi_field_storefronts: storefronts
      .filter((s) => s.keyword_fields > 1)
      .map((s) => ({ storefront: s.storefront, fields: s.keyword_fields, locales: s.indexed_and_shipped })),
  },
  shipped_locales: shippedLocales,
  missing_locales: missingLocales,
  storefronts: storefronts.sort(
    (a, b) => Number(b.priority) - Number(a.priority) || b.keyword_fields - a.keyword_fields || a.storefront.localeCompare(b.storefront),
  ),
};
process.stdout.write(JSON.stringify(output, null, 2) + "\n");
