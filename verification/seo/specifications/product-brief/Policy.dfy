module BriefPolicy {
  datatype Decided = Decided(page: string, creates: bool, phrases: seq<string>, country: string, language: string, on: int)

  datatype Capability = Capability(claim: string, evidence: string, seen: int, released: int)

  datatype Brief = Brief(isNew: bool, page: string, reader: string, takeaway: string, query: string, country: string, language: string, capabilities: seq<Capability>, next: string, measure: string, live: int, review: int, writer: string, judge: string, judged: int, useful: bool)

  datatype Request = Request(asOf: int, decisions: seq<Decided>)

  datatype Rule = FieldsFilled | CapabilitiesShown | NewPageDecided | JudgedByAnother | ReviewDue

  predicate Shown(c: Capability, b: Brief)
  {
    c.claim != "" && c.evidence != "" && c.seen <= b.judged && c.released <= b.live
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
  }

  ghost predicate Acceptable(q: Request, b: Brief)
  {
    forall rule: Rule :: Holds(rule, q, b)
  }
}
