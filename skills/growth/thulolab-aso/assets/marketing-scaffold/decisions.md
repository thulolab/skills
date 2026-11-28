# Decisions

Append-only, newest last, never reordered. A reversal is a new entry that names what it supersedes.

Entry format:

```markdown
## YYYY-MM-DD · short title
**Evidence**: figures with provenance tags such as [live:itunes-search-api@YYYY-MM-DD], [store:file#row], [web:url@YYYY-MM-DD], [user:@YYYY-MM-DD]
**Supersedes**: the earlier entry or statement this reverses, or none
```

Record every owner override of the data as its own entry, with the data it overrode.
