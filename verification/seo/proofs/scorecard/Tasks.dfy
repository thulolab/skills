include "Gains.dfy"
include "../../specifications/scorecard/Tasks.dfy"
include "../../specifications/scorecard/Work.dfy"

module TaskProperties {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened WorkPolicy
  import opened ScoreProperties
  import opened GainProperties

  lemma TK01_TwoTasksHaveOneOrder(a: Task, b: Task, even: bool)
    requires a.id != b.id
    ensures First(a, b, even) <==> !First(b, a, even)
  {
  }

  lemma TK02_BlocksComeBeforeEverythingElse(tasks: seq<Task>, i: nat, j: nat)
    requires Ordered(tasks) && i < j < |tasks|
    ensures tasks[i].tier <= tasks[j].tier
    ensures tasks[i].tier == tasks[j].tier && tasks[j].critical ==> tasks[i].critical
  {
    assert First(tasks[i], tasks[j], Even(tasks, tasks[i].tier));
  }

  lemma TK03_ClicksDecideOnlyWhenEveryPageHasData(tasks: seq<Task>, i: nat, j: nat)
    requires Ordered(tasks) && i < j < |tasks|
    requires tasks[i].tier == tasks[j].tier && tasks[i].critical == tasks[j].critical
    ensures Even(tasks, tasks[i].tier) ==> Weight(tasks[i]) >= Weight(tasks[j])
    ensures !Even(tasks, tasks[i].tier) ==> |tasks[i].routes| >= |tasks[j].routes|
  {
    assert First(tasks[i], tasks[j], Even(tasks, tasks[i].tier));
  }

  lemma TK04_EveryOpenFaultIsInOneTask(tasks: seq<Task>, open: seq<int>, fault: int)
    requires Listed(tasks) == multiset(open) && fault in open
    ensures exists i :: 0 <= i < |tasks| && fault in tasks[i].findings
  {
    Somewhere(tasks, fault);
  }

  lemma Somewhere(tasks: seq<Task>, fault: int)
    requires fault in Listed(tasks)
    ensures exists i :: 0 <= i < |tasks| && fault in tasks[i].findings
  {
    var n := |tasks| - 1;
    if fault in tasks[n].findings {
    } else {
      Somewhere(tasks[..n], fault);
      var i :| 0 <= i < n && fault in tasks[..n][i].findings;
      assert tasks[i] == tasks[..n][i];
    }
  }

  lemma Elsewhere(tasks: seq<Task>, fault: int, i: nat)
    requires i < |tasks| && fault in tasks[i].findings
    ensures Listed(tasks)[fault] >= 1
  {
    var n := |tasks| - 1;
    if i < n { assert tasks[..n][i] == tasks[i]; Elsewhere(tasks[..n], fault, i); }
  }

  lemma Twice(tasks: seq<Task>, fault: int, i: nat, j: nat)
    requires i < j < |tasks| && fault in tasks[i].findings && fault in tasks[j].findings
    ensures Listed(tasks)[fault] >= 2
  {
    var n := |tasks| - 1;
    assert tasks[..n][i] == tasks[i];
    if j < n { assert tasks[..n][j] == tasks[j]; Twice(tasks[..n], fault, i, j); } else { Elsewhere(tasks[..n], fault, i); }
  }

  lemma TK05_NoFaultIsInTwoTasks(tasks: seq<Task>, open: seq<int>, fault: int, i: nat, j: nat)
    requires Listed(tasks) == multiset(open) && i < j < |tasks|
    requires multiset(open)[fault] <= 1
    ensures !(fault in tasks[i].findings && fault in tasks[j].findings)
  {
    if fault in tasks[i].findings && fault in tasks[j].findings { Twice(tasks, fault, i, j); }
  }

  lemma TK06_ItemClosesOnlyAfterANewTest(m: Member)
    requires FateOf(m) == Closed
    ensures TestedAgain(m) && !m.open && !m.held
  {
  }

  lemma TK07_NoBuildClosesNothing(m: Member)
    requires !m.gate
    ensures FateOf(m) != Closed
    ensures !m.open && !m.held && m.kind != Fact ==> FateOf(m) == Carried
  {
  }

  lemma TK08_TaskGainIsWhatTheScoreRises(site: Site, findings: seq<int>)
    requires GainsOf(site, findings).Some? && GainsOf(site, findings).value.content.Some?
    ensures var ids := Ids(findings);
      GradeOf(MendAll(site.content, ids), Everywhere).Scored? && GradeOf(site.content, Everywhere).Scored?
      && GainsOf(site, findings).value.content.value == GradeOf(MendAll(site.content, ids), Everywhere).value - GradeOf(site.content, Everywhere).value
  {
    SC06_GainIsWhatTheScoreRises(site.content, Ids(findings));
  }

  lemma TK09_MissingRowsAreNeverReadAsFullData(routes: seq<int>, table: Option<Table>, i: nat)
    requires i < |routes| && table.Some? && routes[i] !in table.value.rows
    ensures ExposureOf(routes, table).NoData? || !ExposureOf(routes, table).whole
  {
  }
}
