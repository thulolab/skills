# App Review traps for small apps

As of 2026-11-28, Xcode 27.2 (27B52). Guideline text is quoted from developer.apple.com/app-store/review/guidelines as fetched that day. Re-read the page at use time; guidelines change between releases. Step 3 of [SKILL.md](SKILL.md): answer every row.

## Traps

| Guideline | What it says | Check |
| --- | --- | --- |
| 2.1(a) | Final versions with all metadata and working URLs; placeholder text and empty websites scrubbed; tested on device; crashing bundles rejected | open privacy and support URLs; rg the copy directories for lorem, placeholder and TODO and get no hits |
| 2.1(b) | Every configured in-app purchase is complete, visible to the reviewer and functional; if one cannot be found, explain in the notes | list products in App Store Connect against products reachable in the app |
| 2.3.1(a) | All new features and product changes described with specificity in the review notes; generic descriptions rejected | one sentence per user-visible change from step 1, with where to find it |
| 2.3.2 | Description and screenshots say whether items, levels or subscriptions need an additional purchase | find the paid boundary in the copy |
| 2.3.3 | Screenshots show the app in use, not merely title art, login or splash | see [SCREENSHOTS.md](SCREENSHOTS.md) |
| 2.3.4 | Previews use video screen captures of the app only | no device frames, no mock footage in preview videos |
| 2.3.6 | Age rating answered honestly | rerun the questionnaire when a feature lands |
| 2.3.7 | App name at most 30 characters; no trademarked terms, popular app names or pricing in metadata or keywords; subtitle follows the same rules | `asc metadata validate` counts; search copy for rival names |
| 3.1.1 | Unlocking features requires in-app purchase; no license keys, QR codes or own mechanisms; a restore mechanism for restorable purchases | Restore Purchases reachable from Settings and the paywall |
| 3.1.2(a) | Subscription period at least 7 days, ongoing value, available across all the user's devices; existing paying users keep primary functionality when a model changes | read the product period; write the ongoing value into the notes |
| 3.1.2(c) | Clearly describe what the user gets for the price | paywall states the plan, billed price, renewal and terms |
| 4.2 | Beyond a repackaged website; lasting entertainment value or adequate utility | notes name the native features |
| 4.2.3(ii) | If first launch downloads resources to function, disclose the size and prompt first | name the size in the notes |
| 4.8 | Third-party or social login for the primary account needs an equivalent login that limits data to name and email and allows a hidden email | exempt when the app has no third-party login |
| 5.1.1(i) | Privacy policy link in App Store Connect and in the app, easy to reach | both links open |
| 5.1.1(ii) | Consent before collecting usage data, even if anonymous; an easy way to withdraw | see Consent below |
| 5.1.1(v) | Without significant account features, work with no login; with account creation, offer in-app account deletion | no account, nothing to do; else test deletion |
| 5.1.2(i) | Disclose where data goes, including third-party AI; App Tracking Transparency to track | privacy policy names each recipient |
| 5.2.1 | No third-party trademarks, logos or app icons without permission | stand-in tiles use made-up marks and colours; real apps appear only through Apple's `Label(token)` after Screen Time authorization |

Also from 5.1.1: the app may not require enabling system features such as push notifications to reach its functionality.

## Consent

The consent rules are owned by `thulolab-apple-ecosystem` (TELEMETRY.md); call the Skill tool with it. What review checks: analytics and session replay stay off until the user agrees, in every region, and an in-app switch withdraws consent (5.1.1(ii): consent applies "even if such data is considered to be anonymous"). Crash reports are on from first launch, so the label and the manifest declare crash and diagnostic data, and the review notes say so.

## Privacy declaration

Keep the App Privacy declaration file in the repo (olivet: `store/privacy.json`) and `PrivacyInfo.xcprivacy` in step. Olivet drifted: its declaration listed crash, performance and diagnostic data its manifest lacked, and both must list them. Add a test that compares the two lists. Applying the declaration through `asc web privacy` needs a fresh Apple web session and a code from a trusted device, so the user runs it. EU trader status is set by hand in App Store Connect. A policy page that describes integrations that do not exist is a defect; describe what ships.

## Accessibility Nutrition Labels

Declare support only for what was verified on the app's common tasks. Re-evaluate Larger Text on every update.

## Paywall and purchases

- Walk four questions on each paywall: where it appears, what the user knows at that point, what action is available, how they recover a purchase.
- Show the billed price most prominently and the trial secondarily. This is olivet's rule from its monetization audit; Apple's wording is not confirmed here. Check at use time in Apple's auto-renewable subscription guidance (developer.apple.com, App Store Connect Help) and quote the page in the PR.
- Terms of Use (Apple's standard EULA or your own) and the privacy policy link from the offer and the description. Restore Purchases and Manage Subscription live in Settings.
- StoreKit 2 owns entitlements: check `Transaction.currentEntitlements` at every launch and after each purchase. Wrap `AppStore.sync()` in a timeout, since it has been seen to hang.
- Test in sandbox: success, cancellation, missing products, restore after reinstall, expiry, refund. A production bug once blocked every paying customer on launch day; the fix waited two days for review.
- Settle the free and paid split before 1.0 and never move a free feature behind the wall. Content a user already paid for keeps working after expiry or refund.
- Changing an existing app to a subscription model: existing users keep what they had. Olivet's answer was an early-walker rule that reads the first-install record from the App Store; a sandbox install reports version 1.0, so say so in the notes.
- Leading with "free" in copy is a review risk; lead with the billed price.

## Review notes

Limit 4,000 characters, as seen in olivet's use; confirm with `asc metadata validate`. This file owns the limit. Cover, in this order:

1. Sign-in: none, or the demo account.
2. What to try, in two sentences.
3. Every purchase: products, prices, trial, Family Sharing, and the exact taps to the offer. Attach a screen recording (flat captures, no device frames).
4. Each surface beyond the main app: Watch, Messages, App Clip, CarPlay, widgets, Siri.
5. Each language and how to switch it.
6. What data leaves the device: crash reports from first launch, and analytics only after consent.
7. Seasonal or date-gated behaviour with its dates.
8. Downloads at first launch with size.
9. Privacy policy and support URLs; ads and accounts if none.

Keep contact name and phone out of the repo; type them into the `asc` command.

## When rejected

1. Copy the message and the guideline number verbatim into `docs/` or the PR.
2. Fix the one named cause.
3. Answer in the notes with where to see the fix.
4. Rebuild with a new build number and resubmit.
