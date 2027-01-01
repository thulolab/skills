include "../../specifications/reports/Checker.dfy"

module ReportPieces {
  import opened ReportTypes
  import opened ReportRecord
  import opened ReportText
  import opened ReportFinding
  import opened ReportLayout
  import opened ReportPolicy

  ghost predicate CellIn(bits: seq<Bit>, text: string) { exists i :: 0 <= i < |bits| && bits[i].Cell? && bits[i].text == text }

  ghost predicate OfOffer(o: Offer, text: string)
  {
    text == o.subject || (o.due.Some? && text == o.due.value.text) || CellIn(o.bits, text)
  }

  ghost predicate OfSource(s: Source, text: string)
  {
    || text in [s.kind, s.asOf.text, s.digest]
    || (exists i :: 0 <= i < |s.offers| && OfOffer(s.offers[i], text))
    || (exists i :: 0 <= i < |s.gaps| && CellIn(s.gaps[i].bits, text))
  }

  ghost opaque predicate Recorded(q: Request, text: string)
  {
    text in [q.site, q.today.text, q.later.text] || exists i :: 0 <= i < |q.sources| && OfSource(q.sources[i], text)
  }

  ghost predicate Sane(q: Request, p: Piece)
  {
    match p
    case Fixed(text) => Bare(text)
    case Ref(text) => text in IdsOf(q)
    case Typed(text) => Plain(text)
    case Signed(text) => Quiet(text)
    case Value(text) => Recorded(q, text)
  }

  ghost predicate LineSane(q: Request, line: Line) { forall i :: 0 <= i < |line| ==> Sane(q, line[i]) }
  ghost predicate LinesSane(q: Request, lines: seq<Line>) { forall i :: 0 <= i < |lines| ==> LineSane(q, lines[i]) }

  ghost predicate Ready(q: Request) { forall rule: Rule :: rule != Followed ==> Holds(rule, q, []) }

  lemma FromSource(q: Request, s: Source, text: string)
    requires s in q.sources && OfSource(s, text)
    ensures Recorded(q, text)
  {
    reveal Recorded();
  }

  lemma FromHead(q: Request)
    ensures Recorded(q, q.site) && Recorded(q, q.today.text) && Recorded(q, q.later.text)
  {
    reveal Recorded();
  }

  lemma LabelsAreBare()
    ensures Bare("- ") && Bare(" [") && Bare("] ") && Bare(", ") && Bare(": ") && Bare(" Blocks: ") && Bare(" Next: ")
    ensures Bare("CERTIFIED") && Bare("EVIDENCED") && Bare("TESTED") && Bare("JUDGED") && Bare("UNKNOWN")
  {
  }

  lemma AdviceLabelsAreBare()
    ensures Bare(": rejected: ") && Bare(": done: ") && Bare("  - Reason: ") && Bare("  - Do: ") && Bare("  - Measure: ")
    ensures Bare("  - Review: ") && Bare("  - Review: overdue since ") && Bare("  - Evidence: ") && Bare(", judgement ")
  {
  }

  lemma SourceLabelsAreBare()
    ensures Bare(", as of ") && Bare(", certificate ")
    ensures Bare(", without a reading day, certified on ")
  {
  }

  lemma TitlesAreBare()
    ensures Bare("## What the records show") && Bare("## Recommendations")
    ensures Bare("## Judgements, not facts") && Bare("## Not known") && Bare("## Sources")
  {
  }

  lemma NoticeIsBare()
    ensures Bare("# Report for ") && Bare("Numbers, dates and addresses come from ") && Bare("the certified records under Sources. ")
    ensures Bare("CERTIFIED beside advice means that ") && Bare("a checked rule chose it. ") && Bare("Whether it is worth following ") && Bare("is a judgement.")
  {
  }

  lemma SignatureIsBare()
    ensures Bare("Advice and opinions: written by ") && Bare(", read for hidden claims by ") && Bare(".")
  {
  }

  lemma SectionSane(q: Request, title: string, lines: seq<Line>)
    requires Bare(title) && LinesSane(q, lines)
    ensures LinesSane(q, Section(title, lines))
  {
    hide Bare;
    if lines != [] {
      var head: seq<Line> := [[], [Fixed(title)], []];
      assert LinesSane(q, head);
      Stacks(q, head, lines);
    }
  }

  lemma Letters()
    ensures forall c: char :: Writes(c) ==> !Figure(c)
  {
  }

  lemma PlainIsBare(s: string)
    requires Quiet(s)
    ensures Bare(s)
  {
    Letters();
  }

