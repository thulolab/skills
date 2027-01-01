---- MODULE Lock ----
EXTENDS Naturals, FiniteSets

CONSTANTS Processes, MaxCrashes

Nobody == "nobody"

VARIABLES held, note, step, writing, crashes

vars == <<held, note, step, writing, crashes>>

Init ==
  /\ held = Nobody
  /\ note = Nobody
  /\ step = [p \in Processes |-> "idle"]
  /\ writing = {}
  /\ crashes = 0

CanTake(p) == held = Nobody

Take(p) ==
  /\ step[p] = "idle" /\ CanTake(p)
  /\ held' = p
  /\ step' = [step EXCEPT ![p] = "taken"]
  /\ UNCHANGED <<note, writing, crashes>>

WriteNote(p) ==
  /\ step[p] = "taken"
  /\ note' = p
  /\ step' = [step EXCEPT ![p] = "ready"]
  /\ UNCHANGED <<held, writing, crashes>>

StartWriting(p) ==
  /\ step[p] = "ready"
  /\ writing' = writing \cup {p}
  /\ step' = [step EXCEPT ![p] = "writing"]
  /\ UNCHANGED <<held, note, crashes>>

StopWriting(p) ==
  /\ step[p] = "writing"
  /\ writing' = writing \ {p}
  /\ step' = [step EXCEPT ![p] = "done"]
  /\ UNCHANGED <<held, note, crashes>>

DropNote(p) ==
  /\ step[p] = "done"
  /\ note' = Nobody
  /\ step' = [step EXCEPT ![p] = "cleared"]
  /\ UNCHANGED <<held, writing, crashes>>

Release(p) ==
  /\ step[p] = "cleared"
  /\ held' = Nobody
  /\ step' = [step EXCEPT ![p] = "finished"]
  /\ UNCHANGED <<note, writing, crashes>>

Crash(p) ==
  /\ step[p] \notin {"idle", "finished", "crashed"} /\ crashes < MaxCrashes
  /\ held' = IF held = p THEN Nobody ELSE held
  /\ writing' = writing \ {p}
  /\ step' = [step EXCEPT ![p] = "crashed"]
  /\ crashes' = crashes + 1
  /\ UNCHANGED note

Work(p) == WriteNote(p) \/ StartWriting(p) \/ StopWriting(p) \/ DropNote(p) \/ Release(p)

Next == \E p \in Processes : Take(p) \/ Work(p) \/ Crash(p)

Fair == \A p \in Processes : SF_vars(Take(p)) /\ WF_vars(Work(p))

Spec == Init /\ [][Next]_vars /\ Fair

OneWriter == Cardinality(writing) <= 1
WriterHoldsLock == \A p \in writing : held = p
NoteNamesTheWriter == \A p \in writing : note = p
EveryoneGetsATurn == \A p \in Processes : <>(step[p] \in {"finished", "crashed"})
====
