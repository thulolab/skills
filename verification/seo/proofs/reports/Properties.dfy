include "Pieces.dfy"

module ReportProperties {
  import opened ReportTypes
  import opened ReportRecord
  import opened ReportText
  import opened ReportFinding
  import opened ReportLayout
  import opened ReportPolicy
  import opened ReportPieces

  lemma Kept(q: Request, told: seq<string>)
    requires Acceptable(q, told)
    ensures Ready(q)
  {
    forall rule: Rule | rule != Followed ensures Holds(rule, q, []) { assert Holds(rule, q, told); }
  }

  lemma RPT01_EveryValueShownIsInARecord(q: Request, told: seq<string>, at: nat, place: nat)
    requires Acceptable(q, told) && at < |Written(q)| && place < |Written(q)[at]| && Written(q)[at][place].Value?
    ensures told == Printed(Written(q)) && Recorded(q, Written(q)[at][place].text)
  {
    assert Holds(Followed, q, told);
    Kept(q, told);
    EveryPieceHasItsPlace(q);
    assert LineSane(q, Written(q)[at]);
    assert Sane(q, Written(q)[at][place]);
  }

  lemma RPT01_AFigureIsAValueOrAName(q: Request, told: seq<string>, at: nat, place: nat, c: char)
    requires Acceptable(q, told) && at < |Written(q)| && place < |Written(q)[at]| && c in Written(q)[at][place].text && Figure(c)
    ensures Written(q)[at][place].Value? || (Written(q)[at][place].Ref? && Tag(Written(q)[at][place].text))
  {
    Kept(q, told);
    assert Holds(Named, q, told);
    EveryPieceHasItsPlace(q);
    assert LineSane(q, Written(q)[at]);
    var piece := Written(q)[at][place];
    assert Sane(q, piece);
    if piece.Typed? || piece.Signed? { PlainIsBare(piece.text); }
  }

  lemma PlainHoldsNone(text: string)
    requires Plain(text)
    ensures forall c :: c in text ==> !Figure(c) && c != '/' && c != '@'
    ensures forall i :: 0 <= i < |text| - 1 && text[i] == '.' ==> !Letter(text[i + 1])
    ensures forall w :: w in Words(text, 0, 0) ==> Lowered(w) !in NumberWords && Lowered(w) !in DayWords && w !in MonthNames && Lowered(w) !in PromiseWords && Lowered(w) !in ResultWords
  {
    hide NumberWords, DayWords, PromiseWords, ResultWords, MonthNames;
    PlainIsBare(text);
  }

  lemma RPT02_TypedWordsHoldNoFigureAddressOrPromise(q: Request, told: seq<string>, at: nat, place: nat)
    requires Acceptable(q, told) && at < |Written(q)| && place < |Written(q)[at]| && Written(q)[at][place].Typed?
    ensures forall c :: c in Written(q)[at][place].text ==> !Figure(c) && c != '/' && c != '@'
    ensures forall i :: 0 <= i < |Written(q)[at][place].text| - 1 && Written(q)[at][place].text[i] == '.' ==> !Letter(Written(q)[at][place].text[i + 1])
    ensures forall w :: w in Words(Written(q)[at][place].text, 0, 0) ==> Lowered(w) !in NumberWords && Lowered(w) !in DayWords && w !in MonthNames && Lowered(w) !in PromiseWords && Lowered(w) !in ResultWords
  {
    Kept(q, told);
    EveryPieceHasItsPlace(q);
    hide *;
    reveal LinesSane, LineSane, Sane;
    assert LineSane(q, Written(q)[at]);
    assert Sane(q, Written(q)[at][place]);
    PlainHoldsNone(Written(q)[at][place].text);
  }

  lemma RPT03_ATemplateAddsNoFigureOrPromise(q: Request, told: seq<string>, f: Fact, i: nat)
    requires Acceptable(q, told) && f in q.facts && Found(q, f).Some? && i < |Found(q, f).value.bits| && Found(q, f).value.bits[i].Word?
    ensures Plain(Found(q, f).value.bits[i].text) && Bare(Found(q, f).value.bits[i].text)
  {
    Kept(q, told);
    assert Holds(Sound, q, []);
    FoundIsRecorded(q, f);
    PlainIsBare(Found(q, f).value.bits[i].text);
  }

