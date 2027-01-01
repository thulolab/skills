include "../../specifications/opportunities/Policy.dfy"

module OpportunityProperties {
  import opened OpportunityPages
  import opened OpportunityPolicy

  ghost predicate LowDataCase(p: Page) { p.impressions < 50 }

  ghost predicate TitleCase(p: Page) { p.impressions >= 50 && p.clicks == 0 && p.num <= 20 * p.den }

  ghost predicate ImproveCase(p: Page) { p.impressions >= 50 && p.clicks > 0 && 4 * p.den <= p.num && p.num <= 20 * p.den }

  ghost predicate InspectCase(p: Page) { !LowDataCase(p) && !TitleCase(p) && !ImproveCase(p) }

  lemma OPP01_ExactlyTheDocumentedClass(p: Page)
    requires p.den > 0 && p.clicks >= 0
    ensures Classify(p) == LowData <==> LowDataCase(p)
    ensures Classify(p) == ReviewTitle <==> TitleCase(p)
    ensures Classify(p) == ImproveExisting <==> ImproveCase(p)
    ensures Classify(p) == InspectIntent <==> InspectCase(p)
  {
  }

  lemma OPP02_CasesNeverOverlap(p: Page)
    requires p.den > 0
    ensures !(LowDataCase(p) && TitleCase(p))
    ensures !(LowDataCase(p) && ImproveCase(p))
    ensures !(TitleCase(p) && ImproveCase(p))
    ensures LowDataCase(p) || TitleCase(p) || ImproveCase(p) || InspectCase(p)
  {
  }

  ghost function RowsOf(rows: seq<Row>, name: string): seq<Row>
  {
    if |rows| == 0 then []
    else if rows[|rows| - 1].address.page == name then RowsOf(rows[..|rows| - 1], name) + [rows[|rows| - 1]]
    else RowsOf(rows[..|rows| - 1], name)
  }

  ghost function Urls(rows: seq<Row>): seq<string>
  {
    seq(|rows|, i requires 0 <= i < |rows| => rows[i].url)
  }

  ghost function Clicks(rows: seq<Row>): int
  {
    if |rows| == 0 then 0 else Clicks(rows[..|rows| - 1]) + rows[|rows| - 1].clicks
  }

  ghost function Impressions(rows: seq<Row>): int
  {
    if |rows| == 0 then 0 else Impressions(rows[..|rows| - 1]) + rows[|rows| - 1].impressions
  }

  ghost function Weighed(rows: seq<Row>): real
  {
    if |rows| == 0 then 0.0
    else if rows[|rows| - 1].den == 0 then Weighed(rows[..|rows| - 1])
    else Weighed(rows[..|rows| - 1]) + rows[|rows| - 1].impressions as real * (rows[|rows| - 1].num as real / rows[|rows| - 1].den as real)
  }

  ghost predicate Sound(rows: seq<Row>)
  {
    forall i :: 0 <= i < |rows| ==> RowValid(rows[i])
  }

  ghost predicate Holding(s: Sum, group: seq<Row>)
  {
    |group| > 0
    && s.first == group[0]
    && s.addresses == Urls(group)
    && s.clicks == Clicks(group)
    && s.impressions == Impressions(group)
    && s.bottom > 0
    && s.top as real / s.bottom as real == Weighed(group)
  }

  lemma Joining(top: int, bottom: int, weight: int, num: int, den: int)
    requires bottom > 0 && den > 0
    ensures bottom * den > 0
    ensures (top * den + weight * num * bottom) as real / (bottom * den) as real == top as real / bottom as real + weight as real * (num as real / den as real)
  {
    var t, b, w, n, d := top as real, bottom as real, weight as real, num as real, den as real;
    assert (top * den + weight * num * bottom) as real == t * d + w * n * b;
    assert (bottom * den) as real == b * d;
    assert t * d / (b * d) == t / b;
    assert w * n * b / (b * d) == w * n / d;
    assert w * n / d == w * (n / d);
  }

