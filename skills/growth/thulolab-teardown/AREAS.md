# Areas

Six workers, one section each, plus the depth workers of [DEPTH.md](DEPTH.md). A worker gets its whole section plus the shared rules here. Workers 1 to 5 are round one; worker 6 is round three, after the extension round ([DECODE.md](DECODE.md)).

## Rules for every area

- One file per area in the research folder, named as in the table, holding one table.
- **Unit** is what one row is. **Denominator** is the count of units, fixed before any row is written. There are three kinds:
  - **file**: counted from the named inventory file of DECODE.md. The lead records it in step 2. A table cell with no kind named is this kind.
  - **sites**: the call sites of an **anchor**, the API whose use marks one unit. Find the anchor in `sdks.txt` or the Apple framework imports, list its call sites with `xrefs`, and save them to `inventory/sites-<area>.csv` with the anchor's name in the first line. That file is the denominator.
  - **candidates**: a named list from the inventory or from earlier area files, each entry checked and either given a row or marked "not one". The denominator is the entries checked.
- Write the count at the top of the file as rows over denominator. A unit left without a row gets a row labelled UNKNOWN with each rung tried ([EVIDENCE.md](EVIDENCE.md)).
- When the rows pass the denominator, the denominator route missed something: fix the route, record the new figure and say so.
- Server-driven content (a remote paywall, a remote config value, a push sent from a server) is one row naming what the client fetches and from where, plus an open device check.
- Every row carries a label and its evidence. Quote at most a short phrase of the rival's copy.

## Worker 1: first run

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `onboarding.md` | one screen, in order | candidates: every view type and storyboard scene (`types`, `screens`) reachable before the first main screen | what it shows, what it asks, the control that advances, the next screen, the event it fires |
| `questions.md` | one question | question keys in the onboarding string tables (`resources`) | the wording in a short phrase, every answer, where the answer is stored, what later reads it |
| `permissions.md` | one permission | usage description keys and capability entitlements (`plists`, `entitlements`) | the system prompt, the screen that primes it, its place in the flow, what happens on deny |
| `sign-in.md` | one sign-in method | auth frameworks, sign-in entitlements and callback URL schemes (`macho`, `entitlements`, `plists`) | provider, where it is offered, what is required, guest path, account deletion path |
| `copy.md` | one string table | every `.strings` and `.xcstrings` file (`resources`) | key count per language, the screens it serves, voice in one line, three short samples |

## Worker 2: money

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `products.md` | one product id | `.storekit` files and product id strings (`resources`, `strings`), checked against the live listing's in-app purchases | period, trial, price in the binary, live price with the date read, family sharing |
| `paywall.md` | one placement | sites: the paywall vendor's present or register call, or StoreKit's view and purchase calls when there is no vendor | trigger, what the user has seen by then, variant, products shown, close and restore controls |
| `entitlements.md` | one gated feature | sites: the entitlement or subscription-status read | the feature, free limit, what the gate shows |
| `cancel.md` | one cancel, downgrade or win-back path | sites: the manage-subscription, offer and win-back calls, plus their string keys (`resources`) | entry point, each step, the offer made, what happens after expiry |
| `experiments.md` | one flag or experiment key | sites: the remote config or flag getter, plus bundled defaults files (`resources`) | default, where it is read, what it changes |
| `markets.md` | one localization | `.lproj` folders and string catalog languages (`resources`) | completeness against the base language, region-gated features, per-region price notes |

## Worker 3: coming back

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `notifications.md` | one notification kind | sites: local notification construction, plus push categories (`plists`, `strings`) | trigger, copy in a short phrase, schedule and frequency, deep link, the gate that silences it |
| `retention.md` | one loop that brings a user back | candidates: every model type and store key that persists a count or a date (`types`, `strings`) | trigger, reward, cadence, what breaks it, what repairs it |
| `churn.md` | one lapse signal | sites: reads of last-open, inactivity or expiry values | the signal, the threshold, the response |
| `word-of-mouth.md` | one share, invite, referral, gift or review prompt site | sites: the share sheet, review request and referral calls | trigger, what is shared, the reward, the link format |
| `surfaces.md` | one system surface | `.appex` targets, App Intents metadata, URL schemes, associated domains (`targets`, `plists`, `entitlements`) | kind (widget, Live Activity, intent, Watch, App Clip, Focus filter, deep link), what it shows or does, the data it reads |
| `support.md` | one help or contact path | support SDKs, mail and help URLs (`macho`, `strings`) | where it is offered, the channel, what data is attached |

