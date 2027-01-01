include "Checker.dfy"

module SchedulePlanner {
  import opened SchedulePolicy
  import opened ScheduleChecker

  datatype Outcome = Planned(entries: seq<Entry>) | Refused(rule: Rule) | GroupTooLarge | NoRoom

  predicate Fits(days: map<int, int>, weeks: map<int, set<set<string>>>, names: set<string>, size: int, day: int, q: Request)
  {
    Count(days, day) + size <= q.perDay && (names in Groups(weeks, Week(day)) || |Groups(weeks, Week(day))| < q.perWeek)
  }

  method Sizes(picked: seq<Article>) returns (sizes: map<set<string>, int>)
    ensures forall a :: a in picked ==> Names(a) in sizes
  {
    sizes := map[];
    var i := 0;
    while i < |picked|
      invariant 0 <= i <= |picked|
      invariant forall j :: 0 <= j < i ==> Names(picked[j]) in sizes
    {
      var names := Names(picked[i]);
      sizes := sizes[names := (if names in sizes then sizes[names] else 0) + 1];
      i := i + 1;
    }
  }

  method Partners(standing: seq<Placed>, from: int) returns (waiting: map<set<string>, int>)
  {
    waiting := map[];
    var i := 0;
    while i < |standing|
    {
      if standing[i].day >= from && standing[i].names !in waiting {
        waiting := waiting[standing[i].names := standing[i].day];
      }
      i := i + 1;
    }
  }

  method Propose(q: Request, from: int) returns (r: Outcome)
    ensures r.Planned? ==> Acceptable(q, Fill(from), r.entries)
    ensures r.Refused? ==> exists entries :: !Holds(r.rule, q, Fill(from), entries)
  {
    var m := Fill(from);
    var input := CheckInput(q, m, []);
    if input.Rejected? {
      return Refused(input.rule);
    }
    var picked, standing := Split(m, q.articles);
    var sizes := Sizes(picked);
    if exists names :: names in sizes && sizes[names] > q.perDay {
      return GroupTooLarge;
    }
    var days, weeks := Tally(standing);
    var partners := Partners(standing, from);
    var chosen: map<set<string>, int> := map[];
    var i := 0;
    while i < |picked|
      invariant 0 <= i <= |picked|
    {
      var names := Names(picked[i]);
      assert picked[i] in picked;
      if names !in chosen && names in partners {
        var day := partners[names];
        if !Fits(days, weeks, names, sizes[names], day, q) {
          return NoRoom;
        }
        chosen, days, weeks := chosen[names := day], days[day := Count(days, day) + sizes[names]], weeks[Week(day) := Groups(weeks, Week(day)) + {names}];
      }
      i := i + 1;
    }
    var day := from;
    i := 0;
    while i < |picked|
      invariant 0 <= i <= |picked| && from <= day <= from + Horizon
      invariant forall j :: 0 <= j < i ==> Names(picked[j]) in chosen
    {
      var names := Names(picked[i]);
      assert picked[i] in picked;
      if names !in chosen {
        while day < from + Horizon && !Fits(days, weeks, names, sizes[names], day, q)
          invariant from <= day <= from + Horizon
          decreases from + Horizon - day
        {
          day := day + 1;
        }
        if day == from + Horizon {
          return NoRoom;
        }
        chosen, days, weeks := chosen[names := day], days[day := Count(days, day) + sizes[names]], weeks[Week(day) := Groups(weeks, Week(day)) + {names}];
      }
      i := i + 1;
    }
    var entries := seq(|picked|, k requires 0 <= k < |picked| => Entry(picked[k].file, picked[k].path, chosen[Names(picked[k])]));
    var v := Check(q, m, entries);
    if v.Rejected? {
      return Refused(v.rule);
    }
    return Planned(entries);
  }
}
