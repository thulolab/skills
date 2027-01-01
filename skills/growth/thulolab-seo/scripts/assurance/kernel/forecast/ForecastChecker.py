import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ForecastPolicy as ForecastPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def RepeatedLabel(series):
        at: int = int(0)
        d_0_seen_: _dafny.Set
        d_0_seen_ = _dafny.Set({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(series)):
            if (((series)[d_1_k_]).name) in (d_0_seen_):
                at = d_1_k_
                return at
            d_0_seen_ = (d_0_seen_) | (_dafny.Set({((series)[d_1_k_]).name}))
            d_1_k_ = (d_1_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def ReadingsSound(weekly, readings):
        sound: bool = False
        d_0_seen_: _dafny.Set
        d_0_seen_ = _dafny.Set({})
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(readings)):
            if ((not(((0) <= (((readings)[d_1_k_]).value)) and ((((readings)[d_1_k_]).value) <= (100)))) or ((((readings)[d_1_k_]).day) in (d_0_seen_))) or ((weekly) and ((_dafny.euclidian_modulus((((readings)[d_1_k_]).day) - (((readings)[0]).day), 7)) != (0))):
                sound = False
                return sound
            d_0_seen_ = (d_0_seen_) | (_dafny.Set({((readings)[d_1_k_]).day}))
            d_1_k_ = (d_1_k_) + (1)
        sound = True
        return sound
        return sound
    @staticmethod
    def BadSeries(weekly, series):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(series)):
            d_1_sound_: bool
            out0_: bool
            out0_ = default__.ReadingsSound(weekly, ((series)[d_0_k_]).readings)
            d_1_sound_ = out0_
            if ((len(((series)[d_0_k_]).name)) == (0)) or (not(d_1_sound_)):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def Collect(readings, month):
        found: _dafny.Seq = _dafny.Seq({})
        found = _dafny.SeqWithoutIsStrInference([])
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(readings)):
            if ((((readings)[d_0_k_]).month) == (month)) and ((((readings)[d_0_k_]).value) > (0)):
                found = (found) + (_dafny.SeqWithoutIsStrInference([((readings)[d_0_k_]).value]))
            d_0_k_ = (d_0_k_) + (1)
        return found
    @staticmethod
    def Look(s, month, need):
        rise: ForecastPolicy.Option = ForecastPolicy.Option.default()()
        d_0_before_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.Collect((s).readings, (month) - (1))
        d_0_before_ = out0_
        d_1_after_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = default__.Collect((s).readings, month)
        d_1_after_ = out1_
        rise = ForecastPolicy.default__.RiseFrom(month, d_0_before_, d_1_after_, need)
        return rise
    @staticmethod
    def Compare(s, target, need):
        rises: _dafny.Seq = _dafny.Seq({})
        gaps: _dafny.Seq = _dafny.Seq({})
        d_0_third_: ForecastPolicy.Option
        out0_: ForecastPolicy.Option
        out0_ = default__.Look(s, (target) - (36), need)
        d_0_third_ = out0_
        d_1_second_: ForecastPolicy.Option
        out1_: ForecastPolicy.Option
        out1_ = default__.Look(s, (target) - (24), need)
        d_1_second_ = out1_
        d_2_first_: ForecastPolicy.Option
        out2_: ForecastPolicy.Option
        out2_ = default__.Look(s, (target) - (12), need)
        d_2_first_ = out2_
        rises = ((ForecastPolicy.default__.Kept((target) - (36), d_0_third_)) + (ForecastPolicy.default__.Kept((target) - (24), d_1_second_))) + (ForecastPolicy.default__.Kept((target) - (12), d_2_first_))
        gaps = ((ForecastPolicy.default__.Gap((target) - (36), d_0_third_)) + (ForecastPolicy.default__.Gap((target) - (24), d_1_second_))) + (ForecastPolicy.default__.Gap((target) - (12), d_2_first_))
        return rises, gaps
    @staticmethod
    def JudgeRow(row, rises, gaps):
        broken: ForecastPolicy.Option = ForecastPolicy.Option.default()()
        if (((row).status) == (ForecastPolicy.Status_Candidate())) and ((ForecastPolicy.default__.Classify(rises)) != (ForecastPolicy.Status_Candidate())):
            broken = ForecastPolicy.Option_Some(ForecastPolicy.Rule_CandidateRule())
            return broken
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len(rises)))) and (not(ForecastPolicy.default__.LineFits(((row).history)[d_0_i_], (rises)[d_0_i_])))
        if (((len((row).history)) != (len(rises))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(rises)), False, lambda0_))) or (((row).missing) != (gaps)):
            broken = ForecastPolicy.Option_Some(ForecastPolicy.Rule_HistoryRule())
            return broken
        if (((row).status) != (ForecastPolicy.default__.Classify(rises))) or (((row).hits) != (ForecastPolicy.default__.Hits(rises))):
            broken = ForecastPolicy.Option_Some(ForecastPolicy.Rule_StatusRule())
            return broken
        if not(ForecastPolicy.default__.MiddleFits((row).middle, rises)):
            broken = ForecastPolicy.Option_Some(ForecastPolicy.Rule_MiddleRule())
            return broken
        broken = ForecastPolicy.Option_None()
        return broken
        return broken
    @staticmethod
    def Find(series, name):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(series)):
            if (((series)[d_0_k_]).name) == (name):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def OutOfOrder(rows):
        at: int = int(0)
        d_0_k_: int
        d_0_k_ = 1
        while (d_0_k_) < (len(rows)):
            if not(ForecastPolicy.default__.InOrder((rows)[(d_0_k_) - (1)], (rows)[d_0_k_])):
                at = d_0_k_
                return at
            d_0_k_ = (d_0_k_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def Check(q, r):
        v: Verdict = Verdict.default()()
        d_0_at_: int
        out0_: int
        out0_ = default__.BadSeries((q).weekly, (q).series)
        d_0_at_ = out0_
        if ((d_0_at_) != (-1)) or ((len((q).series)) == (0)):
            v = Verdict_Rejected(ForecastPolicy.Rule_ExportValid(), d_0_at_)
            return v
        out1_: int
        out1_ = default__.RepeatedLabel((q).series)
        d_0_at_ = out1_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(ForecastPolicy.Rule_ExportValid(), d_0_at_)
            return v
        if (((r).asOf) != ((q).asOf)) or (((r).target) != (((q).asOfMonth) + (1))):
            v = Verdict_Rejected(ForecastPolicy.Rule_MonthRule(), -1)
            return v
        if (_dafny.MultiSet(ForecastPolicy.default__.RowLabels((r).rows))) != (_dafny.MultiSet(ForecastPolicy.default__.Labels((q).series))):
            v = Verdict_Rejected(ForecastPolicy.Rule_Complete(), -1)
            return v
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len((r).rows)):
            d_2_j_: int
            out2_: int
            out2_ = default__.Find((q).series, (((r).rows)[d_1_k_]).name)
            d_2_j_ = out2_
            if (d_2_j_) != (-1):
                d_3_rises_: _dafny.Seq
                d_4_gaps_: _dafny.Seq
                out3_: _dafny.Seq
                out4_: _dafny.Seq
                out3_, out4_ = default__.Compare(((q).series)[d_2_j_], ((q).asOfMonth) + (1), ForecastPolicy.default__.Need((q).weekly))
                d_3_rises_ = out3_
                d_4_gaps_ = out4_
                d_5_broken_: ForecastPolicy.Option
                out5_: ForecastPolicy.Option
                out5_ = default__.JudgeRow(((r).rows)[d_1_k_], d_3_rises_, d_4_gaps_)
                d_5_broken_ = out5_
                if (d_5_broken_).is_Some:
                    v = Verdict_Rejected((d_5_broken_).value, d_1_k_)
                    return v
            d_1_k_ = (d_1_k_) + (1)
        out6_: int
        out6_ = default__.OutOfOrder((r).rows)
        d_0_at_ = out6_
        if (d_0_at_) != (-1):
            v = Verdict_Rejected(ForecastPolicy.Rule_Ordered(), d_0_at_)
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
        return f'ForecastChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastChecker.Verdict.Rejected({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
