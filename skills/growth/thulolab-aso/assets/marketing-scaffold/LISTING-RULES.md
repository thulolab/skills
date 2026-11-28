# How <app> chooses listing words

Every listing word is chosen from data. Nothing goes in because it sounds right.

## The brand

Whether the brand sits in the name is a per-app decision recorded in config.md (`Brand in name`) and decisions.md. Brand queries stay out of every rank count (`Brand tokens` in config.md).

## What a word needs before it goes into a field

Write all four down, dated, in the draft's RECOMMENDATIONS.md and the baseline snapshot:

1. Demand: Apple autocomplete suggests the search in that store (`copilot.py keywords hints`), or Apple's top-500 list carries it (respectaso `get_top_search_terms`). RespectASO popularity alone is an estimate; say so when it is the only number.
2. Competition: RespectASO difficulty, the number of top-50 apps whose name starts with the search, and the top app's rating count in that store.
3. Our current position for it (iTunes Search API, depth 200), stored in metrics/ranks.csv.
4. Fit: the app really does it. No kids words without a Kids category, no "free" or prices in names, no feature the app lacks.

## Where each word goes

- Name (30): the search with real demand and 0 to 2 name rivals first, then the next best search.
- Subtitle (30): the next searches, and words that pair with the name words into scored phrases.
- Keyword field (100): single words that complete scored phrases with the name and subtitle. No word repeated across the three fields. No plural of a word already present unless the plural is what people type.
- Seasonal words go in the keyword field and In-App Events, never in a name.
- When no tested word fits the spare characters, leave them empty and say so.

## After a change ships

- Read every targeted search in every changed store the day before release, then weekly.
- A change in many stores at once reads as "the release". To learn what one change does, change one store and keep a comparable store unchanged.
- Track ratings per store weekly. Ratings are the other half of rank.

## Sources, strongest first

1. Apple: top-500 popularity, autocomplete, the App Store Connect funnel, iTunes Search API ranks.
2. RespectASO: difficulty, saved history, coverage scans. Its popularity is an internal estimate below Apple's cut.
3. Outside write-ups: ideas to test, never a reason on their own.
