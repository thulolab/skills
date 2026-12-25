# Simulators

Several agents and the owner share one machine and one argent tool-server, so a wrong pick breaks someone else's run and an extra boot slows everyone. As of December 2026, Xcode 27.2, argent 0.39.

## Two rules

1. **Use a simulator that already exists.** Creating one needs the owner's yes, with the device type and the reason.
2. **One simulator booted on the whole machine.** The owner set this in December 2026 after overloaded machines caused timeouts and false failures; it replaces the earlier limit of two.

The thulolab plugin holds both: creating one opens a prompt for the owner, and booting a second is refused with the name of the booted one. It reads a literal UDID, a variable set in the same command, or `"$(cat .logs/sim.udid)"`. Without the plugin (Codex, a repo that has not installed it), hold them yourself.

## Pick one

```
xcrun simctl list devices booted
xcrun simctl list devices available
ps aux | grep '[x]codebuild'
```

| What you see | Do |
|---|---|
| Nothing booted | boot the newest existing iPhone simulator that fits the check |
| One booted, unused, and it fits | use it |
| One booted that this session booted, and it does not fit | shut it down, then boot the one you need |
| One booted by the owner or another session (`claim`, `inUse` in argent `list-devices`, or a running xcodebuild) | wait for it with `scripts/turn.sh sim <label> -- <command>`, or ask the owner; a command that compiles (`xcodebuild build` or `test`, `swift test`) takes `turn.sh build` instead, and `test-without-building` is fine under `sim`; work that needs both takes `build` first and `sim` inside it; do the work that needs no simulator meanwhile |
| No existing simulator fits | ask before creating |

Then record it and boot:

```
mkdir -p .logs
echo "<udid>" > .logs/sim.udid
argent run boot-device --udid "$(cat .logs/sim.udid)" --headless
```

- Pass the UDID on every argent call, every `argent e2e run --device` and every xcodebuild `-destination id=<udid>`. A name can match two devices, and auto-detect can pick another session's.
- Resolve the UDID again at the start of each session: a recorded one goes stale when a device is deleted.
- `--headless` keeps Simulator.app closed. Check at use that `argent e2e run` works against a headless boot.
- `simslim`, when installed, cuts a simulator's memory (observed: about 4 GB to about 1 GB). Check at use that its profile keeps the StoreKit services when the app has purchases.

Done when `xcrun simctl list devices booted` shows exactly your UDID.

## Work that needs several devices

Go through them one at a time: boot, run everything for that device, shut down, next. Order the list so each device boots once. Only one agent at a time holds the simulator, so simulator work is never split across parallel subagents; give them reading, code and package tests.

The usual device list for a layout check (house default): a small iPhone with a home button, a current large iPhone, an iPad when the app supports it, and the foldable in each posture.

## The foldable

It counts as the one booted simulator, so shut the iPhone down first. Use the existing foldable. Take the lock with `mkdir /tmp/thulolab-duo.lock` and release it with `rmdir`; a failing `mkdir` means someone holds it. Leave it folded closed and in Portrait.

## Physical iPhone

Use it when the owner names it, and always for speed, haptics, sound and widgets on a real Lock Screen.

- Call the Skill tool with `argent-targets`. The phone must be unlocked: `launch-app` fails on a locked one.
- When it cannot be reached, say so and ask before falling back to a simulator.
- Install over the existing app so its data stays, unless the check is a first-run flow. For first-run flows (onboarding, consent, permission primers) ask for a clean install and run it every time, because an install over the old build keeps the finished state:

```
xcrun devicectl device uninstall app --device <udid> <bundle id>
xcrun devicectl device install app --device <udid> <path to .app>
xcrun devicectl device process launch --device <udid> --terminate-existing <bundle id>
```

## Cleanup

1. Recycle services when a step or a hang calls for it, scoped to your device: `argent run stop-all-simulator-servers --devices "<udid>"`. Read `stopped` and `unmatched`. An unscoped call tears down every other agent's devices.
2. Between tasks, leave services running: a cold start costs more than idle.
3. At the end of the session, shut down the simulator you booted: `xcrun simctl shutdown "<udid>"`.
4. Deleting a simulator needs its exact name and UDID listed and a yes from the owner.
5. After a shared service was killed, shut down and reboot your simulator before trusting StoreKit tests.
6. After an interrupted command, run `xcrun simctl list devices booted` and `git status` before the next step.
7. After `argent update`, recycle your scoped services once.

## Brief a subagent that gets the simulator

Start it with a fresh context window. Give it the UDID and these rules: this simulator only, create and boot nothing, foreground verification only, and never `git stash`, `git reset` or `git checkout --` in a shared checkout.