  lemma SourceIn(sources: seq<Source>, id: string)
    requires SourceAt(sources, id).Some?
    ensures exists i :: 0 <= i < |sources| && sources[i] == SourceAt(sources, id).value && sources[i].id == id
  {
    if sources[0].id != id {
      SourceIn(sources[1..], id);
      var i :| 0 <= i < |sources[1..]| && sources[1..][i] == SourceAt(sources[1..], id).value && sources[1..][i].id == id;
      assert sources[i + 1] == sources[1..][i];
    }
  }

  lemma OfferIn(offers: seq<Offer>, say: string, about: string)
    requires OfferAt(offers, say, about).Some?
    ensures exists i :: 0 <= i < |offers| && offers[i] == OfferAt(offers, say, about).value
  {
    if !(offers[0].say == say && offers[0].about == about) {
      OfferIn(offers[1..], say, about);
      var i :| 0 <= i < |offers[1..]| && offers[1..][i] == OfferAt(offers[1..], say, about).value;
      assert offers[i + 1] == offers[1..][i];
    }
  }

  lemma FactIn(facts: seq<Fact>, id: string)
    requires FactAt(facts, id).Some?
    ensures exists i :: 0 <= i < |facts| && facts[i] == FactAt(facts, id).value && facts[i].id == id
  {
    if facts[0].id != id {
      FactIn(facts[1..], id);
      var i :| 0 <= i < |facts[1..]| && facts[1..][i] == FactAt(facts[1..], id).value && facts[1..][i].id == id;
      assert facts[i + 1] == facts[1..][i];
    }
  }

  lemma Identified(q: Request)
    ensures forall i :: 0 <= i < |q.sources| ==> q.sources[i].id in IdsOf(q)
    ensures forall i :: 0 <= i < |q.facts| ==> q.facts[i].id in IdsOf(q)
    ensures forall i :: 0 <= i < |q.advice| ==> q.advice[i].id in IdsOf(q)
    ensures forall i :: 0 <= i < |q.opinions| ==> q.opinions[i].id in IdsOf(q)
    ensures forall i :: 0 <= i < |q.doubts| ==> q.doubts[i].id in IdsOf(q)
  {
    reveal IdsOf();
    var s, f, a, o := |q.sources|, |q.facts|, |q.advice|, |q.opinions|;
    forall i | 0 <= i < s ensures q.sources[i].id in IdsOf(q) { assert IdsOf(q)[i] == q.sources[i].id; }
    forall i | 0 <= i < f ensures q.facts[i].id in IdsOf(q) { assert IdsOf(q)[s + i] == q.facts[i].id; }
    forall i | 0 <= i < a ensures q.advice[i].id in IdsOf(q) { assert IdsOf(q)[s + f + i] == q.advice[i].id; }
    forall i | 0 <= i < o ensures q.opinions[i].id in IdsOf(q) { assert IdsOf(q)[s + f + a + i] == q.opinions[i].id; }
    forall i | 0 <= i < |q.doubts| ensures q.doubts[i].id in IdsOf(q) { assert IdsOf(q)[s + f + a + o + i] == q.doubts[i].id; }
  }

  lemma FoundIsRecorded(q: Request, f: Fact)
    requires Holds(Sound, q, []) && Found(q, f).Some?
    ensures f.source in IdsOf(q)
    ensures BitsSound(Found(q, f).value.bits)
    ensures forall text :: OfOffer(Found(q, f).value, text) ==> Recorded(q, text)
  {
    Identified(q);
    SourceIn(q.sources, f.source);
    var s := SourceAt(q.sources, f.source).value;
    var i :| 0 <= i < |q.sources| && q.sources[i] == s && q.sources[i].id == f.source;
    assert SourceSound(q.sources[i]);
    OfferIn(s.offers, f.say, f.about);
    var k :| 0 <= k < |s.offers| && s.offers[k] == Found(q, f).value;
    forall text | OfOffer(Found(q, f).value, text) ensures Recorded(q, text) { FromSource(q, q.sources[i], text); }
  }

  lemma ShownIsRecorded(q: Request, id: string)
    requires Holds(Sound, q, []) && Shown(q, id).Some?
    ensures id in IdsOf(q)
    ensures forall text :: OfOffer(Shown(q, id).value, text) ==> Recorded(q, text)
  {
    Identified(q);
    FactIn(q.facts, id);
    FoundIsRecorded(q, FactAt(q.facts, id).value);
  }

