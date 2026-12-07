# Depth

Step 6 of [SKILL.md](SKILL.md). The function map says where every function belongs. Depth says which of the rival's own functions were actually read, and reads more of them until the target set at intake is met. A function that was only placed by module counts as placed, never as read.

## The function index

Built once, by the lead, with a script kept in `<store>/tools/`, before the first depth pass. One TSV per kind, keyed by executable and function address, saved under `<store>/inventory/index/`:

| File | One row per | From |
|---|---|---|
| `strings.tsv` | string a function references | REA string xrefs, or the pseudocode text |
| `constants.tsv` | numeric literal a function compares or stores, other than 0, 1 and -1 | the pseudocode text |
| `calls.tsv` | callee a function calls, by name when one is known | REA call graph, or the pseudocode text |
| `modules.tsv` | function and the module or type it belongs to | the function map |

Workers filter these files by address. They open pseudocode by its exact path, one function at a time. A folder of pseudocode is never listed, searched or globbed whole: in a large app it holds hundreds of thousands of files and one search fills the context.

## Verdicts

Every function a worker reads ends with one verdict in `functions.csv`'s `depth` column and one in its pass table:

| Verdict | Meaning |
|---|---|
| `read` | Every line read. The row names what it decides: a **rule** (a condition that changes what the user gets), a **state machine** step, a **constant** that sets a limit, time or price, or **none** |
| `triaged` | Opened and recognised as a member of a look alike cluster, without reading to the end. Names the cluster |
| `placed` | Assigned a module and a flow only |

Read coverage is the count of `own` functions with `read` whose row names a rule, a state machine step or a constant, over all `own` functions. The README count table carries it on its own row beside the function map.

## Ranking a pass

1. Take every `own` function not yet `read`.
2. Score each from the index: product strings referenced (user facing copy, keys, event names, hosts), distinct constants, compares and branches, and callees that are product code. Weight strings and constants above call count.
3. Drop **boilerplate** before ranking: compiler generated conformances and witnesses, encoding and decoding glue, equality and hashing, view body builders with no branch, and third-party code the function map placed under `own` by an address range. Keep one member of each boilerplate cluster in the slice so the cluster is seen once and the rest are `triaged` with its name.
4. Sort by score and set a **cut** so the pass fits the time and credit budget of intake. Write the ranked list and the cut to `<store>/tools/depth-<pass>/ranked.tsv`.
5. Slice the list above the cut by module, one slice per worker, so each worker reads related code.

Everything below the cut stays unread and the README says how many.

## Running a pass

Dispatch one worker per slice, each started with a fresh context window and given: this file, [EVIDENCE.md](EVIDENCE.md), its slice, the index path, ERRATA.md, and the line. Each worker:

1. Reads its slice top down, one function at a time, following closures, continuations and callees that hold the logic. A callee read goes in the table too.
2. Writes `depth/<pass>-<worker>.md`: one section per module listing every screen, rule, constant, timer, limit, stored key or file, notification, event, server call, experiment arm and decision found, each with its address and label. A finding not already in an area file or ERRATA.md is marked NEW, and its row is added to the area file that owns it.
3. Keeps a Progress section at the top of that file: done, remaining in order, and the next address. The first row is on disk early, and the file is appended after every batch of rows, so a worker that stops leaves its state on disk.
4. Ends with counts: slice rows, read, triaged, not opened, with a rule, state machine or constant, NEW findings.

A worker that dies or hits a rate limit is relaunched with a fresh context window and a resume list: the remaining addresses from its Progress section. The lead never re-dispatches finished addresses.

## Corrections

A finding that contradicts an earlier row goes in `ERRATA.md` with both citations and which reading has the stronger evidence. The earlier row gets a pointer to the erratum and keeps its text. A contradiction neither reading settles stays open in ERRATA.md under "Still unknown" with the read that would settle it.

## Done

A pass is done when every slice has its counts, every NEW finding is in its area file, and the README shows read coverage after the pass and the count below the cut. The step is done when read coverage meets the target set at intake, or the owner stops it and the README names what stayed unread.
