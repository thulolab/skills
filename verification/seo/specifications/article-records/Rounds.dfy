include "Types.dfy"

module ArticleRounds {
  import opened ArticleTypes

  predicate Stands(p: Passage, text: string)
  {
    p.words != "" && 0 <= p.at && p.at + |p.words| <= |text| && text[p.at..p.at + |p.words|] == p.words
  }

  function Roles(panel: seq<Reading>, role: Role): int { if panel == [] then 0 else (if panel[0].role == role then 1 else 0) + Roles(panel[1..], role) }

  function Total(panel: seq<Reading>): int { if panel == [] then 0 else (if panel[0].role == Visitor then panel[0].mark else 0) + Total(panel[1..]) }

  predicate Failing(panel: seq<Reading>)
  {
    || (exists i :: 0 <= i < |panel| && (panel[i].held || (panel[i].role == Visitor && (!panel[i].passed || panel[i].mark < 8000))))
    || Total(panel) < 9250 * Roles(panel, Visitor)
  }

  predicate PanelWhole(r: Round)
  {
    && Roles(r.panel, Editor) == 1 && Roles(r.panel, Facts) == 1 && Roles(r.panel, Person) == 1 && Roles(r.panel, Listener) == 1 && Roles(r.panel, Visitor) >= 2
    && (forall i :: 0 <= i < |r.panel| ==> r.panel[i].role == Facts || r.panel[i].text == r.text)
    && (exists i, j :: 0 <= i < j < |r.panel| && r.panel[i].role == Visitor && r.panel[j].role == Visitor && r.panel[i].task != r.panel[j].task)
  }

  predicate InPanel(panel: seq<Reading>, file: Name) { exists a :: 0 <= a < |panel| && panel[a].file == file }

  predicate Assigned(rounds: seq<Round>, file: Name) { exists i :: 0 <= i < |rounds| && InPanel(rounds[i].panel, file) }

  predicate RoundsWhole(q: Record)
  {
    && |q.rounds| >= 2
    && (forall i :: 0 <= i < |q.rounds| ==> PanelWhole(q.rounds[i]))
    && (forall f :: 0 <= f < |q.files| ==> Assigned(q.rounds, q.files[f]))
  }

  predicate Later(i: int, a: int, j: int, b: int) { i < j || (i == j && a < b) }

  predicate ReadersApart(q: Record)
  {
    && q.writer != q.asker
    && (forall i :: 0 <= i < |q.rounds| ==> forall a :: 0 <= a < |q.rounds[i].panel| ==>
      && q.rounds[i].panel[a].who != q.writer && q.rounds[i].panel[a].who != q.asker
      && (forall j :: i <= j < |q.rounds| ==> forall b :: 0 <= b < |q.rounds[j].panel| ==> Later(i, a, j, b) ==>
        q.rounds[i].panel[a].who != q.rounds[j].panel[b].who && q.rounds[i].panel[a].file != q.rounds[j].panel[b].file))
  }

  predicate FindingsKept(q: Record, i: int)
    requires 0 <= i < |q.rounds|
  {
    var r := q.rounds[i];
    && (forall a :: 0 <= a < |r.findings| ==> Stands(r.findings[a].told, r.body) && forall b :: a < b < |r.findings| ==> r.findings[a].id != r.findings[b].id)
    && (Failing(r.panel) ==> r.findings != [])
    && (if i == 0 then r.retests == [] else
      var past := q.rounds[i - 1];
      && |r.retests| == |past.findings|
      && (past.findings != [] ==> r.body != past.body)
      && (forall a :: 0 <= a < |past.findings| ==> exists b :: 0 <= b < |r.retests| && r.retests[b].id == past.findings[a].id))
    && (forall b :: 0 <= b < |r.retests| ==>
      var t := r.retests[b];
      && Stands(t.shown, r.body)
      && (exists a :: 0 <= a < |r.panel| && r.panel[a].who == t.who)
      && (t.open ==> exists a :: 0 <= a < |r.findings| && r.findings[a].id == t.id))
  }

  predicate FindingsClosed(q: Record)
  {
    && (forall i :: 0 <= i < |q.rounds| ==> FindingsKept(q, i))
    && (q.rounds != [] ==> q.rounds[|q.rounds| - 1].findings == [])
  }
}