  lemma SpelledFromRecords(q: Request, bits: seq<Bit>, whole: seq<Bit>, from: nat)
    requires from <= |whole| && bits == whole[from..] && BitsSound(whole)
    requires forall text :: CellIn(whole, text) ==> Recorded(q, text)
    ensures LineSane(q, Spelled(bits))
    decreases |bits|
  {
    if bits != [] {
      assert bits[0] == whole[from];
      if bits[0].Word? { PlainIsBare(bits[0].text); } else { assert CellIn(whole, bits[0].text); }
      assert bits[1..] == whole[from + 1..];
      SpelledFromRecords(q, bits[1..], whole, from + 1);
    }
  }

  lemma FactLinesFromRecords(q: Request, facts: seq<Fact>, judged: bool)
    requires Holds(Sound, q, []) && forall i :: 0 <= i < |facts| ==> facts[i].id in IdsOf(q)
    ensures LinesSane(q, FactLines(q, facts, judged))
  {
    if facts != [] {
      var o := Found(q, facts[0]);
      if o.Some? {
        FoundIsRecorded(q, facts[0]);
        SpelledFromRecords(q, o.value.bits, o.value.bits, 0);
        assert LineSane(q, FactLine(facts[0], o.value));
      }
      FactLinesFromRecords(q, facts[1..], judged);
    }
  }

  lemma Joins(q: Request, a: Line, b: Line)
    requires LineSane(q, a) && LineSane(q, b)
    ensures LineSane(q, a + b)
  {
  }

  lemma Stacks(q: Request, a: seq<Line>, b: seq<Line>)
    requires LinesSane(q, a) && LinesSane(q, b)
    ensures LinesSane(q, a + b)
  {
  }

  lemma {:induction false} RefsNamed(q: Request, ids: seq<string>)
    requires forall i :: 0 <= i < |ids| ==> Sane(q, Ref(ids[i]))
    ensures LineSane(q, Refs(ids))
  {
    if |ids| == 1 { assert Sane(q, Ref(ids[0])); }
    if |ids| > 1 {
      var first: Line := [Ref(ids[0]), Fixed(", ")];
      assert Sane(q, Ref(ids[0]));
      RefsNamed(q, ids[1..]);
      Joins(q, first, Refs(ids[1..]));
    }
  }

  lemma SoonestIsRecorded(q: Request, ids: seq<string>)
    requires Holds(Sound, q, [])
    ensures Soonest(q, ids).Some? ==> Recorded(q, Soonest(q, ids).value.text)
  {
    if ids != [] {
      SoonestIsRecorded(q, ids[1..]);
      if Shown(q, ids[0]).Some? { ShownIsRecorded(q, ids[0]); }
    }
  }

  lemma AdviceLinesFromRecords(q: Request, a: Advice)
    requires Holds(Sound, q, []) && a.id in IdsOf(q) && AdviceComplete(q, a) && AdviceBacked(q, a) && AdvicePlain(a)
    ensures LinesSane(q, AdviceLines(q, a))
  {
    hide Bare, Quiet, Spoken, Plain;
    LabelsAreBare();
    AdviceLabelsAreBare();
    assert Plain(a.decision) && Plain(a.reason) && Plain(a.action) && Plain(a.measure);
    Identified(q);
    var k :| 0 <= k < |a.evidence| && About(q, a, a.evidence[k]);
    ShownIsRecorded(q, a.evidence[k]);
    assert OfOffer(Shown(q, a.evidence[k]).value, a.about);
    SoonestIsRecorded(q, a.evidence);
    forall i | 0 <= i < |a.evidence| ensures Sane(q, Ref(a.evidence[i])) { ShownIsRecorded(q, a.evidence[i]); }
    RefsNamed(q, a.evidence);
    FromHead(q);
  }

  lemma AllAdviceFromRecords(q: Request, advice: seq<Advice>)
    requires Holds(Sound, q, [])
    requires forall i :: 0 <= i < |advice| ==> advice[i].id in IdsOf(q) && AdviceComplete(q, advice[i]) && AdviceBacked(q, advice[i]) && AdvicePlain(advice[i])
    ensures LinesSane(q, AllAdvice(q, advice))
  {
    if advice != [] {
      AdviceLinesFromRecords(q, advice[0]);
      AllAdviceFromRecords(q, advice[1..]);
    }
  }

