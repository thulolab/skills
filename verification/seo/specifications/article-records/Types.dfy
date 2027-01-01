include "Places.dfy"

module ArticleTypes {
  import opened ArticlePlaces

  datatype Role = Editor | Facts | Person | Listener | Visitor
  datatype Reading = Reading(file: Name, role: Role, who: Name, text: Name, task: Name, passed: bool, mark: int, held: bool)
  datatype Finding = Finding(id: Name, told: Passage)
  datatype Retest = Retest(id: Name, who: Name, shown: Passage, open: bool)
  datatype Round = Round(text: Name, body: string, panel: seq<Reading>, findings: seq<Finding>, retests: seq<Retest>)
  datatype Question = Question(ask: Name, critical: bool)
  datatype Answer = Answer(ask: Name, critical: bool, score: int, place: Passage)
  datatype Edit = Edit(who: Name, ready: bool, ratings: seq<int>, answers: seq<Answer>)
  datatype Claim = Claim(quote: Passage, confirmed: bool, sourced: bool)
  datatype Quotation = Quotation(id: Name, place: Passage, pieces: seq<Passage>, passage: string, sourced: bool, day: int)
  datatype Seen = Seen(host: Name, day: int)
  datatype Search = Search(asked: Name, saved: Name, land: Name, savedLand: Name, hosts: seq<Name>, shown: seq<Seen>, listed: seq<Seen>, counted: seq<int>, day: int)
  datatype Mark = Mark(who: Name, mark: int)
  datatype Verdict = Verdict(url: Name, text: Name, rounds: int, editor: Name, score: int, visitors: seq<Mark>, judges: seq<Name>, quotations: int)
  datatype Record = Record(today: int, site: Name, host: Name, url: Name, text: Name, body: string, start: nat, whole: string, plain: string, writer: Name, asker: Name, brief: seq<Question>, files: seq<Name>, rounds: seq<Round>, edit: Edit, answer: Passage, moment: Passage, claims: seq<Claim>, spoken: seq<string>, quotations: seq<Quotation>, search: Search, hunt: Hunt)
}
