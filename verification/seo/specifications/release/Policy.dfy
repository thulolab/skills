module ReleasePolicy {
  datatype Published = Undated | Queued | Unreal | On(day: int)

  datatype Gate = Open | From(day: int)

  datatype Line = Missing | Recorded(day: int)

  datatype Review = Unread | Read(text: string)

  datatype Article = Article(published: Published, draft: bool, text: string, review: Review, line: Line, group: string)

  datatype Place = Nowhere | Day(day: int)

  datatype Placed = Placed(group: string, place: Place)

  datatype Waiting = Nothing | Last(day: int) | Unreadable(at: int)

  predicate Passed(a: Article)
  {
    a.review == Read(a.text)
  }

  predicate Reviewed(gate: Gate, a: Article)
  {
    gate.Open? || Passed(a) || (a.published.On? && a.published.day < gate.day)
  }

  predicate Out(gate: Gate, a: Article, now: int)
  {
    Reviewed(gate, a) && a.published.On? && a.published.day <= now
  }

  predicate Waits(gate: Gate, a: Article, now: int)
  {
    !a.draft && Reviewed(gate, a) && a.published.On? && a.published.day > now
  }

  predicate Broken(a: Article)
  {
    !a.draft && a.published.Unreal?
  }

  function LiveDay(gate: Gate, a: Article, kept: bool, today: int): Place
  {
    if a.line.Recorded? && a.line.day <= today then Day(a.line.day)
    else if kept && !a.draft && Out(gate, a, today) then Day(today)
    else if a.published.On? then Day(a.published.day)
    else Nowhere
  }

  function NextLine(gate: Gate, a: Article, built: bool, today: int): Line
  {
    if a.line.Recorded? && a.line.day <= today then a.line
    else if a.draft || !Reviewed(gate, a) || !a.published.On? || (a.line.Missing? && !built) then Missing
    else if a.published.day > today then Recorded(a.published.day)
    else Recorded(today)
  }

  function Week(day: int): int
  {
    (day - 1) / 7
  }

  function Places(gate: Gate, s: seq<Article>, kept: bool, today: int): seq<Placed>
  {
    seq(|s|, i requires 0 <= i < |s| => Placed(s[i].group, LiveDay(gate, s[i], kept, today)))
  }

  ghost function OnDay(s: seq<Placed>, day: int): nat
  {
    if s == [] then 0 else OnDay(s[..|s| - 1], day) + (if s[|s| - 1].place == Day(day) then 1 else 0)
  }

  ghost function InWeek(s: seq<Placed>, week: int): set<string>
  {
    if s == [] then {} else InWeek(s[..|s| - 1], week) + (if s[|s| - 1].place.Day? && Week(s[|s| - 1].place.day) == week then {s[|s| - 1].group} else {})
  }

  ghost predicate Crowded(s: seq<Placed>, perDay: nat, perWeek: nat, days: set<int>, weeks: set<int>)
  {
    (forall day :: day in days <==> OnDay(s, day) > perDay) && (forall week :: week in weeks <==> |InWeek(s, week)| > perWeek)
  }

  ghost predicate Rightly(gate: Gate, s: seq<Article>, now: int, w: Waiting)
  {
    match w
    case Unreadable(at) => 0 <= at < |s| && Broken(s[at])
    case Nothing => forall a :: a in s ==> !Broken(a) && !Waits(gate, a, now)
    case Last(day) => (forall a :: a in s ==> !Broken(a) && (Waits(gate, a, now) ==> a.published.day <= day)) && exists a :: a in s && Waits(gate, a, now) && a.published.day == day
  }
}
