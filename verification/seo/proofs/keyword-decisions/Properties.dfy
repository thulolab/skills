include "../../specifications/keyword-decisions/Policy.dfy"

module KeywordProperties {
  import opened KeywordEvidence
  import opened KeywordRecord
  import opened KeywordPolicy
  import Quotes = QuotePolicy

  lemma KEY01_EveryPhraseHasOneGroup(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases|
    ensures |e.lines| == |q.phrases|
    ensures e.lines[i].text == q.phrases[i].text && e.lines[i].market == q.phrases[i].market
    ensures 0 <= e.lines[i].group < |e.groups| && e.groups[e.lines[i].group].market == q.phrases[i].market
  {
    assert Holds(PhrasesKept, q, e);
    assert LineKept(q, e, i);
  }

  lemma KEY01_NoPhraseIsDecidedTwice(q: Request, e: Record, i: int, j: int)
    requires Acceptable(q, e) && 0 <= i < |e.lines| && 0 <= j < |e.lines|
    requires e.lines[i].text == e.lines[j].text && e.lines[i].market == e.lines[j].market
    ensures i == j
  {
    assert Holds(PhrasesKept, q, e) && Holds(PhraseOnce, q, e);
    assert LineKept(q, e, i) && LineKept(q, e, j);
  }

  lemma KEY02_EveryReadingHasADatedSource(q: Request, e: Record, i: int, r: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && 0 <= r < |q.phrases[i].seen|
    ensures 0 <= q.phrases[i].seen[r].source < |q.sources|
    ensures var s := q.sources[q.phrases[i].seen[r].source];
      s.market == q.phrases[i].market && s.on <= q.asOf
      && (s.kind == Rival ==> s.site != "" && q.phrases[i].seen[r].page != "" && q.phrases[i].seen[r].rank.Some? && q.phrases[i].seen[r].rank.value >= 1)
      && (s.kind == Forum ==> s.posted.Some? && s.posted.value <= s.on)
  {
    assert Holds(SourcesKept, q, e) && Holds(ReadingsReal, q, e);
    assert ReadingSourced(q, q.phrases[i], q.phrases[i].seen[r]) && ReadingReal(q.phrases[i].seen[r]);
    assert SourceDated(q, q.sources[q.phrases[i].seen[r].source]);
  }

  lemma KEY02_NoPhraseComesFromNowhere(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases|
    ensures q.phrases[i].seen != []
  {
    assert Holds(SourcesKept, q, e);
  }

  lemma KEY02_ADroppedRowIsSeen(q: Request, e: Record, s: int)
    requires 0 <= s < |q.sources| && Count(q.phrases, |q.phrases|, s) != q.sources[s].rows
    ensures !Acceptable(q, e)
  {
    assert !Holds(RowsKept, q, e);
  }

  lemma KEY03_ObservedComesFromSearchConsole(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].demand.Observed?
    ensures exists r :: 0 <= r < |q.phrases[i].seen| && From(q, q.phrases[i].seen[r], SearchConsole) && q.phrases[i].seen[r].value == Some(e.lines[i].demand.value)
  {
    assert Holds(DemandKept, q, e);
    assert DemandHeld(q, q.phrases[i], e.lines[i].demand);
  }

  lemma KEY03_AnEstimateIsSaidToBeOne(q: Request, e: Record, i: int, r: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && i < |e.lines| && 0 <= r < |q.phrases[i].seen| && q.phrases[i].seen[r].value.Some?
    ensures !e.lines[i].demand.DemandUnknown?
    ensures From(q, q.phrases[i].seen[r], SearchConsole) ==> e.lines[i].demand.Observed?
    ensures (forall k :: 0 <= k < |q.phrases[i].seen| ==> !From(q, q.phrases[i].seen[k], SearchConsole)) ==> e.lines[i].demand.Estimated?
  {
    assert Holds(DemandKept, q, e);
    assert DemandHeld(q, q.phrases[i], e.lines[i].demand);
  }

  lemma KEY03_UnknownIsNeverZero(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && i < |e.lines|
    ensures e.lines[i].demand.Observed? || e.lines[i].demand.Estimated? ==> e.lines[i].demand.value >= 1
  {
    assert Holds(DemandKept, q, e) && Holds(ReadingsReal, q, e);
    assert DemandHeld(q, q.phrases[i], e.lines[i].demand);
  }

  lemma KEY04_OneRuleOneDecision(g: Group, wanted: bool)
    ensures Decide(g, wanted) == Reject <==> g.fit == Misfit
    ensures Decide(g, wanted) == MergeExisting <==> g.fit == Fits && g.served.ByPages? && |g.served.urls| > 1
    ensures Decide(g, wanted) == ImproveExisting <==> g.fit == Fits && g.served.ByPages? && |g.served.urls| == 1 && g.missing != ""
    ensures Creates(Decide(g, wanted)) <==> g.fit == Fits && (g.served.NoPageBySite? || g.served.NoPageByExport?) && wanted && g.shape != ShapeUnknown
    ensures Creates(Decide(g, wanted)) ==> ShapeOf(Decide(g, wanted)) == g.shape
    ensures g.fit == FitUnknown || (g.fit == Fits && g.served == ServedUnknown) ==> Decide(g, wanted) == Unknown
    ensures g.fit == Fits && (g.served.NoPageBySite? || g.served.NoPageByExport?) && !wanted ==> Decide(g, wanted) == Defer
  {
  }

  lemma KEY04_TheRecordFollowsTheRule(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups|
    ensures e.groups[g].decision == Decide(e.groups[g], Wanted(q, e, g))
  {
    assert Holds(DecisionFollows, q, e);
  }

  lemma KEY05_ANewPageHasDemandAndAResultsPage(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups| && Creates(e.groups[g].decision)
    ensures e.groups[g].fit == Fits && !e.groups[g].served.ByPages?
    ensures exists i, r :: 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == g && 0 <= r < |q.phrases[i].seen| && (q.phrases[i].seen[r].value.Some? || From(q, q.phrases[i].seen[r], Suggestion))
    ensures 0 <= e.groups[g].results < |q.results|
    ensures var r := q.results[e.groups[g].results];
      r.market == e.groups[g].market && q.asOf - 30 <= r.on <= q.asOf && e.groups[g].shape in r.shapes && |set i | 0 <= i < |r.sites| :: r.sites[i]| >= 3
  {
    assert Holds(DecisionFollows, q, e) && Holds(ResultsSupport, q, e);
    KEY04_OneRuleOneDecision(e.groups[g], Wanted(q, e, g));
    assert Supported(q, e, g);
    var i :| 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == g && PhraseWanted(q, q.phrases[i]);
    var r :| 0 <= r < |q.phrases[i].seen| && ShowsDemand(q, q.phrases[i].seen[r]);
  }

  lemma KEY05_TheResultsPageIsOfThisSearch(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups| && Creates(e.groups[g].decision)
    ensures 0 <= e.groups[g].results < |q.results|
    ensures var query := q.results[e.groups[g].results].query;
      query != "" && (query == e.groups[g].need || exists i :: 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == g && e.lines[i].text == query)
  {
    assert Holds(PhrasesKept, q, e) && Holds(ResultsSupport, q, e);
    assert Supported(q, e, g);
    var query := q.results[e.groups[g].results].query;
    if query != e.groups[g].need {
      var i :| 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == g && q.phrases[i].text == query;
      assert LineKept(q, e, i);
    }
  }

  lemma KEY06_ACutExportNeverShowsAbsence(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups| && e.groups[g].served.NoPageByExport?
    ensures 0 <= e.groups[g].served.source < |q.sources|
    ensures var s := q.sources[e.groups[g].served.source];
      s.kind == SearchConsole && s.window.Timed? && s.rows < s.window.limit && !s.window.hidden && s.window.linked && !s.window.filtered && s.market == e.groups[g].market
  {
    assert Holds(AbsenceHeld, q, e);
    assert AbsenceShown(q, e.groups[g]);
  }

  lemma KEY06_NoPageMeansEveryPageWasRead(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups| && e.groups[g].served.NoPageBySite?
    ensures q.site.pages != [] && q.site.unread == 0 && q.asOf - 30 <= q.site.on <= q.asOf
  {
    assert Holds(AbsenceHeld, q, e);
    assert AbsenceShown(q, e.groups[g]);
  }

  lemma KEY06_ANamedPageExistsOnce(q: Request, e: Record, g: int, i: int, j: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups| && e.groups[g].served.ByPages? && 0 <= i < j < |e.groups[g].served.urls|
    ensures e.groups[g].served.urls[i] in q.site.pages && e.groups[g].served.urls[i] != e.groups[g].served.urls[j]
  {
    assert Holds(AbsenceHeld, q, e);
    assert AbsenceShown(q, e.groups[g]);
    assert e.groups[g].served.urls[i] in e.groups[g].served.urls[..j];
  }

  lemma KEY07_APageThatSaysItIsConsidered(q: Request, e: Record, i: int, h: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && i < |e.lines| && 0 <= e.lines[i].group < |e.groups|
    requires Creates(e.groups[e.lines[i].group].decision) && 0 <= h < |q.phrases[i].heads|
    ensures q.phrases[i].heads[h] in e.groups[e.lines[i].group].considered
  {
    assert Holds(PagesConsidered, q, e);
    assert HeadsConsidered(q, e, i);
  }

  lemma KEY07_ANewPageHasAPurposeOfItsOwn(q: Request, e: Record, i: int, j: int)
    requires Acceptable(q, e) && 0 <= i < j < |e.groups|
    ensures e.groups[i].market == e.groups[j].market ==> e.groups[i].need != e.groups[j].need
    ensures Creates(e.groups[i].decision) && Creates(e.groups[j].decision) ==> e.groups[i].page != e.groups[j].page
    ensures Creates(e.groups[j].decision) ==> e.groups[j].page != "" && e.groups[j].page !in q.site.pages
  {
    assert Holds(PurposeDistinct, q, e);
    assert PurposeHeld(q, e, j);
    assert Distinct(e.groups[i], e.groups[j]);
  }

  lemma KEY08_EveryDecisionHasAReason(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups|
    ensures e.groups[g].reason != "" && e.groups[g].need != ""
  {
    assert Holds(ReasonGiven, q, e);
  }

  lemma KEY08_SomebodyJudgedAfterTheEvidence(q: Request, e: Record, s: int)
    requires Acceptable(q, e) && 0 <= s < |q.sources|
    ensures e.judge != "" && q.sources[s].on <= e.judged <= q.asOf
  {
    assert Holds(Judged, q, e);
  }

  lemma KEY09_APaidLookupHadAYes(q: Request, e: Record, s: int)
    requires Acceptable(q, e) && 0 <= s < |q.sources| && q.sources[s].charged != Some(0)
    ensures q.sources[s].quote.Some? && 0 <= q.sources[s].quote.value < |q.quotes|
    ensures var t := q.quotes[q.sources[s].quote.value];
      t.approval.Approval? && t.approval.on <= q.asOf && Quotes.Acceptable(t, t.approval.on) && t.approval.on <= q.sources[s].on <= t.approval.on + 30
      && t.scope.country == q.sources[s].market.country && t.scope.language == q.sources[s].market.language
      && (q.sources[s].kind == Rival ==> q.sources[s].site in t.approval.scope.targets)
  {
    assert Holds(LookupCovered, q, e);
    assert LookupHeld(q, q.sources[s]);
    var t := q.quotes[q.sources[s].quote.value];
    assert Quotes.Acceptable(t, JudgedOn(t, q.asOf));
    assert Quotes.Holds(Quotes.ApprovalCurrent, t, JudgedOn(t, q.asOf)) && Quotes.Holds(Quotes.ScopeCovered, t, JudgedOn(t, q.asOf));
  }

  lemma KEY09_AYesStaysGoodForTheLookupItPaid(t: Quotes.Quote, asOf: int, later: int)
    requires t.approval.Approval? && t.approval.on <= asOf <= later
    ensures JudgedOn(t, asOf) == JudgedOn(t, later) == t.approval.on
  {
  }

  lemma KEY09_AllBillsStayInsideTheYes(q: Request, e: Record, k: int)
    requires Acceptable(q, e) && 0 <= k < |q.quotes|
    ensures q.quotes[k].approval.Approval? && Spent(q, |q.sources|, k) <= q.quotes[k].approval.total
  {
    assert Holds(LookupCovered, q, e) && Holds(LookupWithinYes, q, e);
    assert Quotes.Holds(Quotes.Approved, q.quotes[k], JudgedOn(q.quotes[k], q.asOf));
  }

  lemma KEY09_AnUnknownBillCountsInFull(q: Request, s: Source, k: int)
    requires 0 <= k < |q.quotes| && q.quotes[k].approval.Approval? && s.quote == Some(k) && s.charged.Nothing?
    ensures Bill(q, s, k) == q.quotes[k].total
  {
  }

  lemma CostIsNeverNegative(t: Quotes.Quote, asOf: int)
    requires Quotes.Acceptable(t, asOf)
    ensures t.total >= 0
  {
    assert Quotes.Holds(Quotes.LimitsSet, t, asOf) && Quotes.Holds(Quotes.PriceSound, t, asOf) && Quotes.Holds(Quotes.TotalAdds, t, asOf);
    Grows(t.scope.requests, t.price.perRequest);
    Grows(t.scope.requests, t.scope.rows);
    Grows(t.scope.requests * t.scope.rows, t.price.perRow);
  }

  lemma Grows(a: int, b: int)
    requires a >= 0 && b >= 0
    ensures a * b >= 0
  {
  }

  lemma SpentHoldsEachBill(q: Request, e: Record, n: nat, k: int, i: int, j: int)
    requires Acceptable(q, e) && n <= |q.sources| && 0 <= k < |q.quotes|
    ensures Spent(q, n, k) >= 0
    ensures 0 <= i < n ==> Spent(q, n, k) >= Bill(q, q.sources[i], k)
    ensures 0 <= i < j < n ==> Spent(q, n, k) >= Bill(q, q.sources[i], k) + Bill(q, q.sources[j], k)
  {
    if n > 0 {
      SpentHoldsEachBill(q, e, n - 1, k, i, j);
      var s := q.sources[n - 1];
      assert Holds(LookupCovered, q, e);
      assert LookupHeld(q, s);
      if s.quote.Some? { CostIsNeverNegative(q.quotes[s.quote.value], JudgedOn(q.quotes[s.quote.value], q.asOf)); }
    }
  }

  lemma KEY09_ACopiedYesPaysOnce(q: Request, e: Record, i: int, j: int)
    requires Acceptable(q, e) && 0 <= i < j < |q.sources| && q.sources[i].charged.Some? && q.sources[j].charged.Some?
    requires q.sources[i].quote.Some? && q.sources[j].quote.Some? && 0 <= q.sources[i].quote.value < |q.quotes| && 0 <= q.sources[j].quote.value < |q.quotes|
    requires q.quotes[q.sources[i].quote.value].approval == q.quotes[q.sources[j].quote.value].approval
    ensures q.quotes[q.sources[i].quote.value].approval.Approval?
    ensures q.sources[i].charged.value + q.sources[j].charged.value <= q.quotes[q.sources[i].quote.value].approval.total
  {
    var k := q.sources[i].quote.value;
    KEY09_AllBillsStayInsideTheYes(q, e, k);
    SpentHoldsEachBill(q, e, |q.sources|, k, i, j);
  }

  lemma KEY10_AWindowIsClosedAndSized(q: Request, e: Record, s: int)
    requires Acceptable(q, e) && 0 <= s < |q.sources| && q.sources[s].kind == SearchConsole
    ensures q.sources[s].window.Timed? && q.sources[s].window.end < q.sources[s].on
    ensures q.sources[s].window.end + 1 - q.sources[s].window.start == 28 || 1 <= q.sources[s].window.months <= 12
  {
    assert Holds(WindowSound, q, e);
    assert WindowHeld(q.sources[s]);
  }

  lemma KEY10_RecurringMeansThreeMonthsApart(q: Request, e: Record, i: int)
    requires Acceptable(q, e) && 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].recurring
    ensures exists a, b, c :: (0 <= c < b < a < |q.phrases[i].seen|
      && WholeMonth(q, q.phrases[i].seen[a]) && WholeMonth(q, q.phrases[i].seen[b]) && WholeMonth(q, q.phrases[i].seen[c])
      && Comparable(q.sources[q.phrases[i].seen[a].source].window, q.sources[q.phrases[i].seen[b].source].window)
      && Comparable(q.sources[q.phrases[i].seen[a].source].window, q.sources[q.phrases[i].seen[c].source].window)
      && Comparable(q.sources[q.phrases[i].seen[b].source].window, q.sources[q.phrases[i].seen[c].source].window))
  {
    assert Holds(RecurringShown, q, e);
    var p := q.phrases[i];
    assert ThreeMonths(q, p);
    var a, b :| 0 <= b < a < |p.seen| && BothMonths(q, p, a, b) && EarlierMonth(q, p, a, b);
    var c :| 0 <= c < b && BothMonths(q, p, a, c) && BothMonths(q, p, b, c);
  }

  lemma KEY10_AMonthIsWholeAndMeasured(q: Request, r: Reading)
    requires WholeMonth(q, r)
    ensures 0 <= r.source < |q.sources| && q.sources[r.source].kind == SearchConsole && q.sources[r.source].window.Timed? && q.sources[r.source].window.months == 1 && r.value.Some?
  {
  }

  lemma KEY10_ComparablePeriodsShareNoDay(a: Window, b: Window, day: int)
    requires Comparable(a, b) && a.start <= day <= a.end
    ensures !(b.start <= day <= b.end) && a.search == b.search && a.filtered == b.filtered
  {
  }

  lemma KEY11_AnActionIsMeasuredAndReviewed(q: Request, e: Record, g: int)
    requires Acceptable(q, e) && 0 <= g < |e.groups|
    ensures Acts(e.groups[g].decision) ==> e.groups[g].action != "" && e.groups[g].measure != "" && e.groups[g].review.Some? && e.groups[g].review.value >= q.asOf + 28
    ensures e.groups[g].decision == Defer || e.groups[g].decision == Unknown ==> e.groups[g].action != "" && e.groups[g].review.Some? && e.groups[g].review.value > q.asOf
  {
    assert Holds(ReviewSet, q, e);
    assert ReviewHeld(q, e.groups[g]);
  }

  lemma KEY12_ASoundRecordIsAccepted(m: Market, asOf: int, text: string, page: string, need: string, words: string, volume: int)
    requires text != "" && page != "" && need != "" && words != "" && volume >= 1
    ensures var q := Request(asOf, [Source(SearchConsole, m, asOf, Nothing, 1, Timed(asOf - 30, asOf - 3, 0, "web", false, true, false, 1000), "", Nothing, Some(0))], [], [Phrase(text, m, [Reading(0, Some(volume), Nothing, "")], [])], Inventory([page], 0, asOf), [Results(text, m, asOf, ["a", "b", "c"], [Tool])]);
      var g := Group(m, need, Fits, NoPageBySite, "", Tool, 0, [], page + "x", CreateTool, words, words, words, Some(asOf + 28));
      Acceptable(q, Record([Line(text, m, 0, Observed(volume), false)], [g], words, asOf))
  {
    var q := Request(asOf, [Source(SearchConsole, m, asOf, Nothing, 1, Timed(asOf - 30, asOf - 3, 0, "web", false, true, false, 1000), "", Nothing, Some(0))], [], [Phrase(text, m, [Reading(0, Some(volume), Nothing, "")], [])], Inventory([page], 0, asOf), [Results(text, m, asOf, ["a", "b", "c"], [Tool])]);
    var g := Group(m, need, Fits, NoPageBySite, "", Tool, 0, [], page + "x", CreateTool, words, words, words, Some(asOf + 28));
    var e := Record([Line(text, m, 0, Observed(volume), false)], [g], words, asOf);
    var p, r := q.phrases[0], q.results[0];
    assert |page + "x"| != |page|;
    assert p.seen[0].value == Some(volume) && From(q, p.seen[0], SearchConsole);
    assert ShowsDemand(q, p.seen[0]);
    assert PhraseWanted(q, p);
    assert e.lines[0].group == 0;
    assert Wanted(q, e, 0);
    var sites := set i | 0 <= i < |r.sites| :: r.sites[i];
    assert r.sites[0] in sites && r.sites[1] in sites && r.sites[2] in sites;
    assert r.sites[0] != r.sites[1] && r.sites[1] != r.sites[2] && r.sites[0] != r.sites[2];
    assert {r.sites[0], r.sites[1], r.sites[2]} <= sites;
    assert sites == {r.sites[0], r.sites[1], r.sites[2]};
    assert |sites| == 3;
    assert r.shapes[0] == Tool;
    assert q.phrases[0].text == r.query;
    assert SearchedFor(q, e, 0, r.query);
    assert Supported(q, e, 0);
    assert CountIn(p.seen, 1, 0) == 1 by { assert CountIn(p.seen, 0, 0) == 0; }
    assert Count(q.phrases, 1, 0) == 1 by { assert Count(q.phrases, 0, 0) == 0; }
    forall rule: Rule ensures Holds(rule, q, e) {
      match rule
      case RowsKept =>
      case DemandKept => assert DemandHeld(q, p, Observed(volume));
      case _ =>
    }
  }
}
