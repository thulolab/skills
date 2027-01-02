include "Pages.dfy"

module OpportunityPolicy {
  import opened OpportunityPages

  datatype Option<T> = None | Some(value: T)

  datatype Action = ReviewTitle | ImproveExisting | InspectIntent | LowData

  datatype Entry = Entry(page: Page, action: Action)

  datatype Request = Request(rows: seq<Row>, days: seq<int>, asOf: int, target: Option<string>)

  datatype Report = Report(start: int, end: int, entries: seq<Entry>)

  datatype Rule = ExportValid | PeriodBound | SourceKept | TitleRule | ClassRule | Complete | Ordered | TargetRule

  function Classify(p: Page): Action
  {
    if p.impressions < 50 then LowData
    else if p.clicks == 0 && p.num <= 20 * p.den then ReviewTitle
    else if 4 * p.den <= p.num <= 20 * p.den then ImproveExisting
    else InspectIntent
  }

  function Judge(s: Sum): Action
  {
    Classify(Shown(s))
  }

  function Rank(a: Action): int
  {
    match a
    case ReviewTitle => 0
    case ImproveExisting => 1
    case InspectIntent => 2
    case LowData => 3
  }

  predicate IsWebAddress(url: string)
  {
    (|url| > 7 && url[..7] == "http://") || (|url| > 8 && url[..8] == "https://")
  }

  predicate RowValid(r: Row)
  {
    IsWebAddress(r.url) && r.den > 0 && r.num >= r.den && 0 <= r.clicks <= r.impressions
  }

  predicate DaysValid(days: seq<int>)
  {
    |days| == 28
    && (forall i, j :: 0 <= i < j < |days| ==> days[i] != days[j])
    && (forall i, j :: 0 <= i < |days| && 0 <= j < |days| ==> days[i] - days[j] < 28)
  }

  predicate UrlsUnique(rows: seq<Row>)
  {
    forall i, j :: 0 <= i < j < |rows| ==> rows[i].url != rows[j].url
  }

  predicate OneHost(rows: seq<Row>)
  {
    forall i, j :: 0 <= i < j < |rows| ==> rows[i].address.bare == rows[j].address.bare ==> rows[i].address.host == rows[j].address.host
  }

  predicate EntriesApart(entries: seq<Entry>)
  {
    forall i, j :: 0 <= i < j < |entries| ==> entries[i].page.url != entries[j].page.url
  }

  predicate InOrder(a: Entry, b: Entry)
  {
    Rank(a.action) < Rank(b.action)
    || (Rank(a.action) == Rank(b.action) && a.page.impressions >= b.page.impressions)
  }

  ghost predicate Backed(e: Entry, sums: seq<Sum>)
  {
    exists k :: 0 <= k < |sums| && Same(e.page, Shown(sums[k]))
  }

  ghost predicate Told(s: Sum, entries: seq<Entry>)
  {
    exists i :: 0 <= i < |entries| && Same(entries[i].page, Shown(s))
  }

  ghost predicate Holds(rule: Rule, q: Request, r: Report)
  {
    match rule
    case ExportValid =>
      DaysValid(q.days)
      && |q.rows| > 0
      && (forall i :: 0 <= i < |q.rows| ==> RowValid(q.rows[i]))
      && UrlsUnique(q.rows)
      && OneHost(q.rows)
      && SumsApart(Merge(q.rows))
    case PeriodBound =>
      r.start in q.days
      && (forall i :: 0 <= i < |q.days| ==> r.start <= q.days[i] <= r.end)
      && r.end == r.start + 27
      && r.end < q.asOf
    case SourceKept =>
      forall i :: 0 <= i < |r.entries| ==> Backed(r.entries[i], Merge(q.rows))
    case TitleRule =>
      forall i, k :: 0 <= i < |r.entries| && 0 <= k < |Merge(q.rows)| && Same(r.entries[i].page, Shown(Merge(q.rows)[k])) && r.entries[i].action == ReviewTitle ==> Judge(Merge(q.rows)[k]) == ReviewTitle
    case ClassRule =>
      forall i, k :: 0 <= i < |r.entries| && 0 <= k < |Merge(q.rows)| && Same(r.entries[i].page, Shown(Merge(q.rows)[k])) ==> r.entries[i].action == Judge(Merge(q.rows)[k])
    case Complete =>
      q.target.None? ==> EntriesApart(r.entries) && forall k :: 0 <= k < |Merge(q.rows)| ==> Told(Merge(q.rows)[k], r.entries)
    case Ordered =>
      forall i, j :: 0 <= i < j < |r.entries| ==> InOrder(r.entries[i], r.entries[j])
    case TargetRule =>
      q.target.Some? ==> |r.entries| == 1 && r.entries[0].page.url == q.target.value && r.entries[0].action == ReviewTitle
  }

  ghost predicate Acceptable(q: Request, r: Report)
  {
    forall rule: Rule :: Holds(rule, q, r)
  }
}
