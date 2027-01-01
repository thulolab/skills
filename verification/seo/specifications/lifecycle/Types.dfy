module LifecycleTypes {
  type Name = int

  datatype Option<T> = None | Some(value: T)
  datatype Rung = Staged | Settled | Seen | Deployed | Submitted | Indexed | Answered
  datatype Act = Release | Submit

  datatype Run = Run(passed: bool, source: Name, commit: Name, output: Name, at: int)
  datatype Build = Build(commit: Name, output: Name, dirty: bool, file: Option<Name>, article: bool, held: bool)
  datatype Verdict = Verdict(url: Name, text: Name)
  datatype Look = Look(passed: bool, file: Name, taken: int, judged: int)
  datatype Yes = Yes(act: Act, source: Name, at: int)
  datatype Deployment = Deployment(production: bool, commit: Name, at: int)
  datatype Live = Live(passed: bool, url: Name, file: Name, same: bool, at: int)
  datatype Sent = Sent(url: Name, accepted: bool, waiting: bool, at: int)
  datatype Reading = Reading(url: Name, indexed: bool, canonical: Name, crawled: int, day: int)
  datatype Link = Linked | Unlinked | Unread
  datatype Row = Row(prompt: Name, link: Link, at: int)
  datatype Asked = Asked(first: int, last: int, rows: seq<Row>)
  datatype Skip = Skip(rung: Rung, reasoned: bool)
}
