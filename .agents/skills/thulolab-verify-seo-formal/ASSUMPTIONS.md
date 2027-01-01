# What the proofs take on trust

| Name in the registry | Taken on trust | Guarded by |
|---|---|---|
| csv-adapter, json-adapter | `scripts/assurance/<area>.py` reads each file into the record the proof talks about | tests with broken numbers, repeated fields, NaN, missing cells and long decimals |
| calendar-ordinals | Python counts calendar days correctly | tests with a short, repeated and broken period |
| dafny-verifier | Dafny 4.11.0 and its Z3 accept only true statements | pinned archive with a checksum |
| dafny-python-translation | the generated Python does what the proved source says | planted faults in the real script, random exports |
| python-runtime | Python 3.9 or newer runs it as written | installed-copy test on each Python found |
| tlc-explores-all | TLC visits every state within the bounds | pinned jar with a checksum, state count pinned in the registry |
| run-store-correspondence | `runs.mjs` orders and prunes as the proved rule does | every list of up to 4 runs compared by `prove-seo.mjs correspondence` |
| one-writer-lock | one scorecard at a time writes for a site | `lock` in `store.mjs`, covered by tests only so far |
| atomic-rename, fsync-durable | a rename on a local disk happens whole or not at all, and synced data survives | the file and its folder are synced before the run counts as stored |
| sha256 | two different files never share a digest | none |

A certificate also takes the export itself on trust. It shows who issued it nowhere.
