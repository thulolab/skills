include "Policy.dfy"

module ScheduleChecker {
  import opened SchedulePolicy

  datatype Verdict = Accepted | Rejected(rule: Rule, at: int)

  const InputRules: set<Rule> := {LimitsPositive, PagesDistinct, MoveValid, AlternatesAgree, AlternatesKnown}

  function Count(days: map<int, int>, day: int): int
  {
    if day in days then days[day] else 0
  }

  function Groups(weeks: map<int, set<set<string>>>, week: int): set<set<string>>
  {
    if week in weeks then weeks[week] else {}
  }

  method Split(m: Move, s: seq<Article>) returns (picked: seq<Article>, standing: seq<Placed>)
    ensures picked == Picked(m, s) && standing == Standing(m, s)
    ensures forall a :: a in picked <==> a in s && Chosen(m, a)
  {
    picked, standing := [], [];
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s|
      invariant picked == Picked(m, s[..i]) && standing == Standing(m, s[..i])
    {
      assert s[..i + 1][..i] == s[..i];
      if Chosen(m, s[i]) {
        picked := picked + [s[i]];
      } else if s[i].slot.Dated? {
        standing := standing + [Placed(Names(s[i]), s[i].slot.day)];
      }
      i := i + 1;
    }
    assert s[..|s|] == s;
    PickedAreChosen(m, s);
  }

  method Tally(s: seq<Placed>) returns (days: map<int, int>, weeks: map<int, set<set<string>>>)
    ensures forall day :: Count(days, day) == OnDay(s, day)
    ensures forall week :: Groups(weeks, week) == InWeek(s, week)
    ensures forall day :: day in days ==> OnDay(s, day) > 0
  {
    days, weeks := map[], map[];
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s|
      invariant forall day :: Count(days, day) == OnDay(s[..i], day)
      invariant forall week :: Groups(weeks, week) == InWeek(s[..i], week)
      invariant forall day :: day in days ==> OnDay(s[..i], day) > 0
    {
      assert s[..i + 1][..i] == s[..i];
      assert s[..i + 1] == s[..i] + [s[i]];
      var p := s[i];
      days := days[p.day := Count(days, p.day) + 1];
      weeks := weeks[Week(p.day) := Groups(weeks, Week(p.day)) + {p.names}];
      i := i + 1;
    }
    assert s[..|s|] == s;
  }

  method CheckInput(q: Request, m: Move, ghost entries: seq<Entry>) returns (v: Verdict)
    ensures v.Accepted? <==> forall rule :: rule in InputRules ==> Holds(rule, q, m, entries)
    ensures v.Rejected? ==> v.rule in InputRules && !Holds(v.rule, q, m, entries)
  {
    if q.perDay < 1 || q.perWeek < 1 {
      assert !Holds(LimitsPositive, q, m, entries);
      return Rejected(LimitsPositive, 0);
    }
    var files: set<string>, at: map<string, int> := {}, map[];
    var i := 0;
    while i < |q.articles|
      invariant 0 <= i <= |q.articles|
      invariant forall j, k :: 0 <= j < k < i ==> q.articles[j].file != q.articles[k].file && q.articles[j].path != q.articles[k].path
      invariant forall f :: f in files <==> exists j :: 0 <= j < i && q.articles[j].file == f
      invariant forall p :: p in at <==> exists j :: 0 <= j < i && q.articles[j].path == p
      invariant forall p :: p in at ==> 0 <= at[p] < i && q.articles[at[p]].path == p
    {
      var a := q.articles[i];
      if a.file in files || a.path in at {
        assert !Holds(PagesDistinct, q, m, entries);
        return Rejected(PagesDistinct, i);
      }
      files, at := files + {a.file}, at[a.path := i];
      i := i + 1;
    }
    assert Holds(PagesDistinct, q, m, entries);
    if First(m) <= q.today || (m.Shift? && (m.days == 0 || m.days < -Horizon || m.days > Horizon)) {
      assert !Holds(MoveValid, q, m, entries);
      return Rejected(MoveValid, First(m));
    }
    i := 0;
    while i < |q.articles|
      invariant 0 <= i <= |q.articles|
      invariant forall j, b :: 0 <= j < i && b in q.articles && (Scoped(m, q.articles[j]) || Scoped(m, b)) && b.path in Names(q.articles[j]) ==> Names(q.articles[j]) == Names(b)
    {
      var a := q.articles[i];
      if exists name :: name in Names(a) && name in at && (Scoped(m, a) || Scoped(m, q.articles[at[name]])) && Names(a) != Names(q.articles[at[name]]) {
        assert !Holds(AlternatesAgree, q, m, entries);
        return Rejected(AlternatesAgree, i);
      }
      forall b | b in q.articles && (Scoped(m, a) || Scoped(m, b)) && b.path in Names(a) ensures Names(a) == Names(b) {
        var k :| 0 <= k < |q.articles| && q.articles[k] == b;
        assert at[b.path] == k;
      }
      i := i + 1;
    }
    assert Holds(AlternatesAgree, q, m, entries) by {
      forall a, b | a in q.articles && b in q.articles && (Scoped(m, a) || Scoped(m, b)) && b.path in Names(a) ensures Names(a) == Names(b) {
        var j :| 0 <= j < |q.articles| && q.articles[j] == a;
      }
    }
    i := 0;
    while i < |q.articles|
      invariant 0 <= i <= |q.articles|
      invariant forall j, name :: 0 <= j < i && Chosen(m, q.articles[j]) && name in Names(q.articles[j]) ==> name in q.routes || name in at
    {
      var a := q.articles[i];
      if Chosen(m, a) && exists name :: name in Names(a) && name !in q.routes && name !in at {
        assert !Holds(AlternatesKnown, q, m, entries);
        return Rejected(AlternatesKnown, i);
      }
      i := i + 1;
    }
    assert Holds(AlternatesKnown, q, m, entries) by {
      forall a, name | a in q.articles && Chosen(m, a) && name in Names(a) ensures name in q.routes || exists b :: b in q.articles && b.path == name {
        var j :| 0 <= j < |q.articles| && q.articles[j] == a;
        if name !in q.routes {
          assert q.articles[at[name]] in q.articles;
        }
      }
    }
    return Accepted;
  }

