include "../../specifications/schedule/Planner.dfy"

module ScheduleProperties {
  import opened SchedulePolicy
  import opened ScheduleChecker
  import opened SchedulePlanner

  ghost function PagesOn(s: seq<Placed>, day: int): set<int>
  {
    set i | 0 <= i < |s| && s[i].day == day
  }

  lemma CountIsTheNumberOfPages(s: seq<Placed>, day: int)
    ensures OnDay(s, day) == |PagesOn(s, day)|
  {
    if s != [] {
      var last := |s| - 1;
      CountIsTheNumberOfPages(s[..last], day);
      assert PagesOn(s, day) == PagesOn(s[..last], day) + (if s[last].day == day then {last} else {});
    }
  }

  lemma WeekIsTheSetOfArticles(s: seq<Placed>, week: int)
    ensures InWeek(s, week) == set p | p in s && Week(p.day) == week :: p.names
  {
    if s != [] {
      var front, last := s[..|s| - 1], s[|s| - 1];
      WeekIsTheSetOfArticles(front, week);
      assert s == front + [last];
      var all := set p | p in s && Week(p.day) == week :: p.names;
      forall names | names in all ensures names in InWeek(s, week) {
        var p :| p in s && Week(p.day) == week && p.names == names;
        assert p in front || p == last;
      }
      forall names | names in InWeek(s, week) ensures names in all {
        assert last in s;
      }
    }
  }

  lemma StandingKeepsEveryDate(m: Move, s: seq<Article>, a: Article)
    requires a in s && a.slot.Dated? && !Chosen(m, a)
    ensures Placed(Names(a), a.slot.day) in Standing(m, s)
  {
    if s[|s| - 1] != a {
      assert s == s[..|s| - 1] + [s[|s| - 1]];
      StandingKeepsEveryDate(m, s[..|s| - 1], a);
    }
  }

  ghost function Places(s: seq<Entry>, file: string): set<int>
  {
    set i | 0 <= i < |s| && s[i].file == file
  }

  lemma PickedKeepsFilesApart(m: Move, s: seq<Article>)
    requires forall i, j :: 0 <= i < j < |s| ==> s[i].file != s[j].file
    ensures forall i, j :: 0 <= i < j < |Picked(m, s)| ==> Picked(m, s)[i].file != Picked(m, s)[j].file
  {
    if s != [] {
      var front, last := s[..|s| - 1], s[|s| - 1];
      PickedKeepsFilesApart(m, front);
      PickedAreChosen(m, front);
      forall i | 0 <= i < |Picked(m, front)| ensures Picked(m, front)[i].file != last.file {
        assert Picked(m, front)[i] in front;
      }
    }
  }

  lemma SCH01_EveryQueuedPageOnce(q: Request, m: Move, entries: seq<Entry>, a: Article)
    requires Acceptable(q, m, entries) && a in q.articles
    requires if m.Fill? then a.slot.Queued? else a.slot.Dated? && a.slot.day >= m.from
    ensures |Places(entries, a.file)| == 1
  {
    var picked := Picked(m, q.articles);
    assert Holds(EachOnce, q, m, entries) && Holds(PagesDistinct, q, m, entries);
    PickedAreChosen(m, q.articles);
    PickedKeepsFilesApart(m, q.articles);
    var i :| 0 <= i < |picked| && picked[i] == a;
    assert Places(entries, a.file) == {i};
  }

  lemma SCH01_NothingElseIsDated(q: Request, m: Move, entries: seq<Entry>, e: Entry)
    requires Acceptable(q, m, entries) && e in entries
    ensures exists a :: a in q.articles && a.file == e.file && a.path == e.path && if m.Fill? then a.slot.Queued? else a.slot.Dated? && a.slot.day >= m.from
  {
    var picked := Picked(m, q.articles);
    assert Holds(EachOnce, q, m, entries);
    PickedAreChosen(m, q.articles);
    var i :| 0 <= i < |entries| && entries[i] == e;
    assert picked[i] in picked;
  }

  lemma SCH02_NoDateIsInThePast(q: Request, m: Move, entries: seq<Entry>, e: Entry)
    requires Acceptable(q, m, entries) && e in entries
    ensures e.day > q.today
    ensures m.Fill? ==> m.from <= e.day < m.from + 3650
  {
    var picked := Picked(m, q.articles);
    assert Holds(MoveValid, q, m, entries) && Holds(DaysRight, q, m, entries);
    PickedAreChosen(m, q.articles);
    var i :| 0 <= i < |entries| && entries[i] == e;
    assert picked[i] in picked;
  }

