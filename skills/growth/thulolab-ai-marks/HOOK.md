# Hook for file writes

Optional fast feedback for [SKILL.md](SKILL.md). A repo that has the thulolab plugin wires nothing: the plugin already runs the cleaner on every Write and Edit. Wire the hook by hand only in a repo without the plugin; wiring both makes the cleaner run twice.

The hook script reads the Claude Code payload from stdin (`tool_name`, `tool_input.file_path`, `cwd`), resolves relative paths against `CLAUDE_PROJECT_DIR`, acts only on image, video, audio and PDF extensions inside configured directories, cleans, and always exits 0. When residue remains it hands Claude a one-line note through `additionalContext`.

Configure the directories in `.claude/clean-marks.json` (or `THULOLAB_MARKS_DIRS`, colon separated, relative to the project):

```json
{"dirs": ["assets", "marketing/assets", "store/screenshots"]}
```

Wire it in `.claude/settings.json`, adjusting the path to where the skill is installed:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit|MultiEdit|NotebookEdit",
        "hooks": [
          {
            "type": "command",
            "command": "python3 -I \"$CLAUDE_PROJECT_DIR/.agents/skills/thulolab-ai-marks/scripts/clean-marks.py\" --hook",
            "timeout": 60
          }
        ]
      }
    ]
  }
}
```

## Prove the hook

Plant a tag on a copy of a PNG inside a configured directory, pipe a payload, and expect the tag gone with the dimensions unchanged:

```bash
exiftool -overwrite_original -Software=GenTool assets/sample.png
echo '{"tool_name":"Write","tool_input":{"file_path":"assets/sample.png"}}' | python3 -I "$SKILL_DIR/scripts/clean-marks.py" --hook
exiftool -a -G1 assets/sample.png | grep -i software
```

Done when the last command prints nothing.