  lemma RPT03_AGapAddsNoFigureOrPromise(q: Request, told: seq<string>, s: Source, g: Gap, i: nat)
    requires Acceptable(q, told) && s in q.sources && g in s.gaps && i < |g.bits| && g.bits[i].Word?
    ensures Plain(g.bits[i].text) && Bare(g.bits[i].text) && Plain(g.next) && Bare(g.next)
  {
    assert Holds(Sound, q, told);
    assert SourceSound(s);
    assert BitsSound(g.bits);
    PlainIsBare(g.bits[i].text);
    PlainIsBare(g.next);
  }

  ghost predicate Marked(line: Line, marks: set<string>) { |line| > 3 && line[3].Fixed? && line[3].text in marks }

  lemma MarkedFacts(q: Request, facts: seq<Fact>, judged: bool)
    ensures forall i :: 0 <= i < |FactLines(q, facts, judged)| ==> Marked(FactLines(q, facts, judged)[i], if judged then {"JUDGED"} else {"CERTIFIED", "EVIDENCED", "TESTED"})
  {
    if facts != [] { MarkedFacts(q, facts[1..], judged); }
  }

  lemma MarkedOpinions(opinions: seq<Opinion>)
    ensures forall i :: 0 <= i < |OpinionLines(opinions)| ==> Marked(OpinionLines(opinions)[i], {"JUDGED"})
  {
    if opinions != [] { MarkedOpinions(opinions[1..]); }
  }

  lemma MarkedGaps(source: string, gaps: seq<Gap>)
    ensures forall i :: 0 <= i < |GapLines(source, gaps)| ==> Marked(GapLines(source, gaps)[i], {"UNKNOWN"})
  {
    if gaps != [] { MarkedGaps(source, gaps[1..]); }
  }

  lemma MarkedAllGaps(sources: seq<Source>)
    ensures forall i :: 0 <= i < |AllGaps(sources)| ==> Marked(AllGaps(sources)[i], {"UNKNOWN"})
  {
    if sources != [] { MarkedGaps(sources[0].id, sources[0].gaps); MarkedAllGaps(sources[1..]); }
  }

  lemma MarkedDoubts(doubts: seq<Doubt>)
    ensures forall i :: 0 <= i < |DoubtLines(doubts)| ==> Marked(DoubtLines(doubts)[i], {"UNKNOWN"})
  {
    if doubts != [] { MarkedDoubts(doubts[1..]); }
  }

  lemma RPT04_FactsJudgementsAndUnknownsStandApart(q: Request)
    ensures Written(q) == Head(q)
      + Section("## What the records show", FactLines(q, q.facts, false))
      + Section("## Recommendations", AllAdvice(q, q.advice))
      + Section("## Judgements, not facts", FactLines(q, q.facts, true) + OpinionLines(q.opinions))
      + Section("## Not known", AllGaps(q.sources) + DoubtLines(q.doubts))
      + Section("## Sources", SourceLines(q.sources))
    ensures forall i :: 0 <= i < |FactLines(q, q.facts, false)| ==> Marked(FactLines(q, q.facts, false)[i], {"CERTIFIED", "EVIDENCED", "TESTED"})
    ensures forall i :: 0 <= i < |FactLines(q, q.facts, true) + OpinionLines(q.opinions)| ==> Marked((FactLines(q, q.facts, true) + OpinionLines(q.opinions))[i], {"JUDGED"})
    ensures forall i :: 0 <= i < |AllGaps(q.sources) + DoubtLines(q.doubts)| ==> Marked((AllGaps(q.sources) + DoubtLines(q.doubts))[i], {"UNKNOWN"})
  {
    MarkedFacts(q, q.facts, false);
    MarkedFacts(q, q.facts, true);
    MarkedOpinions(q.opinions);
    MarkedAllGaps(q.sources);
    MarkedDoubts(q.doubts);
  }

