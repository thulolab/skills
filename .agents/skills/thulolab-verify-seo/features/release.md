# The live host and the index job

## Sub-features

- `verify-live.mjs` checks the changed pages and a sample on the host. `--same` compares a page with its built file, and `--moved` follows each retired address,
- `check-live-indexing.ts` and `seo-crawl.ts` read the sitemap and the links. The first takes every 15th address unless `--every 1` is given,
- `indexnow.ts` sends today's pages once, keeps a refused address and sends it again.

## How to get to it (user POV)

After a deploy follow [LIVE.md](../../../../skills/growth/thulolab-seo/LIVE.md), then [Index submission](../../../../skills/growth/thulolab-seo/PUBLISHING.md#index-submission).

## Driving it with verify.py

Run `verify.py release`. It needs the site packages. `scripts/net-guard.mjs` sends `https://example.test`, its `www` and `http` twins and both IndexNow addresses to one local server. The good paths are a host that serves the build, an open sitemap, a whole crawl and a resent address. The planted faults are the older text, a noindex header, an invented path that answers 200, missing security headers, an old address that leads nowhere, another build than ours, a dead link and an index that answers 429.

## Gotchas

The local server plays the host. A pass says nothing about Cloudflare, DNS, certificates or what an edge does to a crawler. Real IndexNow and a real deploy need the owner's yes, and no journey sends anything there.
