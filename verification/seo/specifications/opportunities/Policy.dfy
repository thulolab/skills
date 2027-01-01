module OpportunityPolicy {
  datatype Option<T> = None | Some(value: T)

  datatype Address = Address(page: string, host: string, bare: string)

  datatype Page = Page(url: string, address: Address, clicks: int, impressions: int, num: int, den: int)

  datatype Action = ReviewTitle | ImproveExisting | InspectIntent | LowData

  datatype Entry = Entry(page: Page, action: Action)

  datatype Request = Request(pages: seq<Page>, days: seq<int>, asOf: int, target: Option<string>)

  datatype Report = Report(start: int, end: int, entries: seq<Entry>)

  datatype Rule = ExportValid | PeriodBound | SourceKept | TitleRule | ClassRule | Complete | Ordered | TargetRule

  function Classify(p: Page): Action
  {
    if p.impressions < 50 then LowData
    else if p.clicks == 0 && p.num <= 20 * p.den then ReviewTitle
    else if 4 * p.den <= p.num <= 20 * p.den then ImproveExisting
    else InspectIntent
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

  predicate PageValid(p: Page)
  {
    IsWebAddress(p.url) && p.den > 0 && p.num >= p.den && 0 <= p.clicks <= p.impressions
  }

  predicate DaysValid(days: seq<int>)
  {
    |days| == 28
    && (forall i, j :: 0 <= i < j < |days| ==> days[i] != days[j])
    && (forall i, j :: 0 <= i < |days| && 0 <= j < |days| ==> days[i] - days[j] < 28)
  }

  predicate UrlsUnique(pages: seq<Page>)
  {
    forall i, j :: 0 <= i < j < |pages| ==> pages[i].url != pages[j].url
  }

  predicate PagesUnique(pages: seq<Page>)
  {
    forall i, j :: 0 <= i < j < |pages| ==> pages[i].address.page != pages[j].address.page
  }

  predicate OneHost(pages: seq<Page>)
  {
    forall i, j :: 0 <= i < j < |pages| ==> pages[i].address.bare == pages[j].address.bare ==> pages[i].address.host == pages[j].address.host
  }

  predicate InOrder(a: Entry, b: Entry)
  {
    Rank(a.action) < Rank(b.action)
    || (Rank(a.action) == Rank(b.action) && a.page.impressions >= b.page.impressions)
  }

  function PagesOf(entries: seq<Entry>): seq<Page>
  {
    seq(|entries|, i requires 0 <= i < |entries| => entries[i].page)
  }

  ghost predicate Holds(rule: Rule, q: Request, r: Report)
  {
    match rule
    case ExportValid =>
      DaysValid(q.days)
      && |q.pages| > 0
      && (forall i :: 0 <= i < |q.pages| ==> PageValid(q.pages[i]))
      && UrlsUnique(q.pages)
      && PagesUnique(q.pages)
      && OneHost(q.pages)
    case PeriodBound =>
      r.start in q.days
      && (forall i :: 0 <= i < |q.days| ==> r.start <= q.days[i] <= r.end)
      && r.end == r.start + 27
      && r.end < q.asOf
    case SourceKept =>
      forall i :: 0 <= i < |r.entries| ==> r.entries[i].page in q.pages
    case TitleRule =>
      forall i :: 0 <= i < |r.entries| && r.entries[i].action == ReviewTitle ==> Classify(r.entries[i].page) == ReviewTitle
    case ClassRule =>
      forall i :: 0 <= i < |r.entries| ==> r.entries[i].action == Classify(r.entries[i].page)
    case Complete =>
      q.target.None? ==> multiset(PagesOf(r.entries)) == multiset(q.pages)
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
