include "Policy.dfy"

module BudgetChecker {
  import opened BudgetPolicy

  datatype Statement = Statement(charged: nat, held: nat, committed: nat, cap: nat, live: nat, halted: bool, unsettled: seq<nat>, clear: bool)
  datatype Ledger = Ledger(calls: seq<Call>, cap: nat, window: nat)
  datatype Rule = ChargedRule | HeldRule | CommittedRule | LiveRule | HaltRule | AskRule | ClearRule
  datatype Verdict = Accepted | Rejected(rule: Rule)

  function Part(attempts: seq<Attempt>, known: bool, window: nat): nat {
    if |attempts| == 0 then 0
    else
      var a := attempts[|attempts| - 1];
      Part(attempts[..|attempts| - 1], known, window) + (if Counts(a, window) && a.known == known then CostOf(a) else 0)
  }

  function Sum(calls: seq<Call>, known: bool, window: nat): nat {
    if |calls| == 0 then 0 else Sum(calls[..|calls| - 1], known, window) + Part(calls[|calls| - 1].attempts, known, window)
  } by method {
    var k, sum := 0, 0;
    while k < |calls|
      invariant 0 <= k <= |calls|
      invariant sum == Sum(calls[..k], known, window)
    {
      assert calls[..k + 1][..k] == calls[..k];
      sum := sum + Part(calls[k].attempts, known, window);
      k := k + 1;
    }
    assert calls[..k] == calls;
    return sum;
  }

  predicate Unsettled(c: Call) { exists i | 0 <= i < |c.attempts| :: !c.attempts[i].confirmed && (!c.attempts[i].known || c.attempts[i].charge > c.attempts[i].hold) }

  predicate Holds(r: Rule, l: Ledger, s: Statement) {
    match r
    case ChargedRule => s.charged == Sum(l.calls, true, l.window)
    case HeldRule => s.held == Sum(l.calls, false, l.window)
    case CommittedRule => s.committed == Total(l.calls, l.window) && s.cap == l.cap
    case LiveRule => s.live == LiveCalls(l.calls, l.window)
    case HaltRule => s.halted == exists k | 0 <= k < |l.calls| :: Overrun(l.calls[k])
    case AskRule => multiset(s.unsettled) == multiset(set k: nat | k < |l.calls| && Unsettled(l.calls[k]))
    case ClearRule => s.clear == (!s.halted && s.committed <= s.cap && |s.unsettled| == 0)
  }

  const Rules: seq<Rule> := [ChargedRule, HeldRule, CommittedRule, LiveRule, HaltRule, AskRule, ClearRule]

  ghost predicate Acceptable(l: Ledger, s: Statement) { forall r: Rule :: Holds(r, l, s) }

  method Check(l: Ledger, s: Statement) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(l, s)
    ensures v.Rejected? ==> !Holds(v.rule, l, s)
  {
    var k := 0;
    while k < |Rules|
      invariant 0 <= k <= |Rules|
      invariant forall i :: 0 <= i < k ==> Holds(Rules[i], l, s)
    {
      var held := Holds(Rules[k], l, s);
      if !held { return Rejected(Rules[k]); }
      k := k + 1;
    }
    assert Holds(Rules[0], l, s) && Holds(Rules[1], l, s) && Holds(Rules[2], l, s) && Holds(Rules[3], l, s) && Holds(Rules[4], l, s) && Holds(Rules[5], l, s) && Holds(Rules[6], l, s);
    forall r: Rule ensures Holds(r, l, s) { match r case ChargedRule => case HeldRule => case CommittedRule => case LiveRule => case HaltRule => case AskRule => case ClearRule => }
    return Accepted;
  }
}
