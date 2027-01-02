include "Policy.dfy"

module ForecastChecker {
  import opened ForecastPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule, at: int)

  method RepeatedLabel(series: seq<Series>) returns (at: int)
    ensures at == -1 <==> LabelsUnique(series)
    ensures at == -1 || 0 <= at < |series|
  {
    var seen: set<string> := {};
    var k := 0;
    while k < |series|
      invariant 0 <= k <= |series|
      invariant LabelsUnique(series[..k])
      invariant forall i :: 0 <= i < k ==> series[i].name in seen
      invariant forall u :: u in seen ==> exists i :: 0 <= i < k && series[i].name == u
    {
      if series[k].name in seen {
        return k;
      }
      seen := seen + {series[k].name};
      k := k + 1;
    }
    assert series[..k] == series;
    return -1;
  }

  method ReadingsSound(weekly: bool, readings: seq<Reading>) returns (sound: bool)
    ensures sound <==> ReadingsValid(weekly, readings)
  {
    var seen: set<int> := {};
    var k := 0;
    while k < |readings|
      invariant 0 <= k <= |readings|
      invariant ReadingsValid(weekly, readings[..k])
      invariant forall i :: 0 <= i < k ==> readings[i].day in seen
      invariant forall d :: d in seen ==> exists i :: 0 <= i < k && readings[i].day == d
    {
      if !(0 <= readings[k].value <= 100) || readings[k].day in seen || (weekly && (readings[k].day - readings[0].day) % 7 != 0) {
        return false;
      }
      seen := seen + {readings[k].day};
      k := k + 1;
    }
    assert readings[..k] == readings;
    return true;
  }

  method BadSeries(weekly: bool, series: seq<Series>) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |series| ==> |series[i].name| > 0 && ReadingsValid(weekly, series[i].readings)
    ensures at == -1 || 0 <= at < |series|
  {
    var k := 0;
    while k < |series|
      invariant 0 <= k <= |series|
      invariant forall i :: 0 <= i < k ==> |series[i].name| > 0 && ReadingsValid(weekly, series[i].readings)
    {
      var sound := ReadingsSound(weekly, series[k].readings);
      if |series[k].name| == 0 || !sound {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method Collect(readings: seq<Reading>, month: int) returns (found: seq<int>)
    ensures found == Values(readings, month)
  {
    found := [];
    var k := 0;
    while k < |readings|
      invariant 0 <= k <= |readings|
      invariant found == Values(readings[..k], month)
    {
      assert readings[..k + 1][..k] == readings[..k];
      if readings[k].month == month && readings[k].value > 0 {
        found := found + [readings[k].value];
      }
      k := k + 1;
    }
    assert readings[..k] == readings;
  }

  method Look(s: Series, month: int, need: int) returns (rise: Option<Rise>)
    requires need > 0
    ensures rise == RiseIn(s, month, need)
  {
    var before := Collect(s.readings, month - 1);
    var after := Collect(s.readings, month);
    rise := RiseFrom(month, before, after, need);
  }

  method Compare(s: Series, target: int, need: int) returns (rises: seq<Rise>, gaps: seq<int>)
    requires need > 0
    ensures rises == Rises(s, target, need) && gaps == Gaps(s, target, need)
  {
    var third := Look(s, target - 36, need);
    var second := Look(s, target - 24, need);
    var first := Look(s, target - 12, need);
    rises := Kept(target - 36, third) + Kept(target - 24, second) + Kept(target - 12, first);
    gaps := Gap(target - 36, third) + Gap(target - 24, second) + Gap(target - 12, first);
  }

  method JudgeRow(row: Row, rises: seq<Rise>, gaps: seq<int>) returns (broken: Option<Rule>)
    ensures broken.None? <==> RowHolds(CandidateRule, row, rises, gaps) && RowHolds(HistoryRule, row, rises, gaps) && RowHolds(StatusRule, row, rises, gaps) && RowHolds(MiddleRule, row, rises, gaps)
    ensures broken.Some? ==> broken.value in {CandidateRule, HistoryRule, StatusRule, MiddleRule} && !RowHolds(broken.value, row, rises, gaps)
  {
    if row.status == Candidate && Classify(rises) != Candidate {
      return Some(CandidateRule);
    }
    if |row.history| != |rises| || (exists i :: 0 <= i < |rises| && !LineFits(row.history[i], rises[i])) || row.missing != gaps {
      return Some(HistoryRule);
    }
    if row.status != Classify(rises) || row.hits != Hits(rises) {
      return Some(StatusRule);
    }
    if !MiddleFits(row.middle, rises) {
      return Some(MiddleRule);
    }
    return None;
  }

  method Find(series: seq<Series>, name: string) returns (at: int)
    ensures at == -1 <==> forall i :: 0 <= i < |series| ==> series[i].name != name
    ensures at == -1 || (0 <= at < |series| && series[at].name == name)
  {
    var k := 0;
    while k < |series|
      invariant 0 <= k <= |series|
      invariant forall i :: 0 <= i < k ==> series[i].name != name
    {
      if series[k].name == name {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  ghost predicate RowSound(q: Request, row: Row)
  {
    forall j :: 0 <= j < |q.series| && row.name == q.series[j].name ==>
      var rises, gaps := Rises(q.series[j], q.asOfMonth + 1, Need(q.weekly)), Gaps(q.series[j], q.asOfMonth + 1, Need(q.weekly));
      RowHolds(CandidateRule, row, rises, gaps) && RowHolds(HistoryRule, row, rises, gaps) && RowHolds(StatusRule, row, rises, gaps) && RowHolds(MiddleRule, row, rises, gaps)
  }

  method OutOfOrder(rows: seq<Row>) returns (at: int)
    ensures at == -1 <==> forall i, j :: 0 <= i < j < |rows| ==> InOrder(rows[i], rows[j])
    ensures at == -1 || (1 <= at < |rows| && !InOrder(rows[at - 1], rows[at]))
  {
    var k := 1;
    while k < |rows|
      invariant 1 <= k
      invariant k <= |rows| || |rows| == 0
      invariant forall i, j :: 0 <= i < j < k && j < |rows| ==> InOrder(rows[i], rows[j])
    {
      if !InOrder(rows[k - 1], rows[k]) {
        return k;
      }
      k := k + 1;
    }
    return -1;
  }

  method Check(q: Request, r: Outlook) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, r)
    ensures v.Rejected? ==> !Holds(v.rule, q, r)
  {
    var at := BadSeries(q.weekly, q.series);
    if at != -1 || |q.series| == 0 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    at := RepeatedLabel(q.series);
    if at != -1 {
      assert !Holds(ExportValid, q, r);
      return Rejected(ExportValid, at);
    }
    if r.asOf != q.asOf || r.target != q.asOfMonth + 1 {
      assert !Holds(MonthRule, q, r);
      return Rejected(MonthRule, -1);
    }
    if multiset(RowLabels(r.rows)) != multiset(Labels(q.series)) {
      assert !Holds(Complete, q, r);
      return Rejected(Complete, -1);
    }
    var k := 0;
    while k < |r.rows|
      invariant 0 <= k <= |r.rows|
      invariant forall i :: 0 <= i < k ==> RowSound(q, r.rows[i])
    {
      var j := Find(q.series, r.rows[k].name);
      if j != -1 {
        var rises, gaps := Compare(q.series[j], q.asOfMonth + 1, Need(q.weekly));
        var broken := JudgeRow(r.rows[k], rises, gaps);
        if broken.Some? {
          assert !Holds(broken.value, q, r);
          return Rejected(broken.value, k);
        }
        assert forall i :: 0 <= i < |q.series| && q.series[i].name == r.rows[k].name ==> i == j;
      }
      k := k + 1;
    }
    at := OutOfOrder(r.rows);
    if at != -1 {
      assert !Holds(Ordered, q, r);
      return Rejected(Ordered, at);
    }
    forall rule: Rule ensures Holds(rule, q, r) {
      forall i | 0 <= i < |r.rows| ensures RowSound(q, r.rows[i]) {
      }
      match rule
      case ExportValid =>
      case MonthRule =>
      case Complete =>
      case CandidateRule =>
      case HistoryRule =>
      case StatusRule =>
      case MiddleRule =>
      case Ordered =>
    }
    return Accepted;
  }
}
