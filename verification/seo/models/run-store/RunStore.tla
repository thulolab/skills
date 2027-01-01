---- MODULE RunStore ----
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Writers, MaxRuns, Limits, Clocks

Sources == {"gate", "answers"}
Runs == 1..MaxRuns
Nobody == 0
NoRun == [place |-> 0, run |-> 0]

VARIABLES files, half, history, referred, commits, lock, step, job, started, clock, keep, reader, seen, since, answer

vars == <<files, half, history, referred, commits, lock, step, job, started, clock, keep, reader, seen, since, answer>>

SecondOf(r) == CASE clock = "equal" -> 1 [] clock = "rising" -> r [] clock = "falling" -> MaxRuns - r
NameRank(r) == 10 * SecondOf(r) + ((r * 3) % 5)

Init ==
  /\ files = {}
  /\ half = {}
  /\ history = [s \in Sources |-> <<>>]
  /\ referred = [s \in Sources |-> <<>>]
  /\ commits = <<>>
  /\ lock = Nobody
  /\ step = [w \in Writers |-> "idle"]
  /\ job = [w \in Writers |-> [run |-> 0, place |-> 0, gone |-> {}]]
  /\ started = 0
  /\ clock \in Clocks
  /\ keep \in Limits
  /\ reader = "idle"
  /\ seen = NoRun
  /\ since = 0
  /\ answer = 0

Stored == {f.run : f \in files}
Listed == files
Newer(f, g) == f.place > g.place
Latest == CHOOSE f \in Listed : \A g \in Listed \ {f} : Newer(f, g)
NextPlace == IF files = {} THEN 1 ELSE 1 + (CHOOSE p \in {f.place : f \in files} : \A f \in files : f.place <= p)
LastTwo(s) == {s[i] : i \in {j \in 1..Len(s) : j > Len(s) - 2}}
Newest(n) == {f \in files : Cardinality({g \in files : g.place > f.place}) < n}
Gone(h) == {f \in files \ Newest(keep) : f.run \notin UNION {LastTwo(h[s]) : s \in Sources}}

Begin(w) ==
  /\ step[w] = "idle" /\ started < MaxRuns
  /\ lock = Nobody
  /\ lock' = w
  /\ started' = started + 1
  /\ job' = [job EXCEPT ![w] = [run |-> started + 1, place |-> NextPlace, gone |-> {}]]
  /\ step' = [step EXCEPT ![w] = "write"]
  /\ UNCHANGED <<files, half, history, referred, commits, clock, keep, reader, seen, since, answer>>

WritePart(w) ==
  /\ step[w] = "write"
  /\ half' = half \cup {[place |-> job[w].place, run |-> job[w].run]}
  /\ step' = [step EXCEPT ![w] = "commit"]
  /\ UNCHANGED <<files, history, referred, commits, lock, job, started, clock, keep, reader, seen, since, answer>>

Commit(w) ==
  /\ step[w] = "commit"
  /\ files' = files \cup {[place |-> job[w].place, run |-> job[w].run]}
  /\ half' = half \ {[place |-> job[w].place, run |-> job[w].run]}
  /\ commits' = Append(commits, job[w].run)
  /\ step' = [step EXCEPT ![w] = "history"]
  /\ UNCHANGED <<history, referred, lock, job, started, clock, keep, reader, seen, since, answer>>

SaveHistory(w) ==
  /\ step[w] = "history"
  /\ \E fresh \in SUBSET Sources :
       LET next == [s \in Sources |-> IF s \in fresh THEN Append(history[s], job[w].run) ELSE history[s]]
           gone == Gone(next)
           stays(r) == r \notin {f.run : f \in gone}
       IN /\ history' = [s \in Sources |-> SelectSeq(next[s], stays)]
          /\ referred' = [s \in Sources |-> IF s \in fresh THEN Append(referred[s], job[w].run) ELSE referred[s]]
          /\ job' = [job EXCEPT ![w].gone = gone]
  /\ step' = [step EXCEPT ![w] = "prune"]
  /\ UNCHANGED <<files, half, commits, lock, started, clock, keep, reader, seen, since, answer>>

RemoveOne(w) ==
  /\ step[w] = "prune"
  /\ \E f \in job[w].gone :
       /\ files' = files \ {f}
       /\ job' = [job EXCEPT ![w].gone = job[w].gone \ {f}]
  /\ UNCHANGED <<half, history, referred, commits, lock, step, started, clock, keep, reader, seen, since, answer>>

Finish(w) ==
  /\ step[w] = "prune" /\ job[w].gone = {}
  /\ lock' = Nobody
  /\ step' = [step EXCEPT ![w] = "idle"]
  /\ UNCHANGED <<files, half, history, referred, commits, job, started, clock, keep, reader, seen, since, answer>>

Crash(w) ==
  /\ step[w] # "idle"
  /\ lock' = IF lock = w THEN Nobody ELSE lock
  /\ step' = [step EXCEPT ![w] = "idle"]
  /\ job' = [job EXCEPT ![w].gone = {}]
  /\ UNCHANGED <<files, half, history, referred, commits, started, clock, keep, reader, seen, since, answer>>

AskLatest ==
  /\ reader = "idle" /\ files # {}
  /\ seen' = Latest
  /\ since' = Len(commits)
  /\ reader' = "open"
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, answer>>

OpenLatest ==
  /\ reader = "open" /\ seen \in files
  /\ answer' = seen.run
  /\ reader' = "done"
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, seen, since>>

LookAgain ==
  /\ reader = "open" /\ seen \notin files
  /\ seen' = Latest
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, reader, since, answer>>

Next ==
  \/ \E w \in Writers : Begin(w) \/ WritePart(w) \/ Commit(w) \/ SaveHistory(w) \/ RemoveOne(w) \/ Finish(w) \/ Crash(w)
  \/ AskLatest \/ OpenLatest \/ LookAgain

Spec == Init /\ [][Next]_vars

PlacesAreUnique == \A f, g \in files : f.place = g.place => f = g
PlacesFollowCommits == \A f, g \in files : \A i, j \in 1..Len(commits) : (commits[i] = f.run /\ commits[j] = g.run /\ i < j) => f.place < g.place
LatestIsLastStored == files # {} => Latest.run = commits[Len(commits)]
OnlyFinishedRunsAreListed == \A f \in Listed : f \in files /\ \E i \in 1..Len(commits) : commits[i] = f.run
HistoryPointsAtStoredRuns == \A s \in Sources : \A i \in 1..Len(history[s]) : history[s][i] \in Stored
LastTwoReferencesStay == \A s \in Sources : LastTwo(referred[s]) \subseteq {history[s][i] : i \in 1..Len(history[s])}
NewestRunsStay == \A i \in 1..Len(commits) : i > Len(commits) - keep => commits[i] \in Stored
ReaderGetsARecentRun == reader = "done" => \E i \in 1..Len(commits) : commits[i] = answer /\ i >= since

Symmetry == Permutations(Writers)
====
