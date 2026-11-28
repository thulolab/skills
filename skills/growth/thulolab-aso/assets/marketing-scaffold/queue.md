# Queue

Pending approvals: actions that need the owner's yes. Remove an entry when it runs or is abandoned, so the file stays short.

Entry format:

```markdown
### Q001 · queued YYYY-MM-DD · fence: publishes
**Effect in plain language**: what changes and who sees it.
**Command**: the exact runnable command, with no placeholder left to fill in.
**Preconditions**: what must still be true when it runs.
```

Check the preconditions again right before running an approved entry. A stale entry is re-planned, never run on trust. Outreach sends are logged here as the next Q number with the date, the route and the outcome.

None queued.
