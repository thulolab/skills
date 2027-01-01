include "../quotes/Policy.dfy"

module KeywordEvidence {
  import Quotes = QuotePolicy

  datatype Maybe = Nothing | Some(value: int)

  datatype Market = Market(country: string, language: string)

  datatype Kind = SearchConsole | Tracked | Assistant | Suggestion | Rival | Volume | Forum

  datatype Window = Untimed | Timed(start: int, end: int, months: int, search: string, filtered: bool, hidden: bool, linked: bool, limit: int)

  datatype Cost = Cost(provider: string, lookup: string, quote: Maybe, charged: Maybe)

  datatype Source = Source(kind: Kind, market: Market, on: int, posted: Maybe, rows: int, window: Window, site: string, cost: Cost)

  datatype Reading = Reading(source: int, value: Maybe, rank: Maybe, page: string)

  datatype Phrase = Phrase(text: string, market: Market, seen: seq<Reading>, heads: seq<string>)

  datatype Shape = Article | Product | Tool | ShapeUnknown

  datatype Results = Results(query: string, market: Market, on: int, sites: seq<string>, shapes: seq<Shape>, target: string, cost: Cost)

  datatype Inventory = Inventory(pages: seq<string>, unread: int, on: int)

  datatype Request = Request(asOf: int, sources: seq<Source>, quotes: seq<Quotes.Quote>, phrases: seq<Phrase>, site: Inventory, results: seq<Results>, elsewhere: seq<Quotes.Paid>)

  predicate From(q: Request, r: Reading, kind: Kind)
  {
    0 <= r.source < |q.sources| && q.sources[r.source].kind == kind
  }

  predicate WholeMonth(q: Request, r: Reading)
  {
    From(q, r, SearchConsole) && r.value.Some? && q.sources[r.source].window.Timed? && q.sources[r.source].window.months == 1
  }

  predicate Comparable(a: Window, b: Window)
  {
    a.Timed? && b.Timed? && (a.end < b.start || b.end < a.start) && a.search == b.search && a.filtered == b.filtered
  }

  predicate BothMonths(q: Request, p: Phrase, a: nat, b: nat)
    requires a < |p.seen| && b < |p.seen|
  {
    WholeMonth(q, p.seen[a]) && WholeMonth(q, p.seen[b]) && Comparable(q.sources[p.seen[a].source].window, q.sources[p.seen[b].source].window)
  }

  predicate EarlierMonth(q: Request, p: Phrase, a: nat, b: nat)
    requires b < a < |p.seen|
  {
    exists c :: 0 <= c < b && BothMonths(q, p, a, c) && BothMonths(q, p, b, c)
  }

  predicate ThreeMonths(q: Request, p: Phrase)
  {
    exists a, b :: 0 <= b < a < |p.seen| && BothMonths(q, p, a, b) && EarlierMonth(q, p, a, b)
  }

  predicate WindowHeld(s: Source)
  {
    if s.kind == SearchConsole then
      s.window.Timed? && s.window.end < s.on && (s.window.end == s.window.start + 27 || 1 <= s.window.months <= 12)
    else s.window.Untimed?
  }

  predicate Complete(s: Source)
  {
    s.kind == SearchConsole && s.window.Timed? && !s.window.filtered && !s.window.hidden && s.window.linked && s.rows < s.window.limit
  }
}
