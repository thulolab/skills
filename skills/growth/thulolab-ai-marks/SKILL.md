---
name: thulolab-ai-marks
description: "Metadata cleaning for generated media. Use when adding or exporting generated images, video, audio or PDFs to a repo or store, when a file carries C2PA, XMP, EXIF or generator fields, or when file size or leaked tool and model names matter."
---

# Clean generated media

Strip C2PA manifests, XMP, EXIF and generator fields from every generated asset before it enters a repo, a store listing or a post. Two payoffs: smaller files, and no tool or model names in the bytes.

Metadata only. Pixels stay as they are. Pixel-domain marks and C2PA soft binding survive this process, so say "metadata cleaned" and nothing broader.

`SKILL_DIR` is the folder holding this file.

## Steps

1. Confirm the cleaner service answers: `curl -sf http://127.0.0.1:8765/health` returns `{"ok": true, ...}`. When it does not, follow [INSTALL.md](INSTALL.md), then repeat this step. Done when the health call prints `ok` true.
2. Clean the asset paths in place. Note each image's size first with `sips -g pixelWidth -g pixelHeight <file>`.

```bash
python3 -I "$SKILL_DIR/scripts/clean-marks.py" path/a.png path/b.pdf
python3 -I "$SKILL_DIR/scripts/clean-marks.py" --scan assets store/screenshots
```

   Each line prints status, path, method (`service`, `exiftool` or `sips`) and any remaining tags. Exit 0 means every file is clean; exit 1 means a file kept residue or was restored because its dimensions changed. When the service is down the script falls back on its own, as [INSTALL.md](INSTALL.md#fallback-when-the-service-is-down) describes.
3. Verify every file. Done when all three hold:
   - `exiftool -a -G1 <file>` lists no C2PA or JUMBF group and no Software, CreatorTool, Generator, Producer, Creator, Parameters, Prompt or DigitalSourceType tag.
   - `sips -g pixelWidth -g pixelHeight <file>` matches the numbers taken before step 2 (images only).
   - `ls -l` shows the file the same size or smaller.
4. Write any metadata you want the file to carry (a source link, a title) after cleaning. Done when `exiftool -a -G1 <file>` shows the added tag and none of the tags from step 3.

## Rules that protect the files

- Store screenshots keep their exact pixel size. The script restores the original bytes when a clean changes the dimensions, and reports `restored-dimensions-changed`.
- Run step 2 on any image that arrived through Bash, a copy, a download or an export script. The hook in [HOOK.md](HOOK.md) sees only file writes and edits.
- Clean image, video, audio and PDF files only. Text and Markdown are outside this skill.
