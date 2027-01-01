include "Evidence.dfy"
include "Record.dfy"

module KeywordPolicy {
  import Quotes = QuotePolicy
  import opened KeywordEvidence
  import opened KeywordRecord

  datatype Rule = PhrasesKept | PhraseOnce | SourcesKept | RowsKept | ReadingsReal | DemandKept | WindowSound | RecurringShown | AbsenceHeld | DecisionFollows | PagesConsidered | ResultsSupport | PurposeDistinct | ReasonGiven | LookupCovered | LookupWithinYes | ReviewSet | Judged

  predicate ShowsDemand(q: Request, r: Reading)
  {
    r.value.Some? || From(q, r, Suggestion)
  }

  predicate PhraseWanted(q: Request, p: Phrase)
  {
    exists r :: 0 <= r < |p.seen| && ShowsDemand(q, p.seen[r])
  }

  ghost predicate Wanted(q: Request, e: Record, group: int)
  {
    exists i :: 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == group && PhraseWanted(q, q.phrases[i])
  }

  predicate LineKept(q: Request, e: Record, i: int)
    requires 0 <= i < |q.phrases| && |e.lines| == |q.phrases|
  {
    var l, p := e.lines[i], q.phrases[i];
    l.text == p.text && l.market == p.market && 0 <= l.group < |e.groups| && e.groups[l.group].market == p.market
  }

  predicate ReadingSourced(q: Request, p: Phrase, r: Reading)
  {
    0 <= r.source < |q.sources| && q.sources[r.source].market == p.market
    && (q.sources[r.source].kind == Rival ==> r.page != "" && r.rank.Some?)
  }

  predicate SourceDated(q: Request, s: Source)
  {
    s.on <= q.asOf && (s.kind == Forum ==> s.posted.Some? && s.posted.value <= s.on) && (s.kind == Rival ==> s.site != "")
  }

  ghost function CountIn(seen: seq<Reading>, n: nat, source: int): int
    requires n <= |seen|
  {
    if n == 0 then 0 else CountIn(seen, n - 1, source) + (if seen[n - 1].source == source then 1 else 0)
  }

  ghost function Count(phrases: seq<Phrase>, n: nat, source: int): int
    requires n <= |phrases|
  {
    if n == 0 then 0 else Count(phrases, n - 1, source) + CountIn(phrases[n - 1].seen, |phrases[n - 1].seen|, source)
  }

  predicate ReadingReal(r: Reading)
  {
    (r.value.Some? ==> r.value.value >= 1) && (r.rank.Some? ==> r.rank.value >= 1)
  }

  predicate DemandHeld(q: Request, p: Phrase, d: Demand)
  {
    match d
    case Observed(v) =>
      exists r :: 0 <= r < |p.seen| && From(q, p.seen[r], SearchConsole) && p.seen[r].value == Some(v)
    case Estimated(v) =>
      (exists r :: 0 <= r < |p.seen| && !From(q, p.seen[r], SearchConsole) && p.seen[r].value == Some(v))
      && forall r :: 0 <= r < |p.seen| && From(q, p.seen[r], SearchConsole) ==> p.seen[r].value.Nothing?
    case DemandUnknown =>
      forall r :: 0 <= r < |p.seen| ==> p.seen[r].value.Nothing?
  }

  predicate Recent(q: Request, on: int)
  {
    q.asOf - 30 <= on <= q.asOf
  }

  predicate AbsenceShown(q: Request, g: Group)
  {
    match g.served
    case ByPages(urls) => forall i :: 0 <= i < |urls| ==> urls[i] in q.site.pages && urls[i] !in urls[..i]
    case NoPageBySite => |q.site.pages| > 0 && q.site.unread == 0 && Recent(q, q.site.on)
    case NoPageByExport(s) => 0 <= s < |q.sources| && Complete(q.sources[s]) && q.sources[s].market == g.market
    case ServedUnknown => true
  }

  predicate HeadsConsidered(q: Request, e: Record, i: int)
    requires 0 <= i < |q.phrases|
  {
    i < |e.lines| && 0 <= e.lines[i].group < |e.groups| && Creates(e.groups[e.lines[i].group].decision) ==>
      forall h :: 0 <= h < |q.phrases[i].heads| ==> q.phrases[i].heads[h] in e.groups[e.lines[i].group].considered
  }

