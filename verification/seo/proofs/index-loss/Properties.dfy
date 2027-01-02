include "../../specifications/index-loss/Policy.dfy"

module IndexLossProperties {
  import opened IndexLossReadings
  import opened IndexLossAnswers
  import opened IndexLossSignals
  import opened IndexLossPolicy

  lemma IL01_ASteadySignalHadWholeReadings(q: Request)
    ensures Coverage(q.facts).Steady? ==> q.facts.before.index.Some? && q.facts.now.index.Some? && q.facts.before.index.value.complete && q.facts.now.index.value.complete && q.facts.before.index.value.measure == q.facts.now.index.value.measure
    ensures Clicks(q.facts).Steady? || Impressions(q.facts).Steady? ==> q.facts.before.traffic.Some? && q.facts.now.traffic.Some? && q.facts.before.traffic.value.complete && q.facts.now.traffic.value.complete
  {
  }

  lemma IL01_ASteadySampleReadEveryPage(q: Request, url: string)
    requires Sampled(q.facts).Steady? && url in Pages(q.facts.before) && url !in q.facts.removed
    ensures q.facts.before.sample.value.measure == q.facts.now.sample.value.measure
    ensures StateAt(q.facts.before, url) != NotRead && StateAt(q.facts.now, url) != NotRead
  {
    assert url !in Unreads(q.facts);
  }

