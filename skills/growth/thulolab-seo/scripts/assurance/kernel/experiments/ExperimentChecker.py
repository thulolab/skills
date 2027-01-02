import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import OpportunityPages as OpportunityPages
import OpportunityPolicy as OpportunityPolicy
import ExperimentPolicy as ExperimentPolicy
import OpportunityChecker as OpportunityChecker
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, e):
        v: Verdict = Verdict.default()()
        d_0_list_: OpportunityChecker.Verdict
        out0_: OpportunityChecker.Verdict
        out0_ = OpportunityChecker.default__.Check((q).source, (q).listed)
        d_0_list_ = out0_
        if not((d_0_list_).is_Accepted):
            v = Verdict_ListRejected(d_0_list_)
            return v
        def lambda0_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return ((((0) <= (d_1_i_)) and ((d_1_i_) < (len(((q).listed).entries)))) and (((((((q).listed).entries)[d_1_i_]).page).url) == ((e).url))) and ((((((q).listed).entries)[d_1_i_]).action) == (OpportunityPolicy.Action_ReviewTitle()))
        if not(_dafny.quantifier(_dafny.IntegerRange(0, len(((q).listed).entries)), False, lambda0_)):
            v = Verdict_Rejected(ExperimentPolicy.Rule_Eligible())
            return v
        if (((e).baselineStart) != (((q).listed).start)) or (((e).baselineEnd) != (((q).listed).end)):
            v = Verdict_Rejected(ExperimentPolicy.Rule_BaselineKept())
            return v
        if (((q).listed).end) >= ((e).start):
            v = Verdict_Rejected(ExperimentPolicy.Rule_BaselineFirst())
            return v
        if (((e).start) - (((q).listed).end)) > (10):
            v = Verdict_Rejected(ExperimentPolicy.Rule_BaselineRecent())
            return v
        if ((e).review) < (((e).start) + (28)):
            v = Verdict_Rejected(ExperimentPolicy.Rule_ReviewDue())
            return v
        if ((e).metric) != (ExperimentPolicy.default__.Measure):
            v = Verdict_Rejected(ExperimentPolicy.Rule_MeasureNamed())
            return v
        v = Verdict_Accepted()
        return v
        return v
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
    def is_ListRejected(self) -> bool:
        return isinstance(self, Verdict_ListRejected)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_ListRejected(Verdict, NamedTuple('ListRejected', [('verdict', Any)])):
    def __dafnystr__(self) -> str:
        return f'ExperimentChecker.Verdict.ListRejected({_dafny.string_of(self.verdict)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_ListRejected) and self.verdict == __o.verdict
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'ExperimentChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
