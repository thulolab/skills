import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import OpportunityPages as OpportunityPages
import OpportunityPolicy as OpportunityPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def RepeatedUrl(rows):
        at: int = int(0)
        d_0_seen_: _dafny.Set
        d_0_seen_ = _dafny.Set({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(rows)):
            if (((rows)[d_1_k_]).url) in (d_0_seen_):
                at = d_1_k_
                return at
            d_0_seen_ = (d_0_seen_) | (_dafny.Set({((rows)[d_1_k_]).url}))
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def Merged(rows):
        sums: _dafny.Seq = _dafny.Seq({})
        sums = _dafny.SeqWithoutIsStrInference([])
        d_0_place_: _dafny.Map
        d_0_place_ = _dafny.Map({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(rows)):
            d_2_r_: OpportunityPages.Row
            d_2_r_ = (rows)[d_1_k_]
            if (((d_2_r_).address).page) in (d_0_place_):
                d_3_at_: int
                d_3_at_ = (d_0_place_)[((d_2_r_).address).page]
                sums = (sums).set(d_3_at_, OpportunityPages.default__.Add((sums)[d_3_at_], d_2_r_))
            elif True:
                d_0_place_ = (d_0_place_).set(((d_2_r_).address).page, len(sums))
                sums = (sums) + (_dafny.SeqWithoutIsStrInference([OpportunityPages.default__.Start(d_2_r_)]))
            d_1_k_ = (d_1_k_) + (1)
        return sums
    @staticmethod
    def PlacesOf(sums):
        place: _dafny.Map = _dafny.Map({})
        at: int = int(0)
        place = _dafny.Map({})
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(sums)):
            if (((((sums)[d_0_k_]).first).address).plain) in (place):
                rhs0_ = place
                rhs1_ = d_0_k_
                place = rhs0_
                at = rhs1_
                return place, at
            place = (place).set(((((sums)[d_0_k_]).first).address).plain, d_0_k_)
            d_0_k_ = (d_0_k_) + (1)
        rhs2_ = place
        rhs3_ = -1
        place = rhs2_
        at = rhs3_
        return place, at
        return place, at
    @staticmethod
    def SecondHost(rows):
        at: int = int(0)
        d_0_host_: _dafny.Map
        d_0_host_ = _dafny.Map({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(rows)):
            d_2_at_: OpportunityPages.Address
            d_2_at_ = ((rows)[d_1_k_]).address
            if (((d_2_at_).bare) in (d_0_host_)) and (((d_0_host_)[(d_2_at_).bare]) != ((d_2_at_).host)):
                at = d_1_k_
                return at
            d_0_host_ = (d_0_host_).set((d_2_at_).bare, (d_2_at_).host)
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def InvalidRow(rows):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(rows)):
            if not(OpportunityPolicy.default__.RowValid((rows)[d_0_k_])):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def UnknownSource(sums, place, entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(entries)):
            if (((((entries)[d_0_k_]).page).url) not in (place)) or (not(OpportunityPages.default__.Same(((entries)[d_0_k_]).page, OpportunityPages.default__.Shown((sums)[(place)[(((entries)[d_0_k_]).page).url]])))):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def WrongTitle(sums, place, entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(entries)):
            if ((((entries)[d_0_k_]).action) == (OpportunityPolicy.Action_ReviewTitle())) and ((OpportunityPolicy.default__.Judge((sums)[(place)[(((entries)[d_0_k_]).page).url]])) != (OpportunityPolicy.Action_ReviewTitle())):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def WrongClass(sums, place, entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(entries)):
            if (((entries)[d_0_k_]).action) != (OpportunityPolicy.default__.Judge((sums)[(place)[(((entries)[d_0_k_]).page).url]])):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def TellsAll(sums, entries):
        held: bool = False
        d_0_place_: _dafny.Map
        d_0_place_ = _dafny.Map({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(entries)):
            if ((((entries)[d_1_k_]).page).url) in (d_0_place_):
                held = False
                return held
            d_0_place_ = (d_0_place_).set((((entries)[d_1_k_]).page).url, d_1_k_)
            d_1_k_ = (d_1_k_) + (1)
        d_1_k_ = 0
        while (d_1_k_) < (len(sums)):
            d_2_url_: _dafny.Seq
            d_2_url_ = ((((sums)[d_1_k_]).first).address).plain
            if (d_2_url_) not in (d_0_place_):
                held = False
                return held
            d_3_at_: int
            d_3_at_ = (d_0_place_)[d_2_url_]
            d_1_k_ = (d_1_k_) + (1)
        held = True
        return held
        return held
    @staticmethod
    def OutOfOrder(entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 1
        while (d_0_k_) < (len(entries)):
            if not(OpportunityPolicy.default__.InOrder((entries)[(d_0_k_) - (1)], (entries)[d_0_k_])):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def Check(q, r):
        v: Verdict = Verdict.default()()
        if (not(OpportunityPolicy.default__.DaysValid((q).days))) or ((len((q).rows)) == (0)):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), -1)
            return v
        d_0_at_: int
        out0_: int
        out0_ = default__.InvalidRow((q).rows)
        d_0_at_ = out0_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out1_: int
        out1_ = default__.RepeatedUrl((q).rows)
        d_0_at_ = out1_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out2_: int
        out2_ = default__.SecondHost((q).rows)
        d_0_at_ = out2_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        d_1_sums_: _dafny.Seq
        out3_: _dafny.Seq
        out3_ = default__.Merged((q).rows)
        d_1_sums_ = out3_
        d_2_place_: _dafny.Map = _dafny.Map({})
        out4_: _dafny.Map
        out5_: int
        out4_, out5_ = default__.PlacesOf(d_1_sums_)
        d_2_place_ = out4_
        d_0_at_ = out5_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), -1)
            return v
        def lambda0_(exists_var_0_):
            d_3_i_: int = exists_var_0_
            return (((0) <= (d_3_i_)) and ((d_3_i_) < (len((q).days)))) and (not((((r).start) <= (((q).days)[d_3_i_])) and ((((q).days)[d_3_i_]) <= ((r).end))))
        if (((((r).start) not in ((q).days)) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).days)), False, lambda0_))) or (((r).end) != (((r).start) + (27)))) or (((r).end) >= ((q).asOf)):
            v = Verdict_Rejected(OpportunityPolicy.Rule_PeriodBound(), -1)
            return v
        out6_: int
        out6_ = default__.UnknownSource(d_1_sums_, d_2_place_, (r).entries)
        d_0_at_ = out6_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_SourceKept(), d_0_at_)
            return v
        out7_: int
        out7_ = default__.WrongTitle(d_1_sums_, d_2_place_, (r).entries)
        d_0_at_ = out7_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_TitleRule(), d_0_at_)
            return v
        out8_: int
        out8_ = default__.WrongClass(d_1_sums_, d_2_place_, (r).entries)
        d_0_at_ = out8_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ClassRule(), d_0_at_)
            return v
        if ((q).target).is_None:
            d_4_held_: bool
            out9_: bool
            out9_ = default__.TellsAll(d_1_sums_, (r).entries)
            d_4_held_ = out9_
            if not(d_4_held_):
                v = Verdict_Rejected(OpportunityPolicy.Rule_Complete(), -1)
                return v
        out10_: int
        out10_ = default__.OutOfOrder((r).entries)
        d_0_at_ = out10_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_Ordered(), d_0_at_)
            return v
        if (((q).target).is_Some) and (not((((len((r).entries)) == (1)) and ((((((r).entries)[0]).page).url) == (((q).target).value))) and (((((r).entries)[0]).action) == (OpportunityPolicy.Action_ReviewTitle())))):
            v = Verdict_Rejected(OpportunityPolicy.Rule_TargetRule(), -1)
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
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityChecker.Verdict.Rejected({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
