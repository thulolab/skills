include "../../specifications/release/Checker.dfy"

module ReleaseProperties {
  import opened ReleasePolicy
  import opened ReleaseChecker

  lemma REL01_OutOnlyOnItsDayAndReviewed(gate: Gate, a: Article, now: int)
    requires Out(gate, a, now)
    ensures a.published.On? && a.published.day <= now
    ensures gate.From? && a.published.day >= gate.day ==> a.review == Read(a.text)
  {
  }

  lemma REL01_WithoutReviewsTheDayAloneDecides(gate: Gate, a: Article, now: int)
    requires gate.Open?
    ensures Out(gate, a, now) <==> a.published.On? && a.published.day <= now
  {
  }

  lemma REL02_AReadyArticleGoesOut(a: Article, gate: Gate, now: int)
    requires a.published.On? && a.published.day <= now && a.review == Read(a.text)
    ensures Out(gate, a, now)
  {
  }

  lemma REL03_OutStaysOut(gate: Gate, a: Article, now: int, later: int)
    requires Out(gate, a, now) && now <= later
    ensures Out(gate, a, later)
  {
  }

  lemma REL04_NoDateIsNeverOut(gate: Gate, a: Article, now: int)
    requires a.published.Undated? || a.published.Queued? || a.published.Unreal?
    ensures !Out(gate, a, now)
  {
  }

  lemma REL05_TheLastDayReleasesEveryReadyArticle(gate: Gate, s: seq<Article>, now: int, day: int, a: Article)
    requires Rightly(gate, s, now, Last(day)) && a in s && !a.draft && a.published.On? && Reviewed(gate, a)
    ensures Out(gate, a, day) && day > now
  {
    if a.published.day > now {
      assert Waits(gate, a, now);
    }
  }

  lemma REL06_NothingWaitingMeansAllAreOut(gate: Gate, s: seq<Article>, now: int, a: Article)
    requires Rightly(gate, s, now, Nothing) && a in s && !a.draft && a.published.On? && Reviewed(gate, a)
    ensures Out(gate, a, now)
  {
  }

  lemma REL07_ABrokenDateIsNeverNothing(gate: Gate, s: seq<Article>, now: int, w: Waiting, a: Article)
    requires Rightly(gate, s, now, w) && a in s && !a.draft && a.published.Unreal?
    ensures w.Unreadable?
  {
    assert Broken(a);
  }

  predicate New(gate: Gate, a: Article, today: int)
  {
    !a.draft && Out(gate, a, today) && (a.line.Missing? || a.line.day > today)
  }

  lemma REL08_ANewPageCountsOnTheDayItGoesOut(gate: Gate, a: Article, today: int)
    requires New(gate, a, today)
    ensures LiveDay(gate, a, true, today) == Day(today)
  {
  }

  ghost function NewPages(gate: Gate, s: seq<Article>, today: int): nat
  {
    if s == [] then 0 else NewPages(gate, s[..|s| - 1], today) + (if New(gate, s[|s| - 1], today) then 1 else 0)
  }

  ghost function NewGroups(gate: Gate, s: seq<Article>, today: int): set<string>
  {
    if s == [] then {} else NewGroups(gate, s[..|s| - 1], today) + (if New(gate, s[|s| - 1], today) then {s[|s| - 1].group} else {})
  }

  lemma NewAreCounted(gate: Gate, s: seq<Article>, today: int)
    ensures NewPages(gate, s, today) <= OnDay(Places(gate, s, true, today), today)
    ensures NewGroups(gate, s, today) <= InWeek(Places(gate, s, true, today), Week(today))
  {
    if s != [] {
      NewAreCounted(gate, s[..|s| - 1], today);
      assert Places(gate, s, true, today)[..|s| - 1] == Places(gate, s[..|s| - 1], true, today);
    }
  }

  lemma SmallerSet(a: set<string>, b: set<string>)
    requires a <= b
    ensures |a| <= |b|
  {
    assert b == a + (b - a);
  }

  lemma REL09_ABatchSharesTheLimits(gate: Gate, s: seq<Article>, today: int, perDay: nat, perWeek: nat, days: set<int>, weeks: set<int>)
    requires Crowded(Places(gate, s, true, today), perDay, perWeek, days, weeks)
    requires today !in days && Week(today) !in weeks
    ensures NewPages(gate, s, today) <= perDay && |NewGroups(gate, s, today)| <= perWeek
  {
    NewAreCounted(gate, s, today);
    SmallerSet(NewGroups(gate, s, today), InWeek(Places(gate, s, true, today), Week(today)));
  }

  lemma REL10_ADayThatCameStays(gate: Gate, a: Article, built: bool, today: int)
    requires a.line.Recorded? && a.line.day <= today
    ensures NextLine(gate, a, built, today) == a.line
    ensures LiveDay(gate, a, true, today) == Day(a.line.day)
  {
  }

  lemma REL11_RecordingMovesNoPage(gate: Gate, a: Article, today: int, later: int)
    requires New(gate, a, today) && today <= later
    ensures NextLine(gate, a, true, today) == Recorded(today)
    ensures LiveDay(gate, a.(line := NextLine(gate, a, true, today)), true, later) == Day(today)
  {
  }

  lemma REL12_AChangedTextWaitsForANewReview(gate: Gate, a: Article, text: string, now: int)
    requires gate.From? && a.published.On? && a.published.day >= gate.day && a.review == Read(a.text) && text != a.text
    ensures !Out(gate, a.(text := text), now)
    ensures a.published.day <= now ==> Out(gate, a.(text := text, review := Read(text)), now)
  {
  }
}