  lemma FactLineStands(q: Request, facts: seq<Fact>, f: Fact)
    requires f in facts && Found(q, f).Some?
    ensures FactLine(f, Found(q, f).value) in FactLines(q, facts, Found(q, f).value.basis.Judged?)
  {
    if facts[0] != f { assert f in facts[1..]; FactLineStands(q, facts[1..], f); }
  }

  lemma RPT04_EveryFactIsShownWithItsClass(q: Request, told: seq<string>, f: Fact)
    requires Acceptable(q, told) && f in q.facts
    ensures Found(q, f).Some?
    ensures FactLine(f, Found(q, f).value) in FactLines(q, q.facts, Found(q, f).value.basis.Judged?)
    ensures Marked(FactLine(f, Found(q, f).value), {Mark(Found(q, f).value.basis)})
  {
    assert Holds(Bound, q, told);
    FactLineStands(q, q.facts, f);
  }

  lemma RPT05_AdviceIsComplete(q: Request, told: seq<string>, a: Advice)
    requires Acceptable(q, told) && a in q.advice
    ensures a.decision != "" && a.evidence != []
    ensures forall k :: 0 <= k < |a.evidence| ==> Shown(q, a.evidence[k]).Some?
    ensures exists k :: 0 <= k < |a.evidence| && Shown(q, a.evidence[k]).Some? && Shown(q, a.evidence[k]).value.subject == a.about
    ensures !a.status.Rejected? ==> a.action != "" && a.measure != "" && ReviewAt(q, a).text == (if Soonest(q, a.evidence).Some? then Soonest(q, a.evidence).value else q.later).text
  {
    assert Holds(Complete, q, told) && Holds(Backed, q, told);
    assert AdviceComplete(q, a) && AdviceBacked(q, a);
    var k :| 0 <= k < |a.evidence| && About(q, a, a.evidence[k]);
  }

  lemma RPT06_AdviceIsCertifiedOnlyWhenACertifiedRuleDecidedIt(q: Request, told: seq<string>, a: Advice)
    requires Acceptable(q, told) && a in q.advice
    ensures AdviceLines(q, a)[0][3] == Fixed(Mark(BasisOf(q, a)))
    ensures BasisOf(q, a).Certified? ==> exists k :: 0 <= k < |a.evidence| && Backs(q, a, a.evidence[k]) && Shown(q, a.evidence[k]).value.subject == a.about && a.decision in Shown(q, a.evidence[k]).value.backs && Shown(q, a.evidence[k]).value.basis == Certified
    ensures a.judgement.None? ==> exists k :: 0 <= k < |a.evidence| && Backs(q, a, a.evidence[k]) && Shown(q, a.evidence[k]).value.subject == a.about
    ensures a.judgement.Some? ==> exists i :: 0 <= i < |q.opinions| && q.opinions[i].id == a.judgement.value
  {
    assert Holds(Complete, q, told) && Holds(Backed, q, told);
    assert AdviceComplete(q, a) && AdviceBacked(q, a);
  }

  lemma RPT07_ARejectionHasAReasonAndNoAction(q: Request, told: seq<string>, a: Advice)
    requires Acceptable(q, told) && a in q.advice && a.status.Rejected?
    ensures a.reason != "" && a.action == "" && a.measure == ""
    ensures AdviceLines(q, a)[1] == [Fixed("  - Reason: "), Typed(a.reason)]
  {
    assert Holds(Complete, q, told);
    assert AdviceComplete(q, a);
  }

  lemma RPT08_DoneMeansThePageIsLive(q: Request, told: seq<string>, a: Advice)
    requires Acceptable(q, told) && a in q.advice && a.status.Finished?
    ensures exists k :: 0 <= k < |a.evidence| && About(q, a, a.evidence[k]) && Shown(q, a.evidence[k]).value.subject == a.about && Shown(q, a.evidence[k]).value.live
  {
    assert Holds(Live, q, told);
    assert AdviceLive(q, a);
  }

