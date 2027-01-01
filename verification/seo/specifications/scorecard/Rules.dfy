include "Board.dfy"

module ScorecardRules {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened WorkPolicy
  import opened SourcePolicy
  import opened PagePolicy
  import opened LinkPolicy
  import opened ScorecardBoard
  import W = WatchPolicy

  datatype Rule = ScoreRule | TypeRule | ChangeRule | GainRule | TaskRule | OrderRule | CompleteRule | ItemRule | SearchRule | PageRule | AiRule | BrandRule | RatingRule | QueueRule | SourceRule | WatchRule | LossRule | FollowRule

  predicate ScoreHolds(c: Category, built: bool) {
    if built then c.told.Some? && SameGrade(c.told.value, GradeOf(c.checks, Everywhere)) else c.told.None?
  }

  function Typed(types: seq<TypeView>): set<int> { if |types| == 0 then {} else Typed(types[..|types| - 1]) + types[|types| - 1].scope }

  predicate TypesHold(c: Category, built: bool) {
    if !built then |c.types| == 0
    else
      (forall i :: 0 <= i < |c.types| ==> SameGrade(c.types[i].told, GradeOf(c.checks, Only(c.types[i].scope))))
      && var typed := Typed(c.types); forall k :: 0 <= k < |c.checks| ==> c.checks[k].eligible <= typed
  }

  predicate ChangeHolds(c: Category, built: bool) {
    if !built then c.change == Nothing
    else
      SameChange(c.change, ChangeOf(c.earlier, c.checks, Everywhere))
      && forall i :: 0 <= i < |c.types| ==> Agrees(c.types[i].matched, ChangeOf(c.earlier, c.checks, Only(c.types[i].still)).matched)
  }

  function SiteOf(b: Board): Site { Site(b.technical.checks, b.content.checks, b.built, b.priority, b.table) }

  predicate GainsHold(b: Board) {
    var site, technical, content := SiteOf(b), Ready(b.technical.checks), Ready(b.content.checks);
    (forall i :: 0 <= i < |b.tasks| ==> SameGains(b.tasks[i].gains, GainsWith(site, technical, content, b.tasks[i].findings)))
    && (!b.built ==> |b.batches| == 0)
    && forall i :: 0 <= i < |b.batches| ==>
         var ids := Ids(b.batches[i].findings);
         Agrees(b.batches[i].told.technical, GainWhen(technical, b.technical.checks, ids)) && Agrees(b.batches[i].told.content, GainWhen(content, b.content.checks, ids))
  }

  predicate PagesHold(p: Option<Part>) { p.Some? && p.value.pages.Some? ==> PagesFit(p.value.feed, p.value.pages.value) }

  function FeedIn(p: Option<Part>): Option<Feed> { if p.Some? then Some(p.value.feed) else None }

  predicate Holds(r: Rule, b: Board) {
    match r
    case ScoreRule => ScoreHolds(b.technical, b.built) && ScoreHolds(b.content, b.built)
    case TypeRule => TypesHold(b.technical, b.built) && TypesHold(b.content, b.built)
    case ChangeRule => ChangeHolds(b.technical, b.built) && ChangeHolds(b.content, b.built)
    case GainRule => GainsHold(b)
    case TaskRule => var site := SiteOf(b); forall i :: 0 <= i < |b.tasks| ==> FactsHold(site, b.tasks, b.tasks[i])
    case OrderRule => Ordered(b.tasks)
    case CompleteRule => Listed(b.tasks) == multiset(b.faults) && b.members == b.due
    case ItemRule => forall i :: 0 <= i < |b.items| ==> ItemHolds(b.items[i])
    case SearchRule => b.search.Some? ==> FeedFits(b.search.value.feed) && FiguresFit(b.search.value.feed, b.search.value.figures)
    case PageRule => PagesHold(b.search) && PagesHold(b.ai)
    case AiRule => b.ai.Some? ==> FeedFits(b.ai.value.feed) && SubsetFits(b.ai.value.feed, FeedIn(b.search), b.ai.value.withheld, b.ai.value.figures)
    case BrandRule => forall i :: 0 <= i < |b.splits| ==> SplitFits(b.splits[i].total, b.splits[i].source, b.splits[i].told)
    case RatingRule => forall i :: 0 <= i < |b.providers| ==>
      var p := b.providers[i];
      |p.told| == |p.domains| && forall k :: 0 <= k < |p.domains| ==> p.told[k] == StandingOf(p.domains[k], b.limit)
    case QueueRule => forall i :: 0 <= i < |b.providers| ==> SummaryFits(b.providers[i].told, b.providers[i].summary) && QueueFits(b.providers[i].told, b.providers[i].queue)
    case SourceRule => (forall i :: 0 <= i < |b.sources| ==> StatusFits(b.sources[i]) && (b.whole && b.sources[i].wanted ==> b.sources[i].told)) && (b.whole ==> b.unplanned == 0)
    case WatchRule => b.watching == b.watch.Some? && (b.watch.Some? ==> W.ReportFits(b.watch.value))
    case LossRule => b.watch.Some? ==> W.WorkFits(b.watch.value) && forall i :: 0 <= i < |b.watch.value.waiting| ==> W.PageFits(b.watch.value, b.watch.value.waiting[i])
    case FollowRule => b.watch.Some? ==> W.NextFits(b.watch.value)
  }
}
