# Storage

Agent work fills a disk in a few places, and most of them sit outside the repo where nobody looks. Observed in December 2026 on one machine: 419 GB under the system temp folder by `du`, of which about 100 GB was real.

## Record a trace

Record through the wrapper, with the arguments `xctrace record` takes:

```sh
.agents/skills/thulolab-verify/scripts/record-trace.sh --template 'Time Profiler' --device '<device name>' --attach '<app name>' --time-limit 20s --output .logs/<slug>.trace
```

`xctrace record` leaves its raw `instruments*.ktrace` in the system temp folder after a clean finish, and it ignores `TMPDIR` (observed, Xcode 27.2). One raw file ran from 30 MB to 7 GB; one profiling session left 118 of them, 68 GB in two days. The wrapper deletes the raw file it caused, keeps your `.trace`, and refuses to start below 15 GB free. The space comes back a few minutes later, when Apple's `DTServiceHub` closes the file. The plugin blocks a bare `xctrace record`, also inside a script written through a heredoc.

- Keep recordings to 20 seconds unless the fault needs longer.
- Write down the numbers, then delete the `.trace`. Keep one before and one after.
- A recording that was killed, or one made by `argent-profiler` or the Instruments app, still leaves its raw file. Run `storage-report.sh --clean-traces` afterwards: it deletes raw files that are an hour old and that no process has open.

## Report

```sh
.agents/skills/thulolab-verify/scripts/storage-report.sh
```

It takes a few minutes, deletes nothing and leaves the main checkout itself out. Each row is a size, a kind, the last change, a path and, for a worktree, what would be lost. Run it from the repo whose worktrees you want listed: when free space is under 30 GB, and at the end of a session that built, profiled or added a worktree.

| Kind | Made by | Reclaim |
|---|---|---|
| `raw-trace` (one row for all) | every `xctrace` recording | `storage-report.sh --clean-traces` |
| `scratch` | a session's scratchpad: traces, probes, test builds | delete your own when the task ends; another session's needs the owner |
| `build` | `-derivedDataPath` in a worktree | delete your own once the PR is up; it rebuilds |
| `worktree` | one per task, each with its own packages and build | `gwrm <branch>` after the merge, by the owner ([HANDBACK.md](HANDBACK.md)) |
| `job` | a background session's comparison checkout | delete your own when the comparison is read |
| `site-cache` | one built site per input change | the kit keeps the newest 10; an older copy of the kit keeps them all |
| `pods` | a copy per version of each pod | `pod cache clean --all`, owner |
| `bun` | a copy per version of each package | `bun pm cache rm`, owner |
| `xcode` | builds from Xcode's own window | the owner, with Xcode closed |
| `watchman-log` | a log that never rotates | the owner: `watchman shutdown-server`, then delete the log |

Before deleting anything beyond your own files, list the exact paths with their sizes and wait for a yes. A worktree with uncommitted or unpushed work stays.

## Read `du` with care

Chrome, Brave and Helium keep `*.code_sign_clone` folders in the system temp folder. They are APFS clones: `du` counted 311 GB for Chrome where deleting them would free 0.1 GB. Leave them out of any total. Compare `df` before and after a cleanup to learn what it really freed.

## While you work

- One build folder per worktree, reused by every build in it. A new `-derivedDataPath` name is a new copy of several gigabytes.
- To compare with the base branch, check out only the folders you need, and delete the checkout when you have the answer.
- Keep one copy of large generated sets (store screenshots, release packages, video exports). A worktree does not need its own.

Done when `storage-report.sh` shows no row you created except the ones named in your report.
