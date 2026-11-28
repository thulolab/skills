# App icon with Icon Composer

As of 2026-11-28, Xcode 27.2 (27B52). Layout facts are from Apple's HIG "App icons" and "Icon Composer" pages as fetched that day. Olivet's `Olivet/Resources/AppIcon.icon` is the working example.

## Format

- Layered `.icon` from Icon Composer, which ships inside Xcode. A `.icon` is a folder holding `icon.json` and `Assets/`. Nonlayered PNG is the fallback; then the system separates foreground from background and applies Liquid Glass only to large, simple shapes.
- Artboard: 1024x1024 for iOS, iPadOS and macOS; 1088x1088 for watchOS (circular mask, no appearances). Colour spaces sRGB, Gray Gamma 2.2 or Display P3.
- Appearances to preview and fill: Default, Dark, Clear Light, Clear Dark, Tinted Light, Tinted Dark.
- The `.icon` schema is not documented in the fetched pages. Olivet's file shows top-level `features` (`refractivity`) and `fill-specializations` (default gradient, `dark` gradient, `tinted` value `automatic`), and `groups[]` with `blur-material` and `layers[]`, each layer carrying `glass`, `image-name`, `name` and per-appearance fills. Edit through Icon Composer. When a key is needed by hand, read the same key in a working `.icon` first.

## Layers

- Provide square, unmasked layers. Masked layers hurt specular highlights and make edges jagged.
- Vector (SVG or PDF) for shapes; PNG for raster or mesh gradients.
- Clearly defined edges on foreground layers.
- Background: a solid or gradient made in Icon Composer. An imported background is full-bleed and opaque.
- Leave highlights, shadows and blurs to the system; baked ones fight Liquid Glass.
- Keep features consistent across appearances. Base Dark on the Light icon and avoid excessively bright images.
- Text only when essential. On watchOS avoid a black background.
- Turn on glass for foreground layers. Alternate icons each need their own dark, clear and tinted variants.

## Wire it

1. Put the `.icon` in the app target's sources. List the same file in the Watch target and the App Clip target; one file serves all three.
2. Set `ASSETCATALOG_COMPILER_APPICON_NAME: AppIcon` in `project.yml`.
3. Derive the iMessage icon set from the same layers.
4. Check that the icon sitting outside an asset catalog builds on Xcode 27: archive once and look at the icon on a simulator home screen in light, dark and tinted. Olivet's working build is the only evidence for this layout; Apple's fetched pages do not state it.

## Render for marketing

Icon Composer's command-line tool renders any appearance. Usage as printed by `ictool` in Xcode 27.2 (27B52):

```
ictool <input.icon> --export-image --output-file <out.png> --platform iOS --rendition Default --width 1024 --height 1024 --scale 1
```

Optional flags: `--tint-color <value>`, `--tint-strength <value>`, `--design-generation <26 or 27>`. The tool's own examples use renditions `Default` and `TintedDark`. Run `ictool` with no arguments for the usage text and read the remaining rendition and platform names there before scripting them.

Locate it with `"$(dirname "$(xcode-select -p)")/Applications/Icon Composer.app/Contents/Executables/ictool"`. The render is already masked; add shadows in the marketing deck, not in the icon.

## Done

- Default, Dark and Tinted renders exist and read at 60 px.
- The same `.icon` is in every target that shows an icon.
- Marketing renders and videos were rebuilt after the last icon edit.
- No generator or C2PA metadata on exported images: call the Skill tool with `thulolab-ai-marks`.
