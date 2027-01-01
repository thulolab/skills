import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import OpportunityPolicy as OpportunityPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def RepeatedUrl(pages):
        at: int = int(0)
        d_0_seen_: _dafny.Set
        d_0_seen_ = _dafny.Set({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(pages)):
            if (((pages)[d_1_k_]).url) in (d_0_seen_):
                at = d_1_k_
                return at
            d_0_seen_ = (d_0_seen_) | (_dafny.Set({((pages)[d_1_k_]).url}))
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def SecondSpelling(pages):
        at: int = int(0)
        d_0_seen_: _dafny.Set
        d_0_seen_ = _dafny.Set({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(pages)):
            if ((((pages)[d_1_k_]).address).page) in (d_0_seen_):
                at = d_1_k_
                return at
            d_0_seen_ = (d_0_seen_) | (_dafny.Set({(((pages)[d_1_k_]).address).page}))
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def SecondHost(pages):
        at: int = int(0)
        d_0_host_: _dafny.Map
        d_0_host_ = _dafny.Map({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(pages)):
            d_2_at_: OpportunityPolicy.Address
            d_2_at_ = ((pages)[d_1_k_]).address
            if (((d_2_at_).bare) in (d_0_host_)) and (((d_0_host_)[(d_2_at_).bare]) != ((d_2_at_).host)):
                at = d_1_k_
                return at
            d_0_host_ = (d_0_host_).set((d_2_at_).bare, (d_2_at_).host)
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def InvalidPage(pages):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(pages)):
            if not(OpportunityPolicy.default__.PageValid((pages)[d_0_k_])):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def UnknownSource(pages, entries):
        at: int = int(0)
        d_0_known_: _dafny.Set
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: OpportunityPolicy.Page
            for compr_0_ in (pages).Elements:
                d_1_p_: OpportunityPolicy.Page = compr_0_
                if (d_1_p_) in (pages):
                    coll0_ = coll0_.union(_dafny.Set([d_1_p_]))
            return _dafny.Set(coll0_)
        d_0_known_ = iife0_()
        d_2_k_: int
        d_2_k_ = 0
        while (d_2_k_) < (len(entries)):
            if (((entries)[d_2_k_]).page) not in (d_0_known_):
                at = d_2_k_
                return at
            d_2_k_ = (d_2_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def WrongTitle(entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(entries)):
            if ((((entries)[d_0_k_]).action) == (OpportunityPolicy.Action_ReviewTitle())) and ((OpportunityPolicy.default__.Classify(((entries)[d_0_k_]).page)) != (OpportunityPolicy.Action_ReviewTitle())):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def WrongClass(entries):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(entries)):
            if (((entries)[d_0_k_]).action) != (OpportunityPolicy.default__.Classify(((entries)[d_0_k_]).page)):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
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
        if (not(OpportunityPolicy.default__.DaysValid((q).days))) or ((len((q).pages)) == (0)):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), -1)
            return v
        d_0_at_: int
        out0_: int
        out0_ = default__.InvalidPage((q).pages)
        d_0_at_ = out0_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out1_: int
        out1_ = default__.RepeatedUrl((q).pages)
        d_0_at_ = out1_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out2_: int
        out2_ = default__.SecondSpelling((q).pages)
        d_0_at_ = out2_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out3_: int
        out3_ = default__.SecondHost((q).pages)
        d_0_at_ = out3_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ExportValid(), d_0_at_)
            return v
        def lambda0_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).days)))) and (not((((r).start) <= (((q).days)[d_1_i_])) and ((((q).days)[d_1_i_]) <= ((r).end))))
        if (((((r).start) not in ((q).days)) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).days)), False, lambda0_))) or (((r).end) != (((r).start) + (27)))) or (((r).end) >= ((q).asOf)):
            v = Verdict_Rejected(OpportunityPolicy.Rule_PeriodBound(), -1)
            return v
        out4_: int
        out4_ = default__.UnknownSource((q).pages, (r).entries)
        d_0_at_ = out4_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_SourceKept(), d_0_at_)
            return v
        out5_: int
        out5_ = default__.WrongTitle((r).entries)
        d_0_at_ = out5_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_TitleRule(), d_0_at_)
            return v
        out6_: int
        out6_ = default__.WrongClass((r).entries)
        d_0_at_ = out6_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(OpportunityPolicy.Rule_ClassRule(), d_0_at_)
            return v
        if (((q).target).is_None) and ((_dafny.MultiSet(OpportunityPolicy.default__.PagesOf((r).entries))) != (_dafny.MultiSet((q).pages))):
            v = Verdict_Rejected(OpportunityPolicy.Rule_Complete(), -1)
            return v
        out7_: int
        out7_ = default__.OutOfOrder((r).entries)
        d_0_at_ = out7_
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
