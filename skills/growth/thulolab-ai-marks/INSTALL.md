# Install the cleaner service

Needs Docker, or Python 3.10+ with exiftool, qpdf and ghostscript. The service binds 127.0.0.1:8765 only. Step 1 of [SKILL.md](SKILL.md).

## Pinned install

The cleaner rewrites every generated file, so run a pinned release: tag `v0.7.0`, commit `321d93d2efd6a8b26915c5eb5193d9d1701e2c4b` (the tag matches the 0.7.0 plugin cache; both checked on 2026-11-28 with `gh api repos/guillaumemeyer/watermarks-remover/commits/v0.7.0`). The image tag `ghcr.io/guillaumemeyer/watermarks-remover:v0.7.0` exists in the registry. To move to a newer release, test it on one asset, then replace the tag and commit here.

```bash
WR_HOME="${WR_HOME:-$HOME/.local/share/watermarks-remover}"
git clone https://github.com/guillaumemeyer/watermarks-remover "$WR_HOME"
git -C "$WR_HOME" checkout 321d93d2efd6a8b26915c5eb5193d9d1701e2c4b
git -C "$WR_HOME" rev-parse HEAD
```

Done when `rev-parse` prints the commit above.

Run the pinned image rather than the compose file, which names the `latest` image:

```bash
docker run -d --name wr-core -p 127.0.0.1:8765:8765 --read-only --tmpfs /tmp ghcr.io/guillaumemeyer/watermarks-remover:v0.7.0
curl -sf http://127.0.0.1:8765/health
```

Without Docker, run `make serve` in `$WR_HOME` (it runs `python3 service/scripts/server.py --host 127.0.0.1 --port 8765`).

Done when the health call prints `ok` true and `curl -s http://127.0.0.1:8765/capabilities` shows `exiftool`, `qpdf` and `ghostscript` as true. Each missing tool leaves one layer uncleaned (PDF document, PDF rewrite, images inside PDFs).

## Environment for the script

- `WATERMARKS_SERVICE_URL`, default `http://127.0.0.1:8765`.
- `WATERMARKS_SERVER_API_KEY`, sent as a Bearer token when the service requires one.

## Plugin

The same repo ships a Claude Code plugin, installed with `/plugin marketplace add guillaumemeyer/watermarks-remover` then `/plugin install watermarks-remover@watermarks-remover`. Its own write hook runs in report mode by default. The hook in [HOOK.md](HOOK.md) adds directory scoping and a verify step.

## Fallback when the service is down

The script falls back on its own, in this order, and verifies after each:

1. `exiftool -all= -tagsfromfile @ -icc_profile -overwrite_original <file>` keeps the colour profile and drops the rest.
2. PDFs also get `qpdf --linearize`. exiftool alone edits a PDF incrementally and leaves the original metadata bytes recoverable.
3. PNGs get a lossless re-encode: `sips -s format png -s formatOptions best <file> --out <tmp>`. Leave out `-Z`; it rescales the image.

When residue remains after all three, start the service and rerun step 2 of [SKILL.md](SKILL.md).