  lemma SoonestOfAll(q: Request, ids: seq<string>, k: nat)
    requires k < |ids| && Shown(q, ids[k]).Some? && Shown(q, ids[k]).value.due.Some?
    ensures Soonest(q, ids).Some? && Soonest(q, ids).value.at <= Shown(q, ids[k]).value.due.value.at
  {
    if k > 0 { assert ids[k] == ids[1..][k - 1]; SoonestOfAll(q, ids[1..], k - 1); }
  }

  lemma SoonestIsOne(q: Request, ids: seq<string>)
    ensures Soonest(q, ids).Some? ==> exists k :: 0 <= k < |ids| && Shown(q, ids[k]).Some? && Shown(q, ids[k]).value.due == Soonest(q, ids)
  {
    if ids != [] && Soonest(q, ids).Some? {
      SoonestIsOne(q, ids[1..]);
      if Soonest(q, ids) == Soonest(q, ids[1..]) {
        var k :| 0 <= k < |ids[1..]| && Shown(q, ids[1..][k]).Some? && Shown(q, ids[1..][k]).value.due == Soonest(q, ids[1..]);
        assert ids[k + 1] == ids[1..][k];
      }
    }
  }

  lemma RPT09_TheReviewDayIsWorkedOut(q: Request, told: seq<string>, a: Advice)
    requires Acceptable(q, told) && a in q.advice
    ensures forall k :: 0 <= k < |a.evidence| && Shown(q, a.evidence[k]).Some? && Shown(q, a.evidence[k]).value.due.Some? ==> ReviewAt(q, a).at <= Shown(q, a.evidence[k]).value.due.value.at
    ensures ReviewAt(q, a).at == q.today.at + 28 || exists k :: 0 <= k < |a.evidence| && Shown(q, a.evidence[k]).Some? && Shown(q, a.evidence[k]).value.due == Some(ReviewAt(q, a))
  {
    assert Holds(Timely, q, told);
    forall k | 0 <= k < |a.evidence| && Shown(q, a.evidence[k]).Some? && Shown(q, a.evidence[k]).value.due.Some? ensures ReviewAt(q, a).at <= Shown(q, a.evidence[k]).value.due.value.at {
      SoonestOfAll(q, a.evidence, k);
    }
    SoonestIsOne(q, a.evidence);
  }

  lemma RPT10_AdviceRestsOnARecentReading(q: Request, told: seq<string>, a: Advice, k: nat)
    requires Acceptable(q, told) && a in q.advice && a.status.Recommended? && k < |a.evidence|
    ensures Shown(q, a.evidence[k]).Some? && Shown(q, a.evidence[k]).value.read.Some?
    ensures q.today.at - 35 <= Shown(q, a.evidence[k]).value.read.value <= q.today.at
  {
    assert Holds(Timely, q, told);
    assert Recent(q, a.evidence[k]);
  }

  lemma RPT10_NoSourceIsFromAfterTheReport(q: Request, told: seq<string>, s: Source)
    requires Acceptable(q, told) && s in q.sources
    ensures s.asOf.at <= q.today.at
  {
    assert Holds(Timely, q, told);
  }

  lemma RPT11_AShareHasItsWholeAndAChangeItsStart(q: Request, told: seq<string>, f: Fact)
    requires Acceptable(q, told) && f in q.facts && Found(q, f).Some?
    ensures Holding(Found(q, f).value.bits, Part) ==> Holding(Found(q, f).value.bits, Whole)
    ensures Holding(Found(q, f).value.bits, Now) ==> Holding(Found(q, f).value.bits, Before)
  {
    Kept(q, told);
    assert Holds(Sound, q, []);
    FoundIsRecorded(q, f);
  }

  lemma GapStands(source: string, gaps: seq<Gap>, g: Gap)
    requires g in gaps
    ensures GapLines(source, [g])[0] in GapLines(source, gaps)
  {
    if gaps[0] != g { assert g in gaps[1..]; GapStands(source, gaps[1..], g); }
  }

