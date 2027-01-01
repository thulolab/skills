module BaselinePolicy {
  datatype Place = Place(rule: string, page: string)

  datatype Text = Text(kind: string, words: string)

  datatype Allowed = Count(n: nat) | Named(texts: multiset<Text>)

  datatype Open = AnyPage(rule: string, kind: string) | OnePage(rule: string, kind: string, page: string)

  datatype Debt = Debt(adopted: map<string, nat>, places: map<Place, Allowed>, open: set<Open>)

  datatype Run = Run(complete: bool, crashed: bool, found: map<Place, seq<Text>>, held: set<string>)

  datatype Answer = Nothing | Written(debt: Debt)

  datatype Rule = AdoptionKept | RulesClosed | OpenKept | FaultsNamed | NothingGained

  type Versions = map<string, nat>

  function Size(a: Allowed): nat
  {
    match a
    case Count(n) => n
    case Named(texts) => |texts|
  }

  function Found(run: Run, p: Place): seq<Text>
  {
    if p in run.found then run.found[p] else []
  }

  predicate Older(d: Debt)
  {
    |d.adopted| == 0 && (|d.places| > 0 || |d.open| > 0)
  }

  predicate Live(d: Debt, v: Versions, rule: string)
  {
    rule in v && (rule in d.adopted ==> d.adopted[rule] == v[rule])
  }

  function Tolerated(d: Debt, v: Versions, p: Place, texts: seq<Text>): multiset<Text>
  {
    if !Live(d, v, p.rule) || p !in d.places then multiset{}
    else
      match d.places[p]
      case Count(_) => multiset{}
      case Named(known) => multiset(texts) * known
  }

  predicate Opens(d: Debt, p: Place, t: Text)
  {
    AnyPage(p.rule, t.kind) in d.open || OnePage(p.rule, t.kind, p.page) in d.open
  }

  predicate Covered(d: Debt, p: Place, a: Allowed)
  {
    if p in d.places then
      match d.places[p]
      case Count(n) => Size(a) <= n
      case Named(known) => a.Named? && a.texts <= known
    else
      a.Named? && forall t <- a.texts :: Older(d) && Opens(d, p, t)
  }

  predicate Fresh(before: Debt, after: Debt, v: Versions, rule: string)
  {
    rule in v && rule in after.adopted && after.adopted[rule] == v[rule]
    && if rule in before.adopted then before.adopted[rule] < v[rule] else !Older(before)
  }

  predicate Holds(rule: Rule, before: Debt, after: Debt, v: Versions)
  {
    match rule
    case AdoptionKept =>
      (forall r <- before.adopted :: r in after.adopted
        && (after.adopted[r] == before.adopted[r] || (r in v && after.adopted[r] == v[r] && before.adopted[r] < v[r])))
      && (forall r <- after.adopted :: r in before.adopted || (r in v && after.adopted[r] == v[r]))
    case RulesClosed =>
      Older(before) && !Older(after) ==> forall r <- v :: r in after.adopted
    case OpenKept =>
      after.open <= before.open
    case FaultsNamed =>
      AllNamed(after)
    case NothingGained =>
      forall p <- after.places :: Fresh(before, after, v, p.rule) || Covered(before, p, after.places[p])
  }

  ghost predicate Permits(before: Debt, after: Debt, v: Versions)
  {
    forall rule: Rule :: Holds(rule, before, after, v)
  }

  predicate Standing(d: Debt, v: Versions, rule: string)
  {
    rule in v ==> rule in d.adopted && d.adopted[rule] >= v[rule]
  }

  function Kept(d: Debt, p: Place, texts: seq<Text>): seq<Text>
  {
    if |texts| == 0 then []
    else (if Opens(d, p, texts[0]) then [texts[0]] else []) + Kept(d, p, texts[1..])
  }

  function AdoptedAt(d: Debt, v: Versions, run: Run, p: Place): Allowed
  {
    if Standing(d, v, p.rule) then if p in d.places && (p.rule in v || d.places[p].Named?) then d.places[p] else Named(multiset{})
    else if !Older(d) then Named(multiset(Found(run, p)))
    else if p !in d.places then Named(multiset(Kept(d, p, Found(run, p))))
    else if p.page in run.held then d.places[p]
    else
      match d.places[p]
      case Count(n) => if |Found(run, p)| <= n then Named(multiset(Found(run, p))) else Count(n)
      case Named(known) => Named(multiset(Found(run, p)) * known)
  }

  predicate Unnamed(d: Debt, v: Versions, run: Run)
  {
    exists p <- d.places :: AdoptedAt(d, v, run, p).Count? && Size(AdoptedAt(d, v, run, p)) > 0
  }

  function Adopt(d: Debt, v: Versions, run: Run): Answer
  {
    if !run.complete || run.crashed || Unnamed(d, v, run) then Nothing
    else Written(Debt(
      map r | r in d.adopted.Keys + v.Keys :: if r in v && !Standing(d, v, r) then v[r] else if r in d.adopted then d.adopted[r] else 0,
      map p | p in d.places.Keys + run.found.Keys && Size(AdoptedAt(d, v, run, p)) > 0 :: AdoptedAt(d, v, run, p),
      {}))
  }

  predicate AllNamed(d: Debt)
  {
    forall p <- d.places :: d.places[p].Named?
  }

  function PrunedAt(d: Debt, v: Versions, run: Run, p: Place): Allowed
    requires p in d.places && d.places[p].Named?
  {
    if p.rule !in v || p.page in run.held then d.places[p]
    else Named(multiset(Found(run, p)) * d.places[p].texts)
  }

  function Prune(d: Debt, v: Versions, run: Run): Answer
  {
    if !run.complete || run.crashed || !AllNamed(d) then Nothing
    else Written(d.(places := map p | p in d.places && Size(PrunedAt(d, v, run, p)) > 0 :: PrunedAt(d, v, run, p)))
  }
}