  lemma SCH03_NoDayIsOverfull(q: Request, m: Move, entries: seq<Entry>, day: int)
    requires Acceptable(q, m, entries) && day >= First(m)
    ensures Holds(EachOnce, q, m, entries)
    ensures |PagesOn(After(q, m, entries), day)| <= q.perDay
  {
    assert Holds(EachOnce, q, m, entries) && Holds(DayLimit, q, m, entries);
    CountIsTheNumberOfPages(After(q, m, entries), day);
  }

  lemma SCH04_NoWeekIsOverfull(q: Request, m: Move, entries: seq<Entry>, monday: int)
    requires Acceptable(q, m, entries) && monday % 7 == 1 && monday + 6 >= First(m)
    ensures Holds(EachOnce, q, m, entries)
    ensures |set p | p in After(q, m, entries) && monday <= p.day < monday + 7 :: p.names| <= q.perWeek
  {
    assert Holds(EachOnce, q, m, entries) && Holds(WeekLimit, q, m, entries);
    var s, week := After(q, m, entries), Week(monday);
    assert monday == 7 * week + 1;
    assert week >= Week(First(m));
    WeekIsTheSetOfArticles(s, week);
    assert (set p | p in s && monday <= p.day < monday + 7 :: p.names) == InWeek(s, week) by {
      forall p | p in s ensures monday <= p.day < monday + 7 <==> Week(p.day) == week {
        assert p.day - 1 == 7 * Week(p.day) + (p.day - 1) % 7;
      }
    }
  }

  lemma SCH05_TranslationsShareADay(q: Request, from: int, entries: seq<Entry>, i: int, j: int)
    requires Acceptable(q, Fill(from), entries) && Covers(q, Fill(from), entries) && 0 <= i < |entries| && 0 <= j < |entries|
    requires Names(Picked(Fill(from), q.articles)[i]) == Names(Picked(Fill(from), q.articles)[j])
    ensures entries[i].day == entries[j].day
  {
    var m, picked := Fill(from), Picked(Fill(from), q.articles);
    assert Holds(Together, q, m, entries) && Holds(DaysRight, q, m, entries);
    PickedAreChosen(m, q.articles);
    assert picked[i] in picked && picked[j] in picked;
    var landing := Landing(picked, entries);
    assert landing[i] in landing && landing[j] in landing;
    assert landing[i] in After(q, m, entries);
  }

  lemma SCH05_ATranslationJoinsItsWaitingArticle(q: Request, from: int, entries: seq<Entry>, i: int, a: Article)
    requires Acceptable(q, Fill(from), entries) && Covers(q, Fill(from), entries) && 0 <= i < |entries|
    requires a in q.articles && a.slot.Dated? && a.slot.day >= from && Names(a) == Names(Picked(Fill(from), q.articles)[i])
    ensures entries[i].day == a.slot.day
  {
    var m, picked := Fill(from), Picked(Fill(from), q.articles);
    assert Holds(Together, q, m, entries);
    StandingKeepsEveryDate(m, q.articles, a);
    var landing := Landing(picked, entries);
    assert landing[i] in landing;
    assert Placed(Names(a), a.slot.day) in After(q, m, entries);
  }

  lemma SCH06_TranslationsNameEachOther(q: Request, m: Move, entries: seq<Entry>, a: Article, b: Article)
    requires Acceptable(q, m, entries) && a in q.articles && b in q.articles && Chosen(m, a)
    requires b.path in a.others || a.path in b.others
    ensures (b.path in a.others || b.path == a.path) && (a.path in b.others || a.path == b.path)
  {
    assert Holds(AlternatesAgree, q, m, entries);
    assert Scoped(m, a);
    if b.path in Names(a) {
      assert Names(a) == Names(b);
    } else {
      assert a.path in Names(b);
      assert Names(b) == Names(a);
    }
    assert a.path in Names(b) && b.path in Names(a);
  }

  lemma SCH06_EveryTranslationExists(q: Request, m: Move, entries: seq<Entry>, a: Article, name: string)
    requires Acceptable(q, m, entries) && a in q.articles && Chosen(m, a) && name in a.others
    ensures name in q.routes || exists b :: b in q.articles && b.path == name
  {
    assert Holds(AlternatesKnown, q, m, entries);
  }

  lemma SCH07_DatesAlreadySetCount(q: Request, m: Move, entries: seq<Entry>, a: Article)
    requires Acceptable(q, m, entries) && a in q.articles && a.slot.Dated? && (m.Shift? ==> a.slot.day < m.from)
    ensures Holds(EachOnce, q, m, entries)
    ensures Placed(Names(a), a.slot.day) in After(q, m, entries)
  {
    assert Holds(EachOnce, q, m, entries);
    StandingKeepsEveryDate(m, q.articles, a);
  }