  lemma StartHolds(r: Row)
    requires RowValid(r)
    ensures Holding(Start(r), [r])
  {
    var group := [r];
    assert group[..0] == [];
    assert Urls(group) == [r.url];
    assert (r.impressions * r.num) as real / r.den as real == r.impressions as real * (r.num as real / r.den as real);
  }

  lemma AddHolds(s: Sum, r: Row, group: seq<Row>)
    requires RowValid(r) && Holding(s, group)
    ensures Holding(Add(s, r), group + [r])
  {
    var more := group + [r];
    assert more[..|more| - 1] == group;
    assert Urls(more) == Urls(group) + [r.url];
    Joining(s.top, s.bottom, r.impressions, r.num, r.den);
  }

  lemma NoneYet(rows: seq<Row>, name: string)
    requires forall i :: 0 <= i < |rows| ==> rows[i].address.page != name
    ensures RowsOf(rows, name) == []
  {
  }

  lemma PlaceMisses(sums: seq<Sum>, name: string)
    requires Place(sums, name) == |sums|
    ensures forall k :: 0 <= k < |sums| ==> Name(sums[k]) != name
  {
    if |sums| > 0 {
      PlaceMisses(sums[1..], name);
      assert forall k :: 1 <= k < |sums| ==> sums[k] == sums[1..][k - 1];
    }
  }

  ghost predicate Merged(rows: seq<Row>, sums: seq<Sum>)
  {
    (forall i, j :: 0 <= i < j < |sums| ==> Name(sums[i]) != Name(sums[j]))
    && (forall i :: 0 <= i < |rows| ==> exists k :: 0 <= k < |sums| && Name(sums[k]) == rows[i].address.page)
    && (forall k :: 0 <= k < |sums| ==> Holding(sums[k], RowsOf(rows, Name(sums[k]))))
  }

  lemma OPP11_EveryRowIsInExactlyOnePage(rows: seq<Row>)
    requires Sound(rows)
    ensures Merged(rows, Merge(rows))
  {
    if |rows| > 0 {
      var before, r := rows[..|rows| - 1], rows[|rows| - 1];
      var past, sums, name := Merge(before), Merge(rows), r.address.page;
      OPP11_EveryRowIsInExactlyOnePage(before);
      var at := Place(past, name);
      if at < |past| {
        AddHolds(past[at], r, RowsOf(before, name));
        assert sums == past[at := Add(past[at], r)];
        assert forall k :: 0 <= k < |sums| ==> Name(sums[k]) == Name(past[k]);
      } else {
        PlaceMisses(past, name);
        NoneYet(before, name);
        StartHolds(r);
        assert sums == past + [Start(r)];
      }
      forall i | 0 <= i < |rows| ensures exists k :: 0 <= k < |sums| && Name(sums[k]) == rows[i].address.page {
        if i < |before| {
          var k :| 0 <= k < |past| && Name(past[k]) == before[i].address.page;
          assert Name(sums[k]) == rows[i].address.page;
        } else {
          assert Name(sums[if at < |past| then at else |past|]) == name;
        }
      }
    }
  }

  ghost function AllClicks(sums: seq<Sum>): int
  {
    if |sums| == 0 then 0 else AllClicks(sums[..|sums| - 1]) + sums[|sums| - 1].clicks
  }

  ghost function AllImpressions(sums: seq<Sum>): int
  {
    if |sums| == 0 then 0 else AllImpressions(sums[..|sums| - 1]) + sums[|sums| - 1].impressions
  }

  ghost function AllAddresses(sums: seq<Sum>): int
  {
    if |sums| == 0 then 0 else AllAddresses(sums[..|sums| - 1]) + |sums[|sums| - 1].addresses|
  }

