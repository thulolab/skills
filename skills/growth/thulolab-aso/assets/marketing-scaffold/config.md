# App config

This app's own identity and per-app decisions. Static: bump `**Version**` by hand when a new version starts, at the same moment `MARKETING_VERSION` is bumped in the Xcode project. A line still reading `TODO` is an open decision. The ios-aso-copilot skill (if installed) refuses to guess an App ID or Version that reads `TODO`.

**App ID**: TODO the App Store Connect app id (`asc apps list` shows it)
**Version**: TODO the version being worked on, for example 1.0.0
**Bundle ID**: TODO
**Provider Token**: TODO from App Store Connect, App Analytics, Campaigns
**Brand tokens**: TODO words excluded from every rank calculation, comma separated
**Brand in name**: TODO out or in, with the date and the data behind the choice. Decide before the first listing and record it in decisions.md.
**Positioning**: TODO one line saying what the app is first and what comes later
**Paid acquisition**: none unless the owner writes otherwise here, with the date
**Studio contact**: TODO email and contact name used on every account and form
**Team voice**: TODO the wording used in posts and pitches, matched to the website, for example a small team of two saying "we" and never "solo developer"
**Rating prompt**: TODO the moment the app asks for a rating, owned by the owner
**Quote sources**: TODO verified sources for any quoted text, or `none`
**Posting windows**: TODO local posting times per audience, from Buffer's studies

**ASC release profile**: TODO the asc profile name for releases and metadata
**ASC analytics profile**: TODO the asc profile with the Admin key for analytics reports (names are case sensitive; check `asc auth status`)
**ASC vendor number**: TODO covers the whole developer account, so filter sales rows by the app's Apple Identifier
**ASC analytics requests**: TODO ONGOING id and ONE_TIME_SNAPSHOT id, created once

**Apple Ads profile**: TODO optional `asc ads` profile name
**Apple Ads account**: TODO optional numeric id
**Apple Ads genres**: TODO Apple's spelling of the app's categories, for example GAMES, LIFESTYLE
**Apple Ads topic words**: TODO substrings used to keep head terms that matter
**GA4 Property ID**: TODO optional numeric property id
**GA4 Credentials**: TODO optional service account path; leave unset when application default credentials are configured
**RevenueCat Project ID**: TODO optional
**Never publish**: TODO regular expressions separated by `;` for what must not leave the repository, or `none`

**RespectASO app id**: TODO one RespectASO app per keyword history
**Shipped locales**: TODO store locales the app ships, comma separated
**Tracked countries**: TODO storefront codes followed in RespectASO
**Search Console properties**: TODO for example sc-domain:example.com
**Bing sites**: TODO full site URLs
**GA4 properties**: TODO host=propertyId pairs
**Keychain items**: TODO service names holding API keys, for example bing-webmaster-api
**Site repo**: TODO path or URL of the website repository
