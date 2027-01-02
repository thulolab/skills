include "Evidence.dfy"

module KeywordRecord {
  import opened KeywordEvidence

  datatype Fit = Fits | Misfit | FitUnknown

  datatype Served = ByPages(urls: seq<string>) | NoPageBySite | NoPageByExport(source: int) | ServedUnknown

  datatype Decision = ImproveExisting | MergeExisting | CreateArticle | CreateProductPage | CreateTool | Defer | Reject | Unknown

  datatype Group = Group(market: Market, need: string, fit: Fit, served: Served, missing: string, shape: Shape, results: int, considered: seq<string>, page: string, decision: Decision, reason: string, action: string, measure: string, review: Maybe)

  datatype Demand = Observed(value: int) | Estimated(value: int) | DemandUnknown

  datatype Line = Line(text: string, market: Market, group: int, demand: Demand, recurring: bool)

  datatype Record = Record(lines: seq<Line>, groups: seq<Group>, judge: string, judged: int)

  function Decide(g: Group, wanted: bool): Decision
  {
    if g.fit == Misfit then Reject
    else if g.fit == FitUnknown || g.served == ServedUnknown || g.served == ByPages([]) then Unknown
    else if g.served.ByPages? then
      if |g.served.urls| > 1 then MergeExisting
      else if g.missing != "" then ImproveExisting
      else Defer
    else if !wanted then Defer
    else match g.shape
      case Article => CreateArticle
      case Product => CreateProductPage
      case Tool => CreateTool
      case ShapeUnknown => Unknown
  }

  predicate Creates(d: Decision)
  {
    d == CreateArticle || d == CreateProductPage || d == CreateTool
  }

  predicate Acts(d: Decision)
  {
    Creates(d) || d == ImproveExisting || d == MergeExisting
  }

  function ShapeOf(d: Decision): Shape
  {
    match d
    case CreateArticle => Article
    case CreateProductPage => Product
    case CreateTool => Tool
    case _ => ShapeUnknown
  }
}
