include "Policy.dfy"

module OpportunityChecker {
  import opened OpportunityPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule, at: int)

  method RepeatedUrl(pages: seq<Page>) returns (at: int)
    ensures at == -1 <==> UrlsUnique(pages)
    ensures at == -1 || 0 <= at < |pages|
  {
    var seen: set<string> := {};
    var k := 0;
    while k < |pages|
      invariant 0 <= k <= |pages|
      invariant UrlsUnique(pages[..k])
      invariant forall i :: 0 <= i < k ==> pages[i].url in seen
      invariant forall u :: u in seen ==> exists i :: 0 <= i < k && pages[i].url == u
    {
      if pages[k].url in seen {
        return k;
      }
      seen := seen + {pages[k].url};
      k := k + 1;
    }
    assert pages[..k] == pages;
    return -1;
  }

  method SecondSpelling(pages: seq<Page>) returns (at: int)
    ensures at == -1 <==> PagesUnique(pages)
    ensures at == -1 || 0 <= at < |pages|
  {
    var seen: set<string> := {};
    var k := 0;
    while k < |pages|
      invariant 0 <= k <= |pages|
      invariant PagesUnique(pages[..k])
      invariant forall i :: 0 <= i < k ==> pages[i].address.page in seen
      invariant forall u :: u in seen ==> exists i :: 0 <= i < k && pages[i].address.page == u
    {
      if pages[k].address.page in seen {
        return k;
      }
      seen := seen + {pages[k].address.page};
      k := k + 1;
    }
    assert pages[..k] == pages;
    return -1;
  }

  method SecondHost(pages: seq<Page>) returns (at: int)
    ensures at == -1 <==> OneHost(pages)
    ensures at == -1 || 0 <= at < |pages|
  {
    var host: map<string, string> := map[];
    var k := 0;
    while k < |pages|
      invariant 0 <= k <= |pages|
      invariant forall i :: 0 <= i < k ==> pages[i].address.bare in host && host[pages[i].address.bare] == pages[i].address.host
      invariant forall b :: b in host ==> exists i :: 0 <= i < k && pages[i].address.bare == b && pages[i].address.host == host[b]
    {
      var at := pages[k].address;
      if at.bare in host && host[at.bare] != at.host {
        return k;
      }
      host := host[at.bare := at.host];
      k := k + 1;
    }
    return -1;
  }

  method InvalidPage(pages: seq<Page>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |pages| ==> PageValid(pages[i])
    ensures at == -1 || (0 <= at < |pages| && !PageValid(pages[at]))
  {
    var k := 0;
    while k < |pages|
      invariant 0 <= k <= |pages|
      invariant forall i :: 0 <= i < k ==> PageValid(pages[i])
    {
      if !PageValid(pages[k]) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method UnknownSource(pages: seq<Page>, entries: seq<Entry>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |entries| ==> entries[i].page in pages
    ensures at == -1 || (0 <= at < |entries| && entries[at].page !in pages)
  {
    var known := set p | p in pages;
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k ==> entries[i].page in pages
    {
      if entries[k].page !in known {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method WrongTitle(entries: seq<Entry>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |entries| && entries[i].action == ReviewTitle ==> Classify(entries[i].page) == ReviewTitle
    ensures at == -1 || (0 <= at < |entries| && entries[at].action == ReviewTitle && Classify(entries[at].page) != ReviewTitle)
  {
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k && entries[i].action == ReviewTitle ==> Classify(entries[i].page) == ReviewTitle
    {
      if entries[k].action == ReviewTitle && Classify(entries[k].page) != ReviewTitle {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method WrongClass(entries: seq<Entry>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |entries| ==> entries[i].action == Classify(entries[i].page)
    ensures at == -1 || (0 <= at < |entries| && entries[at].action != Classify(entries[at].page))
  {
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k ==> entries[i].action == Classify(entries[i].page)
    {
      if entries[k].action != Classify(entries[k].page) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method OutOfOrder(entries: seq<Entry>) returns (at: int)
    ensures at == -1 <==> forall i, j :: 0 <= i < j < |entries| ==> InOrder(entries[i], entries[j])
    ensures at == -1 || (1 <= at < |entries| && !InOrder(entries[at - 1], entries[at]))
  {
    var k := 1;
    while k < |entries|
      invariant 1 <= k
      invariant k <= |entries| || |entries| == 0
      invariant forall i, j :: 0 <= i < j < k && j < |entries| ==> InOrder(entries[i], entries[j])
    {
      if !InOrder(entries[k - 1], entries[k]) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method Check(q: Request, r: Report) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, r)
    ensures v.Rejected? ==> !Holds(v.rule, q, r)
  {
    if !DaysValid(q.days) || |q.pages| == 0 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, -1);
    }
    var at := InvalidPage(q.pages);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := RepeatedUrl(q.pages);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := SecondSpelling(q.pages);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := SecondHost(q.pages);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    if r.start !in q.days || (exists i :: 0 <= i < |q.days| && !(r.start <= q.days[i] <= r.end)) || r.end != r.start + 27 || r.end >= q.asOf {
      assert !Holds(PeriodBound, q, r);
      return Rejected(PeriodBound, -1);
    }
    at := UnknownSource(q.pages, r.entries);
    if at != -1 {
      assert !Holds(SourceKept, q, r);
      return Rejected(SourceKept, at);
    }
    at := WrongTitle(r.entries);
    if at != -1 {
      assert !Holds(TitleRule, q, r);
      return Rejected(TitleRule, at);
    }
    at := WrongClass(r.entries);
    if at != -1 {
      assert !Holds(ClassRule, q, r);
      return Rejected(ClassRule, at);
    }
    if q.target.None? && multiset(PagesOf(r.entries)) != multiset(q.pages) {
      assert !Holds(Complete, q, r);
      return Rejected(Complete, -1);
    }
    at := OutOfOrder(r.entries);
    if at != -1 {
      assert !Holds(Ordered, q, r);
      return Rejected(Ordered, at);
    }
    if q.target.Some? && !(|r.entries| == 1 && r.entries[0].page.url == q.target.value && r.entries[0].action == ReviewTitle) {
      assert !Holds(TargetRule, q, r);
      return Rejected(TargetRule, -1);
    }
    forall rule: Rule ensures Holds(rule, q, r) {
      match rule
      case ExportValid =>
      case PeriodBound =>
      case SourceKept =>
      case TitleRule =>
      case ClassRule =>
      case Complete =>
      case Ordered =>
      case TargetRule =>
    }
    return Accepted;
  }
}
