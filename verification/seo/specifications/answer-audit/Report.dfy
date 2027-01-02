include "Types.dfy"

module AnswerReport {
  import opened AnswerTypes

  datatype Row = Row(slot: Slot, capture: Name, values: seq<Value>)
  datatype Tally = Tally(engine: Name, branded: bool, measure: Measure, yes: int, no: int, unseen: int)
  datatype Plan = ByFix(fix: Name) | LeftAlone | Open
  datatype Loss = Loss(engine: Name, prompt: Name, capture: Name, plan: Plan)
  datatype Silence = Silence(engine: Name, prompt: Name)
  datatype Doubt = Doubt(engine: Name, prompt: Name, capture: Name, later: bool)
  datatype Due = Due(fix: Name, day: int)
  datatype Move = Move(measure: Measure, joint: int, before: int, after: int, gained: int, lost: int)
  datatype Obstacle = None | Prompts | NewEngine | Settings | Model
  datatype Shift = Shift(engine: Name, obstacle: Obstacle, moves: seq<Move>)
  datatype Since = Nothing | Earlier(report: Report)
  datatype Report = Report(prompts: seq<Prompt>, wrapper: string, cohorts: seq<Cohort>, first: int, last: int, rows: seq<Row>, tallies: seq<Tally>, losses: seq<Loss>, spent: int, shifts: seq<Shift>, silences: seq<Silence>, doubts: seq<Doubt>, claims: int, due: seq<Due>)
}
