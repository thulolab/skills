module SchedulePolicy {
  const Horizon: int := 3650

  datatype Slot = Queued | Dated(day: int) | Undated

  datatype Article = Article(file: string, path: string, others: set<string>, slot: Slot)

  datatype Move = Fill(from: int) | Shift(from: int, days: int)

  datatype Request = Request(articles: seq<Article>, routes: set<string>, perDay: int, perWeek: int, today: int)

  datatype Entry = Entry(file: string, path: string, day: int)

  datatype Placed = Placed(names: set<string>, day: int)

  datatype Rule = LimitsPositive | PagesDistinct | MoveValid | AlternatesAgree | AlternatesKnown | EachOnce | DaysRight | Together | OrderKept | DayLimit | WeekLimit

  function Week(day: int): int
  {
    (day - 1) / 7
  }

  function Names(a: Article): set<string>
  {
    a.others + {a.path}
  }

  function First(m: Move): int
  {
    if m.Shift? && m.days < 0 then m.from + m.days else m.from
  }

  predicate Chosen(m: Move, a: Article)
  {
    match m
    case Fill(_) => a.slot.Queued?
    case Shift(from, _) => a.slot.Dated? && a.slot.day >= from
  }

  predicate Scoped(m: Move, a: Article)
  {
    Chosen(m, a) || (a.slot.Dated? && Week(a.slot.day) >= Week(First(m)))
  }

  ghost function Picked(m: Move, s: seq<Article>): seq<Article>
  {
    if s == [] then [] else Picked(m, s[..|s| - 1]) + (if Chosen(m, s[|s| - 1]) then [s[|s| - 1]] else [])
  }

  ghost function Standing(m: Move, s: seq<Article>): seq<Placed>
  {
    if s == [] then [] else
      var a := s[|s| - 1];
      Standing(m, s[..|s| - 1]) + (if a.slot.Dated? && !Chosen(m, a) then [Placed(Names(a), a.slot.day)] else [])
  }

  function Landing(picked: seq<Article>, entries: seq<Entry>): seq<Placed>
    requires |picked| == |entries|
  {
    seq(|picked|, i requires 0 <= i < |picked| => Placed(Names(picked[i]), entries[i].day))
  }

  ghost function OnDay(s: seq<Placed>, day: int): nat
  {
    if s == [] then 0 else OnDay(s[..|s| - 1], day) + (if s[|s| - 1].day == day then 1 else 0)
  }

  ghost function InWeek(s: seq<Placed>, week: int): set<set<string>>
  {
    if s == [] then {} else InWeek(s[..|s| - 1], week) + (if Week(s[|s| - 1].day) == week then {s[|s| - 1].names} else {})
  }

  ghost predicate Covers(q: Request, m: Move, entries: seq<Entry>)
  {
    |entries| == |Picked(m, q.articles)| &&
    forall i :: 0 <= i < |entries| ==> entries[i].file == Picked(m, q.articles)[i].file && entries[i].path == Picked(m, q.articles)[i].path
  }

  ghost function After(q: Request, m: Move, entries: seq<Entry>): seq<Placed>
    requires Covers(q, m, entries)
  {
    Standing(m, q.articles) + Landing(Picked(m, q.articles), entries)
  }

  predicate DayFits(m: Move, a: Article, day: int)
    requires Chosen(m, a)
  {
    match m
    case Fill(from) => from <= day < from + Horizon
    case Shift(_, days) => day == a.slot.day + days
  }

  lemma PickedAreChosen(m: Move, s: seq<Article>)
    ensures forall a :: a in Picked(m, s) <==> a in s && Chosen(m, a)
  {
    if s != [] {
      PickedAreChosen(m, s[..|s| - 1]);
      assert s == s[..|s| - 1] + [s[|s| - 1]];
    }
  }

  ghost predicate Holds(rule: Rule, q: Request, m: Move, entries: seq<Entry>)
  {
    match rule
    case LimitsPositive =>
      q.perDay >= 1 && q.perWeek >= 1
    case PagesDistinct =>
      forall i, j :: 0 <= i < j < |q.articles| ==> q.articles[i].file != q.articles[j].file && q.articles[i].path != q.articles[j].path
    case MoveValid =>
      First(m) > q.today && (m.Shift? ==> m.days != 0 && -Horizon <= m.days <= Horizon)
    case AlternatesAgree =>
      forall a, b :: a in q.articles && b in q.articles && (Scoped(m, a) || Scoped(m, b)) && b.path in Names(a) ==> Names(a) == Names(b)
    case AlternatesKnown =>
      forall a, name :: a in q.articles && Chosen(m, a) && name in Names(a) ==> name in q.routes || exists b :: b in q.articles && b.path == name
    case EachOnce =>
      Covers(q, m, entries)
    case DaysRight =>
      Covers(q, m, entries) &&
      forall i :: 0 <= i < |entries| && Chosen(m, Picked(m, q.articles)[i]) ==> DayFits(m, Picked(m, q.articles)[i], entries[i].day)
    case Together =>
      Covers(q, m, entries) &&
      (m.Fill? ==> forall p, l :: p in After(q, m, entries) && l in Landing(Picked(m, q.articles), entries) && p.names == l.names && p.day >= m.from ==> p.day == l.day)
    case OrderKept =>
      Covers(q, m, entries) &&
      (m.Shift? ==> forall p, l :: p in Standing(m, q.articles) && l in Landing(Picked(m, q.articles), entries) ==> p.day <= l.day)
    case DayLimit =>
      Covers(q, m, entries) && forall day :: day >= First(m) ==> OnDay(After(q, m, entries), day) <= q.perDay
    case WeekLimit =>
      Covers(q, m, entries) && forall week :: week >= Week(First(m)) ==> |InWeek(After(q, m, entries), week)| <= q.perWeek
  }

  ghost predicate Acceptable(q: Request, m: Move, entries: seq<Entry>)
  {
    forall rule: Rule :: Holds(rule, q, m, entries)
  }
}
