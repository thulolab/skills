import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
import TaskPolicy as TaskPolicy
import WorkPolicy as WorkPolicy
import SourcePolicy as SourcePolicy
import PagePolicy as PagePolicy
import LinkPolicy as LinkPolicy
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
import IndexLossAnswers as IndexLossAnswers
import IndexLossPolicy as IndexLossPolicy
import WatchPolicy as WatchPolicy
import ScorecardBoard as ScorecardBoard
import ScorecardClaims as ScorecardClaims
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Holds(r, b):
        pat_let_tv0_ = b
        source0_ = r
        if True:
            if source0_.is_ScoreRule:
                return (ScorecardClaims.default__.ScoreHolds((b).technical, (b).built)) and (ScorecardClaims.default__.ScoreHolds((b).content, (b).built))
        if True:
            if source0_.is_TypeRule:
                return (ScorecardClaims.default__.TypesHold((b).technical, (b).built)) and (ScorecardClaims.default__.TypesHold((b).content, (b).built))
        if True:
            if source0_.is_ChangeRule:
                return (ScorecardClaims.default__.ChangeHolds((b).technical, (b).built)) and (ScorecardClaims.default__.ChangeHolds((b).content, (b).built))
        if True:
            if source0_.is_GainRule:
                return ScorecardClaims.default__.GainsHold(b)
        if True:
            if source0_.is_TaskRule:
                d_0_site_ = ScorecardClaims.default__.SiteOf(b)
                def lambda0_(forall_var_0_):
                    d_1_i_: int = forall_var_0_
                    return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((b).tasks)))) or (TaskPolicy.default__.FactsHold(d_0_site_, (b).tasks, ((b).tasks)[d_1_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).tasks)), True, lambda0_)
        if True:
            if source0_.is_OrderRule:
                return TaskPolicy.default__.Ordered((b).tasks)
        if True:
            if source0_.is_CompleteRule:
                return ((TaskPolicy.default__.Listed((b).tasks)) == (_dafny.MultiSet((b).faults))) and (((b).members) == ((b).due))
        if True:
            if source0_.is_ItemRule:
                def lambda1_(forall_var_1_):
                    d_2_i_: int = forall_var_1_
                    return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((b).items)))) or (WorkPolicy.default__.ItemHolds(((b).items)[d_2_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).items)), True, lambda1_)
        if True:
            if source0_.is_SearchRule:
                return not (((b).search).is_Some) or ((SourcePolicy.default__.FeedFits((((b).search).value).feed)) and (SourcePolicy.default__.FiguresFit((((b).search).value).feed, (((b).search).value).figures)))
        if True:
            if source0_.is_PageRule:
                return (ScorecardClaims.default__.PagesHold((b).search)) and (ScorecardClaims.default__.PagesHold((b).ai))
        if True:
            if source0_.is_AiRule:
                return not (((b).ai).is_Some) or ((SourcePolicy.default__.FeedFits((((b).ai).value).feed)) and (SourcePolicy.default__.SubsetFits((((b).ai).value).feed, ScorecardClaims.default__.FeedIn((b).search), (((b).ai).value).withheld, (((b).ai).value).figures)))
        if True:
            if source0_.is_BrandRule:
                def lambda2_(forall_var_2_):
                    d_3_i_: int = forall_var_2_
                    return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((b).splits)))) or (SourcePolicy.default__.SplitFits((((b).splits)[d_3_i_]).total, (((b).splits)[d_3_i_]).source, (((b).splits)[d_3_i_]).told))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).splits)), True, lambda2_)
        if True:
            if source0_.is_RatingRule:
                def lambda3_(forall_var_3_):
                    def iife0_(_pat_let5_0):
                        def iife1_(d_5_p_):
                            def lambda4_(forall_var_4_):
                                d_6_k_: int = forall_var_4_
                                return not (((0) <= (d_6_k_)) and ((d_6_k_) < (len((d_5_p_).domains)))) or ((((d_5_p_).told)[d_6_k_]) == (LinkPolicy.default__.StandingOf(((d_5_p_).domains)[d_6_k_], (pat_let_tv0_).limit)))
                            return ((len((d_5_p_).told)) == (len((d_5_p_).domains))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_5_p_).domains)), True, lambda4_))
                        return iife1_(_pat_let5_0)
                    d_4_i_: int = forall_var_3_
                    return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len((b).providers)))) or (iife0_(((b).providers)[d_4_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).providers)), True, lambda3_)
        if True:
            if source0_.is_QueueRule:
                def lambda5_(forall_var_5_):
                    d_7_i_: int = forall_var_5_
                    return not (((0) <= (d_7_i_)) and ((d_7_i_) < (len((b).providers)))) or ((LinkPolicy.default__.SummaryFits((((b).providers)[d_7_i_]).told, (((b).providers)[d_7_i_]).summary)) and (LinkPolicy.default__.QueueFits((((b).providers)[d_7_i_]).told, (((b).providers)[d_7_i_]).queue)))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).providers)), True, lambda5_)
        if True:
            if source0_.is_SourceRule:
                def lambda6_(forall_var_6_):
                    d_8_i_: int = forall_var_6_
                    return not (((0) <= (d_8_i_)) and ((d_8_i_) < (len((b).sources)))) or ((SourcePolicy.default__.StatusFits(((b).sources)[d_8_i_])) and (not (((b).whole) and ((((b).sources)[d_8_i_]).wanted)) or ((((b).sources)[d_8_i_]).told)))
                return (_dafny.quantifier(_dafny.IntegerRange(0, len((b).sources)), True, lambda6_)) and (not ((b).whole) or (((b).unplanned) == (0)))
        if True:
            if source0_.is_WatchRule:
                return (((b).watching) == (((b).watch).is_Some)) and (not (((b).watch).is_Some) or ((WatchPolicy.default__.ReportFits(((b).watch).value)) and (WatchPolicy.default__.GapFits(((b).watch).value))))
        if True:
            if source0_.is_LossRule:
                def lambda7_(forall_var_7_):
                    d_9_i_: int = forall_var_7_
                    return not (((0) <= (d_9_i_)) and ((d_9_i_) < (len((((b).watch).value).waiting)))) or (WatchPolicy.default__.PageFits(((b).watch).value, ((((b).watch).value).waiting)[d_9_i_]))
                return not (((b).watch).is_Some) or ((WatchPolicy.default__.WorkFits(((b).watch).value)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((((b).watch).value).waiting)), True, lambda7_)))
        if True:
            if source0_.is_FollowRule:
                return not (((b).watch).is_Some) or (WatchPolicy.default__.NextFits(((b).watch).value))
        if True:
            if source0_.is_PartRule:
                def lambda8_(forall_var_8_):
                    d_10_i_: int = forall_var_8_
                    return not (((0) <= (d_10_i_)) and ((d_10_i_) < (len((b).sections)))) or (((((b).sections)[d_10_i_]).there) == (((((b).sections)[d_10_i_]).shown) and (not((((b).sections)[d_10_i_]).bare))))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).sections)), True, lambda8_)
        if True:
            if source0_.is_TierRule:
                def lambda9_(forall_var_9_):
                    d_11_i_: int = forall_var_9_
                    return not (((0) <= (d_11_i_)) and ((d_11_i_) < (len((b).tasks)))) or (TaskPolicy.default__.TierHolds(((b).tasks)[d_11_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).tasks)), True, lambda9_)
        if True:
            if source0_.is_DropRule:
                return PagePolicy.default__.DropsFit(ScorecardClaims.default__.Counting(b), (b).drops)
        if True:
            return ((b).told) == ((b).sealed)
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ScoreRule(), Rule_TypeRule(), Rule_ChangeRule(), Rule_GainRule(), Rule_TaskRule(), Rule_OrderRule(), Rule_CompleteRule(), Rule_ItemRule(), Rule_SearchRule(), Rule_PageRule(), Rule_AiRule(), Rule_BrandRule(), Rule_RatingRule(), Rule_QueueRule(), Rule_SourceRule(), Rule_WatchRule(), Rule_LossRule(), Rule_FollowRule(), Rule_PartRule(), Rule_TierRule(), Rule_DropRule(), Rule_SealRule()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ScoreRule()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ScoreRule(self) -> bool:
        return isinstance(self, Rule_ScoreRule)
    @property
    def is_TypeRule(self) -> bool:
        return isinstance(self, Rule_TypeRule)
    @property
    def is_ChangeRule(self) -> bool:
        return isinstance(self, Rule_ChangeRule)
    @property
    def is_GainRule(self) -> bool:
        return isinstance(self, Rule_GainRule)
    @property
    def is_TaskRule(self) -> bool:
        return isinstance(self, Rule_TaskRule)
    @property
    def is_OrderRule(self) -> bool:
        return isinstance(self, Rule_OrderRule)
    @property
    def is_CompleteRule(self) -> bool:
        return isinstance(self, Rule_CompleteRule)
    @property
    def is_ItemRule(self) -> bool:
        return isinstance(self, Rule_ItemRule)
    @property
    def is_SearchRule(self) -> bool:
        return isinstance(self, Rule_SearchRule)
    @property
    def is_PageRule(self) -> bool:
        return isinstance(self, Rule_PageRule)
    @property
    def is_AiRule(self) -> bool:
        return isinstance(self, Rule_AiRule)
    @property
    def is_BrandRule(self) -> bool:
        return isinstance(self, Rule_BrandRule)
    @property
    def is_RatingRule(self) -> bool:
        return isinstance(self, Rule_RatingRule)
    @property
    def is_QueueRule(self) -> bool:
        return isinstance(self, Rule_QueueRule)
    @property
    def is_SourceRule(self) -> bool:
        return isinstance(self, Rule_SourceRule)
    @property
    def is_WatchRule(self) -> bool:
        return isinstance(self, Rule_WatchRule)
    @property
    def is_LossRule(self) -> bool:
        return isinstance(self, Rule_LossRule)
    @property
    def is_FollowRule(self) -> bool:
        return isinstance(self, Rule_FollowRule)
    @property
    def is_PartRule(self) -> bool:
        return isinstance(self, Rule_PartRule)
    @property
    def is_TierRule(self) -> bool:
        return isinstance(self, Rule_TierRule)
    @property
    def is_DropRule(self) -> bool:
        return isinstance(self, Rule_DropRule)
    @property
    def is_SealRule(self) -> bool:
        return isinstance(self, Rule_SealRule)
