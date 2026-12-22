---
name: thulolab-swiftui
description: "House style on top of Apple's swiftui-specialist: native components first, brand by tint and type, Liquid Glass, size-driven layout and iPhone Duo, 120 Hz recycling lists, haptics, accessibility, localization. Use when building or reviewing a SwiftUI screen, component or layout, or choosing an Apple framework."
---

# thulolab SwiftUI

This skill adds the house rules on top of Apple's guidance. Each step ends on a check you can read or run.

## 1. Load Apple's guidance

Call the Skill tool with `swiftui-specialist`. Call the Skill tool with `swiftui-whats-new-27` as well when the code touches an iOS 27 API: the `@State` macro, `reorderable`, swipe actions outside `List`, toolbar overflow, item-binding alerts, `AsyncImage` caching.

If either skill is missing, stop and ask the user to run `thulolab-setup`, which installs the Xcode skills.

Done when the references that match the code in front of you have been read, and the soft-deprecated list has been checked for every API you are about to write.

## 2. Read the app's brand

Read `docs/DESIGN_SYSTEM.md` when the app has one. Its tokens, fonts and surface rules win over anything below that is a matter of taste.

Done when you can name the accent color, the type scale and the icon style before you write a view. With no `docs/DESIGN_SYSTEM.md`, take them from the asset catalog and the existing screens, and tell the user which you assumed.

## 3. Reach for native first

Order of choice for every piece of UI:

1. A system container: `NavigationStack`, `NavigationSplitView`, `TabView` with `Tab`, toolbars, sheets with `presentationDetents`, `List`, `Form`, `confirmationDialog`, `ContentUnavailableView`.
2. A system control: `Button`, `Menu`, `Picker`, `Toggle`, `ShareLink`, `PhotosPicker`, `ProgressView`, `Label`.
3. A custom view built from those.

Brand reaches the screen only through the tint, the `AccentColor` asset, typography, SF Symbols and the app icon. System chrome keeps its system look: navigation bars, tab bars, sheets and alerts. That way Liquid Glass and iPhone Duo adaptation arrive for free.

Done when every custom container has a one-line reason in the PR body: which system container was tried and what it could not do.

## 4. Size the layout from the space it has

- Read the space with `onGeometryChange`, `ViewThatFits`, `containerRelativeFrame`, a custom `Layout` and size classes.
- Wide, compact and the pane primitive are defined in [LAYOUT-AND-DUO.md](LAYOUT-AND-DUO.md#the-pane-primitive).
- Scale metrics with `@ScaledMetric` and type with text styles.
- Read an environment value that a child pane writes inside `body`. `onAppear` sees nil.

Detail and what each posture asks of the layout: [LAYOUT-AND-DUO.md](LAYOUT-AND-DUO.md).

Done when the screen holds at the largest accessibility text size and, for a layout change, has been laid out for each row of the LAYOUT-AND-DUO.md posture table and passes the four postures in the verify skill's DUO.md.

## 5. Use Liquid Glass for controls and navigation only

Glass is the control layer. Content uses standard materials. Glass takes no hard border, and nested shapes are concentric. Put glass modifiers in one design system file, group neighbours in `GlassEffectContainer`, and give custom glass an opaque fallback under Reduce Transparency.

Detail: [LIQUID-GLASS.md](LIQUID-GLASS.md).

Done when the screen has been viewed with Reduce Transparency and Increase Contrast on, and every label meets 4.5:1 contrast in the Accessibility Inspector.

## 6. Keep lists cheap and recycling

- `List` for long collections. `ScrollView` with `LazyVStack` for custom rows. Unbounded collections always sit in one of the two.
- Ids come from `Identifiable` and stay stable across edits.
- Sort, filter and map in the model, never inside the `ForEach` argument.
- Each row is one top-level view. No `AnyView`.
- Row `init` copies its inputs and does nothing else.
- Images in rows are small thumbnails decoded off the main thread: [PERFORMANCE.md](PERFORMANCE.md).

Done when each rule above holds in the code and, for a change to how the list scrolls or draws, a device trace shows no Long View Body Update in red.

## 7. Hold the performance budget

The budget is 8.33 ms per frame on a ProMotion iPhone at 120 Hz and 16.67 ms at 60 Hz. Profile on a physical device. SwiftUI and UIKit animation is frame-paced by the system. The Info.plist key `CADisableMinimumFrameDurationOnPhone` matters only for custom `CADisplayLink` and `CAAnimation` rate hints on iPhone: [PERFORMANCE.md](PERFORMANCE.md).

Done when a change to a list, animation, image path, launch or hot loop has its Instruments numbers from a real phone in the PR body. Other changes need no trace.

Motion, sheets, moving numbers: [MOTION.md](MOTION.md). Onboarding, asks and pages between steps: [FLOWS.md](FLOWS.md).

## 8. Fire haptics on state changes only

A haptic fires on a state change or a decision. One semantic enum names every haptic, and users can turn haptics off. The never-fire list is in HAPTICS.md.

Vocabulary and code: [HAPTICS.md](HAPTICS.md).

Done when every haptic call site maps to a named case and a state transition.

## 9. Meet the accessibility and localization baseline

Dynamic Type through the accessibility sizes, VoiceOver labels in reading order, Reduce Motion, contrast, a selection cue beyond color, String Catalogs in every target, whole-sentence strings.

Checklist and audit skills: [ACCESSIBILITY-L10N.md](ACCESSIBILITY-L10N.md).

Done when the screen is exercised at the AX5 text size and with VoiceOver on, and every new string exists in the catalog of its target.

## 10. Choose frameworks from the catalog

Before adding any Apple framework, open [FRAMEWORKS.md](FRAMEWORKS.md). Declare the minimum iOS first. Prefer the modern pick over the legacy one. Check that each symbol exists in the installed SDK.

Done when each framework you added appears in the catalog with its studio default, or the PR body names the framework and the reason.

## 11. Hand off

Call the Skill tool with `thulolab-guardrails` for banned patterns and their replacements. Call the Skill tool with `thulolab-verify` for proof that the screen works. Do both before you call the work finished.

Done when the guardrails check exits 0 for the files you touched and the verify skill's report is attached.
