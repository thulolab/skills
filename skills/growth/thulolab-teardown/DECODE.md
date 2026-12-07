# Decoding a rival IPA

`<store>` below is the evidence store, `~/thulolab-research/<rival>/<version>` ([EVIDENCE.md](EVIDENCE.md)).

## Gates

Gate 1 runs at intake; gates 2 and 3 open step 2. A gate that fails stops the run and goes to the owner as a question, recommendation first.

1. **Decrypted.** An App Store binary is FairPlay encrypted and decompiles to noise. Every executable in the IPA (the app, each `.appex`, each framework) must show `cryptid 0`, or no `LC_ENCRYPTION_INFO` command at all:

   ```sh
   mkdir -p <store>/ipa <store>/inventory <store>/dumps <store>/pseudocode <store>/tools
   unzip -q <path>.ipa -d <store>/ipa
   find <store>/ipa/Payload -type f -perm +111 -exec sh -c 'otool -l "$1" 2>/dev/null | grep -q LC_ENCRYPTION_INFO && printf "%s %s\n" "$(otool -l "$1" | awk "/cryptid/{print \$2; exit}")" "$1"' _ {} \;
   ```

   Any line starting `1` fails the gate: ask the owner for a decrypted IPA of the same version. The owner supplies it; the teardown reads it.
2. **REA connected.** `binary_session` answers. If the REA tools are absent, ask the owner whether to install REA now. On a yes, install it with the `reverse-engineer-anything` skill's own setup guide, then ask the owner to restart the client.
3. **Ghidra bound, with checkpoints.** `binary_session` lists the `ghidra` candidate as available. If it says `not_configured`, ask the owner whether to install Ghidra. On a yes: `brew install ghidra` (12.2 or later), then in the `rea` MCP server's env set `GHIDRA_INSTALL_DIR` to `$(brew --prefix)/opt/ghidra/libexec`, `JAVA_HOME` to a full JDK 25 or later (`/usr/libexec/java_home -v 25+`) and `REA_GHIDRA_CHECKPOINT_DIR` to `~/thulolab-research/.ghidra-checkpoints`, and ask the owner to restart the client. REA reads that folder once at start, so it is one folder for every rival; it saves finished analysis, and a resumed run skips the import. Ghidra is the studio's engine because it is free.

Done when all three gates pass, with the `cryptid` lines saved to `<store>/inventory/00-preflight.txt`.

## Read with REA

Read the `reverse-engineer-anything` skill's SKILL.md and follow it; this section holds only the teardown's delta.

- **Ghidra, named.** Open every executable with `open_binary` and `provider_id: "ghidra"`, so auto routing never lands on another engine.
- **Static only.** Read files, metadata and pseudocode. The runtime tools (`observe_native_calls`, `observe_native_ui`, `capture_native_ui_scenario`) launch the target, so they stay out.
- **Raise the import deadline first.** Ghidra's import of a large app executable outlasts REA's default startup timeout. Before the first query, call `update_analysis_settings` with `changes: [{setting: "ghidra.startup_timeout_ms", action: "set", value: 3600000}]`. After a `provider_timeout`, raise it again, `close_binary`, then `open_binary`: later calls repeat the failure until then. A long call can also outlive the client's own tool deadline and move to the background: wait for its result, and never send it a second time.
- **Summary first.** Ask inventories with `detail: "summary"` and page the retained Evidence. Cite each claim's REA Evidence ID beside its label.
- **Other code.** A JavaScript bundle, a Flutter snapshot or managed code is the app's own code too, and in such an app the native executable holds mostly framework code. Follow the REA skill's reference for that format, and count its functions or modules in the function map.
- **One target at a time.** REA holds one active target per server, shared by every subagent. The lead owns `open_binary` and `close_binary`.

## Inventory (step 2)

The lead opens each executable in turn, runs every row on it and saves the result under `<store>/inventory/`. These files are the **file** denominators of [AREAS.md](AREAS.md).

| File | Route | Denominator for |
|---|---|---|
| `targets.txt` | `open_binary` on the IPA, `inspect_artifact` summary, `project_apple_application_graph` | executables, extensions |
| `plists/` | `open_bundle_resources`, then `inspect_plist` on each `Info.plist` | permission keys, URL schemes, background modes, extension points |
| `entitlements/` | `inspect_signature` on each executable | capabilities, App Groups, associated domains |
| `macho/` | `inspect_macho` summary with its `dependencies` and `imports` facets | linked frameworks, imported API |
| `sdks.txt` | `Frameworks/`, the `dependencies` facet and third-party module names in `strings` | the anchors of the sites denominators |
| `procedures-<exe>.csv` | `list_procedures` with `detail: "summary"`, then every page of its retained Evidence through `inspect_analysis_view` with `view: {kind: "native-inventory", offset, limit: 4000, fields: ["address", "value", "symbol"]}` until `coverage.exhausted`. Save as CSV with the header `address,name` | the function map |
| `types-<exe>.txt` | `analyze_swift_types`, `get_objc_classes`. These list only types whose names survive stripping; add the type, case and field names found in `strings` and say in the count table which source gave the figure | view types, state enums |
| `strings-<exe>.txt` | `list_strings` summary, every page; `strings -a -n 4` beside it | event names, endpoints, keys |
| `resources.txt` | `extract_artifact`: every `.strings`, `.xcstrings`, `.json`, `.plist`, `.storekit`, `.momd`, `.sqlite`, model, font, sound, animation and `PrivacyInfo.xcprivacy` file | copy, products, data, design system, privacy |
| `assets.txt` | `inspect_asset_catalog` | colours, images |
| `screens.txt` | `decode_interface_builder` on nibs and storyboards | screens built in Interface Builder |

How a feature works: `search_strings` for a UI phrase or API name, `xrefs` to its users, `analyze_function` on each, `get_call_graph` outward until the effect is reached. That chain is what TRACED means.

## Worker order

1. The lead runs the gates and the inventory, then opens the main app executable.
2. **Round one.** Workers 1 to 5 of AREAS.md run in parallel against the open target. They query it and leave `open_binary` and `close_binary` to the lead. Each returns the questions only an extension can answer.
3. **Extension round.** The lead opens each `.appex` executable in turn and dispatches one worker per extension, started with a fresh context window and given the same hand-off as round one plus the questions collected for it. That worker adds its rows to the area files that own them.
4. **Round three.** The lead reopens the main executable and dispatches worker 6, started with a fresh context window.
5. The lead builds the maps of [MAPS.md](MAPS.md) on the same open target. The binary stays open through step 6 and until step 10 of SKILL.md.

Every worker, in every round and in [DEPTH.md](DEPTH.md):

- Fixes its denominators and puts its first row on disk early, then appends after every batch, so a stopped worker leaves its state on disk.
- Keeps a Progress section at the top of its first area file: areas done, the next unit, and the units left in order.
- Runs its reads in the foreground and leaves the git tree as it found it: no `git stash`, `git reset` or `git checkout --`.

A worker that stops before its counts (a rate limit, a crash, a lost connection) is relaunched with a fresh context window and only the units left in its Progress section. The lead checks the files on disk first and never re-dispatches finished units.
