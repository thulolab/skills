include "../../specifications/baseline/Change.dfy"

module BaselineProperties {
  import opened BaselinePolicy
  import opened BaselineChange

  lemma BAS01_ANewPageInheritsNothing(d: Debt, v: Versions, p: Place, texts: seq<Text>)
    requires p !in d.places
    ensures Tolerated(d, v, p, texts) == multiset{}
  {
  }

  lemma BAS01_ANewFaultOnAKnownPageFails(d: Debt, v: Versions, p: Place, texts: seq<Text>, t: Text)
    requires p in d.places && d.places[p].Named?
    ensures Tolerated(d, v, p, texts)[t] <= d.places[p].texts[t]
    ensures multiset(texts)[t] > d.places[p].texts[t] ==> Tolerated(d, v, p, texts)[t] < multiset(texts)[t]
  {
  }

  lemma BAS01_ACountExcusesNothing(d: Debt, v: Versions, p: Place, texts: seq<Text>)
    requires p in d.places && d.places[p].Count?
    ensures Tolerated(d, v, p, texts) == multiset{}
  {
  }

  lemma BAS02_ASwapIsRefused(before: Debt, after: Debt, v: Versions, p: Place, t: Text)
    requires p in before.places && before.places[p].Named?
    requires p in after.places && after.places[p].Named?
    requires Size(after.places[p]) == Size(before.places[p])
    requires after.places[p].texts[t] > before.places[p].texts[t]
    requires p.rule in before.adopted && p.rule in v && before.adopted[p.rule] == v[p.rule]
    ensures !Permits(before, after, v)
  {
    if Permits(before, after, v) {
      assert Holds(NothingGained, before, after, v);
      assert !Fresh(before, after, v, p.rule);
      assert Covered(before, p, after.places[p]);
      assert after.places[p].texts <= before.places[p].texts;
      assert false;
    }
  }

  lemma BAS02_ACountIsNeverAccepted(before: Debt, after: Debt, v: Versions, p: Place)
    requires p in after.places && after.places[p].Count?
    ensures !Permits(before, after, v)
  {
    assert !Holds(FaultsNamed, before, after, v);
  }

  lemma BAS02_ADebtMovedToAnotherPageIsRefused(before: Debt, after: Debt, v: Versions, p: Place)
    requires p !in before.places && p in after.places && Size(after.places[p]) > 0
    requires p.rule in before.adopted && p.rule in v && before.adopted[p.rule] == v[p.rule]
    ensures !Permits(before, after, v)
  {
    if Permits(before, after, v) {
      assert Holds(NothingGained, before, after, v);
      assert !Fresh(before, after, v, p.rule);
      assert Covered(before, p, after.places[p]);
      var t :| t in after.places[p].texts;
      assert !Older(before);
      assert false;
    }
  }

  ghost predicate History(debts: seq<Debt>, versions: seq<Versions>)
  {
    |debts| == |versions| + 1 && forall i :: 0 <= i < |versions| ==> Permits(debts[i], debts[i + 1], versions[i])
  }

  lemma AdoptionOnlyRises(debts: seq<Debt>, versions: seq<Versions>, i: nat, j: nat, rule: string)
    requires History(debts, versions) && i <= j < |debts|
    requires rule in debts[i].adopted
    ensures rule in debts[j].adopted && debts[j].adopted[rule] >= debts[i].adopted[rule]
    decreases j
  {
    if i < j {
      AdoptionOnlyRises(debts, versions, i, j - 1, rule);
      assert Permits(debts[j - 1], debts[j - 1 + 1], versions[j - 1]);
      assert Holds(AdoptionKept, debts[j - 1], debts[j], versions[j - 1]);
    }
  }

  lemma BAS03_DebtOnlyShrinks(debts: seq<Debt>, versions: seq<Versions>, i: nat, j: nat, p: Place)
    requires History(debts, versions) && i <= j < |debts|
    requires p.rule in debts[i].adopted && p.rule in debts[j].adopted
    requires debts[j].adopted[p.rule] == debts[i].adopted[p.rule]
    requires p in debts[j].places && Size(debts[j].places[p]) > 0
    ensures p in debts[i].places && Size(debts[j].places[p]) <= Size(debts[i].places[p])
    ensures debts[i].places[p].Named? ==> debts[j].places[p].Named? && debts[j].places[p].texts <= debts[i].places[p].texts
    decreases j
  {
    if i < j {
      var b, a, v := debts[j - 1], debts[j], versions[j - 1];
      assert Permits(b, debts[j - 1 + 1], v);
      AdoptionOnlyRises(debts, versions, i, j - 1, p.rule);
      AdoptionOnlyRises(debts, versions, j - 1, j, p.rule);
      assert !Fresh(b, a, v, p.rule);
      assert Holds(NothingGained, b, a, v);
      assert Covered(b, p, a.places[p]);
      assert !Older(b);
      assert p in b.places;
      if b.places[p].Named? {
        SmallerHoldsLess(a.places[p].texts, b.places[p].texts);
      }
      BAS03_DebtOnlyShrinks(debts, versions, i, j - 1, p);
    }
  }

