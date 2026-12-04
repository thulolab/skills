# Simulators

Rules for choosing, creating, sharing and cleaning simulators. As of 2026-11-28, Xcode 27.2 (27B52), argent 0.35.0. Several agents and the owner share one machine and one argent tool-server, so a wrong pick breaks someone else's run.

## One named simulator per worktree

- Name: `<app>-<slug>`, where slug is the worktree slug (slug `ipad-pass` gives `<app>-ipad-pass`).
- Own it: create it yourself, record the UDID in `.logs/sim.udid` (git-ignored), and put the UDID in every subagent brief.
- Pass the UDID explicitly on every argent call, every `argent e2e run --device`, and every xcodebuild `-destination id=<udid>`. Auto-detect picks the wrong device when several are booted, and a name picks the wrong one when two share it.
- Resolve by name through the CLI call `argent run list-devices` (the MCP tool of the same name does the same) at the start of each session. Simulators get deleted and recreated between sessions, so a UDID written in a shared doc goes stale.
- Use only simulators you created or were assigned, so the owner's daily simulators and any simulator booted by another session are never touched. Argent's own "prefer a running device" default does not apply here. Ask before using a device you did not create.
- A physical iPhone is used only when the owner names it. On it, test a first-run flow (onboarding, consent, permission primers) from a clean install every time: `xcrun devicectl device uninstall app --device <udid> <bundle id>`, then `xcrun devicectl device install app --device <udid> <path to .app>`, then `xcrun devicectl device process launch --device <udid> --terminate-existing <bundle id>`. An install over the old build keeps the finished-onboarding state, so the owner cannot see the flow.

## Create, slim, boot

```
xcrun simctl list devicetypes
xcrun simctl list runtimes
UDID=$(xcrun simctl create "<app>-<slug>" "<devicetype-id>" "<runtime-id>")
mkdir -p .logs
echo "$UDID" > .logs/sim.udid
simslim on "$UDID" --profile "$HOME/.config/simslim/agents.json"
argent run boot-device --udid "$UDID" --headless
```

- `--headless` keeps Simulator.app and Device Hub closed. Check at use that `argent e2e run` works against a headless boot: the research never ran it.
- `simslim` is part of the owner's machine setup, not installed by `thulolab-setup`: skip its line in the block above when `command -v simslim` prints nothing. It cuts a simulator from about 4 GB to about 1 GB on the owner's 16 GB machine. Check at use: `simslim --help` for the profile flag, and that the profile keeps the StoreKit services when the app has purchases.
- Done when `argent run list-devices` shows the UDID booted.

## Cap of 2 booted

- At most 2 simulators booted machine-wide, set for a 16 GB machine as of 2026-11-28. Raise it only when the owner says so.
- Before booting, run `xcrun simctl list devices booted` and `ps aux | grep xcodebuild`. At 2 booted, wait, or shut down your own idle one. Shut down only simulators you created.
- Run xcodebuild tests and argent e2e on one simulator one after the other.
- One agent holds one simulator, plus the Duo when the change is a layout change. Run `-only-testing` lists one after the other.

## Duo lock

Fold state belongs to the device, so one agent drives the Duo at a time.

- Create your own foldable simulator named `<app>-<slug>-duo`. Find the device type with `xcrun simctl list devicetypes | grep -i duo`. Studio logs show `com.apple.CoreSimulator.SimDeviceType.iPhone-Duo` in Xcode 27.x, and the argent research could not confirm it: check at use.
- Take the lock with `mkdir /tmp/thulolab-duo.lock`. A failing mkdir means someone holds it: wait. Write your slug to `/tmp/thulolab-duo.owner` so others see who. Release with `rmdir /tmp/thulolab-duo.lock`.
- This lock is a convention of this pack, tried nowhere yet.
- Leave the Duo folded closed and in Portrait when you release it.

## Cleanup

1. Recycle services only when a skill or a hang calls for it, scoped to your device:
```
argent run stop-all-simulator-servers --devices "$UDID"
```
Read `stopped` and `unmatched` in the result. An unscoped call tears down every other agent's devices.
2. Between tasks of one agent, leave services running: a cold start costs more than idle.
3. At the end of the session, shut the simulator down: `simslim shutdown "$UDID"` or `xcrun simctl shutdown "$UDID"`.
4. Deleting a simulator you created needs the exact name and UDID listed and a yes from the owner. Report every simulator you created.
5. After the owner or another agent killed a shared service (Device Hub, a server), shut down and reboot your simulator before trusting StoreKit tests: a stuck StoreKit service fails every purchase test.
6. After an interrupted command, run `xcrun simctl list devices` and `git status` before the next step.
7. After `argent update`, recycle your scoped services once. A version change mid-session left a server unresponsive in the logs.

## Brief every subagent

Start every subagent with a fresh context window, never a fork of this conversation.

- Give the UDID, the name, and the rule: use this simulator only, foreground verification only.
- Tell them never to run `git stash`, `git reset` or `git checkout --` in a shared checkout.
- Ask the owner to pre-approve `mcp__argent__*` for subagents: denied calls stalled a session in the logs.
