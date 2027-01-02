include "Types.dfy"
include "Report.dfy"

module AnswerRecord {
  import opened AnswerTypes
  import opened AnswerReport

  datatype Support = Backed | Opposed | TooLittle | Unchecked
  datatype Cite = Cite(support: Support, passage: string, day: int)
  datatype Truth = Correct | Wrong | Outdated | Unread
  datatype Fact = Fact(capture: Name, span: string, at: int, cites: seq<Cite>, truth: Truth, sourced: bool, day: int, corrected: bool)
  datatype Fix = Fix(id: Name, prompts: seq<Name>, whole: bool, ship: int, recheck: int, later: seq<Capture>)
  datatype Scope = Everywhere | Only(engine: Name)
  datatype Excuse = Excuse(prompt: Name, scope: Scope, reason: string)
  datatype Send = Send(known: bool, cost: int, answered: bool)
  datatype Ask = Ask(slot: Slot, sends: seq<Send>)
  datatype Audit = Audit(today: int, prompts: seq<Prompt>, wrapper: string, cohorts: seq<Cohort>, terms: Terms, captures: seq<Capture>, gaps: seq<Gap>, review: Review, facts: seq<Fact>, fixes: seq<Fix>, excuses: seq<Excuse>, asks: seq<Ask>, since: Since)
}
