include "../../specifications/answer-audit/Policy.dfy"

module AnswerOpenProperties {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts
  import opened AnswerOpen
  import opened AnswerPolicy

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
      || (exists c :: 0 <= c < |q.fixes[i].later| && var a := q.fixes[i].later[c]; a.slot.prompt == q.fixes[i].prompts[k] && a.clean && 14 <= a.day - q.fixes[i].ship && a.day <= q.today + 1 && Stands(a.stamp, a.stampAt, a.text) && forall o :: 0 <= o < |q.captures| ==> q.captures[o].id != a.id)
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
}