## Worker 4: machine room

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `stack.md` | one framework or SDK | `Frameworks/`, linked libraries and recovered third-party module names (`targets`, `macho`, `strings`) | job, version if readable, the calls the app makes into it |
| `events.md` | one analytics event name | sites: each analytics SDK's track call, one unit per distinct name passed. Where names cannot be traced to the call, the denominator is a pattern search over `strings`, saved to the sites file and said to be so | SDK, properties, the screen or action that fires it |
| `server.md` | one host or endpoint path | URL, host and path strings (`strings`) | method if readable, auth, what is sent, what comes back, what is decided on the server |
| `data.md` | one store | model files, database schemas, defaults keys, keychain items, App Group files (`resources`, `strings`) | fields, what syncs, what survives sign-out |
| `ai.md` | one model, AI endpoint or bundled prompt | model files and AI hosts (`resources`, `strings`) | on device or cloud, what it is fed, what it returns, where the result shows |
| `privacy.md` | one privacy manifest or tracking surface | `PrivacyInfo.xcprivacy` files and the tracking usage key (`resources`, `plists`) | data types declared, tracking domains, the tracking prompt and its place, the live privacy label beside it |
| `design-system.md` | one font, named colour, sound, haptic pattern or animation file | font, sound, haptic and animation files and named colours (`resources`, `assets`) | where it is used, described in words |

## Worker 5: core mechanism

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `core.md` | one capability of the thing the rival is bought for | candidates: every view type outside onboarding and paywall (`types`) and every extension (`targets`), each assigned to a capability or to another area | what the user does, what the app does, the APIs and entitlements that carry it, limits and modes, device or server |
| `extensions.md` | one extension | `.appex` targets (`targets`) | extension point, its job, what it shares with the app and how |

The lead seeds worker 5's capability list from the owner's intake answer and `web.md`, and the worker extends it from the binary.

## Worker 6: second pass

Runs after the other workers and the extension round, and reads their files.

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `paywall-tracking.md` | one paywall or purchase event | candidates: every row of `events.md`, plus the vendor's delegate callbacks | the funnel step it marks, properties, where it is sent |
| `edge-states.md` | one screen | candidates: every row of `onboarding.md` and `core.md` | empty, loading, error and offline behaviour, each found or not found |
| `psychology.md` | one screen | candidates: every row of `onboarding.md`, `paywall.md` and `cancel.md` | the technique, label READING, and the rows it rests on |
| `remote-control.md` | one thing a server can change without a release | candidates: every row of `experiments.md`, `paywall.md`, `products.md`, `server.md`, `notifications.md` and `ai.md`, plus every force-update, kill switch and server-rendered screen | what changes (price, trial, copy, flow order, feature on or off, content), who controls it (vendor or first party), whether App Review would see the same thing, the default the binary ships |
| `store-risk.md` | one pattern App Review rules on | candidates: the risk checklist below, each item checked against the area files | the guideline number and wording in a short phrase from Apple's current App Review Guidelines (fetched this run, URL and date), what the rival does, the rows it rests on, and whether it is visible to a reviewer or only after review |

### Risk checklist

Worker 6 checks every item and writes a row or "not one" for each:

- Price prominence: the charged amount and its period against the size and place of words like free, trial or discount.
- Trial length in copy against the trial on the product.
- Countdowns, scarcity and "last chance" claims, and whether the offer really ends.
- Offers shown on paywall dismiss, on cancel, or on delete.
- Rating or review prompts before the first real use of the core loop.
- Prices or trials that vary per user from a server, and whether the listing shows them.
- Features or flows a remote flag can hide, reveal or reorder.
- Review mode, debug, override or "pretend paid" switches in the release build.
- The privacy label and every privacy manifest against the SDKs shipped and what they collect.
- Tracking without the tracking prompt, or before it is answered.
- Social proof figures against the listing's own counts.
- Links or steering to a web checkout.
- Account creation without an in-app deletion path.
- User generated content without report, block or moderation.
- Other apps' names in the listing metadata.
- Near copies of the same app under other sellers.
