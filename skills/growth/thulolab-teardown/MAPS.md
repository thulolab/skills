# Maps

Step 5 of [SKILL.md](SKILL.md). The lead builds these after the area files exist, because every map row points at area rows.

## State machines: `machines/`

One file per **flow**. A flow is any sequence where what the user sees next depends on what happened before.

- **Denominator** (candidates): every enum in the app's own code whose cases name states, phases, steps or statuses (`types` inventory), plus every multi-screen sequence in the area files. Each enum is mapped into a machine file or listed in `machines/README.md` as "not a machine" with the reason.
- **Each file**: a states table (state, the screen or surface, the data it carries), a transitions table (from, event, to, guard, effects, analytics event fired), and a Mermaid `stateDiagram-v2` of the same rows.
- **Labels**: a transition read from a decompiled switch is TRACED. One read from string order or naming is INFERRED and says so.
- Onboarding, sign-in, each permission, paywall and purchase, restore, cancel and win-back, and the core loop each have a file, even when the binary gives only part of it.

## Decision map: `decisions.md`

One row per **decision**: a branch that changes what a user sees, is charged, is sent or is allowed.

| Column | Holds |
|---|---|
| Decision | What is decided, in plain words |
| Inputs | Each flag, entitlement, date, counter, locale or answer it reads |
| Rule | The condition, with its constants |
| Outcomes | Each branch and what the user gets |
| Decided | On device or on the server |
| Where | Function address and the area row it belongs to |
| Label | TRACED when the condition was read from code |

- **Denominator** (candidates): every row of `experiments.md`, `entitlements.md`, `paywall.md`, `notifications.md` and `churn.md`, and every guard in `machines/`, has at least one decision row. The count is those rows covered over those rows total.
- A decision made on a server is one row with the inputs the client sends and an open device check.

## Function map: `functions.csv`

Columns: `executable,address,name,bucket,flow,label,depth`. `depth` is `read`, `triaged` or `placed` ([DEPTH.md](DEPTH.md)); a row the maps step writes is `placed` until someone reads it.

- **Denominator** (file): every procedure in `<store>/inventory/procedures-<exe>.csv`, for every executable. For a JavaScript bundle or other non-native code, the function or module inventory REA reports for that format.
- **Bucket** is one of:
  - `own`: the rival's own code. `flow` names the area file or machine it serves.
  - `sdk`: third-party code. `flow` names the SDK from `stack.md`.
  - `system`: thunks, externals, compiler and runtime support.
  - `unassigned`: not yet placed.
- **Assign in bulk, with a script kept in `<store>/tools/`, in this order**: Ghidra's thunk and external metadata to `system`; demangled module names to `own` or `sdk`; the source path string a function references to its module; then address ranges between placed neighbours, labelled INFERRED.
- A stripped binary names few functions and auto-names the rest, so most `own` rows come from the last two routes. Say in `functions.csv` which route placed each row, through its label: CONFIRMED for a name or a referenced path, INFERRED for a range.
- Every `own` function behind a decision row, a machine transition or a TRACED claim is read with `analyze_function` and marked `read`. The rest of `own` is placed by module and waits for step 6.

Count it:

From the research folder:

```sh
python3 -I scripts/count_functions.py <store>/inventory functions.csv
```

The script prints, per executable, the procedures in the inventory, the rows in each bucket, the share placed by a CONFIRMED or TRACED route, the `own` rows by depth, and every inventory address with no row. It exits 1 while any address has no row or any row is `unassigned`. Copy its output into the README count table. The pseudocode read along the way stays in `<store>/pseudocode/`.
