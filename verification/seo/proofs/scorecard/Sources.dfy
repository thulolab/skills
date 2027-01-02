include "../../specifications/scorecard/Sources.dfy"
include "../../specifications/scorecard/Pages.dfy"

module SourceProperties {
  import opened ScorePolicy
  import opened SourcePolicy
  import opened PagePolicy

  lemma SR01_WindowsAreTwoBlocksOf28Days(f: Feed, day: int)
    requires FeedFits(f)
    ensures f.now.window.end - f.now.window.start == 27 && f.before.window.end - f.before.window.start == 27
    ensures f.before.window.start <= day <= f.now.window.end <==> (f.before.window.start <= day <= f.before.window.end || f.now.window.start <= day <= f.now.window.end)
    ensures !(f.before.window.start <= day <= f.before.window.end && f.now.window.start <= day <= f.now.window.end)
  {
  }

  lemma SR02_CompleteSourceAddsUpAndIsWhole(f: Feed)
    requires FeedFits(f) && f.complete && f.now.days.Some? && f.now.total.clicks.Some? && f.now.total.impressions.Some?
    requires var d := f.now.days.value; Known(seq(|d|, i requires 0 <= i < |d| => d[i].counts))
    ensures !f.now.cut && !f.before.cut
    ensures var d := f.now.days.value; Sum(seq(|d|, i requires 0 <= i < |d| => d[i].counts), true) == f.now.total.clicks.value
  {
  }

  lemma SR03_UnknownIsNeverReadAsZero(f: Feed, told: Figures)
    requires FiguresFit(f, told)
    ensures f.now.total.clicks == None ==> told.total.clicks == None && told.rate == None && told.clicks.value == None
    ensures f.before.total.clicks == None ==> told.clicks.value == None && told.rateChange == None
    ensures f.now.total.clicks == Some(0) ==> told.total.clicks == Some(0)
  {
  }

  lemma SR04_AiNeverExceedsTheWhole(part: Feed, whole: Feed, withheld: bool, told: Figures)
    requires SubsetFits(part, Some(whole), withheld, told)
    ensures told.total.clicks.Some? && whole.now.total.clicks.Some? ==> told.total.clicks.value <= whole.now.total.clicks.value
    ensures told.total.impressions.Some? && whole.now.total.impressions.Some? ==> told.total.impressions.value <= whole.now.total.impressions.value
    ensures told != Blank && (told.total.clicks.Some? || told.total.impressions.Some?) ==> part.now.window == whole.now.window
  {
  }

  lemma Origin(rows: seq<Row>, up: bool, m: Move)
    requires m in MovesIn(rows, up)
    ensures exists i :: 0 <= i < |rows| && rows[i].key == m.key && Changed(rows[i]) == Some(m.change)
    ensures if up then m.change > 0 else m.change < 0
  {
    var n := |rows| - 1;
    if m in MovesIn(rows[..n], up) {
      Origin(rows[..n], up, m);
      var i :| 0 <= i < n && rows[..n][i].key == m.key && Changed(rows[..n][i]) == Some(m.change);
      assert rows[i] == rows[..n][i];
    } else {
      assert rows[n].key == m.key && Changed(rows[n]) == Some(m.change);
    }
  }

  lemma SR05_LossNeedsACountInBothWindows(f: Feed, told: Pages, i: nat)
    requires PagesFit(f, told) && i < |told.losses|
    ensures told.losses[i].change < 0
    ensures exists k :: 0 <= k < |told.rows| && told.rows[k].key == told.losses[i].key && told.rows[k].now.Some? && told.rows[k].before.Some? && Changed(told.rows[k]) == Some(told.losses[i].change)
  {
    assert told.losses[i] in multiset(told.losses);
    Origin(told.rows, false, told.losses[i]);
  }

  lemma Landed(rows: seq<Row>, i: nat)
    requires i < |rows|
    ensures Changed(rows[i]).None? ==> rows[i].key in Unsure(rows)
    ensures Changed(rows[i]).Some? && Changed(rows[i]).value < 0 ==> Move(rows[i].key, Changed(rows[i]).value) in MovesIn(rows, false)
    ensures Changed(rows[i]).Some? && Changed(rows[i]).value > 0 ==> Move(rows[i].key, Changed(rows[i]).value) in MovesIn(rows, true)
  {
    var n := |rows| - 1;
    if i < n { assert rows[..n][i] == rows[i]; Landed(rows[..n], i); }
  }

  lemma SR06_EveryMovedPageIsListed(f: Feed, told: Pages, i: nat)
    requires PagesFit(f, told) && f.now.pages.Some? && f.before.pages.Some? && i < |told.rows|
    ensures Changed(told.rows[i]).None? ==> told.rows[i].key in told.unproved
    ensures Changed(told.rows[i]).Some? && Changed(told.rows[i]).value < 0 ==> Move(told.rows[i].key, Changed(told.rows[i]).value) in told.losses
    ensures Changed(told.rows[i]).Some? && Changed(told.rows[i]).value > 0 ==> Move(told.rows[i].key, Changed(told.rows[i]).value) in told.gains
  {
    Landed(told.rows, i);
    if Changed(told.rows[i]).None? { assert told.rows[i].key in multiset(told.unproved); }
    else if Changed(told.rows[i]).value < 0 { assert Move(told.rows[i].key, Changed(told.rows[i]).value) in multiset(told.losses); }
    else if Changed(told.rows[i]).value > 0 { assert Move(told.rows[i].key, Changed(told.rows[i]).value) in multiset(told.gains); }
  }

  lemma SR07_JoinLosesNoClick(f: Feed, told: Pages)
    requires PagesFit(f, told) && f.now.pages.Some? && Known(f.now.pages.value)
    ensures Sum(Sides(told.rows, true), true) == Sum(f.now.pages.value, true)
  {
    assert Kept(f.now.pages, told.rows, true);
  }

  lemma BR01_PartsAddUpToTheTotal(total: Option<int>, source: Classes, told: Split)
    requires SplitFits(total, source, told) && told.unknown.Some?
    ensures total.Some? && told.branded.Some? && told.other.Some?
    ensures told.branded.value + told.other.value + told.unknown.value == total.value && told.unknown.value >= 0
  {
  }

  lemma BR02_MissingClassStaysUnknown(total: Option<int>, source: Classes, told: Split)
    requires SplitFits(total, source, told) && (total.None? || told.branded.None? || told.other.None?)
    ensures told.unknown == None && told.share == None && told.coverage == None
  {
  }

  lemma BR03_SplitAboveTheTotalIsRefused(total: int, branded: int, other: int, source: Classes, told: Split)
    requires SplitFits(Some(total), source, told) && told.branded == Some(branded) && told.other == Some(other) && branded + other > total
    ensures told.unknown == None && told.share == None
  {
  }

  lemma ST01_OldOrPartialSourceIsNamed(s: Source)
    requires StatusFits(s) && s.wanted && (!s.complete || (s.limit.Some? && s.age > s.limit.value))
    ensures !s.told && s.named
  {
  }
}
