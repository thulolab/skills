include "Types.dfy"
include "Report.dfy"
include "Record.dfy"

module AnswerRules {
  import opened AnswerTypes
  import opened AnswerReport
  import opened AnswerRecord

  const Whole: int := 200

  function Least(a: int, b: int): int { if a < b then a else b }

  function Samples(t: Terms, prompt: Name): int { if prompt in t.buyers then 1 + t.repeats else 1 }

  predicate Taken(q: Audit, s: Slot) { exists i :: 0 <= i < |q.captures| && q.captures[i].slot == s }

  predicate Excused(q: Audit, s: Slot) { exists i :: 0 <= i < |q.gaps| && q.gaps[i].slot == s && q.gaps[i].reason != "" }

  predicate Distinct(list: seq<Name>) { forall i, j :: 0 <= i < j < |list| ==> list[i] != list[j] }

  predicate Stands(words: string, at: int, text: string)
  {
    words != "" && 0 <= at && at + |words| <= |text| && text[at..at + |words|] == words
  }

  function Count(prompts: seq<Prompt>, branded: bool): int
  {
    if prompts == [] then 0 else (if prompts[0].branded == branded then 1 else 0) + Count(prompts[1..], branded)
  }

  predicate PanelSound(q: Audit)
  {
    && (forall i, j :: 0 <= i < j < |q.prompts| ==> q.prompts[i].id != q.prompts[j].id && q.prompts[i].words != q.prompts[j].words)
    && (forall i, j :: 0 <= i < j < |q.cohorts| ==> q.cohorts[i].engine != q.cohorts[j].engine)
    && (forall i :: 0 <= i < |q.terms.buyers| ==> exists k :: 0 <= k < |q.prompts| && q.prompts[k].id == q.terms.buyers[i] && !q.prompts[k].branded)
    && Distinct(q.terms.buyers) && q.terms.repeats >= 0
    && q.terms.low <= Count(q.prompts, false) <= q.terms.high
    && q.terms.branded - 2 <= Count(q.prompts, true) <= q.terms.branded + 2
    && q.prompts != [] && q.cohorts != [] && q.captures != []
  }

  predicate PlanMet(q: Audit)
  {
    forall e, p :: 0 <= e < |q.cohorts| && 0 <= p < |q.prompts| ==>
      forall s :: 1 <= s < 1 + Samples(q.terms, q.prompts[p].id) ==>
        var slot := Slot(q.cohorts[e].engine, q.prompts[p].id, s);
        Taken(q, slot) != Excused(q, slot)
  }

  predicate CapturesBound(q: Audit)
  {
    && (forall i, j :: 0 <= i < j < |q.captures| ==> q.captures[i].id != q.captures[j].id && q.captures[i].slot != q.captures[j].slot)
    && (forall i :: 0 <= i < |q.captures| ==>
      var c := q.captures[i];
      && |c.text| >= Whole && Stands(c.stamp, c.stampAt, c.text)
      && (exists e :: 0 <= e < |q.cohorts| && q.cohorts[e].engine == c.slot.engine && c.model in q.cohorts[e].models)
      && (exists p :: 0 <= p < |q.prompts| && q.prompts[p].id == c.slot.prompt && Stands(q.prompts[p].words, c.at, c.text)))
  }

  function Seconds(v: Review): set<Name> { set i | 0 <= i < |v.seconds| && v.seconds[i].reader != v.reader :: v.seconds[i].capture }

  predicate ReviewWhole(q: Audit)
  {
    var v := q.review;
    && v.clean && v.day <= q.today
    && |v.labels| == |q.captures|
    && (forall i :: 0 <= i < |q.captures| ==> v.labels[i].capture == q.captures[i].id && q.captures[i].day <= v.day + 1)
    && (forall i :: 0 <= i < |v.labels| ==> v.labels[i].recommended == Yes ==> v.labels[i].named == Yes)
    && (forall i :: 0 <= i < |v.seconds| ==> exists k :: 0 <= k < |q.captures| && q.captures[k].id == v.seconds[i].capture)
    && (forall i :: 0 <= i < |v.settled| ==> v.settled[i].reason != "")
    && |Seconds(v)| >= Least(5, |q.captures|)
  }
}