  lemma SmallerHoldsLess(a: multiset<Text>, b: multiset<Text>)
    requires a <= b
    ensures |a| <= |b|
  {
    assert b == a + (b - a);
  }

  lemma BAS04_ARuleOpensOncePerVersion(before: Debt, after: Debt, v: Versions, rule: string)
    requires Permits(before, after, v) && rule in before.adopted
    ensures rule in after.adopted && after.adopted[rule] >= before.adopted[rule]
    ensures Fresh(before, after, v, rule) ==> after.adopted[rule] > before.adopted[rule]
  {
    assert Holds(AdoptionKept, before, after, v);
  }

  lemma BAS04_NoVersionTheKitLacks(before: Debt, after: Debt, v: Versions, rule: string)
    requires Permits(before, after, v) && rule in after.adopted
    requires rule !in before.adopted || after.adopted[rule] != before.adopted[rule]
    ensures rule in v && after.adopted[rule] == v[rule]
  {
    assert Holds(AdoptionKept, before, after, v);
  }

  lemma BAS05_AChangedRuleStartsAgain(d: Debt, v: Versions, p: Place, texts: seq<Text>)
    requires p.rule in d.adopted && p.rule in v && d.adopted[p.rule] != v[p.rule]
    ensures Tolerated(d, v, p, texts) == multiset{}
  {
  }

  lemma BAS06_PruningOnlyRemoves(d: Debt, v: Versions, run: Run, p: Place)
    requires Prune(d, v, run).Written?
    ensures Prune(d, v, run).debt.adopted == d.adopted && Prune(d, v, run).debt.open == d.open
    ensures p in Prune(d, v, run).debt.places ==> p in d.places && Size(Prune(d, v, run).debt.places[p]) <= Size(d.places[p])
    ensures p in Prune(d, v, run).debt.places && d.places[p].Named? ==> Prune(d, v, run).debt.places[p].Named? && Prune(d, v, run).debt.places[p].texts <= d.places[p].texts
  {
    if p in d.places && d.places[p].Named? {
      SmallerHoldsLess(multiset(Found(run, p)) * d.places[p].texts, d.places[p].texts);
    }
  }

  lemma BAS06_PruningKeepsWhatItDidNotSee(d: Debt, v: Versions, run: Run, p: Place)
    requires Prune(d, v, run).Written?
    requires p in d.places && Size(d.places[p]) > 0 && (p.page in run.held || p.rule !in v)
    ensures p in Prune(d, v, run).debt.places && Prune(d, v, run).debt.places[p] == d.places[p]
  {
  }

  lemma BAS06_PruningKeepsWhatStillFails(d: Debt, v: Versions, run: Run, p: Place)
    requires Prune(d, v, run).Written? && Live(d, v, p.rule)
    requires p in d.places && p.page !in run.held
    ensures Tolerated(d, v, p, Found(run, p)) <= if p in Prune(d, v, run).debt.places then Tolerated(Prune(d, v, run).debt, v, p, Found(run, p)) else multiset{}
  {
  }

  lemma BAS07_APartialOrCrashedRunWritesNothing(d: Debt, v: Versions, run: Run)
    requires !run.complete || run.crashed
    ensures Adopt(d, v, run).Nothing? && Prune(d, v, run).Nothing?
  {
  }

  lemma BAS08_ALostBaselineIsRefused(before: Debt, after: Debt, v: Versions, rule: string)
    requires rule in before.adopted && rule !in after.adopted
    ensures !Permits(before, after, v)
  {
    assert !Holds(AdoptionKept, before, after, v);
  }

  lemma BAS08_AnOlderFileCannotStartAgain(before: Debt, after: Debt, v: Versions, rule: string)
    requires Permits(before, after, v) && Older(before) && !Older(after) && rule in v
    ensures rule in after.adopted
  {
    assert Holds(RulesClosed, before, after, v);
  }

  lemma BAS09_AnEntryForEveryPageAllowsNothing(d: Debt, v: Versions, p: Place, texts: seq<Text>)
    ensures Tolerated(d, v, p, texts) == Tolerated(d.(open := {}), v, p, texts)
  {
  }

  lemma BAS09_OpenEntriesNeverSpread(before: Debt, after: Debt, v: Versions)
    requires Permits(before, after, v)
    ensures after.open <= before.open
  {
    assert Holds(OpenKept, before, after, v);
  }

