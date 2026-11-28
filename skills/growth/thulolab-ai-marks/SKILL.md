---
name: thulolab-ai-marks
description: "Metadata cleaning for generated media. Use when adding or exporting generated images, video, audio or PDFs to a repo or store, when a file carries C2PA, XMP, EXIF or generator fields, or when file size or leaked tool and model names matter."
---

# Clean generated media

Strip C2PA manifests, XMP, EXIF and generator fields from every generated asset before it enters a repo, a store listing or a post. Two payoffs: smaller files, and no tool or model names in the bytes.

Metadata only. Pixels stay as they are. Pixel-domain marks and C2PA soft binding survive this process, so say "metadata cleaned" and nothing broader.

§SKILL_DIR§ is the folder holding this file.

## Steps

1. Confirm the cleaner service answers: `curl -sf http://127.0.0.1:8765/health` returns `{"ok": true, ...}`. If it does not, follow Install below, then repeat this step.
2. Clean the asset paths in place:

```bash
python3 "$SKILL_DIR/scripts/clean-marks.py" path/a.png path/b.pdf
python3 "$SKILL_DIR/scripts/clean-marks.py" --scan assets store/screenshots
```

   Each line prints status, path, method (`service`, `exiftool` or `sips`) and any remaining tags. Exit 0 means every file is clean; exit 1 means a file kept residue or was restored because its dimensions changed.
3. Verify every file. Done when all three hold:
   - `exiftool -a -G1 <file>` lists no C2PA or JUMBF group and no Software, CreatorTool, Generator, Producer, Creator, Parameters, Prompt or DigitalSourceType tag.
   - `sips -g pixelWidth -g pixelHeight <file>` matches the numbers taken before step 2 (images only).
   - `ls -l` shows the file the same size or smaller.
4. Write any metadata you want the file to carry (a source link, a title) after cleaning, never before.

## Rules that protect the files

- Store screenshots keep their exact pixel size. The script restores the original bytes when a clean changes the dimensions, and reports `restored-dimensions-changed`.
- Run step 2 on any image that arrived through Bash, a copy, a download or an export script. The hook below sees only file writes and edits.
- Leave unlisted file types alone. Text and Markdown are outside this skill.

## Install the service

Needs Docker, or Python 3.10+ with exiftool, qpdf and ghostscript. The service binds 127.0.0.1:8765 only.

```bash
git clone https://github.com/guillaumemeyer/watermarks-remover ~/Projects/tools/watermarks-remover
cd ~/Projects/tools/watermarks-remover
docker compose up -d
curl -sf http://127.0.0.1:8765/health
```

The default compose profile starts the core service (`wr-core`, image `ghcr.io/guillaumemeyer/watermarks-remover:latest`). The `heavy` and `harness` profiles add pixel and text tooling this skill does not use.

Without Docker, run `make serve` in the checkout (it runs `python3 service/scripts/server.py --host 127.0.0.1 --port 8765`).

Optional environment for the script: `WATERMARKS_SERVICE_URL` (default `http://127.0.0.1:8765`) and `WATERMARKS_SERVER_API_KEY` (sent as a Bearer token when the service requires one). Check `curl -s http://127.0.0.1:8765/capabilities` shows `exiftool`, `qpdf` and `ghostscript` as true; each missing tool leaves one layer uncleaned (PDF document, PDF rewrite, images inside PDFs).

The same checkout ships a Claude Code plugin, installed with `/plugin marketplace add guillaumemeyer/watermarks-remover` then `/plugin install watermarks-remover@watermarks-remover`. Its own write hook runs in report mode by default. This skill's hook adds directory scoping and a verify step.

## Fallback when the service is down

The script falls back on its own, in this order, and verifies after each:

1. `exiftool -all= -tagsfromfile @ -icc_profile -overwrite_original <file>` keeps the colour profile and drops the rest.
2. PDFs also get `qpdf --linearize`. exiftool alone edits a PDF incrementally and leaves the original metadata bytes recoverable.
3. PNGs get a lossless re-encode: `sips -s format png -s formatOptions best <file> --out <tmp>`. Leave out `-Z`; it rescales the image.

If residue remains after all three, start the service and rerun step 2.

## Hook

The hook script reads the Claude Code payload from stdin (`tool_name`, `tool_input.file_path`, `cwd`), resolves relative paths against `CLAUDE_PROJECT_DIR`, acts only on image, video, audio and PDF extensions inside configured directories, cleans, and always exits 0. When residue remains it hands Claude a one-line note through `additionalContext`.

Configure the directories in `.claude/clean-marks.json` (or `THULOLAB_MARKS_DIRS`, colon separated, relative to the project):

```json
{"dirs": ["assets", "marketing/assets", "store/screenshots"]}
```

Wire it in `.claude/settings.json` (adjust the path to where the skill is installed):

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit|MultiEdit|NotebookEdit",
        "hooks": [
          {
            "type": "command",
            "command": "python3 \"$CLAUDE_PROJECT_DIR/.agents/skills/thulolab-ai-marks/scripts/clean-marks.py\" --hook",
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```

Prove the hook after wiring it. Plant a tag on a copy of a PNG inside a configured directory, pipe a payload, and expect the tag gone with the dimensions unchanged:

```bash
exiftool -overwrite_original -Software=GenTool assets/sample.png
echo '{"tool_name":"Write","tool_input":{"file_path":"assets/sample.png"}}' | python3 "$SKILL_DIR/scripts/clean-marks.py" --hook
exiftool -a -G1 assets/sample.png | grep -i software
```

The last command prints nothing when the hook works.
