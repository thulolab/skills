include "../../specifications/answer-audit/Policy.dfy"

module AnswerProperties {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord
  import opened AnswerRules
  import opened AnswerDues
  import opened AnswerCounts
  import opened AnswerPolicy

  lemma AEO01_EveryAnswerIsThereOrExplained(q: Audit, r: Report, e: int, p: int, s: int)
    requires Acceptable(q, r) && 0 <= e < |q.cohorts| && 0 <= p < |q.prompts| && 1 <= s < 1 + Samples(q.terms, q.prompts[p].id)
    ensures Taken(q, Slot(q.cohorts[e].engine, q.prompts[p].id, s)) != Excused(q, Slot(q.cohorts[e].engine, q.prompts[p].id, s))
  {
    assert Holds(Planned, q, r);
  }

  lemma AEO01_ABuyerPromptIsAskedAgain(q: Audit, r: Report, e: int, p: int)
    requires Acceptable(q, r) && 0 <= e < |q.cohorts| && 0 <= p < |q.prompts| && q.prompts[p].id in q.terms.buyers && q.terms.repeats >= 1
    ensures Taken(q, Slot(q.cohorts[e].engine, q.prompts[p].id, 2)) || Excused(q, Slot(q.cohorts[e].engine, q.prompts[p].id, 2))
  {
    AEO01_EveryAnswerIsThereOrExplained(q, r, e, p, 2);
  }

  lemma AEO01_ThePanelIsTheOneAgreed(q: Audit, r: Report, b: int)
    requires Acceptable(q, r) && 0 <= b < |q.terms.buyers|
    ensures q.terms.low <= Count(q.prompts, false) <= q.terms.high && q.terms.branded - 2 <= Count(q.prompts, true) <= q.terms.branded + 2
    ensures exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == q.terms.buyers[b] && !q.prompts[p].branded
  {
    assert Holds(Panel, q, r);
  }

