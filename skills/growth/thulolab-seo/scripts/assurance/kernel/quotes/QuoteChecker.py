import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import QuotePolicy as QuotePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, asOf, paid):
        v: Verdict = Verdict.default()()
        hi0_ = len(default__.Order)
        for d_0_i_ in range(0, hi0_):
            if not(QuotePolicy.default__.Holds((default__.Order)[d_0_i_], q, asOf, paid)):
                v = Verdict_Rejected((default__.Order)[d_0_i_])
                return v
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def Judge(q, asOf, at, uses):
        v: Verdict = Verdict.default()()
        day: int = int(0)
        d_0_paid_: _dafny.Seq
        d_0_paid_ = QuotePolicy.default__.Counted(uses, asOf, at)
        if (at).is_Issue:
            out0_: Verdict
            out0_ = default__.Check(q, (at).today, d_0_paid_)
            v = out0_
            if (v).is_Rejected:
                rhs0_ = v
                rhs1_ = (at).today
                v = rhs0_
                day = rhs1_
                return v, day
        out1_: Verdict
        out1_ = default__.Check(q, asOf, d_0_paid_)
        v = out1_
        day = asOf
        return v, day
    @_dafny.classproperty
    def Order(instance):
        return _dafny.SeqWithoutIsStrInference([QuotePolicy.Rule_ScopeNamed(), QuotePolicy.Rule_LimitsSet(), QuotePolicy.Rule_PriceSound(), QuotePolicy.Rule_TotalAdds(), QuotePolicy.Rule_Approved(), QuotePolicy.Rule_TotalCovered(), QuotePolicy.Rule_ScopeCovered(), QuotePolicy.Rule_ApprovalCurrent(), QuotePolicy.Rule_YesUnspent()])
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
        return f'QuoteChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuoteChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
