# Duo posture matrix

Step 4 of [SKILL.md](SKILL.md). This file owns the posture matrix and the inner-panel capture facts. As of 2026-11-28, argent 0.35.0, Xcode 27.2 (27B52). Facts come from the olivet flows and logs; items marked check-at-use were not confirmed.

## Facts

- Closed posture shows the cover panel, 1398x2034. Open and half-open show the inner panel, captured raw at 2007x2853, where the landscape UI lies sideways.
- Orientation rule for the inner panel: baselines stay raw. Review copies and store assets are rotated once with `sips -r 90` and must report 2853x2007 from `sips -g pixelWidth -g pixelHeight`. Check at use that the rotated file reads upright; when it reads upside down, rotate with `-r 270`. Store slot sizes are in `thulolab-ship` (SCREENSHOTS.md).
- `fold` takes `--posture closed|half-open|open` or `--angle 0..180` and returns once the device accepts input.
- `rotate` on an unfolded Duo sets device orientation: Portrait gives a landscape UI, LandscapeLeft gives a portrait UI. There is no YAML directive for it, so it records as a `tool: rotate` step.
- A fold between postures can keep the old panel while the step still passes. The report names the panel: read it.
- The "2 Views Open" pill in closed shots is a simulator overlay, not the app.

## The four postures

| Name | Hinge | Orientation | Panel |
|---|---|---|---|
| closed-portrait | `fold: closed` | rotate Portrait | cover |
| half-open | `fold: open` then `fold: half-open` | rotate Portrait | inner, landscape UI |
| open-landscape | `fold: open` | rotate Portrait | inner, landscape UI |
| open-portrait | stay open | rotate LandscapeLeft | inner, portrait UI |

Closed-landscape came up in feedback once and is not confirmed as a fifth posture: add it only when the app supports landscape on the cover screen.

## Which postures

- Layout-affecting UI, sheets, modals: all four. What each posture asks of the layout is in `thulolab-swiftui` (LAYOUT-AND-DUO.md); the half-open row covers book and tabletop splits, which the simulator reaches as one posture.
- Logic-only change: skip step 4 and say so.

## Flow

One test per screen, `duo-<screen>-postures.yaml`. Gate every posture on identity, then idle. Fixed waits are not gates. The `delayMs` placement on a `tool:` step is check-at-use against `argent-create-e2e`'s YAML reference.

```yaml
- fold: closed
- tool: rotate
  args: { orientation: Portrait }
  delayMs: 3000
- await: { visible: { id: <screen>-screen } }
- await: { idle: true }
- snapshot: <screen>-closed-portrait
- fold: open
- fold: half-open
- tool: rotate
  args: { orientation: Portrait }
  delayMs: 4500
- await: { visible: { id: <screen>-screen } }
- await: { idle: true }
- snapshot: <screen>-half-open
- fold: open
- tool: rotate
  args: { orientation: Portrait }
  delayMs: 4500
- await: { visible: { id: <screen>-screen } }
- await: { idle: true }
- snapshot: <screen>-open-landscape
- tool: rotate
  args: { orientation: LandscapeLeft }
  delayMs: 4500
- await: { visible: { id: <screen>-screen } }
- await: { idle: true }
- snapshot: <screen>-open-portrait
- fold: closed
- fold: closed
- tool: rotate
  args: { orientation: Portrait }
```

Rules:

- Use semantic selectors with `scroll-to` and `swipe` directives. On two-column postures scroll the right column with `within`. Olivet's 311 raw coordinate swipes are the thing to avoid.
- Pin date, locale and seeded data with the launch args from [E2E.md](E2E.md). Hide the status bar for store assets with `xcrun simctl status_bar <udid> override --time 9:41`.
- One baseline per posture: full screen for layout, `cropOn` for a component.
- After the last fold closed, wait 6 s before the next flow launches.
- Sheets stay up across folds: no re-tap.

## Fold-continuity test

New in this pack, tried nowhere yet. Users reported a puzzle that resized between folded and flat, and a painting that slid left and back. Static posture shots miss this.

Name: `qa-duo-<screen>-fold-continuity`. In one running session with no relaunch between postures:

1. Gate on one stable id of the size-sensitive element.
2. Snapshot `cropOn` that id, then `fold: open`, snapshot again, then `fold: closed`, snapshot again. A `cropOn` size change fails the diff by design.
3. Repeat at a mid angle, `fold: 120`, which catches "full width when slightly folded, small when flat".

Done when all crops match across the folds.

## Known Duo problems

- A paywall flow lost the accessibility tree right after folding to half-open, even after a fresh launch (23 passed, 1 failed, 102 skipped in 2m6s). Open question whether the paywall really hangs.
- Folding with a scrolled paywall hung the app.
- The Duo device type name is check-at-use: see [SIMULATORS.md](SIMULATORS.md).
- Leave the device folded closed and in Portrait when done, then release the lock.

## Cost

The full umbrella of 13 flows took 47m45s for 698 steps, and one home flow of 55 steps took 2m46s (olivet logs). Run only the changed screens through the matrix, and run the full set before release.
