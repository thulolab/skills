---- MODULE RunStore ----
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Writers, MaxRuns, Limits, Clocks, Losses

Sources == {"gate", "answers"}
Runs == 1..MaxRuns
Nobody == 0
NoRun == [place |-> 0, run |-> 0]
NoJob == [run |-> 0, place |-> 0, gone |-> {}]

VARIABLES files, half, history, referred, commits, lock, step, job, started, clock, keep, reader, seen, since, answer, expects, lost, want

vars == <<files, half, history, referred, commits, lock, step, job, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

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
  /\ job = [w \in Writers |-> NoJob]
  /\ started = 0
  /\ clock \in Clocks
  /\ keep \in Limits
  /\ reader = "idle"
  /\ seen = NoRun
  /\ since = 0
  /\ answer = 0
  /\ expects = {}
  /\ lost = {}
  /\ want = 0

Stored == {f.run : f \in files}
Listed == files
Newer(f, g) == f.place > g.place
Latest == IF Listed = {} THEN NoRun ELSE CHOOSE f \in Listed : \A g \in Listed \ {f} : Newer(f, g)
Highest(list) == IF list = {} THEN 0 ELSE CHOOSE p \in {f.place : f \in list} : \A f \in list : f.place <= p
Top == Highest(expects)
NextPlace == 1 + Highest(files \cup expects)
LostRuns == {f.run : f \in lost}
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
  /\ UNCHANGED <<files, half, history, referred, commits, clock, keep, reader, seen, since, answer, expects, lost, want>>

WritePart(w) ==
  /\ step[w] = "write"
  /\ half' = half \cup {[place |-> job[w].place, run |-> job[w].run]}
  /\ step' = [step EXCEPT ![w] = "commit"]
  /\ UNCHANGED <<files, history, referred, commits, lock, job, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

Commit(w) ==
  /\ step[w] = "commit"
  /\ files' = files \cup {[place |-> job[w].place, run |-> job[w].run]}
  /\ half' = half \ {[place |-> job[w].place, run |-> job[w].run]}
  /\ commits' = Append(commits, [place |-> job[w].place, run |-> job[w].run])
  /\ step' = [step EXCEPT ![w] = "history"]
  /\ UNCHANGED <<history, referred, lock, job, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

SaveHistory(w) ==
  /\ step[w] = "history"
  /\ \E fresh \in SUBSET Sources :
       LET found(r) == r \in Stored
           next == [s \in Sources |-> SelectSeq(IF s \in fresh THEN Append(history[s], job[w].run) ELSE history[s], found)]
           gone == Gone(next)
           stays(r) == r \notin {f.run : f \in gone}
       IN /\ history' = [s \in Sources |-> SelectSeq(next[s], stays)]
          /\ referred' = [s \in Sources |-> IF s \in fresh THEN Append(referred[s], job[w].run) ELSE referred[s]]
          /\ job' = [job EXCEPT ![w].gone = gone]
          /\ expects' = (files \ gone) \cup (expects \ files)
  /\ step' = [step EXCEPT ![w] = "prune"]
  /\ UNCHANGED <<files, half, commits, lock, started, clock, keep, reader, seen, since, answer, lost, want>>

RemoveOne(w) ==
  /\ step[w] = "prune"
  /\ \E f \in job[w].gone :
       /\ files' = files \ {f}
       /\ job' = [job EXCEPT ![w].gone = job[w].gone \ {f}]
  /\ UNCHANGED <<half, history, referred, commits, lock, step, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

Finish(w) ==
  /\ step[w] = "prune" /\ job[w].gone = {}
  /\ lock' = Nobody
  /\ step' = [step EXCEPT ![w] = "idle"]
  /\ job' = [job EXCEPT ![w] = NoJob]
  /\ UNCHANGED <<files, half, history, referred, commits, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

Crash(w) ==
  /\ step[w] # "idle"
  /\ lock' = IF lock = w THEN Nobody ELSE lock
  /\ step' = [step EXCEPT ![w] = "idle"]
  /\ job' = [job EXCEPT ![w] = NoJob]
  /\ UNCHANGED <<files, half, history, referred, commits, started, clock, keep, reader, seen, since, answer, expects, lost, want>>

Vanish ==
  /\ Cardinality(lost) < Losses
  /\ \E f \in files \cap expects :
       /\ files' = files \ {f}
       /\ lost' = lost \cup {f}
  /\ UNCHANGED <<half, history, referred, commits, lock, step, job, started, clock, keep, reader, seen, since, answer, expects, want>>

Look ==
  /\ seen' = Latest
  /\ reader' = IF files = {} THEN "check" ELSE "open"

AskLatest ==
  /\ reader = "idle" /\ files \cup expects # {}
  /\ Look
  /\ since' = Len(commits)
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, answer, expects, lost, want>>

OpenLatest ==
  /\ reader = "open" /\ seen \in files
  /\ reader' = "check"
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, seen, since, answer, expects, lost, want>>

LookAgain ==
  /\ reader = "open" /\ seen \notin files
  /\ Look
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, since, answer, expects, lost, want>>

Answer ==
  /\ reader = "check" /\ seen.place >= want /\ seen.place >= Top
  /\ answer' = seen.run
  /\ reader' = "done"
  /\ seen' = NoRun /\ want' = 0
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, since, expects, lost>>

LookForTheTop ==
  /\ reader = "check" /\ seen.place >= want /\ seen.place < Top
  /\ want' = Top
  /\ Look
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, since, answer, expects, lost>>

Refuse ==
  /\ reader = "check" /\ seen.place < want
  /\ reader' = "refused"
  /\ seen' = NoRun /\ want' = 0 /\ since' = 0
  /\ UNCHANGED <<files, half, history, referred, commits, lock, step, job, started, clock, keep, answer, expects, lost>>

Next ==
  \/ \E w \in Writers : Begin(w) \/ WritePart(w) \/ Commit(w) \/ SaveHistory(w) \/ RemoveOne(w) \/ Finish(w) \/ Crash(w)
  \/ Vanish \/ AskLatest \/ OpenLatest \/ LookAgain \/ Answer \/ LookForTheTop \/ Refuse

Spec == Init /\ [][Next]_vars

PlacesAreUnique == \A f, g \in files : f.place = g.place => f = g
PlacesFollowCommits == \A f, g \in files : \A i, j \in 1..Len(commits) : (commits[i].run = f.run /\ commits[j].run = g.run /\ i < j) => f.place < g.place
PlacesAreNeverGivenAgain == \A i, j \in 1..Len(commits) : i < j => commits[i].place < commits[j].place
LatestIsLastStored == files # {} => Latest.run = commits[Len(commits)].run \/ commits[Len(commits)].run \in LostRuns
OnlyFinishedRunsAreListed == \A f \in Listed : f \in files /\ \E i \in 1..Len(commits) : commits[i] = f
HistoryPointsAtStoredRuns == \A s \in Sources : \A i \in 1..Len(history[s]) : history[s][i] \in Stored \cup LostRuns
LastTwoReferencesStay == \A s \in Sources : LastTwo(referred[s]) \subseteq {history[s][i] : i \in 1..Len(history[s])} \cup LostRuns
NewestRunsStay == \A i \in 1..Len(commits) : i > Len(commits) - keep => commits[i].run \in Stored \cup LostRuns
VanishedRunsStayExpected == lost \subseteq expects
ReaderGetsARecentRun == reader = "done" => \E i \in 1..Len(commits) : commits[i].run = answer /\ i >= since
ReaderRefusesOnlyAfterALoss == reader = "refused" => lost # {}

Symmetry == Permutations(Writers)
====
