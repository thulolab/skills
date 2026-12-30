# Claim mapping

How the planned scorecard compares with the claims. **This is a reading aid for a lawyer, not legal advice.** It clears nothing and says nothing about infringement.

Status is what Google Patents showed. A claim can be amended, lapse or be interpreted in ways this review cannot judge.

## The main correction

The earlier research relied on plain text output because the Siteimprove claims in the set need a graphic or a role filter. That holds for the two Siteimprove publications in the set, with one gap: grant claims 11 and 18 need role filters and no score display.

**It does not hold for the family.** Two sibling grants have claims with neither limit:

| Claim | Needs | Does not need |
|---|---|---|
| US10860594B2, 11 | SEO, accessibility and quality sub-scores joined into one quality score, SEO split into technical, content and mobile, shown in a user interface | A graphic, a role filter |
| US10860594B2, 15 | The same three sub-scores joined into one score, plus fixes shown with difficulty values | A graphic, a role filter |
| US10860594B2, 19 | The same joined score, with WCAG level A and AA sub-scores | A graphic, a role filter |
| US10963470B2, 14 | The same joined score, with WCAG level A, AA and AAA sub-scores | A graphic, a role filter |

What these four share is **one combined score made from SEO, accessibility and quality sub-scores**. The plan produces no combined score, and that difference matters more than plain text does. Whether it is enough is a question for a lawyer.

US10963470B2 claims 8 and 10 cover a combined score with, in one case, stored history and, in the other, a point gain for each fix. Claim 1 includes Boolean and proportional checks in a weighted hierarchy. All three build a combined score.

These sibling claims were read from Google's text, not the original pages.

## Planned features against claims

| Planned feature | Closest claims | What the claim also needs | Difference today |
|---|---|---|---|
| Pass share for Technical and Content | US10963470B2, 1 | Weighted hierarchy, one combined score, graphical elements | No combined score |
| Points gained by a fix | US10963470B2, 10; US20200394200A1, 21 and 45 | A combined or displayed score with a graphic | Shown per category, text only |
| Severity and priority | US20200394200A1, 36 and 46 | A text score and a graphic of it on one screen | No graphic |
| Comparison of two builds | US10970294B2, 1 and 7; US20200394200A1, 43 and 47; US10963470B2, 8 | A history graph, or stored scores with a combined score | Two values in text |
| Owner shown for each task | US10970294B2, 11 and 18; US20200394200A1, 44 and 48 | Controls that filter by editor and developer | A label, no filter. **Do not add one without advice** |
| Results by page type | US20130046584A1, 1 | A network search for performance data by page type, then analysis to optimize a type. The application is abandoned | Close in substance |
| Branded share | US9031929B1; US9760641B1 | A site score from all query counts, and in the second, ranking results by it | Two counts shown, no site score |
| Link review share | US9002832B1, 1, 3, 22 | Quality groups, a threshold, a low quality class for the site | Counts and coverage, no threshold or class |
| AI answer audit | US12189697B2; US20260390542A1; US12792646B1 | Running the answer engine | Observes answers only |
| Checks on a drafted article | US20250315609A1, 1, 11, 17 and grant US12801842B2 | Several model drafts, signals, choosing one | Not in the plan |
| Conversion or traffic forecast | US9691083B2, 7 and 15; US10146876B2, 1 | A forecast or predicted rank | None. The plan forbids it |

## Changes that would bring the design closer to a claim

- One overall score, above all one that joins SEO, accessibility and quality
- A gauge, ring or bar for the score, or a history chart
- Tabs or filters for editor and developer
- A difficulty value beside each fix
- A predicted rank, or a "what if" screen that estimates one
- A site quality score made from a branded query ratio

## Questions for a lawyer

1. Does leaving out a combined score keep the design outside US10860594B2 and US10963470B2?
2. Is terminal or JSON output a "user interface" under those claims?
3. Do two separate category scores, printed together, amount to a combined score?
4. Which of these grants are in force, and in which countries?
