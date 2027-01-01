module OpportunityPages {
  datatype Address = Address(page: string, plain: string, host: string, bare: string)

  datatype Row = Row(url: string, address: Address, clicks: int, impressions: int, num: int, den: int)

  datatype Sum = Sum(first: Row, addresses: seq<string>, clicks: int, impressions: int, top: int, bottom: int)

  datatype Page = Page(url: string, addresses: seq<string>, clicks: int, impressions: int, num: int, den: int)

  function Start(r: Row): Sum
  {
    Sum(r, [r.url], r.clicks, r.impressions, r.impressions * r.num, r.den)
  }

  function Add(s: Sum, r: Row): Sum
  {
    Sum(s.first, s.addresses + [r.url], s.clicks + r.clicks, s.impressions + r.impressions, s.top * r.den + r.impressions * r.num * s.bottom, s.bottom * r.den)
  }

  function Name(s: Sum): string
  {
    s.first.address.page
  }

  ghost function Place(sums: seq<Sum>, name: string): nat
    ensures Place(sums, name) <= |sums|
    ensures Place(sums, name) < |sums| ==> Name(sums[Place(sums, name)]) == name
  {
    if |sums| == 0 then 0 else if Name(sums[0]) == name then 0 else 1 + Place(sums[1..], name)
  }

  ghost function Put(sums: seq<Sum>, r: Row): seq<Sum>
  {
    var at := Place(sums, r.address.page);
    if at < |sums| then sums[at := Add(sums[at], r)] else sums + [Start(r)]
  }

  ghost function Merge(rows: seq<Row>): seq<Sum>
  {
    if |rows| == 0 then [] else Put(Merge(rows[..|rows| - 1]), rows[|rows| - 1])
  }

  function Shown(s: Sum): Page
  {
    if s.impressions == 0
    then Page(s.first.address.plain, s.addresses, s.clicks, 0, s.first.num, s.first.den)
    else Page(s.first.address.plain, s.addresses, s.clicks, s.impressions, s.top, s.bottom * s.impressions)
  }

  predicate SumsApart(sums: seq<Sum>)
  {
    forall i, j :: 0 <= i < j < |sums| ==> sums[i].first.address.plain != sums[j].first.address.plain
  }

  predicate Same(a: Page, b: Page)
  {
    a.url == b.url && a.addresses == b.addresses && a.clicks == b.clicks && a.impressions == b.impressions && a.den > 0 && a.num * b.den == b.num * a.den
  }
}
