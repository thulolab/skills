include "Types.dfy"

module ReportRecord {
  import opened ReportTypes

  datatype Source = Source(id: string, site: string, kind: string, folder: string, run: string, asOf: Date, digest: string, offers: seq<Offer>, gaps: seq<Gap>)
  datatype Fact = Fact(id: string, source: string, say: string, about: string)
  datatype Status = Recommended | Rejected | Finished
  datatype Advice = Advice(id: string, about: string, decision: string, action: string, measure: string, reason: string, evidence: seq<string>, judgement: Option<string>, status: Status)
  datatype Opinion = Opinion(id: string, text: string)
  datatype Doubt = Doubt(id: string, text: string, blocks: string, next: string)

  datatype Request = Request(
    site: string, today: Date, later: Date, writer: string, reader: string, hand: string, eye: string,
    sources: seq<Source>, facts: seq<Fact>, advice: seq<Advice>, opinions: seq<Opinion>, doubts: seq<Doubt>
  )
}
