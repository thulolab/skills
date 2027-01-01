include "../../specifications/scorecard/Watch.dfy"

module WatchProperties {
  import opened WorkPolicy
  import opened WatchPolicy
  import R = IndexLossReadings
  import S = IndexLossSignals
  import A = IndexLossAnswers
  import P = IndexLossPolicy

  lemma Read(w: Watch, base: Seen, url: string)
    requires Baseline(w.stored, w.day) == R.Some(base)
    ensures S.StateAt(RequestOf(w).facts.before, url) == if url in base.pages then base.pages[url] else R.NotRead
    ensures S.StateAt(RequestOf(w).facts.now, url) == StateNow(w, url)
  {
  }

  lemma WT01_PageThatLeftIsNamedWhateverTheClicks(w: Watch, base: Seen, url: string)
    requires ReportFits(w) && WorkFits(w) && Baseline(w.stored, w.day) == R.Some(base)
    requires url in base.pages && base.pages[url] == R.Indexed && url !in w.removed && S.Out(StateNow(w, url))
    ensures url in w.told.lines && w.told.lines[url] == A.Line(A.Lost, A.Investigate)
    ensures w.told.verdict == A.InvestigateSite || w.told.verdict == A.InvestigatePages
    ensures url in w.listed && w.job.Some? && w.job.value.verdict == w.told.verdict
  {
    Read(w, base, url);
    var f := RequestOf(w).facts;
    assert url in S.Pages(f.before);
    assert url in S.Population(f);
    assert P.Classify(f, url) == A.Lost;
    assert url in P.LostPages(f);
  }

  lemma WT02_MissingOrPartReadingIsNeverSteady(w: Watch, base: Seen, url: string)
    requires ReportFits(w) && WorkFits(w) && Baseline(w.stored, w.day) == R.Some(base)
    requires url in base.pages && url !in w.removed && StateNow(w, url) == R.NotRead
    ensures w.told.sample.Unknown? && w.told.verdict != A.AllSteady
    ensures url in w.told.lines && w.told.lines[url] == A.Line(A.Unread, A.ReadAgain) && w.job.Some?
  {
    Read(w, base, url);
    var f := RequestOf(w).facts;
    assert url in S.Pages(f.before);
    assert url in S.Population(f);
    if w.now.Some? {
      assert url in S.Unreads(f);
    }
  }

  lemma WT03_NoInspectionOrNoEarlierOneIsNeverSteady(w: Watch)
    requires ReportFits(w) && (w.now.None? || Baseline(w.stored, w.day).None?)
    ensures w.told.sample == S.Unknown(S.NoReading) && w.told.verdict != A.AllSteady
  {
  }

  lemma WT04_WorkCarriesTheVerdictAndEveryReason(w: Watch)
    requires WorkFits(w) && w.job.Some?
    ensures w.job.value.verdict == w.told.verdict && |w.job.value.reasons| == 4
    ensures w.told.coverage.Unknown? ==> w.job.value.reasons[0] == R.Some(w.told.coverage.why)
    ensures w.told.sample.Unknown? ==> w.job.value.reasons[1] == R.Some(w.told.sample.why)
    ensures w.told.clicks.Unknown? ==> w.job.value.reasons[2] == R.Some(w.told.clicks.why)
    ensures w.told.impressions.Unknown? ==> w.job.value.reasons[3] == R.Some(w.told.impressions.why)
  {
  }

  lemma WT05_SiteAlarmIsAlwaysWork(w: Watch)
    requires WorkFits(w) && w.told.verdict == A.InvestigateSite
    ensures w.job.Some?
  {
  }

  lemma WT06_LostPageClosesOnlyWhenReadAsIndexed(w: Watch, p: Page)
    requires PageFits(w, p)
    ensures Closed in p.told ==> StateNow(w, p.url) == R.Indexed
    ensures Superseded in p.told ==> p.url in w.removed
    ensures p.url !in w.removed && StateNow(w, p.url) != R.Indexed ==> p.kept == R.Some(p.since)
  {
  }

  lemma WT07_LostPageStaysInTheWork(w: Watch, i: nat)
    requires WorkFits(w) && i < |w.waiting| && w.waiting[i].url !in w.removed && S.Out(StateNow(w, w.waiting[i].url))
    ensures w.waiting[i].url in w.listed && w.job.Some?
  {
    assert FateNow(w, w.waiting[i].url) == Open;
    assert w.waiting[i].url in OpenPages(w);
  }

