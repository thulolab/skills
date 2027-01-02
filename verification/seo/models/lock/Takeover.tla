---- MODULE Takeover ----
EXTENDS Naturals, FiniteSets

CONSTANTS Processes

Nobody == "nobody"
Dead == "dead"

VARIABLES file, guard, step

vars == <<file, guard, step>>

Init ==
  /\ file = Dead
  /\ guard = Nobody
  /\ step = [p \in Processes |-> "start"]

Go(p, to) == step' = [step EXCEPT ![p] = to]

Create(p) ==
  /\ step[p] = "start" /\ file = Nobody
  /\ file' = p /\ Go(p, "writing") /\ UNCHANGED guard

FindDead(p) ==
  /\ step[p] = "start" /\ file = Dead
  /\ Go(p, "wants guard") /\ UNCHANGED <<file, guard>>

TakeGuard(p) ==
  /\ step[p] = "wants guard" /\ guard = Nobody
  /\ guard' = p /\ Go(p, "guarding") /\ UNCHANGED file

DropOldGuard(p) ==
  /\ step[p] = "wants guard" /\ guard # Nobody
  /\ guard' = Nobody /\ Go(p, "start") /\ UNCHANGED file

Judge(p) ==
  /\ step[p] = "guarding"
  /\ Go(p, IF file = Dead THEN "judged dead" ELSE "create") /\ UNCHANGED <<file, guard>>

RemoveFile(p) ==
  /\ step[p] = "judged dead"
  /\ file' = Nobody /\ Go(p, "create") /\ UNCHANGED guard

Replace(p) ==
  /\ step[p] = "create"
  /\ file' = IF file = Nobody THEN p ELSE file
  /\ Go(p, IF file = Nobody THEN "writing" ELSE "refused")
  /\ guard' = Nobody

Next == \E p \in Processes : Create(p) \/ FindDead(p) \/ TakeGuard(p) \/ DropOldGuard(p) \/ Judge(p) \/ RemoveFile(p) \/ Replace(p)

Spec == Init /\ [][Next]_vars

OneWriter == Cardinality({p \in Processes : step[p] = "writing"}) <= 1
====
