include "Types.dfy"

module LifecycleRecord {
  import opened LifecycleTypes

  datatype Record = Record(
    today: int, site: Name, host: Name, url: Name, source: Name, text: Name,
    prompts: seq<Name>, skips: seq<Skip>, yeses: seq<Yes>, plan: Option<int>, verdict: Option<Verdict>,
    staged: Option<Run>, settled: Option<Run>, build: Option<Build>, look: Option<Look>,
    deployment: Option<Deployment>, live: Option<Live>, sent: Option<Sent>, reading: Option<Reading>, asked: Option<Asked>
  )

  datatype Why =
    | NoRecord | DidNotPass | OtherText | OtherBuild | Uncommitted | NoVerdict | NotBuilt | HeldBack | Preview
    | OtherAddress | TooEarly | NoYes | StillWaiting | NotIndexed | NotAsked

  datatype State = Done | Skipped | Blocked | Lacks(why: Why)
  datatype Cites = Cites(answers: int, cited: int, unread: int)
  datatype Report = Report(url: Name, source: Name, states: seq<State>, reached: Option<Rung>, dues: seq<Option<int>>, cites: Option<Cites>, read: Option<int>)
}
