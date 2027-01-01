include "Record.dfy"

module ReportFinding {
  import opened ReportTypes
  import opened ReportRecord

  function SourceAt(sources: seq<Source>, id: string): Option<Source>
  {
    if sources == [] then None else if sources[0].id == id then Some(sources[0]) else SourceAt(sources[1..], id)
  }

  function OfferAt(offers: seq<Offer>, say: string, about: string): Option<Offer>
  {
    if offers == [] then None
    else if offers[0].say == say && offers[0].about == about then Some(offers[0])
    else OfferAt(offers[1..], say, about)
  }

  function FactAt(facts: seq<Fact>, id: string): Option<Fact>
  {
    if facts == [] then None else if facts[0].id == id then Some(facts[0]) else FactAt(facts[1..], id)
  }

  function Found(q: Request, f: Fact): Option<Offer>
  {
    var source := SourceAt(q.sources, f.source);
    if source.None? then None else OfferAt(source.value.offers, f.say, f.about)
  }

  function Shown(q: Request, id: string): Option<Offer>
  {
    var fact := FactAt(q.facts, id);
    if fact.None? then None else Found(q, fact.value)
  }

  predicate About(q: Request, a: Advice, id: string) { Shown(q, id).Some? && Shown(q, id).value.subject == a.about }

  predicate Backs(q: Request, a: Advice, id: string) { About(q, a, id) && a.decision in Shown(q, id).value.backs }

  function BasisOf(q: Request, a: Advice): Basis
  {
    if exists i :: 0 <= i < |a.evidence| && Backs(q, a, a.evidence[i]) && Shown(q, a.evidence[i]).value.basis == Certified then Certified else Judged
  }

  function Soonest(q: Request, ids: seq<string>): Option<Date>
  {
    if ids == [] then None
    else
      var rest := Soonest(q, ids[1..]);
      var due := if Shown(q, ids[0]).Some? then Shown(q, ids[0]).value.due else None;
      if due.None? then rest else if rest.None? || due.value.at <= rest.value.at then due else rest
  }

  function ReviewAt(q: Request, a: Advice): Date
  {
    if Soonest(q, a.evidence).Some? then Soonest(q, a.evidence).value else q.later
  }

  function Mark(basis: Basis): string
  {
    match basis case Certified => "CERTIFIED" case Evidenced => "EVIDENCED" case Tested => "TESTED" case Judged => "JUDGED"
  }
}