  lemma OpinionLinesPlain(q: Request, opinions: seq<Opinion>)
    requires forall i :: 0 <= i < |opinions| ==> opinions[i].id in IdsOf(q) && Plain(opinions[i].text)
    ensures LinesSane(q, OpinionLines(opinions))
  {
    hide Bare, Quiet, Spoken, Plain;
    if opinions != [] {
      LabelsAreBare();
      var first: Line := [Fixed("- "), Ref(opinions[0].id), Fixed(" ["), Fixed("JUDGED"), Fixed("] "), Typed(opinions[0].text)];
      assert LineSane(q, first);
      OpinionLinesPlain(q, opinions[1..]);
      assert OpinionLines(opinions) == [first] + OpinionLines(opinions[1..]);
      Stacks(q, [first], OpinionLines(opinions[1..]));
    }
  }

  lemma GapLineFromRecords(q: Request, s: Source, g: Gap)
    requires s in q.sources && s.id in IdsOf(q) && g in s.gaps && SourceSound(s)
    ensures LinesSane(q, GapLines(s.id, [g]))
  {
    assert BitsSound(g.bits) && Plain(g.next);
    forall text | CellIn(g.bits, text) ensures Recorded(q, text) { FromSource(q, s, text); }
    SpelledFromRecords(q, g.bits, g.bits, 0);
    PlainIsBare(g.next);
    var first: Line := [Fixed("- "), Ref(s.id), Fixed(" ["), Fixed("UNKNOWN"), Fixed("] ")];
    Joins(q, first, Spelled(g.bits));
    Joins(q, first + Spelled(g.bits), [Fixed(" Next: "), Fixed(g.next)]);
  }

  lemma GapLinesFromRecords(q: Request, s: Source, from: nat)
    requires s in q.sources && s.id in IdsOf(q) && SourceSound(s) && from <= |s.gaps|
    ensures LinesSane(q, GapLines(s.id, s.gaps[from..]))
    decreases |s.gaps| - from
  {
    if from < |s.gaps| {
      var rest := s.gaps[from..];
      GapLineFromRecords(q, s, rest[0]);
      assert rest[1..] == s.gaps[from + 1..];
      GapLinesFromRecords(q, s, from + 1);
      assert GapLines(s.id, rest) == GapLines(s.id, [rest[0]]) + GapLines(s.id, rest[1..]);
      Stacks(q, GapLines(s.id, [rest[0]]), GapLines(s.id, rest[1..]));
    }
  }

  lemma AllGapsFromRecords(q: Request, from: nat)
    requires from <= |q.sources| && Holds(Sound, q, [])
    ensures LinesSane(q, AllGaps(q.sources[from..]))
    decreases |q.sources| - from
  {
    if from < |q.sources| {
      Identified(q);
      var rest := q.sources[from..];
      var s := q.sources[from];
      assert rest[0] == s && SourceSound(s);
      GapLinesFromRecords(q, s, 0);
      assert s.gaps[0..] == s.gaps;
      assert rest[1..] == q.sources[from + 1..];
      AllGapsFromRecords(q, from + 1);
      Stacks(q, GapLines(s.id, s.gaps), AllGaps(rest[1..]));
    }
  }

  lemma DoubtLinesPlain(q: Request, doubts: seq<Doubt>)
    requires forall i :: 0 <= i < |doubts| ==> doubts[i].id in IdsOf(q) && Plain(doubts[i].text) && Plain(doubts[i].blocks) && Plain(doubts[i].next)
    ensures LinesSane(q, DoubtLines(doubts))
  {
    hide Bare, Quiet, Spoken, Plain;
    if doubts != [] {
      LabelsAreBare();
      var d := doubts[0];
      var first: Line := [Fixed("- "), Ref(d.id), Fixed(" ["), Fixed("UNKNOWN"), Fixed("] "), Typed(d.text), Fixed(" Blocks: "), Typed(d.blocks), Fixed(" Next: "), Typed(d.next)];
      assert LineSane(q, first);
      DoubtLinesPlain(q, doubts[1..]);
      assert DoubtLines(doubts) == [first] + DoubtLines(doubts[1..]);
      Stacks(q, [first], DoubtLines(doubts[1..]));
    }
  }

  lemma SourceLineFromRecords(q: Request, s: Source)
    requires s in q.sources && s.id in IdsOf(q)
    ensures LineSane(q, SourceLine(s))
  {
    hide Bare;
    LabelsAreBare();
    SourceLabelsAreBare();
    forall text | text in [s.kind, s.asOf.text, s.digest] ensures Recorded(q, text) { FromSource(q, s, text); }
  }

