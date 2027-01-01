include "Policy.dfy"

module OpportunityChecker {
  import opened OpportunityPages
  import opened OpportunityPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule, at: int)

  method RepeatedUrl(rows: seq<Row>) returns (at: int)
    ensures at == -1 <==> UrlsUnique(rows)
    ensures at == -1 || 0 <= at < |rows|
  {
    var seen: set<string> := {};
    var k := 0;
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant UrlsUnique(rows[..k])
      invariant forall i :: 0 <= i < k ==> rows[i].url in seen
      invariant forall u :: u in seen ==> exists i :: 0 <= i < k && rows[i].url == u
    {
      if rows[k].url in seen {
        return k;
      }
      seen := seen + {rows[k].url};
      k := k + 1;
    }
    assert rows[..k] == rows;
    return -1;
  }

  lemma PlaceFound(sums: seq<Sum>, name: string, at: int)
    requires 0 <= at < |sums| && Name(sums[at]) == name && forall i :: 0 <= i < at ==> Name(sums[i]) != name
    ensures Place(sums, name) == at
  {
    if at > 0 {
      PlaceFound(sums[1..], name, at - 1);
    }
  }

  method Merged(rows: seq<Row>) returns (sums: seq<Sum>)
    ensures sums == Merge(rows)
  {
    sums := [];
    var place: map<string, int> := map[];
    var k := 0;
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant sums == Merge(rows[..k])
      invariant forall i :: 0 <= i < |sums| ==> Name(sums[i]) in place && place[Name(sums[i])] == i
      invariant forall n :: n in place ==> 0 <= place[n] < |sums| && Name(sums[place[n]]) == n
    {
      var r := rows[k];
      assert rows[..k + 1][..k] == rows[..k];
      if r.address.page in place {
        var at := place[r.address.page];
        PlaceFound(sums, r.address.page, at);
        sums := sums[at := Add(sums[at], r)];
      } else {
        place := place[r.address.page := |sums|];
        sums := sums + [Start(r)];
      }
      k := k + 1;
    }
    assert rows[..k] == rows;
  }

  method PlacesOf(sums: seq<Sum>) returns (place: map<string, int>, at: int)
    ensures at == -1 <==> SumsApart(sums)
    ensures at == -1 ==> forall k :: 0 <= k < |sums| ==> sums[k].first.address.plain in place && place[sums[k].first.address.plain] == k
    ensures at == -1 ==> forall u :: u in place ==> 0 <= place[u] < |sums| && sums[place[u]].first.address.plain == u
  {
    place := map[];
    var k := 0;
    while k < |sums|
      invariant 0 <= k <= |sums|
      invariant forall i :: 0 <= i < k ==> sums[i].first.address.plain in place && place[sums[i].first.address.plain] == i
      invariant forall u :: u in place ==> 0 <= place[u] < k && sums[place[u]].first.address.plain == u
    {
      if sums[k].first.address.plain in place {
        return place, k;
      }
      place := place[sums[k].first.address.plain := k];
      k := k + 1;
    }
    return place, -1;
  }

  method SecondHost(rows: seq<Row>) returns (at: int)
    ensures at == -1 <==> OneHost(rows)
    ensures at == -1 || 0 <= at < |rows|
  {
    var host: map<string, string> := map[];
    var k := 0;
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant forall i :: 0 <= i < k ==> rows[i].address.bare in host && host[rows[i].address.bare] == rows[i].address.host
      invariant forall b :: b in host ==> exists i :: 0 <= i < k && rows[i].address.bare == b && rows[i].address.host == host[b]
    {
      var at := rows[k].address;
      if at.bare in host && host[at.bare] != at.host {
        return k;
      }
      host := host[at.bare := at.host];
      k := k + 1;
    }
    return -1;
  }

  method InvalidRow(rows: seq<Row>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |rows| ==> RowValid(rows[i])
    ensures at == -1 || (0 <= at < |rows| && !RowValid(rows[at]))
  {
    var k := 0;
    while k < |rows|
      invariant 0 <= k <= |rows|
      invariant forall i :: 0 <= i < k ==> RowValid(rows[i])
    {
      if !RowValid(rows[k]) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method UnknownSource(sums: seq<Sum>, place: map<string, int>, entries: seq<Entry>) returns (at: int)
    requires forall k :: 0 <= k < |sums| ==> sums[k].first.address.plain in place && place[sums[k].first.address.plain] == k
    requires forall u :: u in place ==> 0 <= place[u] < |sums| && sums[place[u]].first.address.plain == u
    ensures at == -1 ==> forall i :: 0 <= i < |entries| ==> entries[i].page.url in place && Same(entries[i].page, Shown(sums[place[entries[i].page.url]]))
    ensures at == -1 || (0 <= at < |entries| && !Backed(entries[at], sums))
  {
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k ==> entries[i].page.url in place && Same(entries[i].page, Shown(sums[place[entries[i].page.url]]))
    {
      if entries[k].page.url !in place || !Same(entries[k].page, Shown(sums[place[entries[k].page.url]])) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method WrongTitle(sums: seq<Sum>, place: map<string, int>, entries: seq<Entry>) returns (at: int)
    requires forall u :: u in place ==> 0 <= place[u] < |sums|
    requires forall i :: 0 <= i < |entries| ==> entries[i].page.url in place
    ensures at == -1 <==> forall i :: 0 <= i < |entries| && entries[i].action == ReviewTitle ==> Judge(sums[place[entries[i].page.url]]) == ReviewTitle
    ensures at == -1 || (0 <= at < |entries| && entries[at].action == ReviewTitle && Judge(sums[place[entries[at].page.url]]) != ReviewTitle)
  {
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k && entries[i].action == ReviewTitle ==> Judge(sums[place[entries[i].page.url]]) == ReviewTitle
    {
      if entries[k].action == ReviewTitle && Judge(sums[place[entries[k].page.url]]) != ReviewTitle {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method WrongClass(sums: seq<Sum>, place: map<string, int>, entries: seq<Entry>) returns (at: int)
    requires forall u :: u in place ==> 0 <= place[u] < |sums|
    requires forall i :: 0 <= i < |entries| ==> entries[i].page.url in place
    ensures at == -1 <==> forall i :: 0 <= i < |entries| ==> entries[i].action == Judge(sums[place[entries[i].page.url]])
    ensures at == -1 || (0 <= at < |entries| && entries[at].action != Judge(sums[place[entries[at].page.url]]))
  {
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k ==> entries[i].action == Judge(sums[place[entries[i].page.url]])
    {
      if entries[k].action != Judge(sums[place[entries[k].page.url]]) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method TellsAll(sums: seq<Sum>, entries: seq<Entry>) returns (held: bool)
    requires SumsApart(sums)
    requires forall i :: 0 <= i < |entries| ==> Backed(entries[i], sums)
    ensures held <==> EntriesApart(entries) && forall k :: 0 <= k < |sums| ==> Told(sums[k], entries)
  {
    var place: map<string, int> := map[];
    var k := 0;
    while k < |entries|
      invariant 0 <= k <= |entries|
      invariant forall i :: 0 <= i < k ==> entries[i].page.url in place && place[entries[i].page.url] == i
      invariant forall u :: u in place ==> 0 <= place[u] < k && entries[place[u]].page.url == u
    {
      if entries[k].page.url in place {
        return false;
      }
      place := place[entries[k].page.url := k];
      k := k + 1;
    }
    k := 0;
    while k < |sums|
      invariant 0 <= k <= |sums|
      invariant forall i :: 0 <= i < k ==> Told(sums[i], entries)
    {
      var url := sums[k].first.address.plain;
      if url !in place {
        assert !Told(sums[k], entries);
        return false;
      }
      var at := place[url];
      assert Same(entries[at].page, Shown(sums[k])) by {
        var j :| 0 <= j < |sums| && Same(entries[at].page, Shown(sums[j]));
        assert j == k;
      }
      k := k + 1;
    }
    return true;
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
    if !DaysValid(q.days) || |q.rows| == 0 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, -1);
    }
    var at := InvalidRow(q.rows);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := RepeatedUrl(q.rows);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := SecondHost(q.rows);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    var sums := Merged(q.rows);
    var place;
    place, at := PlacesOf(sums);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, -1);
    }
    if r.start !in q.days || (exists i :: 0 <= i < |q.days| && !(r.start <= q.days[i] <= r.end)) || r.end != r.start + 27 || r.end >= q.asOf {
      assert !Holds(PeriodBound, q, r);
      return Rejected(PeriodBound, -1);
    }
    at := UnknownSource(sums, place, r.entries);
    if at != -1 {
      assert !Holds(SourceKept, q, r);
      return Rejected(SourceKept, at);
    }
    at := WrongTitle(sums, place, r.entries);
    if at != -1 {
      assert !Holds(TitleRule, q, r);
      return Rejected(TitleRule, at);
    }
    at := WrongClass(sums, place, r.entries);
    if at != -1 {
      assert !Holds(ClassRule, q, r);
      return Rejected(ClassRule, at);
    }
    if q.target.None? {
      var held := TellsAll(sums, r.entries);
      if !held {
        assert !Holds(Complete, q, r);
        return Rejected(Complete, -1);
      }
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
