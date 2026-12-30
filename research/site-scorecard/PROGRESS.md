# Progress checkpoint

**The review is finished.** Start at [HANDOFF.md](HANDOFF.md). To confirm the state, run `python3 -IB tools/check_pub.py`, which reports `problems 0` for all 37 publications. Assignments and rules are in [tools/READING-BRIEF.md](tools/READING-BRIEF.md).

## State

- Sources: all 37 publications have every page image from the original publication (1,066 pages). Working copies are in `/private/tmp/claude-501/s/806894080661/scratchpad` and can be rebuilt with `tools/fetch_depatis.py` and `tools/build_corpus.py`.
- Claim index: 852 entries across 37 publications, equal to the earlier review's count.
- First reading: one reader per batch, writing `ledger/<publication>/`, `calc/<publication>.py` and `patents/<publication>.md`. Complete.
- Second reading: four new readers, writing `review/<publication>.jsonl`. Complete. Their corrections are in `review/applied/`.

## Numbered files

Read `claims.001-of-002.jsonl` and `claims.002-of-002.jsonl` as one ledger in that order. The same convention applies to reviews, generated Markdown tables and [CSV exports](exports/README.md). Keep the header once when combining CSV parts. Each part ends at a complete record.

Run these commands from `research/site-scorecard/`. After adding a new ledger or review, run `python3 -IB tools/parts.py` before rebuilding. For corrections to existing ledgers use `tools/apply_review.py` with a corrections file keyed by row ID. Keep the numbered set complete. The readers reject a missing part or a mix of numbered and unnumbered files.

## Rerun the checks

| Command | Proves |
|---|---|
| `python3 -IB tools/test_parts.py` | Checks byte limits, record boundaries, missing parts, rewrites and reproducible CSV exports |
| `python3 -IB tools/check_pub.py` | Every page, claim and sheet has a row |
| `python3 -IB tools/audit_opened.py <transcript folder>` | Every page image was opened, from the session's own records |
| `python3 -I calc/<publication>.py` | The recalculated numbers |
| `python3 -IB tools/merge_ledgers.py` | Rebuilds the CSV parts and index and prints the totals |
| `python3 -IB tools/build_reports.py <family file> <corpus folder>` | Rebuilds the generated tables |
| `python3 -IB tools/review_totals.py` | The second reading counts below |

## Batches

| Batch | Publications | Pages |
|---|---|---:|
| A | US20200394200A1 | 57 |
| B | US10970294B2 | 55 |
| C | US9031929B1, US9760641B1 | 22 |
| D | US9002832B1, US9195944B1, US7533092B2 | 33 |
| E | US20140280011A1, US9767157B2, US8442984B1, US20200050707A1 | 48 |
| F | US8682892B1, US10055467B1 | 35 |
| G | US9684697B1, US20120117061A1 | 33 |
| H | US20230350956A1, US11714871B2 | 37 |
| I | US11354342B2, US20240338396A1 | 37 |
| J | DE212024000601U1 | 68 |
| K | US20260390542A1, US12792646B1 | 54 |
| L | US12536233B1, EP4841478A1 | 58 |
| M | US20250315609A1 | 65 |
| N | US20260119564A1 | 66 |
| O | US12737353B1 | 51 |
| P | US12783591B1 | 64 |
| Q | US20230394086A1, US9691083B2 | 38 |
| R | US20130046584A1 | 42 |
| S | US10146876B2, US12174903B1, US11720576B1 | 57 |
| T | US12189697B2 | 29 |
| U | US12298986B2 | 45 |
| V | US7562304B2 | 72 |

## Second reading

| Publication | Rows read again | Confirmed | Corrected | Ambiguous |
|---|---:|---:|---:|---:|
| DE212024000601U1 | 71 | 71 | 0 | 0 |
| EP4841478A1 | 45 | 43 | 1 | 1 |
| US10055467B1 | 58 | 58 | 0 | 0 |
| US10146876B2 | 49 | 46 | 1 | 2 |
| US10970294B2 | 62 | 58 | 3 | 1 |
| US11354342B2 | 33 | 33 | 0 | 0 |
| US11714871B2 | 57 | 57 | 0 | 0 |
| US11720576B1 | 45 | 45 | 0 | 0 |
| US12174903B1 | 50 | 47 | 3 | 0 |
| US12189697B2 | 39 | 38 | 1 | 0 |
| US12298986B2 | 74 | 74 | 0 | 0 |
| US12536233B1 | 60 | 59 | 1 | 0 |
| US12737353B1 | 101 | 95 | 6 | 0 |
| US12783591B1 | 92 | 84 | 4 | 4 |
| US12792646B1 | 36 | 36 | 0 | 0 |
| US20120117061A1 | 37 | 37 | 0 | 0 |
| US20130046584A1 | 49 | 49 | 0 | 0 |
| US20140280011A1 | 42 | 42 | 0 | 0 |
| US20200050707A1 | 48 | 47 | 1 | 0 |
| US20200394200A1 | 89 | 81 | 8 | 0 |
| US20230350956A1 | 65 | 61 | 4 | 0 |
| US20230394086A1 | 34 | 32 | 1 | 1 |
| US20240338396A1 | 31 | 30 | 1 | 0 |
| US20250315609A1 | 45 | 42 | 3 | 0 |
| US20260119564A1 | 88 | 83 | 2 | 3 |
| US20260390542A1 | 40 | 39 | 1 | 0 |
| US7533092B2 | 42 | 41 | 1 | 0 |
| US7562304B2 | 95 | 93 | 2 | 0 |
| US8442984B1 | 60 | 56 | 3 | 1 |
| US8682892B1 | 47 | 46 | 0 | 1 |
| US9002832B1 | 42 | 39 | 3 | 0 |
| US9031929B1 | 38 | 38 | 0 | 0 |
| US9195944B1 | 36 | 35 | 1 | 0 |
| US9684697B1 | 62 | 62 | 0 | 0 |
| US9691083B2 | 40 | 38 | 1 | 1 |
| US9760641B1 | 36 | 36 | 0 | 0 |
| US9767157B2 | 37 | 37 | 0 | 0 |
| Total | 1975 | 1908 | 52 | 15 |
