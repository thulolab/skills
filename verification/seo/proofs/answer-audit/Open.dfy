include "Properties.dfy"

module AnswerOpenProperties {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts
  import opened AnswerOpen
  import opened AnswerPolicy
  import opened AnswerProperties

  lemma LookFindsARow(rows: seq<Row>, i: int, m: Measure) returns (k: int)
    requires 0 <= i < |rows| && |rows[i].values| == 4
    ensures 0 <= k < |rows| && rows[k].slot.engine == rows[i].slot.engine && rows[k].slot.prompt == rows[i].slot.prompt && |rows[k].values| == 4
    ensures Look(rows, rows[i].slot.engine, rows[i].slot.prompt, m) == rows[k].values[Index(m)]
  {
    if rows[0].slot.engine == rows[i].slot.engine && rows[0].slot.prompt == rows[i].slot.prompt && |rows[0].values| == 4 {
      k := 0;
    } else {
      k := LookFindsARow(rows[1..], i - 1, m);
      k := k + 1;
    }
  }

  lemma AEO03_ARowCountsAsItStands(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows|
    ensures |r.rows[i].values| == 4
    ensures Look(r.rows, r.rows[i].slot.engine, r.rows[i].slot.prompt, Retrieved) == r.rows[i].values[0]
    ensures Look(r.rows, r.rows[i].slot.engine, r.rows[i].slot.prompt, Cited) == r.rows[i].values[1]
    ensures Look(r.rows, r.rows[i].slot.engine, r.rows[i].slot.prompt, Named) == r.rows[i].values[2]
    ensures Look(r.rows, r.rows[i].slot.engine, r.rows[i].slot.prompt, Recommended) == r.rows[i].values[3]
  {
    assert Holds(Bound, q, r);
    var one := Source(q, r, i);
    forall m: Measure ensures Look(r.rows, r.rows[i].slot.engine, r.rows[i].slot.prompt, m) == r.rows[i].values[Index(m)] {
      var k := LookFindsARow(r.rows, i, m);
      var other := Source(q, r, k);
      assert q.captures[one].slot == q.captures[other].slot;
    }
  }

  lemma AEO03_NoRowCountsAsUnknown(rows: seq<Row>, engine: Name, prompt: Name, m: Measure)
    requires forall i :: 0 <= i < |rows| ==> rows[i].slot.engine != engine || rows[i].slot.prompt != prompt
    ensures Look(rows, engine, prompt, m) == Unseen
  {
  }

  lemma AEO10_AnAnswerHasOneAsk(q: Audit, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |q.asks|
    ensures q.asks[i].slot != q.asks[j].slot
  {
    assert Holds(Paid, q, r);
  }

  lemma AEO11_OneDayAheadIsAllowed(q: Audit)
    requires ReviewWhole(q) && forall i :: 0 <= i < |q.captures| ==> q.captures[i].day <= q.review.day
    ensures ReviewWhole(q.(captures := seq(|q.captures|, i requires 0 <= i < |q.captures| => q.captures[i].(day := q.review.day + 1))))
  {
    var later := seq(|q.captures|, i requires 0 <= i < |q.captures| => q.captures[i].(day := q.review.day + 1));
    forall i | 0 <= i < |q.review.seconds| ensures exists k :: 0 <= k < |later| && later[k].id == q.review.seconds[i].capture {
      var k :| 0 <= k < |q.captures| && q.captures[k].id == q.review.seconds[i].capture;
      assert later[k].id == q.captures[k].id;
    }
    assert q.review.clean && q.review.day <= q.today && |q.review.labels| == |later|;
    assert forall i :: 0 <= i < |later| ==> q.review.labels[i].capture == later[i].id && later[i].day <= q.review.day + 1;
    assert ReviewWhole(q.(captures := later));
  }

  lemma QuietIsExact(prompts: seq<Prompt>, rows: seq<Row>, engine: Name, s: Silence)
    ensures s in Quiet(prompts, rows, engine) <==> s.engine == engine && !Heard(rows, engine, s.prompt) && exists p :: 0 <= p < |prompts| && prompts[p].id == s.prompt
  {
    if prompts != [] {
      QuietIsExact(prompts[1..], rows, engine, s);
      if exists p :: 0 <= p < |prompts| && prompts[p].id == s.prompt {
        var p :| 0 <= p < |prompts| && prompts[p].id == s.prompt;
        assert p > 0 ==> prompts[1..][p - 1] == prompts[p];
      }
    }
  }

  lemma SilencesAreExact(prompts: seq<Prompt>, rows: seq<Row>, cohorts: seq<Cohort>, s: Silence)
    ensures s in Silences(prompts, rows, cohorts) <==> !Heard(rows, s.engine, s.prompt) && (exists p :: 0 <= p < |prompts| && prompts[p].id == s.prompt) && exists e :: 0 <= e < |cohorts| && cohorts[e].engine == s.engine
  {
    if cohorts != [] {
      QuietIsExact(prompts, rows, cohorts[0].engine, s);
      SilencesAreExact(prompts, rows, cohorts[1..], s);
      if exists e :: 0 <= e < |cohorts| && cohorts[e].engine == s.engine {
        var e :| 0 <= e < |cohorts| && cohorts[e].engine == s.engine;
        assert e > 0 ==> cohorts[1..][e - 1] == cohorts[e];
      }
    }
  }

  lemma AEO13_APromptWithoutAnAnswerIsNamed(q: Audit, r: Report, e: int, p: int)
    requires Acceptable(q, r) && 0 <= e < |q.cohorts| && 0 <= p < |q.prompts|
    ensures Silence(q.cohorts[e].engine, q.prompts[p].id) in r.silences <==> !Heard(r.rows, q.cohorts[e].engine, q.prompts[p].id)
  {
    assert Holds(SilencesKept, q, r);
    SilencesAreExact(q.prompts, r.rows, q.cohorts, Silence(q.cohorts[e].engine, q.prompts[p].id));
  }

  lemma AEO13_ABuyerPromptWasAnswered(q: Audit, r: Report)
    requires Acceptable(q, r)
    ensures exists i :: 0 <= i < |q.captures| && q.captures[i].slot.prompt in q.terms.buyers && q.captures[i].slot.sample == 1 && q.captures[i].clean
  {
    assert Holds(Asked, q, r);
  }

  lemma DoubtIsListed(q: Audit, rows: seq<Row>, n: int, i: int)
    requires 0 <= i < n <= |q.captures| && |q.review.labels| == |q.captures|
    ensures forall d :: d in DoubtOf(q, rows, i) ==> d in Doubts(q, rows, n)
  {
    if i < n - 1 {
      DoubtIsListed(q, rows, n - 1, i);
    }
  }

  lemma AEO14_ALossInARepeatIsNamed(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
    requires q.captures[i].clean && q.captures[i].slot.prompt in q.terms.buyers && q.captures[i].slot.sample != 1
    requires Judged(q.review, q.review.labels[i], Recommended) == No
    ensures Look(r.rows, q.captures[i].slot.engine, q.captures[i].slot.prompt, Recommended) == No || Doubt(q.captures[i].slot.engine, q.captures[i].slot.prompt, q.captures[i].id, true) in r.doubts
  {
    assert Holds(Reviewed, q, r) && Holds(DoubtsKept, q, r);
    DoubtIsListed(q, r.rows, |q.captures|, i);
  }

  lemma AEO14_AFirstAnswerNobodyJudgedIsNamed(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
    requires q.captures[i].clean && q.captures[i].slot.prompt in q.terms.buyers && q.captures[i].slot.sample == 1
    requires Judged(q.review, q.review.labels[i], Recommended) == Unseen
    ensures Doubt(q.captures[i].slot.engine, q.captures[i].slot.prompt, q.captures[i].id, false) in r.doubts
  {
    assert Holds(Reviewed, q, r) && Holds(DoubtsKept, q, r);
    DoubtIsListed(q, r.rows, |q.captures|, i);
  }

  lemma AEO14_NoDisputeIsLeftOpen(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures| && |q.review.labels| == |q.captures|
    requires q.captures[i].clean && q.captures[i].slot.prompt in q.terms.buyers && Disputed(q.review, q.review.labels[i], Recommended)
    ensures exists k :: 0 <= k < |q.review.settled| && q.review.settled[k].capture == q.captures[i].id && q.review.settled[k].measure == Recommended
  {
    assert Holds(Settling, q, r);
    assert !Contested(q, i);
  }

  lemma AEO14_TheOwnerNamedBuyerPrompts(q: Audit, r: Report)
    requires Acceptable(q, r)
    ensures |q.terms.buyers| > 0
  {
    assert Holds(Settling, q, r);
  }

  lemma AEO08_ADayThatPassedWasAsked(q: Audit, r: Report, i: int, k: int)
    requires Acceptable(q, r) && 0 <= i < |q.fixes| && 0 <= k < |q.fixes[i].prompts| && q.fixes[i].ship != 0 && q.fixes[i].recheck < q.today
    ensures (exists c :: 0 <= c < |q.captures| && q.captures[c].slot.prompt == q.fixes[i].prompts[k] && q.captures[c].clean && 14 <= q.captures[c].day - q.fixes[i].ship <= 28)
      || (exists c :: 0 <= c < |q.fixes[i].later| && var a := q.fixes[i].later[c]; a.slot.prompt == q.fixes[i].prompts[k] && a.clean && |a.text| >= 200 && (exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == a.slot.prompt && Stands(q.prompts[p].words, a.at, a.text)) && 14 <= a.day - q.fixes[i].ship && a.day <= q.today + 1 && Stands(a.stamp, a.stampAt, a.text) && forall o :: 0 <= o < |q.captures| ==> q.captures[o].id != a.id)
  {
    assert Holds(Reasked, q, r);
    var f := q.fixes[i];
    assert !Overdue(q, f);
    assert AskedHere(q, f, f.prompts[k]) || AskedLater(q, f, f.prompts[k]);
  }

  lemma WaitingIsListed(q: Audit, fixes: seq<Fix>, i: int)
    requires 0 <= i < |fixes| && fixes[i].ship != 0 && !AskedAgain(q, fixes[i])
    ensures Due(fixes[i].id, fixes[i].recheck) in Waiting(q, fixes)
  {
    if i > 0 {
      WaitingIsListed(q, fixes[1..], i - 1);
    }
  }

  lemma AEO08_ADayStillAheadIsNamed(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.fixes| && q.fixes[i].ship != 0 && !AskedAgain(q, q.fixes[i])
    ensures Due(q.fixes[i].id, q.fixes[i].recheck) in r.due && q.fixes[i].recheck >= q.today
  {
    assert Holds(Reasked, q, r) && Holds(DueKept, q, r);
    assert !Overdue(q, q.fixes[i]);
    WaitingIsListed(q, q.fixes, i);
  }

  lemma EveryDayLiesBetween(captures: seq<Capture>, k: int)
    requires 0 <= k < |captures|
    ensures FirstDay(captures) <= captures[k].day <= LastDay(captures)
  {
    if k > 0 { EveryDayLiesBetween(captures[1..], k - 1); }
  }

  lemma AEO09_TheNextAuditComparesWithWhatWasAsked(q: Audit, r: Report, k: int)
    requires Acceptable(q, r) && 0 <= k < |q.captures|
    ensures r.prompts == q.prompts && r.wrapper == q.wrapper && r.cohorts == q.cohorts
    ensures r.first <= q.captures[k].day <= r.last
    ensures exists e :: 0 <= e < |r.cohorts| && r.cohorts[e].engine == q.captures[k].slot.engine && q.captures[k].model in r.cohorts[e].models
  {
    assert Holds(HeadKept, q, r) && Holds(Bound, q, r);
    EveryDayLiesBetween(q.captures, k);
  }
}
