import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
import IndexLossAnswers as IndexLossAnswers
import IndexLossPolicy as IndexLossPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, r):
        a: Answer = Answer.default()()
        d_0_rules_: _dafny.Seq
        d_0_rules_ = _dafny.SeqWithoutIsStrInference([IndexLossAnswers.Rule_ReadingsFit(), IndexLossAnswers.Rule_PlanRule(), IndexLossAnswers.Rule_DatesRule(), IndexLossAnswers.Rule_CoverageRule(), IndexLossAnswers.Rule_SampleRule(), IndexLossAnswers.Rule_TrafficRule(), IndexLossAnswers.Rule_VerdictRule(), IndexLossAnswers.Rule_PagesRule(), IndexLossAnswers.Rule_CauseRule()])
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(d_0_rules_)):
            if not(IndexLossPolicy.default__.Holds((d_0_rules_)[d_1_k_], q, r)):
                a = Answer_Rejected((d_0_rules_)[d_1_k_])
                return a
            d_1_k_ = (d_1_k_) + (1)
        a = Answer_Accepted()
        return a
        return a
    @staticmethod
    def Draft(q):
        a: Answer = Answer.default()()
        r: IndexLossAnswers.Report = IndexLossAnswers.Report.default()()
        r = IndexLossPolicy.default__.Decide(q)
        out0_: Answer
        out0_ = default__.Check(q, r)
        a = out0_
        return a, r
class Answer:
    @classmethod
    def default(cls, ):
        return lambda: Answer_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Answer_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Answer_Rejected)
class Answer_Accepted(Answer, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossChecker.Answer.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Rejected(Answer, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossChecker.Answer.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
