include "Text.dfy"
include "Layout.dfy"

module ReportPolicy {
  import opened ReportTypes
  import opened ReportRecord
  import opened ReportText
  import opened ReportFinding
  import opened ReportLayout

  const ReviewDays: int := 28
  const RecentDays: int := 35

  datatype Rule = OwnSite | Named | Bound | Sound | Timely | Complete | Backed | Live | Voiced | ReadTwice | Followed

  opaque function IdsOf(q: Request): seq<string>
  {
    seq(|q.sources|, i requires 0 <= i < |q.sources| => q.sources[i].id)
    + seq(|q.facts|, i requires 0 <= i < |q.facts| => q.facts[i].id)
    + seq(|q.advice|, i requires 0 <= i < |q.advice| => q.advice[i].id)
    + seq(|q.opinions|, i requires 0 <= i < |q.opinions| => q.opinions[i].id)
    + seq(|q.doubts|, i requires 0 <= i < |q.doubts| => q.doubts[i].id)
  }

  predicate Once(names: seq<string>) { forall i, j :: 0 <= i < j < |names| ==> names[i] != names[j] }

  predicate Holding(bits: seq<Bit>, kind: Kind) { exists i :: 0 <= i < |bits| && bits[i].Cell? && bits[i].kind == kind }

  predicate BitsSound(bits: seq<Bit>)
  {
    && bits != []
    && (forall i :: 0 <= i < |bits| ==> if bits[i].Word? then Plain(bits[i].text) else Filled(bits[i].text) && OneLine(bits[i].text))
    && (Holding(bits, Part) ==> Holding(bits, Whole))
    && (Holding(bits, Now) ==> Holding(bits, Before))
  }

  predicate SourceSound(s: Source)
  {
    && (forall i :: 0 <= i < |s.offers| ==> BitsSound(s.offers[i].bits))
    && (forall i :: 0 <= i < |s.gaps| ==> BitsSound(s.gaps[i].bits) && Filled(s.gaps[i].next) && Plain(s.gaps[i].next))
    && Filled(s.digest)
  }

  predicate AllBound(q: Request) { q.facts != [] && forall i :: 0 <= i < |q.facts| ==> Found(q, q.facts[i]).Some? }

  predicate Recent(q: Request, id: string)
  {
    var fact := FactAt(q.facts, id);
    fact.Some? && var source := SourceAt(q.sources, fact.value.source);
      source.Some? && source.value.dated && q.today.at <= source.value.asOf.at + RecentDays
  }

  predicate InTime(q: Request)
  {
    && q.later.at == q.today.at + ReviewDays
    && (forall i :: 0 <= i < |q.sources| ==> q.sources[i].asOf.at <= q.today.at)
    && (forall i :: 0 <= i < |q.advice| && q.advice[i].status.Recommended? ==> forall k :: 0 <= k < |q.advice[i].evidence| ==> Recent(q, q.advice[i].evidence[k]))
  }

  predicate AdviceComplete(q: Request, a: Advice)
  {
    && (forall k :: 0 <= k < |a.evidence| ==> Shown(q, a.evidence[k]).Some?)
    && Filled(a.decision)
    && (if a.status.Rejected? then Filled(a.reason) && a.action == "" && a.measure == "" else Filled(a.action) && Filled(a.measure) && a.reason == "")
    && (a.judgement.Some? ==> exists i :: 0 <= i < |q.opinions| && q.opinions[i].id == a.judgement.value)
  }

  predicate AdviceBacked(q: Request, a: Advice)
  {
    && (exists k :: 0 <= k < |a.evidence| && About(q, a, a.evidence[k]))
    && (a.judgement.Some? || exists k :: 0 <= k < |a.evidence| && Backs(q, a, a.evidence[k]))
  }

  predicate AdviceLive(q: Request, a: Advice)
  {
    a.status.Finished? ==> exists k :: 0 <= k < |a.evidence| && About(q, a, a.evidence[k]) && Shown(q, a.evidence[k]).value.live
  }

  predicate AdvicePlain(a: Advice) { Plain(a.decision) && Plain(a.action) && Plain(a.measure) && Plain(a.reason) }

  predicate AllVoiced(q: Request)
  {
    && (forall i :: 0 <= i < |q.advice| ==> AdvicePlain(q.advice[i]))
    && (forall i :: 0 <= i < |q.opinions| ==> Filled(q.opinions[i].text) && Plain(q.opinions[i].text))
    && (forall i :: 0 <= i < |q.doubts| ==> var d := q.doubts[i]; Filled(d.text) && Plain(d.text) && Filled(d.blocks) && Plain(d.blocks) && Filled(d.next) && Plain(d.next))
  }

  predicate TwoReaders(q: Request)
  {
    Opines(q) ==> Filled(q.writer) && Filled(q.reader) && Quiet(q.writer) && Quiet(q.reader) && Lowered(q.writer) != Lowered(q.reader) && q.hand != q.eye
  }

  predicate Holds(rule: Rule, q: Request, told: seq<string>)
  {
    match rule
    case OwnSite => q.sources != [] && forall i :: 0 <= i < |q.sources| ==> q.sources[i].site == q.site
    case Named => Once(IdsOf(q)) && forall i :: 0 <= i < |IdsOf(q)| ==> Tag(IdsOf(q)[i])
    case Bound => AllBound(q)
    case Sound => forall i :: 0 <= i < |q.sources| ==> SourceSound(q.sources[i])
    case Timely => InTime(q)
    case Complete => forall i :: 0 <= i < |q.advice| ==> AdviceComplete(q, q.advice[i])
    case Backed => forall i :: 0 <= i < |q.advice| ==> AdviceBacked(q, q.advice[i])
    case Live => forall i :: 0 <= i < |q.advice| ==> AdviceLive(q, q.advice[i])
    case Voiced => AllVoiced(q)
    case ReadTwice => TwoReaders(q)
    case Followed => told == Printed(Written(q))
  }

  ghost predicate Acceptable(q: Request, told: seq<string>) { forall rule: Rule :: Holds(rule, q, told) }
}