  method CheckEntries(q: Request, m: Move, entries: seq<Entry>, picked: seq<Article>) returns (v: Verdict)
    requires picked == Picked(m, q.articles) && forall a :: a in picked ==> Chosen(m, a)
    ensures v.Accepted? <==> Holds(EachOnce, q, m, entries) && Holds(DaysRight, q, m, entries)
    ensures v.Rejected? ==> !Holds(v.rule, q, m, entries)
  {
    if |entries| != |picked| {
      assert !Holds(EachOnce, q, m, entries);
      return Rejected(EachOnce, 0);
    }
    var i := 0;
    while i < |entries|
      invariant 0 <= i <= |entries|
      invariant forall j :: 0 <= j < i ==> entries[j].file == picked[j].file && entries[j].path == picked[j].path
    {
      if entries[i].file != picked[i].file || entries[i].path != picked[i].path {
        assert !Holds(EachOnce, q, m, entries);
        return Rejected(EachOnce, i);
      }
      i := i + 1;
    }
    i := 0;
    while i < |entries|
      invariant 0 <= i <= |entries|
      invariant forall j :: 0 <= j < i ==> DayFits(m, picked[j], entries[j].day)
    {
      if !DayFits(m, picked[i], entries[i].day) {
        assert !Holds(DaysRight, q, m, entries);
        return Rejected(DaysRight, i);
      }
      i := i + 1;
    }
    return Accepted;
  }

  method CheckTogether(from: int, landing: seq<Placed>, standing: seq<Placed>) returns (at: int)
    ensures at == -1 <==> forall p, l :: p in standing + landing && l in landing && p.names == l.names && p.day >= from ==> p.day == l.day
    requires forall l :: l in landing ==> l.day >= from
  {
    var days: map<set<string>, int> := map[];
    var i := 0;
    while i < |landing|
      invariant 0 <= i <= |landing|
      invariant forall j :: 0 <= j < i ==> landing[j].names in days && days[landing[j].names] == landing[j].day
      invariant forall names :: names in days ==> exists j :: 0 <= j < i && landing[j] == Placed(names, days[names])
    {
      var l := landing[i];
      if l.names in days && days[l.names] != l.day {
        var j :| 0 <= j < i && landing[j] == Placed(l.names, days[l.names]);
        assert landing[j] in standing + landing && landing[i] in landing;
        return i;
      }
      days := days[l.names := l.day];
      i := i + 1;
    }
    i := 0;
    while i < |standing|
      invariant 0 <= i <= |standing|
      invariant forall j :: 0 <= j < i && standing[j].names in days && standing[j].day >= from ==> days[standing[j].names] == standing[j].day
    {
      var p := standing[i];
      if p.names in days && p.day >= from && days[p.names] != p.day {
        var j :| 0 <= j < |landing| && landing[j] == Placed(p.names, days[p.names]);
        assert p in standing + landing && landing[j] in landing;
        return i;
      }
      i := i + 1;
    }
    return -1;
  }