class Rule_ScoreRule(Rule, NamedTuple('ScoreRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.ScoreRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ScoreRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TypeRule(Rule, NamedTuple('TypeRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.TypeRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TypeRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ChangeRule(Rule, NamedTuple('ChangeRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.ChangeRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ChangeRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_GainRule(Rule, NamedTuple('GainRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.GainRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_GainRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TaskRule(Rule, NamedTuple('TaskRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.TaskRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TaskRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OrderRule(Rule, NamedTuple('OrderRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.OrderRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OrderRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CompleteRule(Rule, NamedTuple('CompleteRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.CompleteRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CompleteRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ItemRule(Rule, NamedTuple('ItemRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.ItemRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ItemRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SearchRule(Rule, NamedTuple('SearchRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.SearchRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SearchRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PageRule(Rule, NamedTuple('PageRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.PageRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PageRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AiRule(Rule, NamedTuple('AiRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.AiRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AiRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_BrandRule(Rule, NamedTuple('BrandRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.BrandRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BrandRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_RatingRule(Rule, NamedTuple('RatingRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.RatingRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_RatingRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_QueueRule(Rule, NamedTuple('QueueRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.QueueRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_QueueRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SourceRule(Rule, NamedTuple('SourceRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.SourceRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SourceRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_WatchRule(Rule, NamedTuple('WatchRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.WatchRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_WatchRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LossRule(Rule, NamedTuple('LossRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.LossRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LossRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FollowRule(Rule, NamedTuple('FollowRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.FollowRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FollowRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PartRule(Rule, NamedTuple('PartRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.PartRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PartRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TierRule(Rule, NamedTuple('TierRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.TierRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TierRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DropRule(Rule, NamedTuple('DropRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.DropRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DropRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SealRule(Rule, NamedTuple('SealRule', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardRules.Rule.SealRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SealRule)
    def __hash__(self) -> int:
        return super().__hash__()