  lemma BAS09_AnOlderFileGainsNothing(before: Debt, after: Debt, v: Versions, p: Place)
    requires Older(before) && Permits(before, after, v) && p in after.places
    ensures Covered(before, p, after.places[p])
  {
    assert Holds(NothingGained, before, after, v);
  }

  lemma KeptIsOpen(d: Debt, p: Place, texts: seq<Text>)
    ensures forall t <- Kept(d, p, texts) :: Opens(d, p, t)
  {
    if |texts| > 0 {
      KeptIsOpen(d, p, texts[1..]);
    }
  }

  lemma BAS09_RewritingTakesNoFaultTheOlderFileLacks(d: Debt, v: Versions, run: Run, p: Place, t: Text)
    requires Older(d) && !Standing(d, v, p.rule) && p !in d.places
    requires AdoptedAt(d, v, run, p).Named? && t in AdoptedAt(d, v, run, p).texts
    ensures Opens(d, p, t)
  {
    KeptIsOpen(d, p, Found(run, p));
  }

  lemma BAS09_RewritingAnOlderFileAddsNothing(d: Debt, v: Versions, run: Run, p: Place)
    requires Older(d) && Adopt(d, v, run).Written? && p in Adopt(d, v, run).debt.places
    ensures Covered(d, p, Adopt(d, v, run).debt.places[p])
  {
    KeptIsOpen(d, p, Found(run, p));
    assert |multiset(Found(run, p))| == |Found(run, p)|;
  }

  lemma BAS10_AdoptingIsAccepted(d: Debt, v: Versions, run: Run)
    requires Adopt(d, v, run).Written?
    ensures Permits(d, Adopt(d, v, run).debt, v)
  {
    var after := Adopt(d, v, run).debt;
    forall p | p in after.places ensures Fresh(d, after, v, p.rule) || Covered(d, p, after.places[p]) {
      if Older(d) {
        BAS09_RewritingAnOlderFileAddsNothing(d, v, run, p);
      }
    }
    forall rule: Rule ensures Holds(rule, d, after, v) {
      match rule
      case AdoptionKept =>
      case RulesClosed =>
      case OpenKept =>
      case FaultsNamed =>
      case NothingGained =>
    }
  }

  lemma BAS10_PruningIsAccepted(d: Debt, v: Versions, run: Run)
    requires Prune(d, v, run).Written? && |d.adopted| > 0
    ensures Permits(d, Prune(d, v, run).debt, v)
  {
    var after := Prune(d, v, run).debt;
    forall p | p in after.places ensures Covered(d, p, after.places[p]) {
      BAS06_PruningOnlyRemoves(d, v, run, p);
    }
    forall rule: Rule ensures Holds(rule, d, after, v) {
      match rule
      case AdoptionKept =>
      case RulesClosed =>
      case OpenKept =>
      case FaultsNamed =>
      case NothingGained =>
    }
  }

  lemma BAS11_ACertifiedFileHoldsOnlyFaultsTheRunFound(c: Change, before: Debt, after: Debt, p: Place)
    requires FromRun(c, before, after) && p in after.places
    requires p.rule in c.versions && p.page !in c.run.held
    requires c.act.Pruning? || !Standing(before, c.versions, p.rule)
    ensures c.run.complete && !c.run.crashed
    ensures after.places[p].Named? && after.places[p].texts <= multiset(Found(c.run, p))
  {
    KeptHoldsLess(before, p, Found(c.run, p));
  }

  lemma KeptHoldsLess(d: Debt, p: Place, texts: seq<Text>)
    ensures multiset(Kept(d, p, texts)) <= multiset(texts)
  {
    if |texts| > 0 {
      assert texts == [texts[0]] + texts[1..];
      KeptHoldsLess(d, p, texts[1..]);
    }
  }

  lemma BAS11_ACertifiedPruneAddsNothing(c: Change, before: Debt, after: Debt, p: Place)
    requires FromRun(c, before, after) && c.act.Pruning? && p in after.places
    ensures p in before.places && before.places[p].Named? && after.places[p].Named? && after.places[p].texts <= before.places[p].texts
  {
    BAS06_PruningOnlyRemoves(before, c.versions, c.run, p);
  }

  lemma BAS11_AnAdoptedFileLosesNothing(c: Change, before: Debt, after: Debt, p: Place)
    requires FromRun(c, before, after) && c.act.Adopting? && p in before.places && before.places[p].Named?
    requires p.rule !in c.versions && Size(before.places[p]) > 0
    ensures p in after.places && after.places[p] == before.places[p]
  {
  }
}