  predicate SearchedFor(q: Request, e: Record, j: int, query: string)
    requires 0 <= j < |e.groups|
  {
    query != "" && (query == e.groups[j].need || exists i :: 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].group == j && q.phrases[i].text == query)
  }

  predicate Supported(q: Request, e: Record, j: int)
    requires 0 <= j < |e.groups|
  {
    var g := e.groups[j];
    Creates(g.decision) ==>
      0 <= g.results < |q.results|
      && var r := q.results[g.results];
      SearchedFor(q, e, j, r.query) && r.market == g.market && Recent(q, r.on) && ShapeOf(g.decision) in r.shapes
      && |set i | 0 <= i < |r.sites| :: r.sites[i]| >= 3
  }

  predicate Distinct(a: Group, b: Group)
  {
    (a.market == b.market ==> a.need != b.need) && (Creates(a.decision) && Creates(b.decision) ==> a.page != b.page)
  }

  predicate PurposeHeld(q: Request, e: Record, j: int)
    requires 0 <= j < |e.groups|
  {
    (Creates(e.groups[j].decision) ==> e.groups[j].page != "" && e.groups[j].page !in q.site.pages)
    && forall i :: 0 <= i < j ==> Distinct(e.groups[i], e.groups[j])
  }

  function JudgedOn(t: Quotes.Quote, asOf: int): int
  {
    if t.approval.Approval? && t.approval.on < asOf then t.approval.on else asOf
  }

  predicate LookupHeld(q: Request, s: Source)
  {
    match s.quote
    case Nothing => s.charged == Some(0)
    case Some(k) =>
      0 <= k < |q.quotes| && (s.charged.Some? ==> s.charged.value >= 0)
      && var t := q.quotes[k];
      Quotes.YesCurrent(t.approval, s.on)
      && t.scope.country == s.market.country && t.scope.language == s.market.language
      && s.rows <= t.scope.requests * t.scope.rows
      && (s.kind == Rival ==> s.site in t.scope.targets)
  }

  predicate SameYes(a: Quotes.Approval, b: Quotes.Approval)
  {
    a.Approval? && b.Approval? && a.person == b.person && a.on == b.on && a.currency == b.currency && a.total == b.total
    && Quotes.Covers(a.scope, b.scope) && Quotes.Covers(b.scope, a.scope)
  }

  function Bill(q: Request, s: Source, k: int): int
    requires 0 <= k < |q.quotes|
  {
    if s.quote.Some? && 0 <= s.quote.value < |q.quotes| && SameYes(q.quotes[s.quote.value].approval, q.quotes[k].approval)
    then (if s.charged.Some? then s.charged.value else q.quotes[s.quote.value].total)
    else 0
  }

  ghost function Spent(q: Request, n: nat, k: int): int
    requires n <= |q.sources| && 0 <= k < |q.quotes|
  {
    if n == 0 then 0 else Spent(q, n - 1, k) + Bill(q, q.sources[n - 1], k)
  }

  predicate ReviewHeld(q: Request, g: Group)
  {
    if Acts(g.decision) then g.action != "" && g.measure != "" && g.review.Some? && g.review.value >= q.asOf + 28
    else if g.decision == Reject then true
    else g.action != "" && g.review.Some? && g.review.value > q.asOf
  }

  ghost predicate Holds(rule: Rule, q: Request, e: Record)
  {
    match rule
    case PhrasesKept =>
      |q.phrases| > 0 && |e.lines| == |q.phrases| && forall i :: 0 <= i < |q.phrases| ==> LineKept(q, e, i)
    case PhraseOnce =>
      forall i, j :: 0 <= i < j < |q.phrases| ==> (q.phrases[i].text, q.phrases[i].market) != (q.phrases[j].text, q.phrases[j].market)
    case SourcesKept =>
      (forall i :: 0 <= i < |q.sources| ==> SourceDated(q, q.sources[i]))
      && forall i :: 0 <= i < |q.phrases| ==> |q.phrases[i].seen| > 0 && forall r :: 0 <= r < |q.phrases[i].seen| ==> ReadingSourced(q, q.phrases[i], q.phrases[i].seen[r])
    case RowsKept =>
      forall s :: 0 <= s < |q.sources| ==> Count(q.phrases, |q.phrases|, s) == q.sources[s].rows
    case ReadingsReal =>
      forall i :: 0 <= i < |q.phrases| ==> forall r :: 0 <= r < |q.phrases[i].seen| ==> ReadingReal(q.phrases[i].seen[r])
    case DemandKept =>
      forall i :: 0 <= i < |q.phrases| && i < |e.lines| ==> DemandHeld(q, q.phrases[i], e.lines[i].demand)
    case WindowSound =>
      forall i :: 0 <= i < |q.sources| ==> WindowHeld(q.sources[i])
    case RecurringShown =>
      forall i :: 0 <= i < |q.phrases| && i < |e.lines| && e.lines[i].recurring ==> ThreeMonths(q, q.phrases[i])
    case AbsenceHeld =>
      forall g :: 0 <= g < |e.groups| ==> AbsenceShown(q, e.groups[g])
    case DecisionFollows =>
      forall g :: 0 <= g < |e.groups| ==> e.groups[g].decision == Decide(e.groups[g], Wanted(q, e, g))
    case PagesConsidered =>
      forall i :: 0 <= i < |q.phrases| ==> HeadsConsidered(q, e, i)
    case ResultsSupport =>
      forall g :: 0 <= g < |e.groups| ==> Supported(q, e, g)
    case PurposeDistinct =>
      forall g :: 0 <= g < |e.groups| ==> PurposeHeld(q, e, g)
    case ReasonGiven =>
      forall g :: 0 <= g < |e.groups| ==> e.groups[g].need != "" && e.groups[g].reason != ""
    case LookupCovered =>
      (forall k :: 0 <= k < |q.quotes| ==> Quotes.Acceptable(q.quotes[k], JudgedOn(q.quotes[k], q.asOf)))
      && forall i :: 0 <= i < |q.sources| ==> LookupHeld(q, q.sources[i])
    case LookupWithinYes =>
      forall k :: 0 <= k < |q.quotes| && q.quotes[k].approval.Approval? ==> Spent(q, |q.sources|, k) <= q.quotes[k].approval.total
    case ReviewSet =>
      forall g :: 0 <= g < |e.groups| ==> ReviewHeld(q, e.groups[g])
    case Judged =>
      e.judge != "" && e.judged <= q.asOf && forall i :: 0 <= i < |q.sources| ==> q.sources[i].on <= e.judged
  }

  ghost predicate Acceptable(q: Request, e: Record)
  {
    forall rule: Rule :: Holds(rule, q, e)
  }
}
