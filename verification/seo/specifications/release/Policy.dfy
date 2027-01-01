module ReleasePolicy {
  datatype Published = Undated | Queued | Unreal | On(day: int)

  datatype Gate = Open | From(day: int)

  datatype Article = Article(published: Published, draft: bool, passed: bool)

  datatype Waiting = Nothing | Last(day: int) | Unreadable(at: int)

  predicate Reviewed(gate: Gate, a: Article)
  {
    gate.Open? || a.passed || (a.published.On? && a.published.day < gate.day)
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

  ghost predicate Rightly(gate: Gate, s: seq<Article>, now: int, w: Waiting)
  {
    match w
    case Unreadable(at) => 0 <= at < |s| && Broken(s[at])
    case Nothing => forall a :: a in s ==> !Broken(a) && !Waits(gate, a, now)
    case Last(day) => (forall a :: a in s ==> !Broken(a) && (Waits(gate, a, now) ==> a.published.day <= day)) && exists a :: a in s && Waits(gate, a, now) && a.published.day == day
  }
}