  lemma OneMore(sums: seq<Sum>, at: int, r: Row)
    requires 0 <= at < |sums|
    ensures AllClicks(sums[at := Add(sums[at], r)]) == AllClicks(sums) + r.clicks
    ensures AllImpressions(sums[at := Add(sums[at], r)]) == AllImpressions(sums) + r.impressions
    ensures AllAddresses(sums[at := Add(sums[at], r)]) == AllAddresses(sums) + 1
  {
    var more, last := sums[at := Add(sums[at], r)], |sums| - 1;
    if at < last {
      OneMore(sums[..last], at, r);
      assert more[..last] == sums[..last][at := Add(sums[at], r)];
    } else {
      assert more[..last] == sums[..last];
    }
  }

  lemma OPP11_TheSumsAreThoseOfTheExport(rows: seq<Row>)
    ensures AllClicks(Merge(rows)) == Clicks(rows)
    ensures AllImpressions(Merge(rows)) == Impressions(rows)
    ensures AllAddresses(Merge(rows)) == |rows|
  {
    if |rows| > 0 {
      var before, r := rows[..|rows| - 1], rows[|rows| - 1];
      var past := Merge(before);
      OPP11_TheSumsAreThoseOfTheExport(before);
      var at := Place(past, r.address.page);
      if at < |past| {
        OneMore(past, at, r);
      } else {
        assert (past + [Start(r)])[..|past|] == past;
      }
    }
  }

  lemma Dividing(top: int, bottom: int, n: int)
    requires bottom > 0 && n > 0
    ensures bottom * n > 0 && top as real / (bottom * n) as real == top as real / bottom as real / n as real
  {
  }

  lemma Counted(rows: seq<Row>)
    requires Sound(rows)
    ensures 0 <= Clicks(rows) <= Impressions(rows)
  {
  }

  lemma PartIsSound(rows: seq<Row>, name: string)
    requires Sound(rows)
    ensures Sound(RowsOf(rows, name))
  {
  }

  lemma OPP12_ThePositionIsTheExactWeightedMean(rows: seq<Row>, k: int)
    requires Sound(rows) && 0 <= k < |Merge(rows)|
    ensures Shown(Merge(rows)[k]).den > 0 && Shown(Merge(rows)[k]).clicks >= 0
    ensures var group, shown := RowsOf(rows, Name(Merge(rows)[k])), Shown(Merge(rows)[k]);
      && |group| > 0 && shown.addresses == Urls(group) && shown.clicks == Clicks(group) && shown.impressions == Impressions(group)
      && (shown.impressions > 0 ==> shown.num as real / shown.den as real == Weighed(group) / Impressions(group) as real)
      && (shown.impressions == 0 ==> shown.num == group[0].num && shown.den == group[0].den)
  {
    OPP11_EveryRowIsInExactlyOnePage(rows);
    var s := Merge(rows)[k];
    var group := RowsOf(rows, Name(s));
    PartIsSound(rows, Name(s));
    Counted(group);
    assert RowValid(group[0]);
    if s.impressions > 0 {
      Dividing(s.top, s.bottom, s.impressions);
    }
  }

  lemma SameClass(a: Page, b: Page)
    requires Same(a, b) && b.den > 0
    ensures Classify(a) == Classify(b)
  {
    SameSide(a, b, 4);
    SameSide(a, b, 20);
  }

  lemma SameSide(a: Page, b: Page, n: int)
    requires Same(a, b) && b.den > 0
    ensures a.num <= n * a.den <==> b.num <= n * b.den
    ensures n * a.den <= a.num <==> n * b.den <= b.num
  {
    var x, y := a.num - n * a.den, b.num - n * b.den;
    assert x * b.den == y * a.den;
    SameSign(x, b.den, y, a.den);
  }

