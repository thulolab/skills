include "Answers.dfy"

module IndexLossPolicy {
  import opened IndexLossReadings
  import opened IndexLossAnswers
  import opened IndexLossSignals

  const Fortnight := 14
  const PlanLimit := 10

  function Classify(f: Facts, url: string): Class
  {
    if url in f.removed then Removed
    else if StateAt(f.now, url) == NotRead then Unread
    else if StateAt(f.before, url) == Indexed then (if StateAt(f.now, url) == Indexed then Kept else Lost)
    else if StateAt(f.before, url) == NotRead then (if IsNew(f, url) then New else NoHistory)
    else if StateAt(f.now, url) == Indexed then Gained
    else StillOut
  }

  function StepFor(class_: Class, state: State, calm: bool): Step
  {
    match class_
    case Removed => Nothing
    case Kept => Nothing
    case Gained => Nothing
    case Unread => ReadAgain
    case Lost => Investigate
    case NoHistory => if state == Indexed then Nothing else FindHistory
    case StillOut => if calm then FixPage else SiteFirst
    case New =>
      if state == Indexed then Nothing
      else if !calm then SiteFirst
      else if state == Discovered || state == NotKnown then Wait
      else FixPage
  }

  function Lines(f: Facts): map<string, Line>
  {
    var calm := Calm(f);
    var all := Population(f);
    map url | url in all :: Line(Classify(f, url), StepFor(Classify(f, url), StateAt(f.now, url), calm))
  }

  function LostPages(f: Facts): set<string>
  {
    var all := Population(f);
    set url | url in all && Classify(f, url) == Lost
  }

  predicate CountFell(f: Facts)
  {
    var count := Coverage(f);
    count.Steady? && count.left.high < count.was.low
  }

  function Decision(f: Facts): Verdict
  {
    if AnyFalls(f) then InvestigateSite
    else if LostPages(f) != {} || CountFell(f) then InvestigatePages
    else if Coverage(f).Unknown? || Sampled(f).Unknown? || Clicks(f).Unknown? || Impressions(f).Unknown? then Undecided
    else AllSteady
  }

  predicate Severe(s: Signal)
  {
    s.Falling? && s.severe
  }

  predicate PeriodFits(t: Option<Traffic>, day: int)
  {
    t.Some? ==> t.value.start <= t.value.end <= day && 0 <= t.value.clicks <= t.value.impressions
  }

  predicate CountFits(i: Option<Index>)
  {
    i.Some? ==> i.value.indexed >= 0 && i.value.eligible >= 0
  }

  predicate Valid(q: Request)
  {
    q.facts.before.site == q.site && q.facts.now.site == q.site
    && q.facts.before.day < q.facts.now.day <= q.asOf <= q.facts.now.day + Fortnight
    && CountFits(q.facts.before.index) && CountFits(q.facts.now.index)
    && PeriodFits(q.facts.before.traffic, q.facts.now.day) && PeriodFits(q.facts.now.traffic, q.facts.now.day)
    && (forall url :: url in q.facts.removed ==> q.facts.removed[url] <= q.facts.now.day)
    && (forall url :: url in Pages(q.facts.now) ==> Pages(q.facts.now)[url].published.Some? ==> Pages(q.facts.now)[url].published.value <= q.facts.now.day)
  }

  predicate PlanFits(q: Request)
  {
    q.plan.Some? ==>
      var p := q.plan.value;
      1 <= |p.change| <= PlanLimit && |p.hold| >= |p.change| && p.change !! p.hold
      && p.change + p.hold <= LostPages(q.facts)
      && p.hypothesis != "" && p.start >= q.facts.now.day && p.review >= p.start + 28
  }

  predicate Holds(rule: Rule, q: Request, r: Report)
  {
    match rule
    case ReadingsFit => Valid(q)
    case PlanRule => PlanFits(q)
    case DatesRule => r.before == q.facts.before.day && r.now == q.facts.now.day && r.recheck == q.facts.now.day + Fortnight
    case CoverageRule => r.coverage == Coverage(q.facts)
    case SampleRule => r.sample == Sampled(q.facts)
    case TrafficRule => r.clicks == Clicks(q.facts) && r.impressions == Impressions(q.facts)
    case VerdictRule => r.verdict == Decision(q.facts) && r.severe == (Severe(Coverage(q.facts)) || Severe(Sampled(q.facts)) || Severe(Clicks(q.facts)) || Severe(Impressions(q.facts)))
    case PagesRule => r.lines == Lines(q.facts)
    case CauseRule => r.cause == "UNKNOWN" && r.events == q.events
  }

  ghost predicate Acceptable(q: Request, r: Report)
  {
    forall rule: Rule :: Holds(rule, q, r)
  }

  function Decide(q: Request): Report
  {
    Report(q.facts.before.day, q.facts.now.day, Coverage(q.facts), Sampled(q.facts), Clicks(q.facts), Impressions(q.facts), Decision(q.facts),
      Severe(Coverage(q.facts)) || Severe(Sampled(q.facts)) || Severe(Clicks(q.facts)) || Severe(Impressions(q.facts)),
      Lines(q.facts), q.facts.now.day + Fortnight, "UNKNOWN", q.events)
  }
}
