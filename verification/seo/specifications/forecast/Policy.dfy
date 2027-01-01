module ForecastPolicy {
  datatype Option<T> = None | Some(value: T)

  datatype Reading = Reading(day: int, month: int, value: int)

  datatype Series = Series(name: string, readings: seq<Reading>)

  datatype Ratio = Ratio(num: int, den: int)

  datatype Status = Candidate | Hold | Insufficient

  datatype Rise = Rise(month: int, before: int, after: int)

  datatype Line = Line(month: int, before: Ratio, after: Ratio, lift: Ratio, hit: bool)

  datatype Row = Row(name: string, status: Status, hits: int, history: seq<Line>, missing: seq<int>, middle: Option<Ratio>)

  datatype Request = Request(weekly: bool, asOf: int, asOfMonth: int, series: seq<Series>)

  datatype Outlook = Outlook(asOf: int, target: int, rows: seq<Row>)

  datatype Rule = ExportValid | MonthRule | Complete | CandidateRule | HistoryRule | StatusRule | MiddleRule | Ordered

  function Need(weekly: bool): int
  {
    if weekly then 4 else 1
  }

  ghost function Values(readings: seq<Reading>, month: int): seq<int>
  {
    if |readings| == 0 then []
    else
      var last := readings[|readings| - 1];
      Values(readings[..|readings| - 1], month) + (if last.month == month && last.value > 0 then [last.value] else [])
  }

  function Insert(x: int, s: seq<int>): seq<int>
    ensures |Insert(x, s)| == |s| + 1
  {
    if |s| == 0 || x <= s[0] then [x] + s else [s[0]] + Insert(x, s[1..])
  }

  function Sorted(s: seq<int>): seq<int>
    ensures |Sorted(s)| == |s|
  {
    if |s| == 0 then [] else Insert(s[0], Sorted(s[1..]))
  }

  function TwiceMedian(s: seq<int>): int
    requires |s| > 0
  {
    var t := Sorted(s);
    t[(|t| - 1) / 2] + t[|t| / 2]
  }

  function RiseFrom(month: int, before: seq<int>, after: seq<int>, need: int): Option<Rise>
    requires need > 0
  {
    if |before| < need || |after| < need then None else Some(Rise(month, TwiceMedian(before), TwiceMedian(after)))
  }

  ghost function RiseIn(s: Series, month: int, need: int): Option<Rise>
    requires need > 0
  {
    RiseFrom(month, Values(s.readings, month - 1), Values(s.readings, month), need)
  }

  function Kept(month: int, rise: Option<Rise>): seq<Rise>
  {
    if rise.Some? then [rise.value] else []
  }

  function Gap(month: int, rise: Option<Rise>): seq<int>
  {
    if rise.Some? then [] else [month]
  }

  ghost function Rises(s: Series, target: int, need: int): seq<Rise>
    requires need > 0
  {
    Kept(target - 36, RiseIn(s, target - 36, need)) + Kept(target - 24, RiseIn(s, target - 24, need)) + Kept(target - 12, RiseIn(s, target - 12, need))
  }

  ghost function Gaps(s: Series, target: int, need: int): seq<int>
    requires need > 0
  {
    Gap(target - 36, RiseIn(s, target - 36, need)) + Gap(target - 24, RiseIn(s, target - 24, need)) + Gap(target - 12, RiseIn(s, target - 12, need))
  }

  predicate Hit(r: Rise)
  {
    r.after - r.before >= 10 && 5 * r.after >= 6 * r.before
  }

  function Hits(rises: seq<Rise>): int
  {
    if |rises| == 0 then 0 else (if Hit(rises[0]) then 1 else 0) + Hits(rises[1..])
  }

  function Classify(rises: seq<Rise>): Status
  {
    if |rises| < 3 then Insufficient else if Hits(rises) >= 2 then Candidate else Hold
  }

  predicate Equals(r: Ratio, num: int, den: int)
  {
    r.den > 0 && r.num * den == num * r.den
  }

  predicate LineFits(line: Line, rise: Rise)
  {
    line.month == rise.month
    && Equals(line.before, rise.before, 2)
    && Equals(line.after, rise.after, 2)
    && Equals(line.lift, rise.after - rise.before, 2)
    && line.hit == Hit(rise)
  }

  predicate MiddleFits(middle: Option<Ratio>, rises: seq<Rise>)
  {
    if |rises| == 3 then
      middle.Some? && Equals(middle.value, TwiceMedian([rises[0].after - rises[0].before, rises[1].after - rises[1].before, rises[2].after - rises[2].before]), 4)
    else
      middle.None?
  }

  predicate InOrder(a: Row, b: Row)
  {
    (a.status == Candidate && b.status != Candidate)
    || ((a.status == Candidate <==> b.status == Candidate) && a.hits >= b.hits)
  }

  predicate ReadingsValid(weekly: bool, readings: seq<Reading>)
  {
    (forall i :: 0 <= i < |readings| ==> 0 <= readings[i].value <= 100)
    && (forall i, j :: 0 <= i < j < |readings| ==> readings[i].day != readings[j].day)
    && (weekly ==> forall i :: 0 <= i < |readings| ==> (readings[i].day - readings[0].day) % 7 == 0)
  }

  predicate LabelsUnique(series: seq<Series>)
  {
    forall i, j :: 0 <= i < j < |series| ==> series[i].name != series[j].name
  }

  function Labels(series: seq<Series>): seq<string>
  {
    seq(|series|, i requires 0 <= i < |series| => series[i].name)
  }

  function RowLabels(rows: seq<Row>): seq<string>
  {
    seq(|rows|, i requires 0 <= i < |rows| => rows[i].name)
  }

  ghost predicate RowHolds(rule: Rule, row: Row, rises: seq<Rise>, gaps: seq<int>)
  {
    match rule
    case CandidateRule => row.status == Candidate ==> Classify(rises) == Candidate
    case HistoryRule =>
      |row.history| == |rises|
      && (forall i :: 0 <= i < |rises| ==> LineFits(row.history[i], rises[i]))
      && row.missing == gaps
    case StatusRule => row.status == Classify(rises) && row.hits == Hits(rises)
    case MiddleRule => MiddleFits(row.middle, rises)
    case _ => true
  }

  ghost predicate Holds(rule: Rule, q: Request, r: Outlook)
  {
    match rule
    case ExportValid =>
      |q.series| > 0
      && (forall i :: 0 <= i < |q.series| ==> |q.series[i].name| > 0 && ReadingsValid(q.weekly, q.series[i].readings))
      && LabelsUnique(q.series)
    case MonthRule =>
      r.asOf == q.asOf && r.target == q.asOfMonth + 1
    case Complete =>
      multiset(RowLabels(r.rows)) == multiset(Labels(q.series))
    case Ordered =>
      forall i, j :: 0 <= i < j < |r.rows| ==> InOrder(r.rows[i], r.rows[j])
    case _ =>
      forall i, j :: 0 <= i < |r.rows| && 0 <= j < |q.series| && r.rows[i].name == q.series[j].name ==>
        RowHolds(rule, r.rows[i], Rises(q.series[j], q.asOfMonth + 1, Need(q.weekly)), Gaps(q.series[j], q.asOfMonth + 1, Need(q.weekly)))
  }

  ghost predicate Acceptable(q: Request, r: Outlook)
  {
    forall rule: Rule :: Holds(rule, q, r)
  }
}