  lemma SourceGapsStand(sources: seq<Source>, s: Source, line: Line)
    requires s in sources && line in GapLines(s.id, s.gaps)
    ensures line in AllGaps(sources)
  {
    if sources[0] != s { assert s in sources[1..]; SourceGapsStand(sources[1..], s, line); }
  }

  lemma RPT12_NoGapOfASourceIsLeftOut(q: Request, s: Source, g: Gap)
    requires s in q.sources && g in s.gaps
    ensures GapLines(s.id, [g])[0] in AllGaps(q.sources) + DoubtLines(q.doubts)
  {
    GapStands(s.id, s.gaps, g);
    SourceGapsStand(q.sources, s, GapLines(s.id, [g])[0]);
  }

  lemma SourceStands(sources: seq<Source>, s: Source)
    requires s in sources
    ensures SourceLine(s) in SourceLines(sources)
  {
    if sources[0] != s { assert s in sources[1..]; SourceStands(sources[1..], s); }
  }

  lemma RPT13_EverySourceIsNamedWithItsCertificate(q: Request, told: seq<string>, f: Fact)
    requires Acceptable(q, told) && f in q.facts
    ensures SourceAt(q.sources, f.source).Some?
    ensures SourceAt(q.sources, f.source).value.site == q.site && SourceAt(q.sources, f.source).value.digest != ""
    ensures SourceLine(SourceAt(q.sources, f.source).value) in SourceLines(q.sources)
    ensures Value(SourceAt(q.sources, f.source).value.digest) in SourceLine(SourceAt(q.sources, f.source).value)
    ensures var s := SourceAt(q.sources, f.source).value; SourceLine(s)[3] == Value(s.kind) && SourceLine(s)[4] == Fixed(if s.dated then ", as of " else ", without a reading day, certified on ") && SourceLine(s)[5] == Value(s.asOf.text)
  {
    assert Holds(Bound, q, told) && Holds(OwnSite, q, told) && Holds(Sound, q, told);
    SourceIn(q.sources, f.source);
    var s := SourceAt(q.sources, f.source).value;
    SourceStands(q.sources, s);
    assert SourceSound(s);
    assert SourceLine(s)[7] == Value(s.digest);
  }

  lemma RPT14_TwoPeopleStandBehindAnOpinion(q: Request, told: seq<string>)
    requires Acceptable(q, told) && Opines(q)
    ensures q.writer != "" && q.reader != "" && q.writer != q.reader && Lowered(q.writer) != Lowered(q.reader) && q.hand != q.eye
  {
    assert Holds(ReadTwice, q, told);
  }

  lemma RPT15_OneTextFollowsFromTheRecords(q: Request, told: seq<string>, other: seq<string>)
    requires Acceptable(q, told) && other != told
    ensures !Acceptable(q, other)
  {
    assert Holds(Followed, q, told);
    assert !Holds(Followed, q, other);
  }

  lemma RPT15_ASoundRequestHasAReport(q: Request)
    requires Ready(q)
    ensures Acceptable(q, Printed(Written(q)))
  {
    forall rule: Rule ensures Holds(rule, q, Printed(Written(q))) { if rule != Followed { assert Holds(rule, q, []); } }
  }

  lemma RPT16_AnIdNamesOneThing(q: Request, told: seq<string>, i: nat, j: nat)
    requires Acceptable(q, told) && i < j < |IdsOf(q)|
    ensures IdsOf(q)[i] != IdsOf(q)[j] && Tag(IdsOf(q)[i]) && Tag(IdsOf(q)[j])
    ensures forall k :: k == i || k == j ==> 2 <= |IdsOf(q)[k]| <= 4 && 'A' <= IdsOf(q)[k][0] <= 'Z' && forall d :: 1 <= d < |IdsOf(q)[k]| ==> '0' <= IdsOf(q)[k][d] <= '9'
  {
    assert Holds(Named, q, told);
  }
}
