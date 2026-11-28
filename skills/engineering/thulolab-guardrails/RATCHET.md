# Config and ratchet

Read by [SKILL.md](SKILL.md).

## Config: .thulolab/config.json

```json
{
  "iosFloor": "27.0",
  "languages": ["swift", "ts", "python", "shell"],
  "exempt": ["Generated/**", "Vendor/**"],
  "ratchet": ".thulolab/baseline.json"
}
```

- `iosFloor`: the deployment floor. `#available` and `@available` for an iOS version strictly below it fail.
- `languages`: which of `swift`, `ts`, `python` and `shell` to check. The default is all four. `python` covers `*.py` and extensionless files with a python shebang; `shell` covers `*.sh`, `*.bash` and extensionless files with an `sh` or `bash` shebang.
- `exempt`: extra globs for files no agent authors (generated code, lockfiles, assets), added to the built-in list in [FILE-BUDGET.md](FILE-BUDGET.md#file-budget). It is not a way to skip a rule. The route for old code is the ratchet below.
- `ratchet`: path to the baseline, or `null` for strict.

## Ratchet for old repos

New repos run strict (`"ratchet": null`). An old repo adopts the checks in two steps: freeze, then sweep.

1. `scripts/thulolab-ratchet --init` writes `.thulolab/baseline.json`, a map of file to `{rule: count}`. For `file-budget` the count is the file's byte size.
2. The check then fails a file whose count rises above its baseline, and fails any file not in the baseline that has a finding. Counts below baseline pass with a `ratchet-loose` warning.
3. `scripts/thulolab-ratchet` rewrites the baseline downward only. It exits 1 and writes nothing when any count is above its baseline; `--init` refuses when a baseline exists. Commit the tightened file after each sweep PR.
4. Sweep by area in stacked PRs until the baseline is {}, then set `ratchet` to `null`.
