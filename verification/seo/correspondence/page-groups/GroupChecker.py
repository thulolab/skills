import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import GroupState as GroupState
import GroupConsent as GroupConsent
import GroupPolicy as GroupPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Decide(limit, r, q):
        v: Verdict = Verdict.default()()
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(default__.Order)):
            d_1_i_: int
            d_1_i_ = 0
            while (d_1_i_) < (GroupPolicy.default__.Items((default__.Order)[d_0_k_], r, q)):
                if not(GroupPolicy.default__.ItemOk((default__.Order)[d_0_k_], limit, r, q, d_1_i_)):
                    v = Verdict_Refused((default__.Order)[d_0_k_], d_1_i_)
                    return v
                d_1_i_ = (d_1_i_) + (1)
            d_0_k_ = (d_0_k_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @_dafny.classproperty
    def Order(instance):
        return _dafny.SeqWithoutIsStrInference([GroupPolicy.Rule_StateReadable(), GroupPolicy.Rule_GroupsSound(), GroupPolicy.Rule_GroupsOpened(), GroupPolicy.Rule_LedgerSound(), GroupPolicy.Rule_InventoryKept(), GroupPolicy.Rule_FrozenSound(), GroupPolicy.Rule_ApprovalsSound(), GroupPolicy.Rule_PagesGrouped(), GroupPolicy.Rule_OneLivePage(), GroupPolicy.Rule_TwinsTogether(), GroupPolicy.Rule_FoldersApproved(), GroupPolicy.Rule_WithinAuthorized(), GroupPolicy.Rule_Recorded()])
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
        return f'GroupChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Refused(Verdict, NamedTuple('Refused', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupChecker.Verdict.Refused({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Refused) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
