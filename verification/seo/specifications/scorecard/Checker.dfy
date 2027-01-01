include "Rules.dfy"

module ScorecardChecker {
  import opened ScorecardBoard
  import opened ScorecardRules

  datatype Verdict = Accepted | Rejected(rule: Rule)

  const Rules: seq<Rule> := [SearchRule, PageRule, AiRule, BrandRule, RatingRule, QueueRule, ScoreRule, TypeRule, ChangeRule, TaskRule, GainRule, OrderRule, CompleteRule, ItemRule, SourceRule, WatchRule, LossRule, FollowRule]

  ghost predicate Acceptable(b: Board) { forall r: Rule :: Holds(r, b) }

  method Check(b: Board) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(b)
    ensures v.Rejected? ==> !Holds(v.rule, b)
  {
    var k := 0;
    while k < |Rules|
      invariant 0 <= k <= |Rules|
      invariant forall i :: 0 <= i < k ==> Holds(Rules[i], b)
    {
      var held := Holds(Rules[k], b);
      if !held { return Rejected(Rules[k]); }
      k := k + 1;
    }
    forall r: Rule ensures Holds(r, b) {
      assert r in Rules by {
        match r
        case SearchRule => assert r == Rules[0];
        case PageRule => assert r == Rules[1];
        case AiRule => assert r == Rules[2];
        case BrandRule => assert r == Rules[3];
        case RatingRule => assert r == Rules[4];
        case QueueRule => assert r == Rules[5];
        case ScoreRule => assert r == Rules[6];
        case TypeRule => assert r == Rules[7];
        case ChangeRule => assert r == Rules[8];
        case TaskRule => assert r == Rules[9];
        case GainRule => assert r == Rules[10];
        case OrderRule => assert r == Rules[11];
        case CompleteRule => assert r == Rules[12];
        case ItemRule => assert r == Rules[13];
        case SourceRule => assert r == Rules[14];
        case WatchRule => assert r == Rules[15];
        case LossRule => assert r == Rules[16];
        case FollowRule => assert r == Rules[17];
      }
    }
    return Accepted;
  }
}
