# Areas

Five workers, one section each. A worker gets its whole section plus the shared rules here.

## Rules for every area

- One file per area in the research folder, named as in the table, holding one table.
- **Unit** is what one row is. **Denominator** is the count of units, read from the named inventory file of [DECODE.md](DECODE.md) before any row is written.
- Write the count at the top of the file as rows over denominator. A unit left without a row gets a row labelled UNKNOWN with each rung tried ([EVIDENCE.md](EVIDENCE.md)).
- When the rows pass the denominator, the denominator route missed something: fix the route, record the new figure and say so.
- Server-driven content (a remote paywall, a remote config value, a push sent from a server) is one row naming what the client fetches and from where, plus an open device check.
- Every row carries a label and its evidence. Quote at most a short phrase of the rival's copy.

## Worker 1: first run

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `onboarding.md` | one screen, in order | view types and storyboard scenes in the onboarding modules (`types`, `screens`) | what it shows, what it asks, the control that advances, the next screen, the event it fires |
| `questions.md` | one question | question keys in the onboarding string tables (`resources`) | the wording in a short phrase, every answer, where the answer is stored, what later reads it |
| `permissions.md` | one permission | usage description keys and capability entitlements (`plists`, `entitlements`) | the system prompt, the screen that primes it, its place in the flow, what happens on deny |
| `sign-in.md` | one sign-in method | auth frameworks, sign-in entitlements and callback URL schemes (`macho`, `entitlements`, `plists`) | provider, where it is offered, what is required, guest path, account deletion path |
| `copy.md` | one string table | every `.strings` and `.xcstrings` file (`resources`) | key count per language, the screens it serves, voice in one line, three short samples |
| `edge-states.md` | one screen from `onboarding.md` or the core loop | no mechanical denominator: the screen lists of this run | empty, loading, error and offline behaviour, each found or not found |
| `psychology.md` | one screen from `onboarding.md`, `paywall.md` or `cancel.md` | the row counts of those three files | the technique, label READING, and the rows it rests on |

## Worker 2: money

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `products.md` | one product id | `.storekit` files and product id strings (`resources`, `strings`), checked against the live listing's in-app purchases | period, trial, price in the binary, live price with the date read, family sharing |
| `paywall.md` | one placement | call sites of the paywall vendor's present or register call (`xrefs`) | trigger, what the user has seen by then, variant, products shown, close and restore controls |
| `entitlements.md` | one gated feature | call sites of the entitlement check (`xrefs`) | the feature, free limit, what the gate shows |
| `cancel.md` | one cancel, downgrade or win-back path | manage-subscription, offer and win-back call sites and string keys (`xrefs`, `resources`) | entry point, each step, the offer made, what happens after expiry |
| `experiments.md` | one flag or experiment key | keys read through the remote config or flag getter (`xrefs`), plus bundled defaults files (`resources`) | default, where it is read, what it changes |
| `markets.md` | one localization | `.lproj` folders and string catalog languages (`resources`) | completeness against the base language, region-gated features, per-region price notes |

## Worker 3: coming back

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `notifications.md` | one notification kind | local notification construction sites (`xrefs`) and push categories (`plists`, `strings`) | trigger, copy in a short phrase, schedule and frequency, deep link, the gate that silences it |
| `retention.md` | one loop (streak, score, goal, reminder, collectible, report) | no mechanical denominator: every model type and store key that persists a count or date (`types`, `strings`) is checked for a loop | trigger, reward, cadence, what breaks it, what repairs it |
| `churn.md` | one lapse signal | call sites that read last-open, inactivity or expiry (`xrefs`) | the signal, the threshold, the response |
| `word-of-mouth.md` | one share, invite, referral, gift or review prompt site | share sheet, review request and referral call sites (`xrefs`) | trigger, what is shared, the reward, the link format |
| `surfaces.md` | one system surface | `.appex` targets, App Intents metadata, URL schemes, associated domains (`targets`, `plists`, `entitlements`) | kind (widget, Live Activity, intent, Watch, App Clip, Focus filter, deep link), what it shows or does, the data it reads |
| `support.md` | one help or contact path | support SDKs, mail and help URLs (`macho`, `strings`) | where it is offered, the channel, what data is attached |

## Worker 4: machine room

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `stack.md` | one framework or SDK | `Frameworks/`, linked libraries and recovered third-party module names (`targets`, `macho`, `strings`) | job, version if readable, the calls the app makes into it |
| `events.md` | one analytics event name | strings reaching each SDK's track call (`xrefs`); say so when only a pattern search over `strings` was possible | SDK, properties, the screen or action that fires it |
| `paywall-tracking.md` | one paywall or purchase event | the subset of `events.md` fired from `paywall.md` and purchase code, plus vendor delegate callbacks (`xrefs`) | the funnel step it marks, properties, where it is sent |
| `server.md` | one host or endpoint path | URL, host and path strings (`strings`) | method if readable, auth, what is sent, what comes back, what is decided on the server |
| `data.md` | one store | model files, database schemas, defaults keys, keychain items, App Group files (`resources`, `strings`) | fields, what syncs, what survives sign-out |
| `ai.md` | one model, AI endpoint or bundled prompt | model files and AI hosts (`resources`, `strings`) | on device or cloud, what it is fed, what it returns, where the result shows |
| `privacy.md` | one privacy manifest or tracking surface | `PrivacyInfo.xcprivacy` files and the tracking usage key (`resources`, `plists`) | data types declared, tracking domains, the tracking prompt and its place, the live privacy label beside it |
| `design-system.md` | one font, named colour, sound, haptic pattern or animation file | font, sound, haptic and animation files and named colours (`resources`, `assets`) | where it is used, described in words |

## Worker 5: core mechanism

| File | Unit | Denominator from | Each row holds |
|---|---|---|---|
| `core.md` | one capability of the thing the rival is bought for | no mechanical denominator: every non-onboarding, non-paywall view type (`types`) and every extension (`targets`) is assigned to a capability or to another area | what the user does, what the app does, the APIs and entitlements that carry it, limits and modes, device or server |
| `extensions.md` | one extension | `.appex` targets (`targets`) | extension point, its job, what it shares with the app and how |

The lead writes worker 5's capability list at intake from the listing's description and screenshots, and the worker extends it from the binary.
