include "Index.dfy"

module GroupChecker {
  import opened GroupState
  import opened GroupConsent
  import opened GroupPolicy
  import opened GroupIndex

  datatype Verdict = Accepted | Refused(rule: Rule, at: int)

  const Order: seq<Rule> := [StateReadable, GroupsSound, GroupsOpened, LedgerSound, InventoryKept, FrozenSound, ApprovalsSound, PagesGrouped, OneLivePage, TwinsTogether, FoldersApproved, WithinAuthorized, Recorded]

  lemma EveryRuleListed(rule: Rule)
    ensures rule in Order
  {
    match rule
    case StateReadable => assert Order[0] == rule;
    case GroupsSound => assert Order[1] == rule;
    case GroupsOpened => assert Order[2] == rule;
    case LedgerSound => assert Order[3] == rule;
    case InventoryKept => assert Order[4] == rule;
    case FrozenSound => assert Order[5] == rule;
    case ApprovalsSound => assert Order[6] == rule;
    case PagesGrouped => assert Order[7] == rule;
    case OneLivePage => assert Order[8] == rule;
    case TwinsTogether => assert Order[9] == rule;
    case FoldersApproved => assert Order[10] == rule;
    case WithinAuthorized => assert Order[11] == rule;
    case Recorded => assert Order[12] == rule;
  }

  method Decide(limit: int, r: Record, q: Request) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(limit, r, q)
    ensures v.Refused? ==> !Holds(v.rule, limit, r, q)
  {
    if !r.Present? {
      assert !ItemOk(StateReadable, limit, r, q, 0);
      assert !Holds(StateReadable, limit, r, q);
      return Refused(StateReadable, 0);
    }
    var view := ViewOf(r.state, q);
    Indexed(view, r.state, q);
    var k := 0;
    while k < |Order|
      invariant 0 <= k <= |Order|
      invariant forall j :: 0 <= j < k ==> Holds(Order[j], limit, r, q)
    {
      var i := 0;
      while i < Items(Order[k], r, q)
        invariant 0 <= i <= Items(Order[k], r, q)
        invariant forall j :: 0 <= j < i ==> ItemOk(Order[k], limit, r, q, j)
      {
        QuickIsTheRule(Order[k], limit, r, q, view, i);
        if !Quick(Order[k], limit, r, q, view, i) {
          assert !Holds(Order[k], limit, r, q);
          return Refused(Order[k], i);
        }
        i := i + 1;
      }
      k := k + 1;
    }
    forall rule: Rule ensures Holds(rule, limit, r, q) {
      EveryRuleListed(rule);
    }
    return Accepted;
  }
}
