include "../../specifications/budget/Checker.dfy"

module StatementProperties {
  import opened BudgetPolicy
  import opened BudgetChecker

  lemma PartsFit(attempts: seq<Attempt>, window: nat)
    ensures Part(attempts, true, window) + Part(attempts, false, window) <= Spent(attempts)
  {
    if |attempts| > 0 { PartsFit(attempts[..|attempts| - 1], window); }
  }

  lemma IdleIsNothing(attempts: seq<Attempt>, window: nat)
    requires forall i :: 0 <= i < |attempts| ==> !Counts(attempts[i], window)
    ensures Part(attempts, true, window) == 0 && Part(attempts, false, window) == 0
  {
    if |attempts| > 0 { IdleIsNothing(attempts[..|attempts| - 1], window); }
  }

  lemma SumsFit(calls: seq<Call>, window: nat)
    ensures Sum(calls, true, window) + Sum(calls, false, window) <= Total(calls, window)
  {
    if |calls| > 0 {
      var last := calls[|calls| - 1];
      SumsFit(calls[..|calls| - 1], window);
      if Live(last, window) { PartsFit(last.attempts, window); } else { IdleIsNothing(last.attempts, window); }
    }
  }

  lemma BUD12_ChargedAndHeldAreInsideWhatIsCommitted(l: Ledger, s: Statement)
    requires Acceptable(l, s)
    ensures s.charged + s.held <= s.committed == Total(l.calls, l.window)
    ensures s.charged == Sum(l.calls, true, l.window) && s.held == Sum(l.calls, false, l.window)
  {
    assert Holds(ChargedRule, l, s) && Holds(HeldRule, l, s) && Holds(CommittedRule, l, s);
    SumsFit(l.calls, l.window);
  }

  lemma BUD13_ClearMeansNothingIsOpenAndTheCapHolds(l: Ledger, s: Statement, k: nat)
    requires Acceptable(l, s) && s.clear && k < |l.calls|
    ensures Total(l.calls, l.window) <= l.cap && !Overrun(l.calls[k]) && !Unsettled(l.calls[k])
  {
    assert Holds(CommittedRule, l, s) && Holds(HaltRule, l, s) && Holds(AskRule, l, s) && Holds(ClearRule, l, s);
    assert s.unsettled == [];
    var due := set i: nat | i < |l.calls| && Unsettled(l.calls[i]);
    assert multiset(due) == multiset{};
    assert k !in due by { if k in due { assert k in multiset(due); } }
  }

  lemma BUD14_EveryOpenAskIsNamed(l: Ledger, s: Statement, k: nat)
    requires Acceptable(l, s) && k < |l.calls| && Unsettled(l.calls[k])
    ensures k in s.unsettled
  {
    assert Holds(AskRule, l, s);
    var due := set i: nat | i < |l.calls| && Unsettled(l.calls[i]);
    assert k in multiset(due);
    assert k in multiset(s.unsettled);
  }

  lemma BUD15_LivePromptsAreCountedOnce(l: Ledger, s: Statement)
    requires Acceptable(l, s)
    ensures s.live == LiveCalls(l.calls, l.window)
  {
    assert Holds(LiveRule, l, s);
  }
}
