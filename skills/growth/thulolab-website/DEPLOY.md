# Deploys

Proving a production build for a commit is rung 4 of the verification ladder in `thulolab-seo`. This page owns how builds start.

## Workers Builds

Identify the production branch and any page holds from this site's release instructions and build settings. In the studio setup, Workers Builds deploys the production branch and runs `wrangler preview` for preview branches. A site can reserve a separate branch for manual releases. Check the page’s release status separately before claiming it went live.

- `wrangler preview` refuses a config whose bindings have no preview value. Give each KV binding its own namespace under `previews.kv_namespaces`, so a preview touches only preview data. The kit test `wrangler-previews.test.mjs` fails until each binding has one.
- **A fast-forward merge to a commit that already had a branch preview gets no production build**, and the studio merges by fast-forward. Prove a deploy from the commit's check runs: only one whose `details_url` lacks `/previews/` is a production build.
- Wait for a deploy by reading those check runs. A GitHub Actions runner that sleeps until a deploy finishes bills every minute.

- Before a deploy by hand, run `node scripts/public-pages.ts --check` in the site. It refuses a build that changed after `bun run verify` certified it. Workers Builds makes its own build, and `bun run build` ends with the same rules there, without a certificate.

Done when `wrangler-previews.test.mjs` passes and the released commit has a check run whose `details_url` lacks `/previews/`.

## The shared cron

One Worker, `thulolab-cron` in the thulolab-website repo, starts builds for every site. The free plan allows 5 cron triggers per account, so sites share it.

- At 08:00 UTC it calls each site's deploy hook, so pages held for a date go live on it.
- Every 20 minutes it builds a site whose newest commit got no production build (rules in `workers/thulolab-cron/src`).
- Its `GITHUB_TOKEN` secret must read every repo in `sites.js`. Without it only the daily build runs.

To add a site:

1. In the site Worker's Workers Builds settings, set the production branch and create a deploy hook.
2. Copy an existing entry in `workers/thulolab-cron/src/sites.js` and change its fields for the site.
3. The owner sets the hook secret with `bunx wrangler secret put <NAME>_DEPLOY_HOOK_URL -c workers/thulolab-cron/wrangler.jsonc`.

Done when the cron's next run logs the site with outcome ok.
