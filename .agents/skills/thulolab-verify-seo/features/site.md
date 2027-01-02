# The kit, the build and every list of pages

## Sub-features

- `install.mjs` copies the kit, and `--check` names a file that changed in the site,
- a build leaves out a page whose day has not come,
- `public-pages.ts` compares redirects, canonicals, languages, noindex, the sitemap, feeds, robots and `llms.txt`,
- `--certify` binds that to the built files and `--check` refuses a build that changed.

## How to get to it (user POV)

Run `install.mjs`, `bun run build` and `bun run certify:pages` in a site, as [Certify a build](../../../../skills/growth/thulolab-seo/PUBLISHING.md#certify-a-build) says.

## Driving it with verify.py

Run `verify.py site`. It needs the site packages. The site in `assets/site` is installed and built with Astro. Ten faults are planted in the kit, the built files and the redirects, one for each list, and each refusal names the file or the page.

## Gotchas

The layout of the played site is plain, so this says nothing about a real theme. The Cloudflare worker in `src/index.js` is never run. Redirects of the live host are covered by [release](release.md). Faults in structured data and pages that nothing links to are planted in `seo-public-artifacts.test.mjs`. `--check` also refuses after a new commit or a new day, and that is intended.
