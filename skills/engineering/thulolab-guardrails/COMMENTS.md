# Comments

Zero comments in authored Swift, TypeScript, Python and shell. This is stricter than the upstream `no-comments` skill, which keeps licence headers, vendor surprises and public API docs. Here those go in names, types, tests, an ADR or an issue. Read `.agents/skills/no-comments/SKILL.md` (pstack, user-invoked), or call the Skill tool with `pstack:no-comments` where that file is missing, for the upstream sweep, then finish with the rules below.

## no-comments

What counts: `//`, `///`, `/* */` and `// MARK:` in Swift and TS, and `#` in Python and shell. In Python a docstring or any bare string statement counts too, because it is a comment in disguise: ast-grep matches an expression statement whose only child is a string. ast-grep reads the syntax tree, so `//` or `#` inside a string, a heredoc, `${var#prefix}`, a multi-line string, a raw string or a TypeScript template literal is text, not a comment.

Two exempt lines, nothing else: a shebang on line 1 (`#!/usr/bin/env swift`, `#!/usr/bin/env node`, `#!/bin/sh`, `#!/usr/bin/env python3`), and line 1 of a file named `Package.swift` (or `Package@swift-X.swift`) that starts with `// swift-tools-version`. The same text on line 2, or in another file, fails. Python and shell are checked in `*.py`, `*.sh`, `*.bash` and in extensionless files whose line 1 is an `sh`, `bash` or `python` shebang. A `venv`, `.venv` or `site-packages` folder is exempt.

Exempt by path only, and only for files no agent authors (installed upstream skills under `.agents` and `.claude/skills`, `.thulolab`, `skills-lock.json`): files matching the built-in exempt list or `exempt` in config. A header that says "generated" or "do not edit" exempts nothing in source files, because one line would switch every rule off. Generated code lives at a path on the list (`*.generated.swift`, `*.gen.ts`, `Generated/**`). See [FILE-BUDGET.md](FILE-BUDGET.md#file-budget) for the list.

Known parser gap: a Swift regex literal such as `/\/\//` is mis-parsed and its `//` is reported as a comment. The case `swift-regex-literal` in `tests/` pins this. Write the pattern with extended delimiters, `#/\/\//#`, or build it from a string.

### How to say it without a comment

Name it. A comment above `let n = 3` that says "retry three times" becomes the name.

```swift
let maxRetries = 3
```

Type it. A unit in a comment is a missing type: `let timeout = 30` with "seconds" written beside it becomes a `Duration`.

```swift
let timeout: Duration = .seconds(30)
```

Test it. A comment that states a rule ("never go back to idle") is a test that has not been written.

```swift
@Test func finishedStaysFinished() {
    let (state, effects) = reduce(.finished, .restart)
    #expect(state == .finished)
    #expect(effects.isEmpty)
}
```

Make the wrong thing unrepresentable. A comment that says "only valid after login" is an enum case that carries the session.

```ts
type Session = { kind: 'signedOut' } | { kind: 'signedIn'; token: string };

export const tokenFor = (session: Session): string | null =>
  session.kind === 'signedIn' ? session.token : null;
```

### Where the reason goes

Sort each comment you meet into one of four kinds, then act.

| Kind | Meaning | Action |
|---|---|---|
| Tautology | repeats the code | delete |
| Stale | no longer true | delete |
| Excuse | explains a hack | delete, file one issue per hack labelled `needs-triage` |
| Decision | says why it is built this way | delete, write an ADR in `docs/adr/` |

Vocabulary the code leans on goes in the repo's `CONTEXT.md` glossary. A constraint you cannot change, such as an SDK quirk, becomes a wrapper type with a descriptive name plus a test that fails when the quirk goes away.

Completion criterion for a sweep: `scripts/thulolab-check --all` reports zero `no-comments` rows for the files you touched, and each deleted Excuse or Decision has an issue or ADR link in the commit message.

## no-suppression

Why: ast-grep honours a trailing `ast-grep-ignore` directive and hides the finding on that line, including the comment finding itself. A suppression is an escape hatch, and this pack has none. The check greps every Swift and TypeScript file for the token and fails on any hit. ESLint inline directives are disabled in the config, and every comment is already a `no-comments` hit.

A force unwrap with the directive after it on the same line is hidden from ast-grep, and still reported here as `no-suppression`.

Fix the code the directive was hiding. A rule that is wrong for your repo is changed in this pack, for every repo, after review.
