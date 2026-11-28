# Screenshots and previews

As of 2026-11-28, Xcode 27 (27B52). Sizes are from App Store Connect's screenshot specifications page as fetched that day; re-read it at use time, since device lists change each fall.

## Rules for every set

- One to ten screenshots per device size, in jpeg, jpg or png.
- No alpha channel or transparency. Flatten before upload.
- When the interface is consistent across device sizes and languages, the highest required resolution is enough; App Store Connect scales it down.
- Screenshots show the app in use (guideline 2.3.3). House rule from olivet's notes, not Apple's wording: more than half of a set shows the app in use, and exactly half does not pass. Nine slides with four text frames and five app frames passes; ten alternating fails.
- Only the first three show in search results, so each sells alone.
- Build sets per language, not per locale: es-MX and es-ES share one set, as do pt-BR and pt-PT, and fr-FR and fr-CA.
- Never resize a store screenshot. Check dimensions before and after every cleaning step: `sips -g pixelWidth -g pixelHeight <file>`. A re-encode that upscaled 1320x2868 files had to be undone.
- Run every generated image through `thulolab-ai-marks` first, then re-check dimensions.

## Required slots

| Slot | Required when | Sizes (portrait x landscape swapped) |
| --- | --- | --- |
| iPhone with Dynamic Island, large | always, as the highest iPhone set | 1260x2736, 1290x2796, 1320x2868 |
| iPad 13-inch | `TARGETED_DEVICE_FAMILY` includes 2 | 2064x2752, 2048x2732 |
| iPhone Duo | from April 2027, for any app built with the iOS 27.1 SDK or later; submitting earlier earns the made-for-iPhone-Duo badge | outer 1398x2034 or 2034x1398; inner 2007x2853 or 2853x2007 |

Apple's page lists one required iPhone set as "iPhone with Dynamic Island (medium display)" and accepts the larger classes. Read the page for the current required row.

Other slots on the page: iPhone Dynamic Island medium 1179x2556 and 1206x2622; Face ID large 1284x2778 and 1242x2688; Face ID medium 1170x2532, 1125x2436 and 1080x2340; Home Button 1242x2208 and 750x1334; iPad 11-inch 1488x2266, 1512x2316, 1668x2420, 1668x2388 and 1640x2360; Mac 1280x800, 1440x900, 2560x1600 and 2880x1800; Apple TV 1920x1080 and 3840x2160; Vision Pro 3840x2160.

Apple Watch: 422x514 (Ultra 4 and 3), 410x502, 416x496, 396x484, 368x448, 312x390. Use the same Watch size across every localization.

iMessage screenshot sizes were not in the fetched table. Check at use time: `asc screenshots validate --device-type IMESSAGE_APP_IPHONE_69 --path <dir>` and Apple's page.

## iPhone Duo

- One IPHONE_DUO slot holds up to ten images; upload the inner set then the outer set into it.
- The inner panel is physically landscape. Capture it as it lies and turn it with `sips -r 90`, then confirm 2007x2853 or 2853x2007.
- Capture postures through argent, not simctl: `argent run fold --udid <udid> --posture open|closed`, `argent run rotate --udid <udid> --orientation Portrait`, `argent run screenshot --udid <udid> --scale 1 --includeImageInContext false`. Fold between postures goes by way of open, and repeating each fold once avoids a stale panel (olivet's note). Call the Skill tool with `argent-device-interact` first.
- Build on the iOS 27.1 SDK or later. An archive on the 27.0 SDK keeps the narrow layout on newer systems. Read `DTSDKName` from the archive's app Info.plist (see [RELEASE.md](RELEASE.md)).
- Call the Skill tool with `thulolab-swiftui` for the layouts and `thulolab-verify` for the posture matrix.

## Capture recipe

1. One named simulator per slot, its UDID on every call.
2. Status bar to 9:41: `xcrun simctl status_bar <udid> override --time 9:41 --batteryState discharging --batteryLevel 100 --wifiBars 3 --cellularMode active --cellularBars 4`. This tool has no argent equivalent.
3. Launch with deterministic seeds so reruns match: a reset flag, a fixed date, hidden drafts, and seeded progress, route and preferences. Olivet's arguments are `-resetState -uiTesting -fixedDate <iso> -seedRoute <route> -seedPreferences textSize=extraLarge,appearance=dark,language=de`. Keep one slide with large text and dark mode.
4. Capture at the slot's native size, frame in a deck, export at the exact size.
5. Validate and upload:

```
asc --profile <profile> screenshots validate --device-type IPHONE_69 --path store/screenshots/<set>/final/<lang>/iphone-69
asc --profile <profile> screenshots upload --app <app-id> --version <version> --platform IOS --locale <locale> --path store/screenshots/<set>/final/<lang>/iphone-69 --device-type IPHONE_69 --replace --confirm
```

Other device types used: `APP_WATCH_ULTRA`, `IMESSAGE_APP_IPHONE_69`, `IPHONE_DUO`. Read `asc screenshots --help` for the iPad value.

Done when every required slot validates for every shipped language and the first three slides of each iPhone set read alone.

## Product page and preview videos

- App previews may only be video screen captures of the app itself (2.3.4). No device frames.
- Olivet's creative specs: header 3840x1646 and search results 3840x2560, 15 s, 60 fps, H.264, silent, seamless loop (the period divides 15 s). Check the current spec on Apple's page before rendering.
- Upload to the Asset Library, then place, then they go to review with the version. Upload does not place and place does not publish. If an upload times out while Apple processes it, look in the Asset Library before uploading again. Set `ASC_UPLOAD_TIMEOUT=40m` for large files.
- Re-render icon-bearing videos after an icon change.
