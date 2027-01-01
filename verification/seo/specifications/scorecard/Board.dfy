include "Watch.dfy"
include "Policy.dfy"
include "Tasks.dfy"
include "Work.dfy"
include "Sources.dfy"
include "Pages.dfy"
include "Links.dfy"

module ScorecardBoard {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened WorkPolicy
  import opened SourcePolicy
  import opened PagePolicy
  import opened LinkPolicy
  import W = WatchPolicy

  datatype TypeView = TypeView(scope: set<int>, told: Grade, still: set<int>, matched: Option<real>)
  datatype Category = Category(checks: seq<Check>, earlier: Earlier, told: Option<Grade>, types: seq<TypeView>, change: Change)
  datatype Batch = Batch(findings: seq<int>, told: Gains)
  datatype Part = Part(feed: Feed, figures: Figures, pages: Option<Pages>, withheld: bool)
  datatype Piece = Piece(total: Option<int>, source: Classes, told: Split)
  datatype Provider = Provider(domains: seq<Domain>, told: seq<Standing>, summary: Summary, queue: seq<int>)
  datatype Section = Section(shown: bool, bare: bool, there: bool)
  datatype Board = Board(
    built: bool, technical: Category, content: Category,
    priority: set<int>, table: Option<Table>, tasks: seq<Task>, batches: seq<Batch>,
    faults: seq<int>, due: set<int>, members: set<int>, items: seq<Item>,
    search: Option<Part>, ai: Option<Part>, splits: seq<Piece>,
    providers: seq<Provider>, limit: int,
    sources: seq<Source>, whole: bool, unplanned: nat,
    watching: bool, watch: Option<W.Watch>,
    sections: seq<Section>, counted: bool, drops: seq<Move>, sealed: string, told: string)
}
