# Accessibility and localization

The baseline for every screen. Apple's `swiftui-specialist` localization reference already covers `LocalizedStringKey`, `LocalizedStringResource`, `bundle: #bundle`, format styles and `.leading` over `.left`; call it and do not restate it. Right-to-left, format styles and resource types stay with that skill. This file adds the studio baseline and the audit skills.

## Accessibility baseline

### Dynamic Type

- Test through the largest accessibility size (AX5), on the smallest supported phone. One shipped puzzle screen collapsed its word list to zero height near AX3 and could not scroll, and a sheet clipped at AX5. Neither had a test at an accessibility size.
- Switch layout at `dynamicTypeSize.isAccessibilitySize`: stack buttons, scroll the details.
- Pin the essential controls and the fixed surface; put title, status and lists in a `ScrollView` below.
- Never wrap a drag surface in a `ScrollView`. It steals the drags.
- Use `@ScaledMetric(relativeTo: .body)` for sizes that follow text.
- Cap a range per component with `dynamicTypeSize(...accessibility3)` only when the layout cannot hold more, and name the reason in the PR. Never cap the whole app.
- Add AX5 UI tests and screenshots to the checks.

### VoiceOver

- Every control has a label that says what it does. Decorative images are hidden.
- Reading order follows the visual order.
- A custom drawn surface exposes accessibility elements with real labels, for example "A, row 2, column 3". Touch and VoiceOver activation share one code path.
- Announce state changes the screen shows only visually.
- A selected state has a cue beyond color: a checkmark, weight or shape.

### Motion, contrast, color

- Read Reduce Motion wherever the view animates. Replace movement with a fade or nothing, and keep the screen usable if a transition is interrupted.
- Check Increase Contrast, Differentiate Without Color and Reduce Transparency.
- Check light and dark.
- Never use color as the only signal.

### Audit skills

Apple ships three audit skills in the Xcode plugin, not in the plain export: call the Skill tool with `accessibility-voiceover-specialist`, `accessibility-dynamic-type-specialist` and `accessibility-sufficient-contrast-specialist` before a release. If the Skill tool does not list them, they are namespaced `xcode-integration:<name>` under the plugin path printed by `xcrun agent plugin path --plugin-format claude`.

Declare Accessibility Nutrition Labels only for what was verified on common tasks, and re-evaluate them every release. A full flow completed on a real device by someone who uses VoiceOver daily is the evidence to aim for.

### Readable type

Offer a low-vision typeface (Atkinson Hyperlegible) as an option when the audience skews older. Register fonts in `UIAppFonts`.

## Localization baseline

### Catalogs and settings

- String Catalogs in every target: app, widget, Messages, watch app, watch widgets. Also `InfoPlist.xcstrings` and `AppShortcuts.xcstrings` where those exist.
- Build settings: `LOCALIZATION_PREFERS_STRING_CATALOGS` YES and `SWIFT_EMIT_LOC_STRINGS` YES.
- List `CFBundleLocalizations` on every target, not only the app.
- Catalog keys come from the build. Do not hand-edit keys; add translations for every shipped language.

### Strings

- One whole sentence per string. Counts use catalog plural variants, never hand-written plurals.
- Never persist localized text. Persist a code and localize at display.
- Brand, model and voice names stay untranslated: `Text(verbatim:)`.

### Language choice

- Follow the system language by default. An in-app language override forces extra plumbing: widgets, intents, notifications and watch payloads each need the chosen language passed in. Allow an override only when the content itself is language-bound, and then resolve exact locale, then nearest same-language locale (pt-PT to pt, es-AR to es), then English.
- Ship localized from the first release. An English-only first submission costs a second review pass later.
- Store listings are per language. Screenshots are per language.
- Human native read for revenue-critical languages. Machine translation is a first draft.
- Debug builds in a non-English language can take 10 to 25 seconds to open. Allow for that in UI test waits.

### Translation workflow

For String Catalog translation, call the Skill tool with `translation` (namespaced `xcode-integration:translation` in the plugin). It is plugin-only, like the accessibility audits.

## Checks

- The screen at AX5 on the smallest phone: nothing clipped, everything reachable.
- VoiceOver on: each control reads sensibly in order.
- Reduce Motion, Increase Contrast and Reduce Transparency on: the screen holds.
- Pseudo-language or a long language such as German: no truncation of primary actions.
- Every new string exists in the catalog of its own target, in every shipped language.
