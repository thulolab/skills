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
import ScorecardRules as ScorecardRules
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(b):
        v: Verdict = Verdict.default()()
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(default__.Rules)):
            d_1_held_: bool
            d_1_held_ = ScorecardRules.default__.Holds((default__.Rules)[d_0_k_], b)
            if not(d_1_held_):
                v = Verdict_Rejected((default__.Rules)[d_0_k_])
                return v
            d_0_k_ = (d_0_k_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @_dafny.classproperty
    def Rules(instance):
        return _dafny.SeqWithoutIsStrInference([ScorecardRules.Rule_PartRule(), ScorecardRules.Rule_SearchRule(), ScorecardRules.Rule_PageRule(), ScorecardRules.Rule_AiRule(), ScorecardRules.Rule_BrandRule(), ScorecardRules.Rule_RatingRule(), ScorecardRules.Rule_QueueRule(), ScorecardRules.Rule_ScoreRule(), ScorecardRules.Rule_TypeRule(), ScorecardRules.Rule_ChangeRule(), ScorecardRules.Rule_TaskRule(), ScorecardRules.Rule_GainRule(), ScorecardRules.Rule_OrderRule(), ScorecardRules.Rule_CompleteRule(), ScorecardRules.Rule_ItemRule(), ScorecardRules.Rule_TierRule(), ScorecardRules.Rule_DropRule(), ScorecardRules.Rule_SourceRule(), ScorecardRules.Rule_WatchRule(), ScorecardRules.Rule_LossRule(), ScorecardRules.Rule_FollowRule(), ScorecardRules.Rule_SealRule()])
class Verdict:
    @classmethod
    def default(cls, ):
        return lambda: Verdict_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Verdict_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'ScorecardChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorecardChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
