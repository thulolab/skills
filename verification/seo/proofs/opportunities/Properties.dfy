include "../../specifications/opportunities/Policy.dfy"

module OpportunityProperties {
  import opened OpportunityPolicy

  ghost predicate LowDataCase(p: Page) { p.impressions < 50 }

  ghost predicate TitleCase(p: Page) { p.impressions >= 50 && p.clicks == 0 && p.num <= 20 * p.den }

  ghost predicate ImproveCase(p: Page) { p.impressions >= 50 && p.clicks > 0 && 4 * p.den <= p.num && p.num <= 20 * p.den }

  ghost predicate InspectCase(p: Page) { !LowDataCase(p) && !TitleCase(p) && !ImproveCase(p) }

  lemma OPP01_ExactlyTheDocumentedClass(p: Page)
    requires PageValid(p)
    ensures Classify(p) == LowData <==> LowDataCase(p)
    ensures Classify(p) == ReviewTitle <==> TitleCase(p)
    ensures Classify(p) == ImproveExisting <==> ImproveCase(p)
    ensures Classify(p) == InspectIntent <==> InspectCase(p)
  {
  }

  lemma OPP02_CasesNeverOverlap(p: Page)
    requires PageValid(p)
    ensures !(LowDataCase(p) && TitleCase(p))
    ensures !(LowDataCase(p) && ImproveCase(p))
    ensures !(TitleCase(p) && ImproveCase(p))
    ensures LowDataCase(p) || TitleCase(p) || ImproveCase(p) || InspectCase(p)
  {
  }

  lemma OPP03_TitleTestsAreEligible(q: Request, r: Report, i: int)
    requires Acceptable(q, r)
    requires 0 <= i < |r.entries| && r.entries[i].action == ReviewTitle
    ensures r.entries[i].page.clicks == 0
    ensures r.entries[i].page.impressions >= 50
    ensures r.entries[i].page.num <= 20 * r.entries[i].page.den
  {
    assert Holds(TitleRule, q, r);
  }

  lemma RepeatCountsTwice(s: seq<Page>, i: int, j: int)
    requires 0 <= i < j < |s| && s[i] == s[j]
    ensures multiset(s)[s[i]] >= 2
  {
    assert s == s[..i] + [s[i]] + s[i + 1..j] + [s[j]] + s[j + 1..];
  }

  lemma UniqueCountsOnce(s: seq<Page>, p: Page)
    requires UrlsUnique(s)
    ensures multiset(s)[p] <= 1
  {
    if |s| > 0 {
      var head := s[..|s| - 1];
      var last := s[|s| - 1];
      assert s == head + [last];
      UniqueCountsOnce(head, p);
      if last == p && multiset(head)[p] == 1 {
        assert p in head;
        var k :| 0 <= k < |head| && head[k] == p;
        assert s[k].url == s[|s| - 1].url;
      }
    }
  }

  lemma OPP04_NothingLostOrRepeated(q: Request, r: Report)
    requires Acceptable(q, r) && q.target.None?
    ensures |r.entries| == |q.pages|
    ensures forall p :: p in q.pages ==> exists i :: 0 <= i < |r.entries| && r.entries[i].page == p
    ensures forall i, j :: 0 <= i < j < |r.entries| ==> r.entries[i].page.url != r.entries[j].page.url
  {
    assert Holds(ExportValid, q, r) && Holds(Complete, q, r) && Holds(SourceKept, q, r);
    var kept := PagesOf(r.entries);
    assert |multiset(kept)| == |kept| && |multiset(q.pages)| == |q.pages|;
    forall p | p in q.pages ensures exists i :: 0 <= i < |r.entries| && r.entries[i].page == p {
      assert p in multiset(q.pages);
      assert p in multiset(kept);
      assert p in kept;
      var i :| 0 <= i < |kept| && kept[i] == p;
      assert r.entries[i].page == p;
    }
    forall i, j | 0 <= i < j < |r.entries| ensures r.entries[i].page.url != r.entries[j].page.url {
      if r.entries[i].page.url == r.entries[j].page.url {
        var a :| 0 <= a < |q.pages| && q.pages[a] == r.entries[i].page;
        var b :| 0 <= b < |q.pages| && q.pages[b] == r.entries[j].page;
        assert a == b;
        assert kept[i] == kept[j];
        RepeatCountsTwice(kept, i, j);
        UniqueCountsOnce(q.pages, kept[i]);
      }
    }
  }