  lemma Found(stored: seq<Seen>, day: int, whole: bool, i: nat)
    requires i < |stored| && stored[i].day < day && (whole ==> stored[i].whole)
    ensures Latest(stored, day, whole).Some? && Latest(stored, day, whole).value.day >= stored[i].day
  {
    var n := |stored| - 1;
    if i < n {
      assert stored[..n][i] == stored[i];
      Found(stored[..n], day, whole, i);
    }
  }

  lemma Sound(stored: seq<Seen>, day: int, whole: bool)
    ensures Latest(stored, day, whole).Some? ==> Latest(stored, day, whole).value in stored && Latest(stored, day, whole).value.day < day && (whole ==> Latest(stored, day, whole).value.whole)
  {
    if |stored| > 0 {
      Sound(stored[..|stored| - 1], day, whole);
    }
  }

  lemma WT08_PartReadingNeverReplacesAWholeOne(stored: seq<Seen>, day: int, i: nat)
    requires i < |stored| && stored[i].day < day
    ensures Baseline(stored, day).Some? && Baseline(stored, day).value in stored && Baseline(stored, day).value.day < day
    ensures stored[i].whole ==> Baseline(stored, day).value.whole && Baseline(stored, day).value.day >= stored[i].day
  {
    Sound(stored, day, true);
    Sound(stored, day, false);
    Found(stored, day, false, i);
    if stored[i].whole {
      Found(stored, day, true, i);
    }
  }

  lemma WT09_FollowedPageIsNeverDropped(w: Watch, base: Seen, url: string)
    requires NextFits(w) && Baseline(w.stored, w.day) == R.Some(base) && url in base.pages && url !in w.removed
    ensures w.now.Some? ==> |w.next| == 2 && base in w.next && (url in w.next[1].pages || !w.next[1].whole)
    ensures w.now.None? ==> w.next == w.stored
  {
    if w.now.Some? {
      assert w.next[..1] == [base];
      assert w.next[0] == base;
    }
  }

  lemma WT10_StoredReadingIsWhatGoogleSaid(w: Watch, url: string)
    requires NextFits(w) && w.now.Some? && url in w.next[|w.next| - 1].pages
    ensures w.next[|w.next| - 1].day == w.day && w.next[|w.next| - 1].pages[url] == StateNow(w, url)
    ensures w.next[|w.next| - 1].whole ==> w.now.value.whole && StateNow(w, url) != R.NotRead
  {
  }

  lemma WT11_PageOnceReadAsIndexedIsNamedWhenItIsOut(w: Watch, url: string)
    requires WorkFits(w) && url in w.seen && w.seen[url].indexed.Some? && url !in w.removed && S.Out(StateNow(w, url))
    ensures url in w.listed && w.job.Some?
  {
    assert FateNow(w, url) == Open;
    assert url in OpenPages(w);
  }

  lemma WT12_LastDayReadAsIndexedIsKept(w: Watch, url: string)
    requires NextFits(w) && url !in w.removed
    ensures StateNow(w, url) == R.Indexed ==> url in w.after && w.after[url] == Known(w.day, R.Some(w.day))
    ensures url in w.seen && StateNow(w, url) != R.Indexed ==> url in w.after && w.after[url].indexed == w.seen[url].indexed
    ensures url in w.seen && StateNow(w, url) == R.NotRead ==> w.after[url] == w.seen[url]
  {
  }

  lemma WT12_NoReadingBetweenHidesALoss(first: Watch, second: Watch, url: string)
    requires NextFits(first) && WorkFits(second) && second.seen == first.after
    requires StateNow(first, url) == R.Indexed && url !in first.removed && url !in second.removed && S.Out(StateNow(second, url))
    ensures url in second.listed && second.job.Some?
  {
    WT12_LastDayReadAsIndexedIsKept(first, url);
    WT11_PageOnceReadAsIndexedIsNamedWhenItIsOut(second, url);
  }

  lemma WT13_PageNobodyReadIsCounted(w: Watch, url: string)
    requires GapFits(w) && w.released.Some? && url in w.released.value && StateNow(w, url) == R.NotRead
    ensures w.gap.Some? && w.gap.value.all == |w.released.value| && w.gap.value.pages >= 1
    ensures url !in w.seen ==> w.gap.value.never >= 1
    ensures url in w.seen ==> w.gap.value.oldest.Some? && w.gap.value.oldest.value <= w.seen[url].read
  {
    assert url in Unseen(w);
    if url !in w.seen {
      var unread := Unseen(w);
      var never := set page | page in unread && page !in w.seen;
      assert url in never;
      assert |never| >= 1;
      assert w.gap.value.never == |never|;
    }
  }
}
