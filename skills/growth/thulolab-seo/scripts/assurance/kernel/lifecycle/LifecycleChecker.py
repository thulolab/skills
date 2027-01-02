import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import LifecycleTypes as LifecycleTypes
import LifecycleRecord as LifecycleRecord
import LifecycleDays as LifecycleDays
import LifecyclePolicy as LifecyclePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, r):
        o: Outcome = Outcome.default()()
        if ((q).host) != ((q).site):
            o = Outcome_Rejected(LifecyclePolicy.Rule_OwnSite())
            return o
        if not(LifecyclePolicy.default__.ScopeSound(q)):
            o = Outcome_Rejected(LifecyclePolicy.Rule_Scoped())
            return o
        if not(LifecyclePolicy.default__.TimesReal(q)):
            o = Outcome_Rejected(LifecyclePolicy.Rule_Dated())
            return o
        if (r) != (LifecyclePolicy.default__.Written(q)):
            o = Outcome_Rejected(LifecyclePolicy.Rule_Followed())
            return o
        o = Outcome_Accepted()
        return o
        return o
    @staticmethod
    def Draft(q):
        o: Outcome = Outcome.default()()
        r: LifecycleRecord.Report = LifecycleRecord.Report.default()()
        r = LifecyclePolicy.default__.Written(q)
        out0_: Outcome
        out0_ = default__.Check(q, r)
        o = out0_
        return o, r
class Outcome:
    @classmethod
    def default(cls, ):
        return lambda: Outcome_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Outcome_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Outcome_Rejected)
class Outcome_Accepted(Outcome, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleChecker.Outcome.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outcome_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Outcome_Rejected(Outcome, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleChecker.Outcome.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outcome_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
