import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import BriefPolicy as BriefPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, b):
        v: Verdict = Verdict.default()()
        hi0_ = len(default__.Order)
        for d_0_i_ in range(0, hi0_):
            if not(BriefPolicy.default__.Holds((default__.Order)[d_0_i_], q, b)):
                v = Verdict_Rejected((default__.Order)[d_0_i_])
                return v
        v = Verdict_Accepted()
        return v
        return v
    @_dafny.classproperty
    def Order(instance):
        return _dafny.SeqWithoutIsStrInference([BriefPolicy.Rule_FieldsFilled(), BriefPolicy.Rule_OnTheSite(), BriefPolicy.Rule_CapabilitiesShown(), BriefPolicy.Rule_NewPageDecided(), BriefPolicy.Rule_JudgedByAnother(), BriefPolicy.Rule_ReviewDue(), BriefPolicy.Rule_ComparisonFair()])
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
        return f'BriefChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