  lemma AEO02_OneCaptureAnswersOneQuestion(q: Audit, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |q.captures|
    ensures q.captures[i].id != q.captures[j].id && q.captures[i].slot != q.captures[j].slot
  {
    assert Holds(Bound, q, r);
  }

  lemma AEO02_TheAnswerHoldsItsQuestion(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures|
    ensures exists p, a, b :: 0 <= p < |q.prompts| && q.prompts[p].id == q.captures[i].slot.prompt && q.prompts[p].words != "" && 0 <= a <= b <= |q.captures[i].text| && q.captures[i].text[a..b] == q.prompts[p].words
  {
    assert Holds(Bound, q, r);
    var c := q.captures[i];
    var p :| 0 <= p < |q.prompts| && q.prompts[p].id == c.slot.prompt && Stands(q.prompts[p].words, c.at, c.text);
    assert c.text[c.at..c.at + |q.prompts[p].words|] == q.prompts[p].words;
  }

  lemma AEO02_TheFileNamesItsCapture(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures|
    ensures Stands(q.captures[i].stamp, q.captures[i].stampAt, q.captures[i].text) && |q.captures[i].text| >= 200
  {
    assert Holds(Bound, q, r);
  }

  lemma AEO02_NoQuestionIsAskedTwice(q: Audit, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |q.prompts|
    ensures q.prompts[i].id != q.prompts[j].id && q.prompts[i].words != q.prompts[j].words
  {
    assert Holds(Panel, q, r);
  }

  lemma VotesAddUp(prompts: seq<Prompt>, rows: seq<Row>, engine: Name, branded: bool, m: Measure)
    ensures Votes(prompts, rows, engine, branded, m, Yes) + Votes(prompts, rows, engine, branded, m, No) + Votes(prompts, rows, engine, branded, m, Unseen) == Count(prompts, branded)
    ensures Votes(prompts, rows, engine, branded, m, Yes) >= 0 && Votes(prompts, rows, engine, branded, m, No) >= 0 && Votes(prompts, rows, engine, branded, m, Unseen) >= 0
  {
  }

  lemma TalliesAreCounts(prompts: seq<Prompt>, rows: seq<Row>, cohorts: seq<Cohort>, i: int)
    requires 0 <= i < |Tallies(prompts, rows, cohorts)|
    ensures var t := Tallies(prompts, rows, cohorts)[i]; t == TallyOf(prompts, rows, t.engine, t.branded, t.measure)
  {
    if i >= 8 {
      TalliesAreCounts(prompts, rows, cohorts[1..], i - 8);
    }
  }

  lemma EveryEngineIsCounted(prompts: seq<Prompt>, rows: seq<Row>, cohorts: seq<Cohort>, e: int, branded: bool, m: Measure)
    requires 0 <= e < |cohorts|
    ensures TallyOf(prompts, rows, cohorts[e].engine, branded, m) in Tallies(prompts, rows, cohorts)
  {
    if e > 0 {
      EveryEngineIsCounted(prompts, rows, cohorts[1..], e - 1, branded, m);
    } else {
      assert Half(prompts, rows, cohorts[0].engine, branded)[Index(m)] == TallyOf(prompts, rows, cohorts[0].engine, branded, m);
    }
  }

  lemma AEO03_EveryCountAddsUp(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.tallies|
    ensures r.tallies[i].yes >= 0 && r.tallies[i].no >= 0 && r.tallies[i].unseen >= 0
    ensures r.tallies[i].yes + r.tallies[i].no + r.tallies[i].unseen == Count(q.prompts, r.tallies[i].branded)
  {
    assert Holds(CountsKept, q, r);
    TalliesAreCounts(q.prompts, r.rows, q.cohorts, i);
    VotesAddUp(q.prompts, r.rows, r.tallies[i].engine, r.tallies[i].branded, r.tallies[i].measure);
  }

  lemma AEO03_NoEngineIsLeftOut(q: Audit, r: Report, e: int, branded: bool, m: Measure)
    requires Acceptable(q, r) && 0 <= e < |q.cohorts|
    ensures exists t :: t in r.tallies && t.engine == q.cohorts[e].engine && t.branded == branded && t.measure == m && t.yes == Votes(q.prompts, r.rows, t.engine, branded, m, Yes)
  {
    assert Holds(CountsKept, q, r);
    EveryEngineIsCounted(q.prompts, r.rows, q.cohorts, e, branded, m);
  }

  lemma RowsComeFromCaptures(q: Audit, n: int, i: int) returns (k: int)
    requires 0 <= n <= |q.captures| && |q.review.labels| == |q.captures| && 0 <= i < |Rows(q, n)|
    ensures 0 <= k < n && Primary(q.captures[k]) && Rows(q, n)[i] == Row(q.captures[k].slot, q.captures[k].id, ValuesOf(q, k))
  {
    if i < |Rows(q, n - 1)| {
      k := RowsComeFromCaptures(q, n - 1, i);
    } else {
      k := n - 1;
    }
  }

  lemma Source(q: Audit, r: Report, i: int) returns (k: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows|
    ensures |q.review.labels| == |q.captures| && 0 <= k < |q.captures| && Primary(q.captures[k]) && r.rows[i] == Row(q.captures[k].slot, q.captures[k].id, ValuesOf(q, k))
  {
    assert Holds(Reviewed, q, r) && Holds(RowsKept, q, r);
    k := RowsComeFromCaptures(q, |q.captures|, i);
  }

  lemma AEO04_AbsenceNeedsAWholeTrace(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows|
    ensures |r.rows[i].values| == 4
    ensures exists k ::
      && 0 <= k < |q.captures| && q.captures[k].id == r.rows[i].capture && q.captures[k].slot.sample == 1 && q.captures[k].clean
      && (r.rows[i].values[0] == No ==> q.captures[k].traceWhole && !q.captures[k].ownFound)
      && (r.rows[i].values[0] == Yes ==> q.captures[k].ownFound)
      && (r.rows[i].values[1] != Unseen ==> q.captures[k].linksRead)
  {
    var k := Source(q, r, i);
  }

  lemma AEO05_ADisputeDoesNotCount(q: Audit, r: Report, i: int, j: int, k: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows| && 0 <= j < |q.review.seconds| && 0 <= k < |q.review.labels|
    requires q.review.labels[k].capture == r.rows[i].capture == q.review.seconds[j].capture
    requires q.review.seconds[j].reader != q.review.reader && q.review.seconds[j].recommended != q.review.labels[k].recommended
    requires forall s :: 0 <= s < |q.review.settled| ==> q.review.settled[s].capture != r.rows[i].capture || q.review.settled[s].measure != Recommended
    ensures |r.rows[i].values| == 4 && r.rows[i].values[3] == Unseen
  {
    var c := Source(q, r, i);
    assert Holds(Reviewed, q, r) && Holds(Bound, q, r);
    assert k == c;
    assert Disputed(q.review, q.review.labels[c], Recommended) by { assert Other(q.review.seconds[j], Recommended) != First(q.review.labels[c], Recommended); }
    Unruled(q.review.settled, r.rows[i].capture, Recommended);
  }

  lemma Unruled(settled: seq<Settled>, capture: Name, m: Measure)
    requires forall s :: 0 <= s < |settled| ==> settled[s].capture != capture || settled[s].measure != m
    ensures Ruling(settled, capture, m) == Unseen
  {
  }

  lemma AEO05_AnotherReaderCheckedFive(q: Audit, r: Report)
    requires Acceptable(q, r)
    ensures q.review.clean && |Seconds(q.review)| >= Least(5, |q.captures|)
    ensures forall c :: c in Seconds(q.review) ==> exists i :: 0 <= i < |q.review.seconds| && q.review.seconds[i].capture == c && q.review.seconds[i].reader != q.review.reader
    ensures |q.review.labels| == |q.captures| && forall i :: 0 <= i < |q.captures| ==> q.review.labels[i].capture == q.captures[i].id
  {
    assert Holds(Reviewed, q, r);
  }

  lemma AEO05_RecommendedMeansNamed(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows| && |r.rows[i].values| == 4 && r.rows[i].values[3] == Yes
    ensures r.rows[i].values[2] == Yes
  {
    assert Holds(LabelsSound, q, r);
  }

  lemma AEO06_TheAnswerSaidIt(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.facts|
    ensures exists k, a, b :: 0 <= k < |q.captures| && q.captures[k].id == q.facts[i].capture && 0 <= a < b <= |q.captures[k].text| && q.captures[k].text[a..b] == q.facts[i].span
    ensures q.facts[i].truth == Wrong || q.facts[i].truth == Outdated ==> q.facts[i].corrected && q.facts[i].sourced && 0 < q.facts[i].day <= q.today
    ensures forall k :: 0 <= k < |q.facts[i].cites| ==> q.facts[i].cites[k].support == Backed ==> q.facts[i].cites[k].passage != "" && 0 < q.facts[i].cites[k].day <= q.today
  {
    assert Holds(Facts, q, r);
    var f := q.facts[i];
    var k :| 0 <= k < |q.captures| && q.captures[k].id == f.capture && Stands(f.span, f.at, q.captures[k].text);
    assert q.captures[k].text[f.at..f.at + |f.span|] == f.span;
  }

  lemma FixForNamesIt(fixes: seq<Fix>, prompt: Name)
    requires FixFor(fixes, prompt) != Open
    ensures exists i :: 0 <= i < |fixes| && prompt in fixes[i].prompts && FixFor(fixes, prompt) == ByFix(fixes[i].id)
  {
    if prompt in fixes[0].prompts {
      assert FixFor(fixes, prompt) == ByFix(fixes[0].id);
    } else {
      FixForNamesIt(fixes[1..], prompt);
      var i :| 0 <= i < |fixes[1..]| && prompt in fixes[1..][i].prompts && FixFor(fixes[1..], prompt) == ByFix(fixes[1..][i].id);
      assert fixes[i + 1] == fixes[1..][i];
    }
  }

  lemma LossIsListed(q: Audit, rows: seq<Row>, i: int)
    requires 0 <= i < |rows| && rows[i].slot.prompt in q.terms.buyers && |rows[i].values| == 4 && rows[i].values[3] == No
    ensures Loss(rows[i].slot.engine, rows[i].slot.prompt, rows[i].capture, PlanFor(q, rows[i].slot.engine, rows[i].slot.prompt)) in Losses(q, rows)
  {
    if i > 0 {
      LossIsListed(q, rows[1..], i - 1);
    }
  }

  lemma AEO07_EveryLostBuyerPromptHasAPlan(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.rows| && r.rows[i].slot.prompt in q.terms.buyers && |r.rows[i].values| == 4 && r.rows[i].values[3] == No
    ensures exists l :: l in r.losses && l.engine == r.rows[i].slot.engine && l.prompt == r.rows[i].slot.prompt && l.capture == r.rows[i].capture
    ensures (exists f :: 0 <= f < |q.fixes| && r.rows[i].slot.prompt in q.fixes[f].prompts) || (exists x :: 0 <= x < |q.excuses| && q.excuses[x].prompt == r.rows[i].slot.prompt && Covers(q.excuses[x].scope, r.rows[i].slot.engine) && q.excuses[x].reason != "")
  {
    assert Holds(LossesKept, q, r) && Holds(LossesPlan, q, r);
    LossIsListed(q, r.rows, i);
    var prompt := r.rows[i].slot.prompt;
    var l := Loss(r.rows[i].slot.engine, prompt, r.rows[i].capture, PlanFor(q, r.rows[i].slot.engine, prompt));
    assert l in r.losses;
    assert PlanFor(q, r.rows[i].slot.engine, prompt) != Open;
    if FixFor(q.fixes, prompt) != Open {
      FixForNamesIt(q.fixes, prompt);
    }
  }

  lemma AEO08_TheQuestionIsAskedAgainInTime(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.fixes| && q.fixes[i].ship != 0
    ensures 14 <= q.fixes[i].recheck - q.fixes[i].ship <= 28
  {
    assert Holds(Fixes, q, r);
  }

  lemma AEO08_AFixIsWholeAndNamesAskedPrompts(q: Audit, r: Report, i: int, k: int)
    requires Acceptable(q, r) && 0 <= i < |q.fixes| && 0 <= k < |q.fixes[i].prompts|
    ensures q.fixes[i].whole && exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == q.fixes[i].prompts[k]
  {
    assert Holds(Fixes, q, r);
    var f := q.fixes[i];
    assert f.whole && f.prompts[k] == q.fixes[i].prompts[k];
    assert exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == f.prompts[k];
    var p :| 0 <= p < |q.prompts| && q.prompts[p].id == f.prompts[k];
    assert q.prompts[p].id == q.fixes[i].prompts[k];
  }

  lemma AEO08_NoDateBeforeItShips(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.fixes| && q.fixes[i].ship == 0
    ensures q.fixes[i].recheck == 0
  {
    assert Holds(Fixes, q, r);
  }

  lemma ShiftsAreCounts(q: Audit, rows: seq<Row>, p: Report, cohorts: seq<Cohort>, i: int)
    requires 0 <= i < |Shifts(q, rows, p, cohorts)|
    ensures |Shifts(q, rows, p, cohorts)| == |cohorts| && Shifts(q, rows, p, cohorts)[i] == ShiftOf(q, rows, p, cohorts[i])
  {
    if i > 0 {
      ShiftsAreCounts(q, rows, p, cohorts[1..], i - 1);
    } else if |cohorts| > 1 {
      ShiftsAreCounts(q, rows, p, cohorts[1..], 0);
    }
  }

  lemma CohortIsFound(cohorts: seq<Cohort>, engine: Name)
    requires CohortOf(cohorts, engine) != []
    ensures CohortOf(cohorts, engine)[0] in cohorts && CohortOf(cohorts, engine)[0].engine == engine
  {
  }

  lemma AEO09_OnlyTheSameQuestionsAreCompared(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && q.since.Earlier? && 0 <= i < |r.shifts| && r.shifts[i].moves != []
    ensures q.prompts == q.since.report.prompts && q.wrapper == q.since.report.wrapper
    ensures exists a, b :: a in q.cohorts && b in q.since.report.cohorts && a.engine == b.engine == r.shifts[i].engine && a.setting == b.setting && a.models == b.models
  {
    assert Holds(ShiftsKept, q, r);
    ShiftsAreCounts(q, r.rows, q.since.report, q.cohorts, i);
    var c := q.cohorts[i];
    assert Blocked(q, q.since.report, c) == None;
    CohortIsFound(q.since.report.cohorts, c.engine);
    assert c in q.cohorts;
  }

  lemma AEO09_TheChangeIsGainsMinusLosses(q: Audit, r: Report, i: int, k: int)
    requires Acceptable(q, r) && q.since.Earlier? && 0 <= i < |r.shifts| && 0 <= k < |r.shifts[i].moves|
    ensures var m := r.shifts[i].moves[k]; m.after - m.before == m.gained - m.lost && 0 <= m.before <= m.joint && 0 <= m.after <= m.joint && m.joint <= Count(q.prompts, false)
  {
    assert Holds(ShiftsKept, q, r);
    ShiftsAreCounts(q, r.rows, q.since.report, q.cohorts, i);
    PairsFit(q.prompts, r.rows, q.since.report.rows, q.cohorts[i].engine, r.shifts[i].moves[k].measure);
  }

  lemma PairsFit(prompts: seq<Prompt>, rows: seq<Row>, past: seq<Row>, engine: Name, m: Measure)
    ensures Both(prompts, rows, past, engine, m, Yes, Yes) >= 0 && Both(prompts, rows, past, engine, m, No, No) >= 0 && Both(prompts, rows, past, engine, m, No, Yes) >= 0 && Both(prompts, rows, past, engine, m, Yes, No) >= 0
    ensures Both(prompts, rows, past, engine, m, Yes, Yes) + Both(prompts, rows, past, engine, m, No, No) + Both(prompts, rows, past, engine, m, No, Yes) + Both(prompts, rows, past, engine, m, Yes, No) <= Count(prompts, false)
  {
  }

  lemma AEO09_AnEarlierAnswerIsNotUsedAgain(q: Audit, r: Report, i: int, j: int)
    requires Acceptable(q, r) && q.since.Earlier? && 0 <= i < |r.rows| && 0 <= j < |q.since.report.rows|
    ensures r.rows[i].capture != q.since.report.rows[j].capture && q.since.report.last <= r.first
  {
    assert Holds(Before, q, r) && Holds(HeadKept, q, r);
  }

  lemma CostKnown(sends: seq<Send>)
    requires forall k :: 0 <= k < |sends| ==> sends[k].cost >= 0
    ensures Cost(sends) >= 0
  {
  }

  lemma AEO10_NoPaidAnswerIsUnaccounted(q: Audit, r: Report, k: int)
    requires Acceptable(q, r) && 0 <= k < |q.captures| && q.captures[k].paid
    ensures exists i :: 0 <= i < |q.asks| && q.asks[i].slot == q.captures[k].slot && q.asks[i].sends != [] && Answers(q.asks[i].sends) <= 1 && forall s :: 0 <= s < |q.asks[i].sends| ==> q.asks[i].sends[s].known
  {
    assert Holds(Paid, q, r);
    var i :| 0 <= i < |q.asks| && q.asks[i].slot == q.captures[k].slot && q.asks[i].sends != [];
  }

  lemma AEO10_AnAnswerThatWasPaidForIsKept(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.asks| && Answers(q.asks[i].sends) > 0
    ensures Taken(q, q.asks[i].slot) && Cost(q.asks[i].sends) >= 0 && r.spent == Spent(q.asks)
  {
    assert Holds(Paid, q, r) && Holds(HeadKept, q, r);
    CostKnown(q.asks[i].sends);
  }

  lemma AEO11_NothingIsFromTheFuture(q: Audit, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.captures|
    ensures q.captures[i].day <= q.today + 1 && q.review.day <= q.today && q.captures[i].day <= q.review.day + 1
  {
    assert Holds(Bound, q, r) && Holds(Reviewed, q, r);
  }

  lemma AEO12_AnHonestReportIsAccepted(q: Audit)
    requires PanelSound(q) && PlanMet(q) && CapturesBound(q) && PaidAccounted(q) && ReviewWhole(q) && BuyersHeard(q) && FactsStand(q) && FixesDated(q)
    requires Holds(LabelsSound, q, Written(q)) && LossesPlanned(q, Written(q).losses) && EarlierApart(q, Written(q).rows)
    ensures Acceptable(q, Written(q))
  {
    forall rule: Rule ensures Holds(rule, q, Written(q)) {
      match rule
      case Panel => case Planned => case Bound => case Paid => case Reviewed => case Facts => case Fixes => case RowsKept => case LabelsSound => case CountsKept => case LossesKept => case LossesPlan => case Before => case ShiftsKept => case HeadKept => case Asked => case SilencesKept =>
    }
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
}