  lemma SourceLinesFromRecords(q: Request, from: nat)
    requires from <= |q.sources|
    ensures LinesSane(q, SourceLines(q.sources[from..]))
    decreases |q.sources| - from
  {
    if from < |q.sources| {
      Identified(q);
      var rest := q.sources[from..];
      SourceLineFromRecords(q, rest[0]);
      assert rest[1..] == q.sources[from + 1..];
      SourceLinesFromRecords(q, from + 1);
      Stacks(q, [SourceLine(rest[0])], SourceLines(rest[1..]));
    }
  }

  lemma HeadSane(q: Request)
    requires Holds(ReadTwice, q, [])
    ensures LinesSane(q, Head(q))
  {
    hide Bare, Quiet;
    FromHead(q);
    LabelsAreBare();
    NoticeIsBare();
    SignatureIsBare();
    var notice: seq<Line> := [[Fixed("# Report for "), Value(q.site), Fixed(", "), Value(q.today.text)], [],
      [Fixed("Numbers, dates and addresses come from "), Fixed("the certified records under Sources. "), Fixed("CERTIFIED beside advice means that "), Fixed("a checked rule chose it. "), Fixed("Whether it is worth following "), Fixed("is a judgement.")]];
    assert LinesSane(q, notice);
    if Opines(q) {
      var signed: seq<Line> := [[], [Fixed("Advice and opinions: written by "), Signed(q.writer), Fixed(", read for hidden claims by "), Signed(q.reader), Fixed(".")]];
      assert LinesSane(q, signed);
      Stacks(q, notice, signed);
      assert Head(q) == notice + signed;
    } else {
      assert Head(q) == notice;
    }
  }

  lemma EveryPieceHasItsPlace(q: Request)
    requires Ready(q)
    ensures LinesSane(q, Written(q))
  {
    assert Holds(Sound, q, []) && Holds(Bound, q, []) && Holds(Complete, q, []) && Holds(Backed, q, []) && Holds(Voiced, q, []) && Holds(ReadTwice, q, []);
    Identified(q);
    HeadSane(q);
    FactLinesFromRecords(q, q.facts, false);
    FactLinesFromRecords(q, q.facts, true);
    AllAdviceFromRecords(q, q.advice);
    OpinionLinesPlain(q, q.opinions);
    AllGapsFromRecords(q, 0);
    assert q.sources[0..] == q.sources;
    DoubtLinesPlain(q, q.doubts);
    SourceLinesFromRecords(q, 0);
    Assembled(q);
  }

  lemma Assembled(q: Request)
    requires LinesSane(q, Head(q)) && LinesSane(q, FactLines(q, q.facts, false)) && LinesSane(q, FactLines(q, q.facts, true))
    requires LinesSane(q, AllAdvice(q, q.advice)) && LinesSane(q, OpinionLines(q.opinions)) && LinesSane(q, AllGaps(q.sources))
    requires LinesSane(q, DoubtLines(q.doubts)) && LinesSane(q, SourceLines(q.sources))
    ensures LinesSane(q, Written(q))
  {
    hide Bare, LinesSane, Section, Head, FactLines, AllAdvice, OpinionLines, AllGaps, DoubtLines, SourceLines;
    TitlesAreBare();
    var facts := Section("## What the records show", FactLines(q, q.facts, false));
    var advice := Section("## Recommendations", AllAdvice(q, q.advice));
    var judged := Section("## Judgements, not facts", FactLines(q, q.facts, true) + OpinionLines(q.opinions));
    var open := Section("## Not known", AllGaps(q.sources) + DoubtLines(q.doubts));
    var sources := Section("## Sources", SourceLines(q.sources));
    SectionSane(q, "## What the records show", FactLines(q, q.facts, false));
    SectionSane(q, "## Recommendations", AllAdvice(q, q.advice));
    Stacks(q, FactLines(q, q.facts, true), OpinionLines(q.opinions));
    SectionSane(q, "## Judgements, not facts", FactLines(q, q.facts, true) + OpinionLines(q.opinions));
    Stacks(q, AllGaps(q.sources), DoubtLines(q.doubts));
    SectionSane(q, "## Not known", AllGaps(q.sources) + DoubtLines(q.doubts));
    SectionSane(q, "## Sources", SourceLines(q.sources));
    Stacks(q, Head(q), facts);
    Stacks(q, Head(q) + facts, advice);
    Stacks(q, Head(q) + facts + advice, judged);
    Stacks(q, Head(q) + facts + advice + judged, open);
    Stacks(q, Head(q) + facts + advice + judged + open, sources);
  }
}
