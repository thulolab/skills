include "Finding.dfy"
include "Text.dfy"

module ReportLayout {
  import opened ReportTypes
  import opened ReportRecord
  import opened ReportFinding

  datatype Piece = Fixed(text: string) | Ref(text: string) | Typed(text: string) | Signed(text: string) | Value(text: string)
  type Line = seq<Piece>

  function Spelled(bits: seq<Bit>): Line
  {
    if bits == [] then []
    else [if bits[0].Word? then Fixed(bits[0].text) else Value(bits[0].text)] + Spelled(bits[1..])
  }

  function FactLine(f: Fact, o: Offer): Line
  {
    [Fixed("- "), Ref(f.id), Fixed(" ["), Fixed(Mark(o.basis)), Fixed(", "), Ref(f.source), Fixed("] ")] + Spelled(o.bits)
  }

  function FactLines(q: Request, facts: seq<Fact>, judged: bool): seq<Line>
  {
    if facts == [] then []
    else
      var o := Found(q, facts[0]);
      (if o.Some? && o.value.basis.Judged? == judged then [FactLine(facts[0], o.value)] else []) + FactLines(q, facts[1..], judged)
  }

  function Refs(ids: seq<string>): Line
  {
    if ids == [] then [] else if |ids| == 1 then [Ref(ids[0])] else [Ref(ids[0]), Fixed(", ")] + Refs(ids[1..])
  }

  function Standing(status: Status): string
  {
    match status case Recommended => ": " case Rejected => ": rejected: " case Finished => ": done: "
  }

  function AdviceLines(q: Request, a: Advice): seq<Line>
  {
    var review := ReviewAt(q, a);
    [[Fixed("- "), Ref(a.id), Fixed(" ["), Fixed(Mark(BasisOf(q, a))), Fixed("] "), Value(a.about), Fixed(Standing(a.status)), Typed(a.decision)]]
    + (if a.status.Rejected? then [[Fixed("  - Reason: "), Typed(a.reason)]]
       else [[Fixed("  - Do: "), Typed(a.action)], [Fixed("  - Measure: "), Typed(a.measure)], [Fixed(if review.at < q.today.at then "  - Review: overdue since " else "  - Review: "), Value(review.text)]])
    + [[Fixed("  - Evidence: ")] + Refs(a.evidence) + (if a.judgement.Some? then [Fixed(", judgement "), Ref(a.judgement.value)] else [])]
  }

  function AllAdvice(q: Request, advice: seq<Advice>): seq<Line>
  {
    if advice == [] then [] else AdviceLines(q, advice[0]) + AllAdvice(q, advice[1..])
  }

  function OpinionLines(opinions: seq<Opinion>): seq<Line>
  {
    if opinions == [] then []
    else [[Fixed("- "), Ref(opinions[0].id), Fixed(" ["), Fixed("JUDGED"), Fixed("] "), Typed(opinions[0].text)]] + OpinionLines(opinions[1..])
  }

  function GapLines(source: string, gaps: seq<Gap>): seq<Line>
  {
    if gaps == [] then []
    else [[Fixed("- "), Ref(source), Fixed(" ["), Fixed("UNKNOWN"), Fixed("] ")] + Spelled(gaps[0].bits) + [Fixed(" Next: "), Fixed(gaps[0].next)]] + GapLines(source, gaps[1..])
  }

  function AllGaps(sources: seq<Source>): seq<Line>
  {
    if sources == [] then [] else GapLines(sources[0].id, sources[0].gaps) + AllGaps(sources[1..])
  }

  function DoubtLines(doubts: seq<Doubt>): seq<Line>
  {
    if doubts == [] then []
    else
      var d := doubts[0];
      [[Fixed("- "), Ref(d.id), Fixed(" ["), Fixed("UNKNOWN"), Fixed("] "), Typed(d.text), Fixed(" Blocks: "), Typed(d.blocks), Fixed(" Next: "), Typed(d.next)]] + DoubtLines(doubts[1..])
  }

  function SourceLine(s: Source): Line
  {
    [Fixed("- "), Ref(s.id), Fixed(": "), Value(s.kind), Fixed(", run "), Value(s.run), Fixed(", as of "), Value(s.asOf.text), Fixed(", certificate "), Value(s.digest), Fixed(" in "), Value(s.folder)]
  }

  function SourceLines(sources: seq<Source>): seq<Line>
  {
    if sources == [] then [] else [SourceLine(sources[0])] + SourceLines(sources[1..])
  }

  function Section(title: string, lines: seq<Line>): seq<Line>
  {
    if lines == [] then [] else [[], [Fixed(title)], []] + lines
  }

  predicate Opines(q: Request) { q.advice != [] || q.opinions != [] || q.doubts != [] }

  function Head(q: Request): seq<Line>
  {
    [[Fixed("# Report for "), Value(q.site), Fixed(", "), Value(q.today.text)], [],
     [Fixed("Numbers, dates and addresses come from "), Fixed("the certified records under Sources. "), Fixed("CERTIFIED beside advice means that "), Fixed("a checked rule chose it. "), Fixed("Whether it is worth following "), Fixed("is a judgement.")]]
    + (if Opines(q) then [[], [Fixed("Advice and opinions: written by "), Signed(q.writer), Fixed(", read for hidden claims by "), Signed(q.reader), Fixed(".")]] else [])
  }

  function Written(q: Request): seq<Line>
  {
    Head(q)
    + Section("## What the records show", FactLines(q, q.facts, false))
    + Section("## Recommendations", AllAdvice(q, q.advice))
    + Section("## Judgements, not facts", FactLines(q, q.facts, true) + OpinionLines(q.opinions))
    + Section("## Not known", AllGaps(q.sources) + DoubtLines(q.doubts))
    + Section("## Sources", SourceLines(q.sources))
  }

  function Joined(line: Line): string { if line == [] then "" else line[0].text + Joined(line[1..]) }

  function Printed(lines: seq<Line>): seq<string> { seq(|lines|, i requires 0 <= i < |lines| => Joined(lines[i])) }
}