  ghost predicate SameValues(a: Page, b: Page)
  {
    a.url == b.url && a.clicks == b.clicks && a.impressions == b.impressions && a.num * b.den == b.num * a.den
  }

  lemma OPP05_SourceValuesKept(q: Request, r: Report, i: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries|
    ensures exists k :: 0 <= k < |q.pages| && SameValues(q.pages[k], r.entries[i].page)
  {
    assert Holds(SourceKept, q, r);
    assert r.entries[i].page in q.pages;
    var k :| 0 <= k < |q.pages| && q.pages[k] == r.entries[i].page;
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

  ghost predicate Eligible(q: Request, url: string, p: Page)
  {
    p in q.pages && p.url == url && p.clicks == 0 && p.impressions >= 50 && p.num <= 20 * p.den
  }

  lemma OPP07_TitleQueryNeedsEligiblePage(q: Request, r: Report)
    requires Acceptable(q, r) && q.target.Some?
    ensures |r.entries| == 1 && Eligible(q, q.target.value, r.entries[0].page)
  {
    assert Holds(TargetRule, q, r) && Holds(SourceKept, q, r) && Holds(TitleRule, q, r);
  }

  lemma OPP07_EligiblePageIsAnswered(q: Request, start: int, p: Page)
    requires q.target.Some? && Eligible(q, q.target.value, p)
    requires Holds(ExportValid, q, Report(start, start + 27, []))
    requires Holds(PeriodBound, q, Report(start, start + 27, []))
    ensures Acceptable(q, Report(start, start + 27, [Entry(p, ReviewTitle)]))
  {
    var r := Report(start, start + 27, [Entry(p, ReviewTitle)]);
    assert Classify(p) == ReviewTitle;
    forall rule: Rule ensures Holds(rule, q, r) {
      match rule
      case ExportValid => assert Holds(ExportValid, q, Report(start, start + 27, []));
      case PeriodBound => assert Holds(PeriodBound, q, Report(start, start + 27, []));
      case SourceKept =>
      case TitleRule =>
      case ClassRule =>
      case Complete =>
      case Ordered =>
      case TargetRule =>
    }
  }

  lemma DistinctSize(s: seq<int>)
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
    ensures |q.pages| > 0
    ensures forall i, j :: 0 <= i < j < |q.pages| ==> q.pages[i].url != q.pages[j].url
    ensures forall i, j :: 0 <= i < j < |q.days| ==> q.days[i] != q.days[j]
    ensures forall i :: 0 <= i < |q.pages| ==> 0 <= q.pages[i].clicks <= q.pages[i].impressions && q.pages[i].den > 0 && q.pages[i].num >= q.pages[i].den
  {
    assert Holds(ExportValid, q, r);
  }

  lemma OPP10_OnePageHasOneRow(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries| && 0 <= j < |q.pages|
    requires r.entries[i].page.address.page == q.pages[j].address.page
    ensures r.entries[i].page == q.pages[j]
  {
    assert Holds(ExportValid, q, r) && Holds(SourceKept, q, r);
    assert r.entries[i].page in q.pages;
    var k :| 0 <= k < |q.pages| && q.pages[k] == r.entries[i].page;
    assert k == j;
  }

  lemma OPP10_ATitleTestSeesEveryClickOfItsPage(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < |r.entries| && r.entries[i].action == ReviewTitle && 0 <= j < |q.pages|
    requires r.entries[i].page.address.page == q.pages[j].address.page
    ensures q.pages[j].clicks == 0
  {
    OPP10_OnePageHasOneRow(q, r, i, j);
    OPP03_TitleTestsAreEligible(q, r, i);
  }

  lemma OPP10_OneHostForEachSite(q: Request, r: Report, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |q.pages| && q.pages[i].address.bare == q.pages[j].address.bare
    ensures q.pages[i].address.host == q.pages[j].address.host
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
