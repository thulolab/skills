include "Policy.dfy"

module PublicChecker {
  import opened PublicSite
  import opened PublicView
  import opened PublicPolicy

  datatype Verdict = Accepted | Rejected(rule: Rule, at: int)

  const Order: seq<Rule> := [BuildNamed, AllRead, PagesOnce, HiddenListed, NoneWaiting, ReleasedBuilt, MovesOneStep, PublishedKept, CanonicalsSound, AlternatesSound, Reciprocal, OneContent, Crawlable, SitemapSound, SitemapWhole, FeedsSound, FeedsWhole, LlmsSound, LinksLead, DataWhole, DataTrue, Reachable]

  lemma EveryRuleListed(rule: Rule)
    ensures rule in Order
  {
    match rule
    case BuildNamed => assert Order[0] == rule;
    case AllRead => assert Order[1] == rule;
    case PagesOnce => assert Order[2] == rule;
    case HiddenListed => assert Order[3] == rule;
    case NoneWaiting => assert Order[4] == rule;
    case ReleasedBuilt => assert Order[5] == rule;
    case MovesOneStep => assert Order[6] == rule;
    case PublishedKept => assert Order[7] == rule;
    case CanonicalsSound => assert Order[8] == rule;
    case AlternatesSound => assert Order[9] == rule;
    case Reciprocal => assert Order[10] == rule;
    case OneContent => assert Order[11] == rule;
    case Crawlable => assert Order[12] == rule;
    case SitemapSound => assert Order[13] == rule;
    case SitemapWhole => assert Order[14] == rule;
    case FeedsSound => assert Order[15] == rule;
    case FeedsWhole => assert Order[16] == rule;
    case LlmsSound => assert Order[17] == rule;
    case LinksLead => assert Order[18] == rule;
    case DataWhole => assert Order[19] == rule;
    case DataTrue => assert Order[20] == rule;
    case Reachable => assert Order[21] == rule;
  }

  method Check(p: Policy, r: Release) returns (verdict: Verdict)
    ensures verdict.Accepted? <==> Acceptable(p, r)
    ensures verdict.Rejected? ==> !Holds(verdict.rule, p, r)
  {
    var v := ViewOf(p, r);
    var k := 0;
    while k < |Order|
      invariant 0 <= k <= |Order|
      invariant forall j :: 0 <= j < k ==> Holds(Order[j], p, r)
    {
      var i, items := 0, Items(Order[k], p, r);
      while i < items
        invariant 0 <= i <= items
        invariant forall j :: 0 <= j < i ==> ItemOk(Order[k], p, r, v, j)
      {
        if !ItemOk(Order[k], p, r, v, i) {
          assert !Holds(Order[k], p, r);
          return Rejected(Order[k], i);
        }
        i := i + 1;
      }
      k := k + 1;
    }
    forall rule: Rule ensures Holds(rule, p, r) {
      EveryRuleListed(rule);
    }
    return Accepted;
  }
}
