include "Board.dfy"

module ScorecardClaims {
  import opened ScorePolicy
  import opened TaskPolicy
  import opened WorkPolicy
  import opened SourcePolicy
  import opened PagePolicy
  import opened LinkPolicy
  import opened ScorecardBoard

  predicate ScoreHolds(c: Category, built: bool) {
    if built then c.told.Some? && SameGrade(c.told.value, GradeOf(c.checks, Everywhere)) else c.told.None?
  }

  function Typed(types: seq<TypeView>): set<int> { if |types| == 0 then {} else Typed(types[..|types| - 1]) + types[|types| - 1].scope }

  predicate TypesHold(c: Category, built: bool) {
    if !built then |c.types| == 0
    else
      (forall i :: 0 <= i < |c.types| ==> SameGrade(c.types[i].told, GradeOf(c.checks, Only(c.types[i].scope))))
      && var typed := Typed(c.types); forall k :: 0 <= k < |c.checks| ==> c.checks[k].eligible <= typed
  }

  predicate ChangeHolds(c: Category, built: bool) {
    if !built then c.change == Nothing
    else
      SameChange(c.change, ChangeOf(c.earlier, c.checks, Everywhere))
      && forall i :: 0 <= i < |c.types| ==> Agrees(c.types[i].matched, ChangeOf(c.earlier, c.checks, Only(c.types[i].still)).matched)
  }

  function SiteOf(b: Board): Site { Site(b.technical.checks, b.content.checks, b.built, b.priority, b.table) }

  predicate GainsHold(b: Board) {
    var site, technical, content := SiteOf(b), Ready(b.technical.checks), Ready(b.content.checks);
    (forall i :: 0 <= i < |b.tasks| ==> SameGains(b.tasks[i].gains, GainsWith(site, technical, content, b.tasks[i].findings)))
    && (!b.built ==> |b.batches| == 0)
    && forall i :: 0 <= i < |b.batches| ==>
         var ids := Ids(b.batches[i].findings);
         Agrees(b.batches[i].told.technical, GainWhen(technical, b.technical.checks, ids)) && Agrees(b.batches[i].told.content, GainWhen(content, b.content.checks, ids))
  }

  predicate PagesHold(p: Option<Part>) { p.Some? && p.value.pages.Some? ==> PagesFit(p.value.feed, p.value.pages.value) }

  function FeedIn(p: Option<Part>): Option<Feed> { if p.Some? then Some(p.value.feed) else None }

  function Counting(b: Board): seq<Row> {
    if b.counted && b.search.Some? && b.search.value.pages.Some? && b.search.value.feed.now.pages.Some? && b.search.value.feed.before.pages.Some? then b.search.value.pages.value.rows else []
  }
}