  lemma SCH08_AShiftKeepsOrderAndDistance(q: Request, from: int, days: int, entries: seq<Entry>, i: int, j: int, a: Article)
    requires Acceptable(q, Shift(from, days), entries) && Covers(q, Shift(from, days), entries) && 0 <= i < |entries| && 0 <= j < |entries|
    requires a in q.articles && a.slot.Dated? && a.slot.day < from
    ensures Picked(Shift(from, days), q.articles)[i].slot.Dated? && Picked(Shift(from, days), q.articles)[j].slot.Dated?
    ensures entries[i].day - entries[j].day == Picked(Shift(from, days), q.articles)[i].slot.day - Picked(Shift(from, days), q.articles)[j].slot.day
    ensures entries[i].day == Picked(Shift(from, days), q.articles)[i].slot.day + days != Picked(Shift(from, days), q.articles)[i].slot.day
    ensures a.slot.day <= entries[i].day
  {
    var m, picked := Shift(from, days), Picked(Shift(from, days), q.articles);
    assert Holds(DaysRight, q, m, entries) && Holds(OrderKept, q, m, entries) && Holds(MoveValid, q, m, entries);
    PickedAreChosen(m, q.articles);
    assert picked[i] in picked && picked[j] in picked;
    StandingKeepsEveryDate(m, q.articles, a);
    var landing := Landing(picked, entries);
    assert landing[i] in landing;
  }

  lemma SCH09_RoomIsNeverFar(placed: seq<Placed>, days: map<int, int>, weeks: map<int, set<set<string>>>, names: set<string>, size: int, last: int, from: int, q: Request) returns (day: int)
    requires q.perDay >= 1 && q.perWeek >= 1 && 1 <= size <= q.perDay
    requires forall p :: p in placed ==> p.day <= last
    requires forall d :: Count(days, d) == OnDay(placed, d)
    requires forall w :: Groups(weeks, w) == InWeek(placed, w)
    ensures from <= day && (day == from || day <= last + 7) && Fits(days, weeks, names, size, day, q)
  {
    var monday := 7 * Week(last) + 8;
    day := if monday > from then monday else from;
    assert last - 1 == 7 * Week(last) + (last - 1) % 7;
    assert Week(monday) == Week(last) + 1;
    assert Week(day) > Week(last);
    CountIsTheNumberOfPages(placed, day);
    assert PagesOn(placed, day) == {} by {
      forall i | 0 <= i < |placed| ensures placed[i].day != day {
        assert placed[i] in placed;
      }
    }
    WeekIsTheSetOfArticles(placed, Week(day));
    assert InWeek(placed, Week(day)) == {} by {
      forall p | p in placed ensures Week(p.day) != Week(day) {
        assert p.day <= last;
      }
    }
  }

  lemma SCH10_ASoundShiftIsAccepted(q: Request, a: Article, days: int)
    requires q.articles == [a] && a.slot.Dated? && a.others <= q.routes
    requires q.perDay >= 1 && q.perWeek >= 1 && a.slot.day > q.today && 1 <= days <= 3650
    ensures Acceptable(q, Shift(a.slot.day, days), [Entry(a.file, a.path, a.slot.day + days)])
  {
    var m, entries := Shift(a.slot.day, days), [Entry(a.file, a.path, a.slot.day + days)];
    assert q.articles[..0] == [];
    assert Picked(m, q.articles) == [a];
    assert Standing(m, q.articles) == [];
    var landing := Landing([a], entries);
    assert landing == [Placed(Names(a), a.slot.day + days)];
    assert After(q, m, entries) == landing;
    forall day ensures OnDay(landing, day) <= 1 {
      assert landing[..0] == [];
    }
    forall week ensures |InWeek(landing, week)| <= 1 {
      assert landing[..0] == [];
      assert InWeek(landing, week) <= {Names(a)};
      assert |InWeek(landing, week)| <= |{Names(a)}| by { SmallerSet(InWeek(landing, week), {Names(a)}); }
    }
    forall rule: Rule ensures Holds(rule, q, m, entries) {
      match rule
      case LimitsPositive =>
      case PagesDistinct =>
      case MoveValid =>
      case AlternatesAgree =>
      case AlternatesKnown =>
      case EachOnce =>
      case DaysRight =>
      case Together =>
      case OrderKept =>
      case DayLimit =>
      case WeekLimit =>
    }
  }

  lemma SmallerSet(a: set<set<string>>, b: set<set<string>>)
    requires a <= b
    ensures |a| <= |b|
  {
    if a != {} {
      var x :| x in a;
      SmallerSet(a - {x}, b - {x});
    }
  }
}