  method CheckOrder(landing: seq<Placed>, standing: seq<Placed>) returns (at: int)
    ensures at == -1 <==> forall p, l :: p in standing && l in landing ==> p.day <= l.day
  {
    if standing == [] {
      return -1;
    }
    var latest := standing[0];
    var i := 1;
    while i < |standing|
      invariant 1 <= i <= |standing| && latest in standing
      invariant forall j :: 0 <= j < i ==> standing[j].day <= latest.day
    {
      if standing[i].day > latest.day {
        latest := standing[i];
      }
      i := i + 1;
    }
    i := 0;
    while i < |landing|
      invariant 0 <= i <= |landing|
      invariant forall j :: 0 <= j < i ==> latest.day <= landing[j].day
    {
      if landing[i].day < latest.day {
        assert landing[i] in landing;
        return i;
      }
      i := i + 1;
    }
    return -1;
  }

  method CheckLimits(q: Request, m: Move, entries: seq<Entry>, all: seq<Placed>) returns (v: Verdict)
    requires q.perDay >= 1 && q.perWeek >= 1 && Covers(q, m, entries) && all == After(q, m, entries)
    ensures v.Accepted? <==> Holds(DayLimit, q, m, entries) && Holds(WeekLimit, q, m, entries)
    ensures v.Rejected? ==> !Holds(v.rule, q, m, entries)
  {
    var days, weeks := Tally(all);
    if exists day :: day in days && day >= First(m) && days[day] > q.perDay {
      var day :| day in days && day >= First(m) && days[day] > q.perDay;
      assert OnDay(all, day) == Count(days, day);
      assert !Holds(DayLimit, q, m, entries);
      return Rejected(DayLimit, day);
    }
    assert Holds(DayLimit, q, m, entries) by {
      forall day | day >= First(m) ensures OnDay(all, day) <= q.perDay {
        assert Count(days, day) == OnDay(all, day);
      }
    }
    if exists week :: week in weeks && week >= Week(First(m)) && |weeks[week]| > q.perWeek {
      var week :| week in weeks && week >= Week(First(m)) && |weeks[week]| > q.perWeek;
      assert InWeek(all, week) == Groups(weeks, week);
      assert !Holds(WeekLimit, q, m, entries);
      return Rejected(WeekLimit, week);
    }
    assert Holds(WeekLimit, q, m, entries) by {
      forall week | week >= Week(First(m)) ensures |InWeek(all, week)| <= q.perWeek {
        assert Groups(weeks, week) == InWeek(all, week);
      }
    }
    return Accepted;
  }

  method Check(q: Request, m: Move, entries: seq<Entry>) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, m, entries)
    ensures v.Rejected? ==> !Holds(v.rule, q, m, entries)
  {
    v := CheckInput(q, m, entries);
    if v.Rejected? {
      return;
    }
    assert LimitsPositive in InputRules;
    assert Holds(LimitsPositive, q, m, entries);
    var picked, standing := Split(m, q.articles);
    v := CheckEntries(q, m, entries, picked);
    if v.Rejected? {
      return;
    }
    var landing := Landing(picked, entries);
    if m.Fill? {
      assert forall l :: l in landing ==> l.day >= m.from;
      var apart := CheckTogether(m.from, landing, standing);
      if apart != -1 {
        assert !Holds(Together, q, m, entries);
        return Rejected(Together, apart);
      }
    } else {
      var passing := CheckOrder(landing, standing);
      if passing != -1 {
        assert !Holds(OrderKept, q, m, entries);
        return Rejected(OrderKept, passing);
      }
    }
    v := CheckLimits(q, m, entries, standing + landing);
    if v.Rejected? {
      return;
    }
    forall rule: Rule ensures Holds(rule, q, m, entries) {
      match rule
      case LimitsPositive => assert rule in InputRules;
      case PagesDistinct => assert rule in InputRules;
      case MoveValid => assert rule in InputRules;
      case AlternatesAgree => assert rule in InputRules;
      case AlternatesKnown => assert rule in InputRules;
      case EachOnce =>
      case DaysRight =>
      case Together =>
      case OrderKept =>
      case DayLimit =>
      case WeekLimit =>
    }
  }
}
