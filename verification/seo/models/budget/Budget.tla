---- MODULE Budget ----
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Sessions, Asks, Cap, Hold, Tries, MaxSends, MaxCrashes

Nobody == "nobody"

VARIABLES sent, reserved, done, step, ask, lock, seen, late, crashes

vars == <<sent, reserved, done, step, ask, lock, seen, late, crashes>>

Init ==
  /\ sent = [a \in Asks |-> <<>>]
  /\ reserved = [a \in Asks |-> 0]
  /\ done = [a \in Asks |-> FALSE]
  /\ step = [s \in Sessions |-> "idle"]
  /\ ask = [s \in Sessions |-> Nobody]
  /\ lock = Nobody
  /\ seen = [s \in Sessions |-> 0]
  /\ late = FALSE
  /\ crashes = 0

Attempts == {<<a, n>> \in Asks \X (1..Tries) : n <= Len(sent[a])}
Known(t) == t.state = "billed"
CostOf(t) == IF Known(t) THEN t.real ELSE Hold
Counts(t) == ~Known(t) \/ ~t.old
RECURSIVE SumOf(_, _)
SumOf(f(_), S) == IF S = {} THEN 0 ELSE LET x == CHOOSE y \in S : TRUE IN f(x) + SumOf(f, S \ {x})
Spent(a) == LET cost(n) == CostOf(sent[a][n]) IN SumOf(cost, DOMAIN sent[a])
Live(a) == \E n \in DOMAIN sent[a] : Counts(sent[a][n])
Larger(x, y) == IF x < y THEN y ELSE x
Liability(a) == IF ~Live(a) THEN 0 ELSE IF done[a] THEN Spent(a) ELSE Larger(reserved[a], Spent(a))
Total == SumOf(Liability, Asks)
Over(t) == Known(t) /\ t.real > Hold /\ ~t.confirmed
Halted == \E a \in Asks : \E n \in DOMAIN sent[a] : Over(sent[a][n])
Running(a) == \E n \in DOMAIN sent[a] : sent[a][n].state = "sent"

Open(s) ==
  /\ step[s] = "idle" /\ lock = Nobody
  /\ lock' = s
  /\ seen' = [seen EXCEPT ![s] = Total]
  /\ step' = [step EXCEPT ![s] = "deciding"]
  /\ UNCHANGED <<sent, reserved, done, ask, late, crashes>>

Needed(a) == IF sent[a] = <<>> THEN Hold * Tries ELSE Larger(reserved[a], Spent(a) + Hold)
MayAsk(s, a) ==
  /\ ~Halted
  /\ Cardinality(Attempts) < MaxSends
  /\ ~done[a] /\ Len(sent[a]) < Tries
  /\ ~Running(a)
  /\ (seen[s] - Liability(a)) + Needed(a) <= Cap

Ask(s, a) ==
  /\ step[s] = "deciding" /\ MayAsk(s, a)
  /\ \E real \in 0..(Hold + 1) : sent' = [sent EXCEPT ![a] = Append(@, [state |-> "sent", real |-> real, old |-> FALSE, confirmed |-> FALSE])]
  /\ reserved' = [reserved EXCEPT ![a] = Needed(a)]
  /\ late' = (late \/ Halted)
  /\ step' = [step EXCEPT ![s] = "asking"]
  /\ ask' = [ask EXCEPT ![s] = a]
  /\ lock' = Nobody
  /\ seen' = [seen EXCEPT ![s] = 0]
  /\ UNCHANGED <<done, crashes>>

GiveUp(s) ==
  /\ step[s] = "deciding" /\ \A a \in Asks : ~MayAsk(s, a)
  /\ step' = [step EXCEPT ![s] = "idle"]
  /\ seen' = [seen EXCEPT ![s] = 0]
  /\ lock' = Nobody
  /\ UNCHANGED <<sent, reserved, done, ask, late, crashes>>

Last(a) == Len(sent[a])
Hear(s, state, whole) ==
  /\ step[s] = "asking" /\ lock = Nobody
  /\ sent' = [sent EXCEPT ![ask[s]][Last(ask[s])].state = state]
  /\ done' = [done EXCEPT ![ask[s]] = whole \/ Last(ask[s]) >= Tries]
  /\ step' = [step EXCEPT ![s] = "idle"]
  /\ ask' = [ask EXCEPT ![s] = Nobody]
  /\ UNCHANGED <<reserved, lock, seen, late, crashes>>

Crash(s) ==
  /\ step[s] # "idle" /\ crashes < MaxCrashes
  /\ lock' = IF lock = s THEN Nobody ELSE lock
  /\ step' = [step EXCEPT ![s] = "idle"]
  /\ ask' = [ask EXCEPT ![s] = Nobody]
  /\ seen' = [seen EXCEPT ![s] = 0]
  /\ crashes' = crashes + 1
  /\ UNCHANGED <<sent, reserved, done, late>>

Settle(a, n) ==
  /\ lock = Nobody /\ \A s \in Sessions : ask[s] # a
  /\ ~Known(sent[a][n]) \/ Over(sent[a][n])
  /\ sent' = [sent EXCEPT ![a][n].state = "billed", ![a][n].confirmed = (sent[a][n].real > Hold)]
  /\ UNCHANGED <<reserved, done, step, ask, lock, seen, late, crashes>>

LeaveWindow(a, n) ==
  /\ Known(sent[a][n]) /\ ~sent[a][n].old
  /\ sent' = [sent EXCEPT ![a][n].old = TRUE]
  /\ UNCHANGED <<reserved, done, step, ask, lock, seen, late, crashes>>

Next ==
  \/ \E s \in Sessions : Open(s) \/ GiveUp(s) \/ Crash(s) \/ Hear(s, "billed", TRUE) \/ Hear(s, "billed", FALSE) \/ Hear(s, "cut", FALSE)
  \/ \E s \in Sessions, a \in Asks : Ask(s, a)
  \/ \E a \in Asks : \E n \in DOMAIN sent[a] : Settle(a, n) \/ LeaveWindow(a, n)

Alike == Permutations(Sessions) \cup Permutations(Asks)

Spec == Init /\ [][Next]_vars

Real(p) == IF sent[p[1]][p[2]].old THEN 0 ELSE sent[p[1]][p[2]].real
LedgerStaysInsideTheCap == (\A p \in Attempts : ~Known(sent[p[1]][p[2]]) \/ sent[p[1]][p[2]].real <= Hold) => Total <= Cap
RealBillsStayInsideTheCap == (\A p \in Attempts : sent[p[1]][p[2]].real <= Hold) => SumOf(Real, Attempts) <= Cap
NothingIsSentAfterAnOverrun == ~late
OneRunPerAsk == \A a \in Asks : Cardinality({n \in DOMAIN sent[a] : sent[a][n].state = "sent"}) <= 1
AskingMeansHeld == \A s \in Sessions : step[s] = "asking" => Running(ask[s])
====
