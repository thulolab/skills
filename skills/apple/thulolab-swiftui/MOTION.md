# Motion, sheets and moving numbers

House defaults from two apps, December 2026. Call the Skill tool with `animate` to build an animation and `improve-animations` to audit existing ones, when installed.

## Motion

- Each animation has a settled start and a settled end. Look at both as still frames, then at the whole thing on a device.
- One helper owns the page transition: the page fades and its parts follow in a short stagger, about 0.6 s in all (observed final value in one app).
- Buttons take taps from the first frame, while the page is still arriving.
- Parts that belong together share one clock. Sound and haptics fire from the same event as the visual.
- Reserve space for anything that can appear or change, so a new selection, a longer label or an error moves nothing else.
- With Reduce Motion on, the same change is a plain fade.
- Looping motion pauses when it is off screen. Frame rate rules are in [PERFORMANCE.md](PERFORMANCE.md).

## Sheets

- One sheet that changes height smoothly as its content changes. A step inside a sheet replaces the content; it does not open a second sheet.
- One shared footer component places the bottom button, so spacing is decided once. Observed final values: 24 to 26 pt from the bezel on rounded-corner iPhones, 16 pt on home-button iPhones. Hold it with a lint.
- The sheet's height fits its content, with no spare band at the bottom.
- Art behind a sheet or keyboard stays put: check that no image is clipped or flickers while one opens or closes.

## Art and content

- Where art meets content, fade or blend the edge.
- In landscape and on wide screens, balance the whole width instead of stretching the phone layout.

## Numbers

- Anything that ticks or changes uses `.monospacedDigit()`.
- One face for figures across the app, widgets and drawings.
- A countdown that reaches zero acts by itself: the locked thing opens without a tap or a relaunch.

## Done when

The change was watched on a device at normal speed and frame by frame, with Reduce Motion on and off, and nothing jumps, bleeds past its shape or shifts its neighbours.
