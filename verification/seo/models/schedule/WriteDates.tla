---- MODULE WriteDates ----
EXTENDS Naturals, FiniteSets, TLC

CONSTANTS Runs, Files, MaxEdits

None == "none"
Hand == "hand"

VARIABLES text, journal, recorded, step, seen, left, edits, lost

vars == <<text, journal, recorded, step, seen, left, edits, lost>>

Init ==
  /\ text = [f \in Files |-> "start"]
  /\ journal = None
  /\ recorded = FALSE
  /\ step = [r \in Runs |-> "idle"]
  /\ seen = [r \in Runs |-> text]
  /\ left = [r \in Runs |-> Files]
  /\ edits = 0
  /\ lost = FALSE

Plan(r) ==
  /\ step[r] = "idle" /\ journal = None
  /\ seen' = [seen EXCEPT ![r] = text]
  /\ step' = [step EXCEPT ![r] = "planned"]
  /\ UNCHANGED <<text, journal, recorded, left, edits, lost>>

Begin(r) ==
  /\ step[r] = "planned" /\ journal = None
  /\ journal' = r
  /\ step' = [step EXCEPT ![r] = "holding"]
  /\ UNCHANGED <<text, recorded, seen, left, edits, lost>>

Record(r) ==
  /\ step[r] = "holding" /\ text = seen[r]
  /\ recorded' = TRUE
  /\ step' = [step EXCEPT ![r] = "writing"]
  /\ UNCHANGED <<text, journal, seen, left, edits, lost>>

Stale(r) ==
  /\ step[r] = "holding" /\ text # seen[r]
  /\ journal' = None
  /\ step' = [step EXCEPT ![r] = "ended"]
  /\ UNCHANGED <<text, recorded, seen, left, edits, lost>>

Refused(r) ==
  /\ step[r] = "planned" /\ journal # None
  /\ step' = [step EXCEPT ![r] = "ended"]
  /\ UNCHANGED <<text, journal, recorded, seen, left, edits, lost>>

Put(f, value, expected) ==
  /\ text' = [text EXCEPT ![f] = value]
  /\ lost' = (lost \/ (text[f] = Hand /\ expected # Hand))

Write(r, f) ==
  /\ step[r] = "writing" /\ f \in left[r]
  /\ text[f] = seen[r][f]
  /\ Put(f, r, seen[r][f])
  /\ left' = [left EXCEPT ![r] = @ \ {f}]
  /\ UNCHANGED <<journal, recorded, step, seen, edits>>

Stop(r) ==
  /\ step[r] = "writing"
  /\ \E f \in Files : IF f \in left[r] THEN text[f] # seen[r][f] ELSE left[r] = {} /\ text[f] # r
  /\ step' = [step EXCEPT ![r] = "undoing"]
  /\ UNCHANGED <<text, journal, recorded, seen, left, edits, lost>>

Finish(r) ==
  /\ step[r] = "writing" /\ \A f \in Files : f \notin left[r] /\ text[f] = r
  /\ journal' = None
  /\ recorded' = FALSE
  /\ step' = [step EXCEPT ![r] = "ended"]
  /\ UNCHANGED <<text, seen, left, edits, lost>>

Undo(r, f) ==
  /\ step[r] = "undoing" /\ f \notin left[r]
  /\ text[f] = r
  /\ Put(f, seen[r][f], r)
  /\ UNCHANGED <<journal, recorded, step, seen, left, edits>>

Undone(r) ==
  /\ step[r] = "undoing" /\ \A f \in Files \ left[r] : text[f] # r
  /\ journal' = IF \A f \in Files \ left[r] : text[f] = seen[r][f] THEN None ELSE journal
  /\ recorded' = (journal' # None)
  /\ step' = [step EXCEPT ![r] = "ended"]
  /\ UNCHANGED <<text, seen, left, edits, lost>>

Crash(r) ==
  /\ step[r] \in {"planned", "holding", "writing", "undoing"}
  /\ step' = [step EXCEPT ![r] = "ended"]
  /\ UNCHANGED <<text, journal, recorded, seen, left, edits, lost>>

Recoverable == journal # None /\ step[journal] = "ended"

PutBack(f) ==
  /\ Recoverable /\ recorded
  /\ text[f] = journal
  /\ Put(f, seen[journal][f], journal)
  /\ UNCHANGED <<journal, recorded, step, seen, left, edits>>

Recovered ==
  /\ Recoverable
  /\ recorded => \A f \in Files : text[f] = seen[journal][f]
  /\ journal' = None
  /\ recorded' = FALSE
  /\ UNCHANGED <<text, step, seen, left, edits, lost>>

Edit(f) ==
  /\ edits < MaxEdits
  /\ text' = [text EXCEPT ![f] = Hand]
  /\ edits' = edits + 1
  /\ UNCHANGED <<journal, recorded, step, seen, left, lost>>

FromGit(f) ==
  /\ Recoverable /\ recorded /\ text[f] = Hand
  /\ text' = [text EXCEPT ![f] = seen[journal][f]]
  /\ UNCHANGED <<journal, recorded, step, seen, left, edits, lost>>

Next ==
  \/ \E r \in Runs : Plan(r) \/ Begin(r) \/ Refused(r) \/ Record(r) \/ Stale(r) \/ Stop(r) \/ Finish(r) \/ Undone(r) \/ Crash(r)
  \/ \E r \in Runs, f \in Files : Write(r, f) \/ Undo(r, f)
  \/ \E f \in Files : PutBack(f) \/ Edit(f) \/ FromGit(f)
  \/ Recovered

Alike == Permutations(Runs) \cup Permutations(Files)

Spec == Init /\ [][Next]_vars

AllOrNothing == journal = None => \A f, g \in Files : text[f] = Hand \/ text[g] = Hand \/ text[f] = text[g]
HandEditsSurvive == ~lost
ChangesAreInTheJournal == \A r \in Runs : step[r] \in {"writing", "undoing"} => journal = r /\ recorded
ADeadRunCanBePutBack == \A f \in Files : Recoverable /\ recorded => text[f] \in {journal, Hand, seen[journal][f]}
====
