include "Claims.dfy"

module ScorecardRules {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened WorkPolicy
  import opened SourcePolicy
  import opened PagePolicy
  import opened LinkPolicy
  import opened ScorecardBoard
  import opened ScorecardClaims
  import W = WatchPolicy

  datatype Rule = ScoreRule | TypeRule | ChangeRule | GainRule | TaskRule | OrderRule | CompleteRule | ItemRule | SearchRule | PageRule | AiRule | BrandRule | RatingRule | QueueRule | SourceRule | WatchRule | LossRule | FollowRule | PartRule | TierRule | DropRule | SealRule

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
    case WatchRule => b.watching == b.watch.Some? && (b.watch.Some? ==> W.ReportFits(b.watch.value) && W.GapFits(b.watch.value))
    case LossRule => b.watch.Some? ==> W.WorkFits(b.watch.value) && forall i :: 0 <= i < |b.watch.value.waiting| ==> W.PageFits(b.watch.value, b.watch.value.waiting[i])
    case FollowRule => b.watch.Some? ==> W.NextFits(b.watch.value)
    case PartRule => forall i :: 0 <= i < |b.sections| ==> b.sections[i].there == (b.sections[i].shown && !b.sections[i].bare)
    case TierRule => forall i :: 0 <= i < |b.tasks| ==> TierHolds(b.tasks[i])
    case DropRule => DropsFit(Counting(b), b.drops)
    case SealRule => b.told == b.sealed
  }
}
