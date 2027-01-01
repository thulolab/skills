import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import BaselinePolicy as BaselinePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Decide(before, after, v):
        verdict: Verdict = Verdict.default()()
        if ((before).is_Unreadable) or ((after).is_Unreadable):
            verdict = Verdict_Unread()
            return verdict
        if not(BaselinePolicy.default__.Holds(BaselinePolicy.Rule_AdoptionKept(), (before).debt, (after).debt, v)):
            verdict = Verdict_Refused(BaselinePolicy.Rule_AdoptionKept())
            return verdict
        if not(BaselinePolicy.default__.Holds(BaselinePolicy.Rule_RulesClosed(), (before).debt, (after).debt, v)):
            verdict = Verdict_Refused(BaselinePolicy.Rule_RulesClosed())
            return verdict
        if not(BaselinePolicy.default__.Holds(BaselinePolicy.Rule_OpenKept(), (before).debt, (after).debt, v)):
            verdict = Verdict_Refused(BaselinePolicy.Rule_OpenKept())
            return verdict
        if not(BaselinePolicy.default__.Holds(BaselinePolicy.Rule_FaultsNamed(), (before).debt, (after).debt, v)):
            verdict = Verdict_Refused(BaselinePolicy.Rule_FaultsNamed())
            return verdict
        if not(BaselinePolicy.default__.Holds(BaselinePolicy.Rule_NothingGained(), (before).debt, (after).debt, v)):
            verdict = Verdict_Refused(BaselinePolicy.Rule_NothingGained())
            return verdict
        verdict = Verdict_Accepted()
        return verdict
        return verdict
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Unreadable()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Unreadable(self) -> bool:
        return isinstance(self, Reading_Unreadable)
    @property
    def is_Read(self) -> bool:
        return isinstance(self, Reading_Read)
class Reading_Unreadable(Reading, NamedTuple('Unreadable', [])):
    def __dafnystr__(self) -> str:
        return f'BaselineChecker.Reading.Unreadable'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Unreadable)
    def __hash__(self) -> int:
        return super().__hash__()
class Reading_Read(Reading, NamedTuple('Read', [('debt', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselineChecker.Reading.Read({_dafny.string_of(self.debt)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Read) and self.debt == __o.debt
    def __hash__(self) -> int:
        return super().__hash__()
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
    def is_Unread(self) -> bool:
        return isinstance(self, Verdict_Unread)
    @property
    def is_Refused(self) -> bool:
        return isinstance(self, Verdict_Refused)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'BaselineChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Unread(Verdict, NamedTuple('Unread', [])):
    def __dafnystr__(self) -> str:
        return f'BaselineChecker.Verdict.Unread'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Unread)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Refused(Verdict, NamedTuple('Refused', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselineChecker.Verdict.Refused({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Refused) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
