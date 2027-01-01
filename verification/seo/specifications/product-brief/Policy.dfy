module BriefPolicy {
  datatype Decided = Decided(page: string, creates: bool, phrases: seq<string>, country: string, language: string, on: int)

  datatype Capability = Capability(claim: string, evidence: string, seen: int, released: int)

  datatype Rival = Rival(name: string, source: string, better: string, seen: int)

  datatype Comparison = NoComparison | Compares(disclosure: string, test: string, rivals: seq<Rival>, first: bool, evidence: string)

  datatype Brief = Brief(isNew: bool, page: string, reader: string, takeaway: string, query: string, country: string, language: string, capabilities: seq<Capability>, next: string, measure: string, live: int, review: int, writer: string, judge: string, judged: int, useful: bool, comparison: Comparison)

  datatype Request = Request(asOf: int, decisions: seq<Decided>)

  datatype Rule = FieldsFilled | CapabilitiesShown | NewPageDecided | JudgedByAnother | ReviewDue | ComparisonFair

  predicate Shown(c: Capability, b: Brief)
  {
    c.claim != "" && c.evidence != "" && c.seen <= b.judged && c.released <= b.live
  }

  predicate ReadFairly(r: Rival, b: Brief)
  {
    r.name != "" && r.source != "" && r.better != "" && r.seen <= b.judged
  }

  predicate Fair(c: Comparison, b: Brief)
  {
    c.Compares? ==>
      c.disclosure != "" && c.test != "" && |c.rivals| > 0 && (forall i :: 0 <= i < |c.rivals| ==> ReadFairly(c.rivals[i], b)) && (c.first ==> c.evidence != "")
  }

  predicate Allows(d: Decided, b: Brief)
  {
    d.creates && d.page == b.page && b.query in d.phrases && d.country == b.country && d.language == b.language && d.on <= b.judged
  }

  predicate Holds(rule: Rule, q: Request, b: Brief)
  {
    match rule
    case FieldsFilled =>
      b.page != "" && b.reader != "" && b.takeaway != "" && b.query != "" && b.country != "" && b.language != "" && b.next != "" && b.measure != ""
    case CapabilitiesShown =>
      |b.capabilities| > 0 && forall i :: 0 <= i < |b.capabilities| ==> Shown(b.capabilities[i], b)
    case NewPageDecided =>
      b.isNew ==> exists i :: 0 <= i < |q.decisions| && Allows(q.decisions[i], b)
    case JudgedByAnother =>
      b.useful && b.judge != "" && b.writer != "" && b.judge != b.writer && b.judged <= q.asOf
    case ReviewDue =>
      b.judged <= b.live && b.review >= b.live + 28
    case ComparisonFair =>
      Fair(b.comparison, b)
  }

  ghost predicate Acceptable(q: Request, b: Brief)
  {
    forall rule: Rule :: Holds(rule, q, b)
  }
}
