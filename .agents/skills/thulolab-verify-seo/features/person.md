# The person it is for

## Sub-features

Hold every part to two things the reader can point at: a sentence about their own life, and a sentence saying what the part changes for them.

## How to get to it (user POV)

Give the spoken text to someone new with the question in step 10 of VERIFY.md. Save the answer as `person-1.json` in the readings folder and run the record command.

## Driving it with verify.py

Run the helper. The log holds two public runs side by side: "accepted" ends with exit 0, and "planted" is the same page with a helping sentence that is not in it. It ends with exit 1 and names `person:`. Then check the test "each part shows the reader's own life and says how it helps them". It plants a story with no help, help with no life, one sentence used for both, "nothing" as the change, a missing file, the writer as reader and another revision.

## Gotchas

The script proves that the words stand in that part. It cannot tell whether they help. Read the `now` answers yourself: the same sentence for every part means the reader was polite.

A question such as "does this part help you?" gave the same marks to a page an owner had turned down and to its rewrite. Keep the demand for exact words.

A part under 40 words, a part with only an emergency number, and quiz answers are skipped. Check that three numbered answers are skipped and two are not.