  lemma IL01_ASteadySiteHasNoGap(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && r.verdict == AllSteady
    ensures r.coverage.Steady? && r.sample.Steady? && r.clicks.Steady? && r.impressions.Steady?
    ensures url in Cohort(q.facts) ==> StateAt(q.facts.now, url) == Indexed
  {
    assert Holds(VerdictRule, q, r) && Holds(CoverageRule, q, r) && Holds(SampleRule, q, r) && Holds(TrafficRule, q, r);
    if url in Cohort(q.facts) && StateAt(q.facts.now, url) != Indexed {
      IL01_ASteadySampleReadEveryPage(q, url);
      assert url in LostPages(q.facts);
    }
  }

  lemma IL02_OnlyLikePeriodsCompare(q: Request)
    requires !Clicks(q.facts).Unknown? || !Impressions(q.facts).Unknown?
    ensures var a, b := q.facts.before.traffic.value, q.facts.now.traffic.value;
      a.scope == b.scope && a.end < b.start && a.end - a.start == b.end - b.start && (b.end - b.start + 1) % 7 == 0 && q.facts.now.day - b.end <= 10
  {
  }

  ghost predicate Alike(f: Facts)
  {
    f.before.traffic.Some? && f.now.traffic.Some? && f.before.traffic.value.complete && f.now.traffic.value.complete
    && LikePeriods(f.before.traffic.value, f.now.traffic.value) && f.now.day - f.now.traffic.value.end <= 10
  }

  lemma IL03_ClickLossAloneOpensTheSite(q: Request, r: Report)
    requires Acceptable(q, r) && Alike(q.facts)
    requires q.facts.before.traffic.value.clicks >= 100 && 4 * q.facts.now.traffic.value.clicks <= 3 * q.facts.before.traffic.value.clicks
    ensures r.verdict == InvestigateSite && r.clicks.Falling?
    ensures 2 * q.facts.now.traffic.value.clicks <= q.facts.before.traffic.value.clicks ==> r.severe
  {
    assert Holds(ReadingsFit, q, r) && Holds(VerdictRule, q, r) && Holds(TrafficRule, q, r);
  }

  lemma IL03_ViewLossAloneOpensTheSite(q: Request, r: Report)
    requires Acceptable(q, r) && Alike(q.facts)
    requires q.facts.before.traffic.value.impressions >= 1000 && 4 * q.facts.now.traffic.value.impressions <= 3 * q.facts.before.traffic.value.impressions
    ensures r.verdict == InvestigateSite && r.impressions.Falling?
  {
    assert Holds(ReadingsFit, q, r) && Holds(VerdictRule, q, r) && Holds(TrafficRule, q, r);
  }

  lemma IL04_TrafficThreshold(q: Request)
    requires Valid(q) && Alike(q.facts) && q.facts.before.traffic.value.clicks >= 100
    ensures Clicks(q.facts).Falling? <==> 4 * q.facts.now.traffic.value.clicks <= 3 * q.facts.before.traffic.value.clicks
    ensures Clicks(q.facts).Steady? <==> 4 * q.facts.now.traffic.value.clicks > 3 * q.facts.before.traffic.value.clicks
    ensures Severe(Clicks(q.facts)) <==> 2 * q.facts.now.traffic.value.clicks <= q.facts.before.traffic.value.clicks
    ensures q.facts.before.traffic.value.impressions >= 1000 ==>
      (Impressions(q.facts).Falling? <==> 4 * q.facts.now.traffic.value.impressions <= 3 * q.facts.before.traffic.value.impressions)
      && (Impressions(q.facts).Steady? <==> 4 * q.facts.now.traffic.value.impressions > 3 * q.facts.before.traffic.value.impressions)
      && (Severe(Impressions(q.facts)) <==> 2 * q.facts.now.traffic.value.impressions <= q.facts.before.traffic.value.impressions)
  {
  }

  lemma IL04_SmallCountsDecideNothing(q: Request)
    requires Valid(q) && q.facts.before.traffic.Some?
    ensures q.facts.before.traffic.value.clicks < 100 ==> Clicks(q.facts).Unknown?
    ensures q.facts.before.traffic.value.impressions < 1000 ==> Impressions(q.facts).Unknown?
    ensures |Cohort(q.facts)| < 20 ==> Sampled(q.facts).Unknown?
  {
  }

  lemma IL04_CoverageThreshold(q: Request)
    requires Valid(q) && q.facts.before.index.Some? && q.facts.now.index.Some? && q.facts.before.index.value.complete && q.facts.now.index.value.complete
    requires q.facts.before.index.value.measure == q.facts.now.index.value.measure && q.facts.before.index.value.eligible == q.facts.now.index.value.eligible
    requires q.facts.removed == map[] && NewPages(q.facts) == {} && q.facts.before.index.value.indexed > 0
    ensures Coverage(q.facts).Falling? <==> 10 * q.facts.now.index.value.indexed <= 9 * q.facts.before.index.value.indexed
    ensures Severe(Coverage(q.facts)) <==> 4 * q.facts.now.index.value.indexed <= 3 * q.facts.before.index.value.indexed
    ensures Coverage(q.facts).Steady? <==> 10 * q.facts.now.index.value.indexed > 9 * q.facts.before.index.value.indexed
  {
    assert q.facts.removed.Keys == {};
    assert ReadAs(q.facts.before, {}, true) == {} && ReadAs(q.facts.before, {}, false) == {};
    assert ReadAs(q.facts.now, {}, true) == {} && ReadAs(q.facts.now, {}, false) == {};
    assert q.facts.removed.Keys + NewPages(q.facts) == {};
  }

  lemma IL04_SampleThreshold(q: Request)
    requires q.facts.before.sample.Some? && q.facts.now.sample.Some? && q.facts.before.sample.value.measure == q.facts.now.sample.value.measure
    requires Unreads(q.facts) == {} && |Cohort(q.facts)| >= 20
    ensures Sampled(q.facts).Falling? <==> 10 * |ReadAs(q.facts.now, Cohort(q.facts), true)| <= 9 * |Cohort(q.facts)|
    ensures Severe(Sampled(q.facts)) <==> 4 * |ReadAs(q.facts.now, Cohort(q.facts), true)| <= 3 * |Cohort(q.facts)|
  {
  }

  ghost predicate Truth(f: Facts, held: set<string>, today: set<string>, gone: set<string>, added: set<string>)
    requires f.before.index.Some? && f.now.index.Some?
  {
    var was, left := f.before.index.value, f.now.index.value;
    |held| == was.indexed && |today| == left.indexed
    && |added| - |gone| == left.eligible - was.eligible
    && f.removed.Keys <= gone && NewPages(f) <= added && (gone == f.removed.Keys || added == NewPages(f))
    && gone !! added && held !! added
    && ReadAs(f.before, f.removed.Keys, true) <= held && ReadAs(f.before, f.removed.Keys, false) !! held
    && ReadAs(f.now, f.removed.Keys + NewPages(f), true) <= today && ReadAs(f.now, f.removed.Keys + NewPages(f), false) !! today
  }

  lemma Smaller(a: set<string>, b: set<string>)
    requires a <= b
    ensures |a| <= |b|
  {
    assert b == a + (b - a);
  }

  lemma LeftAfter(all: set<string>, others: set<string>, seenIn: set<string>, seenOut: set<string>)
    requires seenIn <= all && seenIn <= others && seenOut <= others && seenOut !! all
    ensures var range := Without(|all|, |others|, |seenIn|, |seenOut|); range.low <= |all - others| <= range.high
  {
    assert all == (all - others) + (all * others);
    Smaller(seenIn, all * others);
    Smaller((all * others) + seenOut, others);
    assert |(all * others) + seenOut| == |all * others| + |seenOut|;
  }

  lemma FallsFurther(was: int, left: int, more: int, fewer: int, percent: int)
    requires percent == 10 || percent == 25
    requires was <= more && fewer <= left && 0 <= left && Falls(was, left, percent)
    ensures Falls(more, fewer, percent)
  {
  }

  lemma IL05_UnreadPagesCountAgainstSteady(f: Facts, was: Index, left: Index)
    requires Pages(f.now) == map[] && Pages(f.before) == map[]
    ensures Before(f, was, left).low <= Max(0, was.indexed - GoneCount(f, was, left))
    ensures After(f, was, left).low <= Max(0, left.indexed - GoneCount(f, was, left) - AddedCount(f, was, left))
  {
    assert ReadAs(f.before, f.removed.Keys, false) == {};
    assert ReadAs(f.now, f.removed.Keys + NewPages(f), false) == {};
  }

  lemma IL05_NewAndRemovedPagesCannotHideALoss(q: Request, held: set<string>, today: set<string>, gone: set<string>, added: set<string>)
    requires q.facts.before.index.Some? && q.facts.now.index.Some? && Truth(q.facts, held, today, gone, added)
    ensures Coverage(q.facts).Steady? ==> !Falls(|held - gone|, |today - (gone + added)|, 10)
    ensures Coverage(q.facts).Falling? ==> Falls(|held - gone|, |today - (gone + added)|, 10)
    ensures Severe(Coverage(q.facts)) ==> Falls(|held - gone|, |today - (gone + added)|, 25)
  {
    var was, left := q.facts.before.index.value, q.facts.now.index.value;
    var others := q.facts.removed.Keys + NewPages(q.facts);
    Smaller(q.facts.removed.Keys, gone);
    Smaller(NewPages(q.facts), added);
    assert |gone| == GoneCount(q.facts, was, left) && |added| == AddedCount(q.facts, was, left);
    LeftAfter(held, gone, ReadAs(q.facts.before, q.facts.removed.Keys, true), ReadAs(q.facts.before, q.facts.removed.Keys, false));
    assert |gone + added| == |gone| + |added|;
    LeftAfter(today, gone + added, ReadAs(q.facts.now, others, true), ReadAs(q.facts.now, others, false));
    var b, a := Before(q.facts, was, left), After(q.facts, was, left);
    var x, y := |held - gone|, |today - (gone + added)|;
    assert b.low <= x <= b.high && a.low <= y <= a.high;
    if Coverage(q.facts).Steady? && Falls(x, y, 10) {
      FallsFurther(x, y, b.high, a.low, 10);
    }
    if Coverage(q.facts).Falling? {
      FallsFurther(b.low, a.high, x, y, 10);
      if Severe(Coverage(q.facts)) {
        FallsFurther(b.low, a.high, x, y, 25);
      }
    }
  }

  lemma IL06_LeavingTheIndexIsLost(f: Facts, url: string, calm: bool)
    requires url !in f.removed && StateAt(f.before, url) == Indexed && Out(StateAt(f.now, url))
    ensures Classify(f, url) == Lost && StepFor(Classify(f, url), StateAt(f.now, url), calm) == Investigate
  {
  }

  lemma IL06_APageThatLeftIsInvestigated(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && url !in q.facts.removed && StateAt(q.facts.before, url) == Indexed && Out(StateAt(q.facts.now, url))
    ensures url in r.lines && r.lines[url] == Line(Lost, Investigate)
    ensures r.verdict == InvestigateSite || r.verdict == InvestigatePages
  {
    assert Holds(PagesRule, q, r) && Holds(VerdictRule, q, r);
    assert url in Population(q.facts);
    assert url in LostPages(q.facts);
  }

  lemma IL07_CalmNeedsASteadyCount(f: Facts)
    requires Calm(f)
    ensures Coverage(f).Steady? && !Sampled(f).Falling? && !Clicks(f).Falling? && !Impressions(f).Falling?
  {
  }

  lemma IL07_OnlyAProvenNewPageWaits(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && url in r.lines && r.lines[url].step == Wait
    ensures url !in q.facts.removed && StateAt(q.facts.before, url) != Indexed
    ensures url in Pages(q.facts.now) && Pages(q.facts.now)[url].published.Some? && Pages(q.facts.now)[url].published.value > q.facts.before.day
    ensures StateAt(q.facts.now, url) == Discovered || StateAt(q.facts.now, url) == NotKnown
    ensures r.coverage.Steady? && !r.sample.Falling? && !r.clicks.Falling? && !r.impressions.Falling?
  {
    assert Holds(PagesRule, q, r) && Holds(CoverageRule, q, r) && Holds(SampleRule, q, r) && Holds(TrafficRule, q, r);
  }

  lemma IL07_NoHistoryIsNotNew(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && url in Pages(q.facts.now) && url !in Pages(q.facts.before) && url !in q.facts.removed
    requires Out(StateAt(q.facts.now, url)) && Pages(q.facts.now)[url].published.None?
    ensures url in r.lines && r.lines[url] == Line(NoHistory, FindHistory)
  {
    assert Holds(PagesRule, q, r);
    assert url in Population(q.facts);
  }

  lemma IL08_OnlyListedPagesAreExcused(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && url in r.lines
    ensures r.lines[url].class_ == Removed <==> url in q.facts.removed
    ensures url in q.facts.removed ==> r.lines[url].step == Nothing && url !in Cohort(q.facts)
  {
    assert Holds(PagesRule, q, r);
  }

  lemma IL08_EveryReadPageIsListed(q: Request, r: Report)
    requires Acceptable(q, r)
    ensures r.lines.Keys == Pages(q.facts.before).Keys + Pages(q.facts.now).Keys
  {
    assert Holds(PagesRule, q, r);
  }

  lemma IL09_ARecoveryTestStaysSmall(q: Request, r: Report, url: string)
    requires Acceptable(q, r) && q.plan.Some?
    ensures var p := q.plan.value;
      1 <= |p.change| <= 10 && |p.hold| >= |p.change| && p.change !! p.hold && p.hypothesis != ""
      && q.facts.now.day <= p.start && p.start + 28 <= p.review
      && (url in p.change + p.hold ==> url in r.lines && r.lines[url].class_ == Lost)
  {
    assert Holds(PlanRule, q, r) && Holds(PagesRule, q, r);
  }

  lemma IL10_ReadingsAreInOrderAndCurrent(q: Request, r: Report)
    requires Acceptable(q, r)
    ensures q.facts.before.site == q.facts.now.site == q.site
    ensures q.facts.before.day < q.facts.now.day <= q.asOf <= q.facts.now.day + 14
    ensures r.before == q.facts.before.day && r.now == q.facts.now.day && r.recheck == q.facts.now.day + 14
    ensures forall url :: url in q.facts.removed ==> q.facts.removed[url] <= q.facts.now.day
  {
    assert Holds(ReadingsFit, q, r) && Holds(DatesRule, q, r);
  }

  lemma IL11_NotesNeverChangeTheAnswer(q: Request, r: Report, notes: seq<Event>)
    requires Acceptable(q, r)
    ensures r.cause == "UNKNOWN" && r.events == q.events
    ensures Acceptable(q.(events := notes), r.(events := notes))
  {
    var p, s := q.(events := notes), r.(events := notes);
    assert Holds(CauseRule, q, r);
    forall rule: Rule ensures Holds(rule, p, s) {
      assert Holds(rule, q, r);
    }
  }

  lemma IL13_AFallenCountIsNeverSteady(q: Request, r: Report)
    requires Acceptable(q, r) && Coverage(q.facts).Steady? && Coverage(q.facts).left.high < Coverage(q.facts).was.low
    ensures r.verdict == InvestigateSite || r.verdict == InvestigatePages
  {
    assert Holds(VerdictRule, q, r);
  }

  lemma IL13_OnePageLessInTheCountIsAFall(q: Request, r: Report)
    requires Acceptable(q, r) && q.facts.before.index.Some? && q.facts.now.index.Some? && q.facts.before.index.value.complete && q.facts.now.index.value.complete
    requires q.facts.before.index.value.measure == q.facts.now.index.value.measure && q.facts.before.index.value.eligible == q.facts.now.index.value.eligible
    requires q.facts.removed == map[] && NewPages(q.facts) == {} && q.facts.now.index.value.indexed < q.facts.before.index.value.indexed
    ensures r.verdict == InvestigateSite || r.verdict == InvestigatePages
  {
    assert Holds(ReadingsFit, q, r);
    IL04_CoverageThreshold(q);
    assert q.facts.removed.Keys == {} && q.facts.removed.Keys + NewPages(q.facts) == {};
    assert ReadAs(q.facts.before, {}, true) == {} && ReadAs(q.facts.before, {}, false) == {};
    assert ReadAs(q.facts.now, {}, true) == {} && ReadAs(q.facts.now, {}, false) == {};
    assert Holds(VerdictRule, q, r);
  }

  lemma IL12_OneAnswerForEveryPair(q: Request, r: Report)
    requires Valid(q) && PlanFits(q)
    ensures Acceptable(q, r) <==> r == Decide(q)
  {
    if Acceptable(q, r) {
      assert Holds(DatesRule, q, r) && Holds(CoverageRule, q, r) && Holds(SampleRule, q, r) && Holds(TrafficRule, q, r);
      assert Holds(VerdictRule, q, r) && Holds(PagesRule, q, r) && Holds(CauseRule, q, r);
    }
    if r == Decide(q) {
      forall rule: Rule ensures Holds(rule, q, r) {
        match rule
        case ReadingsFit =>
        case PlanRule =>
        case DatesRule =>
        case CoverageRule =>
        case SampleRule =>
        case TrafficRule =>
        case VerdictRule =>
        case PagesRule =>
        case CauseRule =>
      }
    }
  }
}
