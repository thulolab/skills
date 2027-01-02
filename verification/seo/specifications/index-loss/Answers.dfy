include "Signals.dfy"

module IndexLossAnswers {
  import opened IndexLossReadings
  import opened IndexLossSignals

  datatype Class = Removed | Unread | Lost | Kept | New | Gained | StillOut | NoHistory

  datatype Step = Nothing | Investigate | Wait | FixPage | SiteFirst | FindHistory | ReadAgain

  datatype Line = Line(class_: Class, step: Step)

  datatype Verdict = InvestigateSite | InvestigatePages | Undecided | AllSteady

  datatype Report = Report(before: int, now: int, coverage: Signal, sample: Signal, clicks: Signal, impressions: Signal, verdict: Verdict, severe: bool, lines: map<string, Line>, recheck: int, cause: string, events: seq<Event>)

  datatype Rule = ReadingsFit | PlanRule | DatesRule | CoverageRule | SampleRule | TrafficRule | VerdictRule | PagesRule | CauseRule
}