  lemma SameSign(x: int, p: int, y: int, r: int)
    requires p > 0 && r > 0 && x * p == y * r
    ensures x <= 0 <==> y <= 0
    ensures x >= 0 <==> y >= 0
  {
    if x > 0 { assert x * p > 0; }
    if x < 0 { assert x * p < 0; }
    if y > 0 { assert y * r > 0; }
    if y < 0 { assert y * r < 0; }
  }

  lemma Behind(q: Request, r: Report, i: int) returns (k: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries|
    ensures 0 <= k < |Merge(q.rows)| && Same(r.entries[i].page, Shown(Merge(q.rows)[k])) && Shown(Merge(q.rows)[k]).den > 0 && Shown(Merge(q.rows)[k]).clicks >= 0
    ensures r.entries[i].action == Judge(Merge(q.rows)[k])
  {
    assert Holds(ExportValid, q, r) && Holds(SourceKept, q, r) && Holds(ClassRule, q, r);
    assert Backed(r.entries[i], Merge(q.rows));
    k :| 0 <= k < |Merge(q.rows)| && Same(r.entries[i].page, Shown(Merge(q.rows)[k]));
    OPP12_ThePositionIsTheExactWeightedMean(q.rows, k);
  }

  lemma OPP03_TitleTestsAreEligible(q: Request, r: Report, i: int)
    requires Acceptable(q, r)
    requires 0 <= i < |r.entries| && r.entries[i].action == ReviewTitle
    ensures TitleCase(r.entries[i].page)
  {
    assert Holds(TitleRule, q, r);
    var k := Behind(q, r, i);
    SameClass(r.entries[i].page, Shown(Merge(q.rows)[k]));
  }

  lemma OPP01_TheReportedClassIsTheDocumentedOne(q: Request, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries|
    ensures r.entries[i].action == Classify(r.entries[i].page)
  {
    var k := Behind(q, r, i);
    SameClass(r.entries[i].page, Shown(Merge(q.rows)[k]));
  }

  lemma DistinctSize<T>(s: seq<T>)
    requires forall i, j :: 0 <= i < j < |s| ==> s[i] != s[j]
    ensures |set d | d in s| == |s|
  {
    if |s| > 0 {
      var head := s[..|s| - 1];
      var last := s[|s| - 1];
      DistinctSize(head);
      assert s == head + [last];
      assert (set d | d in s) == (set d | d in head) + {last};
      assert last !in head;
    }
  }

  lemma OPP04_NothingLostOrRepeated(q: Request, r: Report)
    requires Acceptable(q, r) && q.target.None?
    ensures |r.entries| == |Merge(q.rows)|
    ensures forall k :: 0 <= k < |Merge(q.rows)| ==> exists i :: 0 <= i < |r.entries| && Same(r.entries[i].page, Shown(Merge(q.rows)[k]))
    ensures forall i, j :: 0 <= i < j < |r.entries| ==> r.entries[i].page.url != r.entries[j].page.url
  {
    assert Holds(ExportValid, q, r) && Holds(Complete, q, r) && Holds(SourceKept, q, r);
    var sums := Merge(q.rows);
    assert forall k :: 0 <= k < |sums| ==> Told(sums[k], r.entries);
    var told := seq(|r.entries|, i requires 0 <= i < |r.entries| => r.entries[i].page.url);
    var known := seq(|sums|, k requires 0 <= k < |sums| => sums[k].first.address.plain);
    DistinctSize(told);
    DistinctSize(known);
    forall url ensures url in told <==> url in known {
      if url in told {
        var i :| 0 <= i < |told| && told[i] == url;
        assert Backed(r.entries[i], sums);
        var k :| 0 <= k < |sums| && Same(r.entries[i].page, Shown(sums[k]));
        assert known[k] == url;
      }
      if url in known {
        var k :| 0 <= k < |known| && known[k] == url;
        var i :| 0 <= i < |r.entries| && Same(r.entries[i].page, Shown(sums[k]));
        assert told[i] == url;
      }
    }
    assert (set u | u in told) == (set u | u in known);
  }

  lemma OPP05_SourceValuesKept(q: Request, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries|
    ensures exists k :: 0 <= k < |Merge(q.rows)| && Same(r.entries[i].page, Shown(Merge(q.rows)[k]))
  {
    assert Holds(SourceKept, q, r);
    assert Backed(r.entries[i], Merge(q.rows));
  }

  lemma OPP06_DocumentedOrder(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |r.entries|
    ensures r.entries[j].action == ReviewTitle ==> r.entries[i].action == ReviewTitle
    ensures r.entries[j].action == ImproveExisting ==> r.entries[i].action in {ReviewTitle, ImproveExisting}
    ensures r.entries[j].action == InspectIntent ==> r.entries[i].action != LowData
    ensures r.entries[i].action == r.entries[j].action ==> r.entries[i].page.impressions >= r.entries[j].page.impressions
  {
    assert Holds(Ordered, q, r);
    assert InOrder(r.entries[i], r.entries[j]);
  }

  ghost predicate Eligible(q: Request, url: string, k: int)
  {
    0 <= k < |Merge(q.rows)| && Shown(Merge(q.rows)[k]).url == url && TitleCase(Shown(Merge(q.rows)[k]))
  }

  lemma OPP07_TitleQueryNeedsEligiblePage(q: Request, r: Report)
    requires Acceptable(q, r) && q.target.Some?
    ensures |r.entries| == 1 && exists k :: Eligible(q, q.target.value, k)
  {
    assert Holds(TargetRule, q, r);
    var k := Behind(q, r, 0);
    OPP01_ExactlyTheDocumentedClass(Shown(Merge(q.rows)[k]));
    assert Eligible(q, q.target.value, k);
  }

  lemma OPP07_EligiblePageIsAnswered(q: Request, start: int, k: int)
    requires q.target.Some? && Eligible(q, q.target.value, k)
    requires Holds(ExportValid, q, Report(start, start + 27, []))
    requires Holds(PeriodBound, q, Report(start, start + 27, []))
    ensures Acceptable(q, Report(start, start + 27, [Entry(Shown(Merge(q.rows)[k]), ReviewTitle)]))
  {
    var page := Shown(Merge(q.rows)[k]);
    var r := Report(start, start + 27, [Entry(page, ReviewTitle)]);
    OPP12_ThePositionIsTheExactWeightedMean(q.rows, k);
    assert Same(page, page);
    forall rule: Rule ensures Holds(rule, q, r) {
      match rule
      case ExportValid => assert Holds(ExportValid, q, Report(start, start + 27, []));
      case PeriodBound => assert Holds(PeriodBound, q, Report(start, start + 27, []));
      case SourceKept => assert Backed(r.entries[0], Merge(q.rows));
      case TitleRule =>
      case ClassRule =>
      case Complete =>
      case Ordered =>
      case TargetRule =>
    }
  }

  ghost function Window(start: int, n: nat): set<int>
    ensures |Window(start, n)| == n
    ensures forall d :: d in Window(start, n) <==> start <= d < start + n
  {
    if n == 0 then {} else Window(start, n - 1) + {start + n - 1}
  }

  lemma SameSizeSubset(a: set<int>, b: set<int>)
    requires a <= b && |a| == |b|
    ensures a == b
  {
    assert b == a + (b - a);
    assert |b| == |a| + |b - a|;
  }

  lemma OPP08_EveryDayPresent(q: Request, r: Report, day: int)
    requires Acceptable(q, r) && r.start <= day <= r.end
    ensures day in q.days
    ensures |q.days| == 28
  {
    assert Holds(ExportValid, q, r) && Holds(PeriodBound, q, r);
    var present := set d | d in q.days;
    var window := Window(r.start, 28);
    DistinctSize(q.days);
    assert present <= window;
    SameSizeSubset(present, window);
    assert day in window;
  }

  lemma OPP08_BadExportsRefused(q: Request, r: Report)
    requires Acceptable(q, r)
    ensures |q.rows| > 0 && Sound(q.rows)
    ensures forall i, j :: 0 <= i < j < |q.rows| ==> q.rows[i].url != q.rows[j].url
    ensures forall i, j :: 0 <= i < j < |q.days| ==> q.days[i] != q.days[j]
  {
    assert Holds(ExportValid, q, r);
  }

  lemma OPP10_NoTwoReportedRowsAreOnePage(q: Request, r: Report, i: int, j: int, k: int, l: int)
    requires Acceptable(q, r) && q.target.None? && 0 <= i < j < |r.entries| && 0 <= k < |Merge(q.rows)| && 0 <= l < |Merge(q.rows)|
    requires Same(r.entries[i].page, Shown(Merge(q.rows)[k])) && Same(r.entries[j].page, Shown(Merge(q.rows)[l]))
    ensures Name(Merge(q.rows)[k]) != Name(Merge(q.rows)[l])
  {
    assert Holds(ExportValid, q, r) && Holds(Complete, q, r);
    OPP11_EveryRowIsInExactlyOnePage(q.rows);
  }

  lemma NoClicksAtAll(rows: seq<Row>, j: int)
    requires Sound(rows) && 0 <= j < |rows| && Clicks(rows) == 0
    ensures rows[j].clicks == 0
  {
    Counted(rows[..|rows| - 1]);
    if j < |rows| - 1 {
      NoClicksAtAll(rows[..|rows| - 1], j);
    }
  }

  lemma RowIsInItsPart(rows: seq<Row>, j: int)
    requires 0 <= j < |rows|
    ensures rows[j] in RowsOf(rows, rows[j].address.page)
  {
    if j < |rows| - 1 {
      RowIsInItsPart(rows[..|rows| - 1], j);
    }
  }

  lemma OPP10_ATitleTestSeesEveryClickOfItsPage(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries| && r.entries[i].action == ReviewTitle && 0 <= j < |q.rows|
    requires q.rows[j].url in r.entries[i].page.addresses
    ensures forall n :: 0 <= n < |q.rows| && q.rows[n].address.page == q.rows[j].address.page ==> q.rows[n].clicks == 0
  {
    assert Holds(ExportValid, q, r);
    var k := Behind(q, r, i);
    OPP11_EveryRowIsInExactlyOnePage(q.rows);
    OPP12_ThePositionIsTheExactWeightedMean(q.rows, k);
    var name := Name(Merge(q.rows)[k]);
    var group := RowsOf(q.rows, name);
    OPP01_ExactlyTheDocumentedClass(Shown(Merge(q.rows)[k]));
    PartIsSound(q.rows, name);
    var g :| 0 <= g < |group| && group[g].url == q.rows[j].url;
    PartIsOfThePage(q.rows, name);
    forall n | 0 <= n < |q.rows| && q.rows[n].address.page == q.rows[j].address.page ensures q.rows[n].clicks == 0 {
      RowIsInItsPart(q.rows, n);
      var m :| 0 <= m < |group| && group[m] == q.rows[n];
      NoClicksAtAll(group, m);
    }
  }

  lemma PartIsOfThePage(rows: seq<Row>, name: string)
    ensures forall r :: r in RowsOf(rows, name) ==> r in rows && r.address.page == name
  {
  }

  lemma OPP10_OneHostForEachSite(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |q.rows| && q.rows[i].address.bare == q.rows[j].address.bare
    ensures q.rows[i].address.host == q.rows[j].address.host
  {
    assert Holds(ExportValid, q, r);
  }

  lemma OPP09_PeriodEndsBeforeAsOf(q: Request, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |q.days|
    ensures q.days[i] < q.asOf
    ensures r.start <= q.days[i] <= r.end
    ensures r.end - r.start == 27
  {
    assert Holds(PeriodBound, q, r);
  }
}
