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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def ScoreHolds(c, built):
        if built:
            return (((c).told).is_Some) and (ScorePolicy.default__.SameGrade(((c).told).value, ScorePolicy.default__.GradeOf((c).checks, ScorePolicy.Scope_Everywhere())))
        elif True:
            return ((c).told).is_None
    @staticmethod
    def Typed(types):
        d_0___accumulator_ = _dafny.Set({})
        while True:
            with _dafny.label():
                if (len(types)) == (0):
                    return (_dafny.Set({})) | (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (((types)[(len(types)) - (1)]).scope) | (d_0___accumulator_)
                    in0_ = _dafny.SeqWithoutIsStrInference((types)[:(len(types)) - (1):])
                    types = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def TypesHold(c, built):
        pat_let_tv0_ = c
        pat_let_tv1_ = c
        pat_let_tv2_ = c
        if not(built):
            return (len((c).types)) == (0)
        elif True:
            def lambda0_(forall_var_0_):
                d_0_i_: int = forall_var_0_
                return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).types)))) or (ScorePolicy.default__.SameGrade((((c).types)[d_0_i_]).told, ScorePolicy.default__.GradeOf((c).checks, ScorePolicy.Scope_Only((((c).types)[d_0_i_]).scope))))
            def iife0_(_pat_let2_0):
                def iife1_(d_1_typed_):
                    def lambda1_(forall_var_1_):
                        d_2_k_: int = forall_var_1_
                        return not (((0) <= (d_2_k_)) and ((d_2_k_) < (len((pat_let_tv1_).checks)))) or (((((pat_let_tv2_).checks)[d_2_k_]).eligible).issubset(d_1_typed_))
                    return _dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).checks)), True, lambda1_)
                return iife1_(_pat_let2_0)
            return (_dafny.quantifier(_dafny.IntegerRange(0, len((c).types)), True, lambda0_)) and (iife0_(default__.Typed((c).types)))
    @staticmethod
    def ChangeHolds(c, built):
        if not(built):
            return ((c).change) == (ScorePolicy.default__.Nothing)
        elif True:
            def lambda0_(forall_var_0_):
                d_0_i_: int = forall_var_0_
                return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).types)))) or (ScorePolicy.default__.Agrees((((c).types)[d_0_i_]).matched, (ScorePolicy.default__.ChangeOf((c).earlier, (c).checks, ScorePolicy.Scope_Only((((c).types)[d_0_i_]).still))).matched))
            return (ScorePolicy.default__.SameChange((c).change, ScorePolicy.default__.ChangeOf((c).earlier, (c).checks, ScorePolicy.Scope_Everywhere()))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((c).types)), True, lambda0_))
    @staticmethod
    def SiteOf(b):
        return TaskPolicy.Site_Site(((b).technical).checks, ((b).content).checks, (b).built, (b).priority, (b).table)
    @staticmethod
    def GainsHold(b):
        pat_let_tv0_ = b
        pat_let_tv1_ = b
        pat_let_tv2_ = b
        pat_let_tv3_ = b
        d_0_site_ = default__.SiteOf(b)
        d_1_technical_ = ScorePolicy.default__.Ready(((b).technical).checks)
        d_2_content_ = ScorePolicy.default__.Ready(((b).content).checks)
        def lambda0_(forall_var_0_):
            d_3_i_: int = forall_var_0_
            return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((b).tasks)))) or (TaskPolicy.default__.SameGains((((b).tasks)[d_3_i_]).gains, TaskPolicy.default__.GainsWith(d_0_site_, d_1_technical_, d_2_content_, (((b).tasks)[d_3_i_]).findings)))
        def lambda1_(forall_var_1_):
            def iife0_(_pat_let3_0):
                def iife1_(d_5_ids_):
                    return (ScorePolicy.default__.Agrees(((((pat_let_tv0_).batches)[d_4_i_]).told).technical, ScorePolicy.default__.GainWhen(d_1_technical_, ((pat_let_tv1_).technical).checks, d_5_ids_))) and (ScorePolicy.default__.Agrees(((((pat_let_tv2_).batches)[d_4_i_]).told).content, ScorePolicy.default__.GainWhen(d_2_content_, ((pat_let_tv3_).content).checks, d_5_ids_)))
                return iife1_(_pat_let3_0)
            d_4_i_: int = forall_var_1_
            return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len((b).batches)))) or (iife0_(TaskPolicy.default__.Ids((((b).batches)[d_4_i_]).findings)))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len((b).tasks)), True, lambda0_)) and (not (not((b).built)) or ((len((b).batches)) == (0)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((b).batches)), True, lambda1_))
    @staticmethod
    def PagesHold(p):
        return not (((p).is_Some) and ((((p).value).pages).is_Some)) or (PagePolicy.default__.PagesFit(((p).value).feed, (((p).value).pages).value))
    @staticmethod
    def FeedIn(p):
        if (p).is_Some:
            return ScorePolicy.Option_Some(((p).value).feed)
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def Holds(r, b):
        pat_let_tv0_ = b
        source0_ = r
        if True:
            if source0_.is_ScoreRule:
                return (default__.ScoreHolds((b).technical, (b).built)) and (default__.ScoreHolds((b).content, (b).built))
        if True:
            if source0_.is_TypeRule:
                return (default__.TypesHold((b).technical, (b).built)) and (default__.TypesHold((b).content, (b).built))
        if True:
            if source0_.is_ChangeRule:
                return (default__.ChangeHolds((b).technical, (b).built)) and (default__.ChangeHolds((b).content, (b).built))
        if True:
            if source0_.is_GainRule:
                return default__.GainsHold(b)
        if True:
            if source0_.is_TaskRule:
                d_0_site_ = default__.SiteOf(b)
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
                return (default__.PagesHold((b).search)) and (default__.PagesHold((b).ai))
        if True:
            if source0_.is_AiRule:
                return not (((b).ai).is_Some) or ((SourcePolicy.default__.FeedFits((((b).ai).value).feed)) and (SourcePolicy.default__.SubsetFits((((b).ai).value).feed, default__.FeedIn((b).search), (((b).ai).value).withheld, (((b).ai).value).figures)))
        if True:
            if source0_.is_BrandRule:
                def lambda2_(forall_var_2_):
                    d_3_i_: int = forall_var_2_
                    return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((b).splits)))) or (SourcePolicy.default__.SplitFits((((b).splits)[d_3_i_]).total, (((b).splits)[d_3_i_]).source, (((b).splits)[d_3_i_]).told))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((b).splits)), True, lambda2_)
        if True:
            if source0_.is_RatingRule:
                def lambda3_(forall_var_3_):
                    def iife0_(_pat_let4_0):
                        def iife1_(d_5_p_):
                            def lambda4_(forall_var_4_):
                                d_6_k_: int = forall_var_4_
                                return not (((0) <= (d_6_k_)) and ((d_6_k_) < (len((d_5_p_).domains)))) or ((((d_5_p_).told)[d_6_k_]) == (LinkPolicy.default__.StandingOf(((d_5_p_).domains)[d_6_k_], (pat_let_tv0_).limit)))
                            return ((len((d_5_p_).told)) == (len((d_5_p_).domains))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_5_p_).domains)), True, lambda4_))
                        return iife1_(_pat_let4_0)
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
                return (((b).watching) == (((b).watch).is_Some)) and (not (((b).watch).is_Some) or (WatchPolicy.default__.ReportFits(((b).watch).value)))
        if True:
            if source0_.is_LossRule:
                def lambda7_(forall_var_7_):
                    d_9_i_: int = forall_var_7_
                    return not (((0) <= (d_9_i_)) and ((d_9_i_) < (len((((b).watch).value).waiting)))) or (WatchPolicy.default__.PageFits(((b).watch).value, ((((b).watch).value).waiting)[d_9_i_]))
                return not (((b).watch).is_Some) or ((WatchPolicy.default__.WorkFits(((b).watch).value)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((((b).watch).value).waiting)), True, lambda7_)))
        if True:
            return not (((b).watch).is_Some) or (WatchPolicy.default__.NextFits(((b).watch).value))
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ScoreRule(), Rule_TypeRule(), Rule_ChangeRule(), Rule_GainRule(), Rule_TaskRule(), Rule_OrderRule(), Rule_CompleteRule(), Rule_ItemRule(), Rule_SearchRule(), Rule_PageRule(), Rule_AiRule(), Rule_BrandRule(), Rule_RatingRule(), Rule_QueueRule(), Rule_SourceRule(), Rule_WatchRule(), Rule_LossRule(), Rule_FollowRule()]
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
