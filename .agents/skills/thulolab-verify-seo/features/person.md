# The person it is for

## Sub-features

Hold every type of page to what its reader came for:

- the page answers the question its title makes people ask, and leaves at most one decision open,
- a part with a quotation shows the reader's own life and says how it helps them,
- any other part gives them something to do, choose, say, find or stop worrying about,
- `--ask` prints the question and names the parts that need an answer.

## How to get to it (user POV)

Run `check-article.mjs article.md --ask` and give the output to someone new in a clean session. Save the answer as `person-1.json` in the readings folder, add the `--hash` result as `text`, and run the record command (step 11 of VERIFY.md).

## Driving it with verify.py

Run `verify.py person`. The log holds three public runs of one page: one that passes, one that claims help the page does not hold, and one with an answer that is not on it. The last two end with exit 1 and name `person:`. `question.txt` in the proof folder is what a reader would get for the short workshop draft, which has no qualifying parts. The three record runs use the basil fixture.

Then check these tests in the log: "each part shows the reader's own life", "a part without a quotation gives the reader something to use" on the basil fixture, "a page answers what the reader came for", and "the question names every part". Between them they plant a story with no help, facts with no use, "nothing" as the result, two open decisions, a missing file, the writer as reader and another revision. "a sentence the reader could not decide after stands on the page" and "words that stand on the page and are too short are refused for their length" plant the other two.

## Gotchas

The script proves that the words of `answer`, `use`, `mine`, `helps` and each `open` quote stand on the page, with 25 characters or more in the first four. Shorter words that do stand there are refused for their length, not as missing. It cannot tell whether the words help. Read the `now` answers yourself: the same sentence for every part means the reader was polite.

A question such as "does this part help you?" gave the same marks to a page an owner had turned down and to its rewrite. Keep the demand for exact words.

Readers find small things to be undecided about on good pages too. That is why one open decision passes and two do not. Do not raise the limit, and read the one that passed.

Use the parts printed by `--ask`. A section needs 40 counted words. A quotation marker plus 40 words of the author's own prose triggers `[life]` and distinct `mine` and `helps` excerpts. Other listed parts take `use`. Three bold numbered items or three numbered questions trigger the quiz exclusion. A recognized emergency number anywhere in an unquoted section excludes it.
