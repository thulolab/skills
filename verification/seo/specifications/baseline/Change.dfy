include "Policy.dfy"

module BaselineChange {
  import opened BaselinePolicy

  datatype Act = Adopting | Pruning

  datatype Change = Change(act: Act, on: int, versions: Versions, run: Run)

  function Made(c: Change, before: Debt): Answer
  {
    match c.act
    case Adopting => Adopt(before, c.versions, c.run)
    case Pruning => Prune(before, c.versions, c.run)
  }

  predicate FromRun(c: Change, before: Debt, after: Debt)
  {
    var made := Made(c, before);
    made.Written? && after.adopted == made.debt.adopted && after.open == made.debt.open
    && (forall p <- after.places :: p in made.debt.places && after.places[p] == made.debt.places[p])
    && (forall p <- made.debt.places :: p in after.places || (c.act.Pruning? && p.rule !in c.versions))
  }
}
