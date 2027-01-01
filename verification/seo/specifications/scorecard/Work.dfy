include "Policy.dfy"

module WorkPolicy {
  import opened ScorePolicy

  datatype Kind = Fact | Link | Address | Outside | Resting | Rule
  datatype Fate = Open | Closed | Superseded | Carried | Excepted
  datatype Member = Member(kind: Kind, open: bool, held: bool, answers: bool, gate: bool, built: bool, retired: bool, passed: bool, known: bool, sound: bool, page: bool, path: bool, whole: bool, ran: bool, evaluated: bool)

  function FateOf(m: Member): Fate {
    if m.open then Open
    else if m.held then Excepted
    else if m.kind == Fact then (if m.answers then Superseded else Carried)
    else if !m.gate then Carried
    else match m.kind
      case Link => if m.built then Closed else Superseded
      case Address => if m.built || m.retired then Closed else Superseded
      case Outside => if m.passed then Closed else Carried
      case Resting => Closed
      case _ =>
        if !m.known then Superseded
        else if !m.sound then Carried
        else if m.page && !m.built then Superseded
        else if !m.path || m.whole then (if m.ran then Closed else Carried)
        else if m.evaluated then Closed else Superseded
  }

  datatype Item = Item(was: Option<Member>, since: int, told: seq<Fate>, kept: Option<int>, stays: bool)

  predicate ItemHolds(i: Item) {
    i.was.Some? && i.told == [FateOf(i.was.value)]
    && (FateOf(i.was.value) in {Carried, Excepted} ==> i.kept == Some(i.since))
    && (FateOf(i.was.value) == Open ==> i.kept == if i.stays then Some(i.since) else None)
    && (FateOf(i.was.value) in {Closed, Superseded} ==> i.kept == None)
  }

  predicate TestedAgain(m: Member) {
    m.gate && match m.kind
      case Fact => false
      case Link => m.built
      case Address => m.built || m.retired
      case Outside => m.passed
      case Resting => true
      case Rule => m.known && m.sound && (m.evaluated || m.ran)
  }
}
