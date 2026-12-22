# site.config.json

One file per site, read by `site/lib/site-config.ts` and every kit script. `install.mjs` refuses a config missing any key of `assets/site.config.example.json`, nested ones included; `languages` and `homeTypes` are maps the site fills freely. Examples are one site's values.

## Identity

| Key | Holds | Example |
|---|---|---|
| `name` | short id: cache folder, sitemap integration, temp folders | `"waitupon"` |
| `worker` | the Cloudflare Worker that serves the site | `"waitupon-web"` |
| `origin` | the canonical origin, https, no trailing slash | `"https://waitupon.com"` |
| `envPrefix` | prefix of every environment variable the kit reads | `"WAITUPON"` gives `WAITUPON_TODAY` |
| `languages` | URL language to `lang` value; `en` is the root, others live under `/<key>/` | `{"en":"en","es":"es-419"}` |

Environment variables, each `<envPrefix>_<NAME>`: `TODAY` (pin the release clock), `BUILT` (check another dist), `CACHE` (cache folder), `BUILD_NO_CACHE`, `BUILD_NO_SAVE`, `STATE_FILE`, `STATE_READONLY`, `DRAFTS`.

## Pages and links

| Key | Holds |
|---|---|
| `allowedHosts` | the only outside hosts an article may link to |
| `workerPaths` | paths the Worker answers itself, so the crawl and link checks skip them |
| `knownRoutes` | pages and feeds that exist without a markdown source |
| `brandWords` | words left out of keyword stuffing counts |
| `homeTypes` | JSON-LD types each home page must carry, by path |
| `share.og` | share image size, `[1200, 630]` |
| `editorial` | `guideWords` and `referenceWords` floors, `referenceSections` (sections held to the reference floor), `referenceName` (how messages name such a page), `quoteShortcode` (the shortcode whose references the overlap rule compares) |
| `messages` | `linkAdvice` closes the too-few-links message; `outsideLinks` names the allowed hosts in words |

## Build and tests

| Key | Holds |
|---|---|
| `build.inputDirs` | more site folders whose change invalidates the build cache |
| `build.repoFiles` | files outside `website/` the build reads, relative to the repo root |
| `build.envInputs` | more environment variables that change the output |
| `tests.dirs`, `tests.repoDirs` | folders hashed into the test cache, inside the site and from the repo root |
| `staged.repoPaths` | paths outside `website/` whose staged change runs the site checks |

## Plug-ins

| Key | Shape |
|---|---|
| `pageChecks` | paths of modules whose default export is `(doc, raw) => string[]`, one message per fault. `scripts/lib/site-copy.ts` exports `patternErrors`, `decodeEntities` and `TAG` for word lists |
| `gate.external` | `[name, script, args]`: the gate runs `scripts/<script>` and reports it as `ext:<name>` |
| `staged.checks` | `[script, args]`, run by the pre-commit hook after the kit's own |

`seo/coverage-overrides.json` is a list of `[from, to, refs]`: every checklist id from `from` to `to` in one section is held by `refs` instead of the kit's mapping, for example `["11.16", "11.17", ["ext:verify-scripture"]]`. A ref is `rule:<id>`, `content:<id>`, `ext:<name>`, `manual:<group>` or `na:<reason>`.
