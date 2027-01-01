import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReportTypes as ReportTypes
import ReportRecord as ReportRecord
import ReportText as ReportText
import ReportFinding as ReportFinding
import ReportLayout as ReportLayout
import ReportPolicy as ReportPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, told):
        v: Verdict = Verdict.default()()
        hi0_ = len(default__.Order)
        for d_0_i_ in range(0, hi0_):
            if not(ReportPolicy.default__.Holds((default__.Order)[d_0_i_], q, told)):
                v = Verdict_Refused((default__.Order)[d_0_i_])
                return v
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def Draft(q):
        v: Verdict = Verdict.default()()
        told: _dafny.Seq = _dafny.Seq({})
        told = ReportLayout.default__.Printed(ReportLayout.default__.Written(q))
        out0_: Verdict
        out0_ = default__.Check(q, told)
        v = out0_
        return v, told
    @_dafny.classproperty
    def Order(instance):
        return _dafny.SeqWithoutIsStrInference([ReportPolicy.Rule_OwnSite(), ReportPolicy.Rule_Named(), ReportPolicy.Rule_Bound(), ReportPolicy.Rule_Sound(), ReportPolicy.Rule_Complete(), ReportPolicy.Rule_Backed(), ReportPolicy.Rule_Live(), ReportPolicy.Rule_Timely(), ReportPolicy.Rule_Voiced(), ReportPolicy.Rule_ReadTwice(), ReportPolicy.Rule_Followed()])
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
    def is_Refused(self) -> bool:
        return isinstance(self, Verdict_Refused)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'ReportChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Refused(Verdict, NamedTuple('Refused', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportChecker.Verdict.Refused({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Refused) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
