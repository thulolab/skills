import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import SchedulePolicy as SchedulePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Count(days, day):
        if (day) in (days):
            return (days)[day]
        elif True:
            return 0
    @staticmethod
    def Groups(weeks, week):
        if (week) in (weeks):
            return (weeks)[week]
        elif True:
            return _dafny.Set({})
    @staticmethod
    def Split(m, s):
        picked: _dafny.Seq = _dafny.Seq({})
        standing: _dafny.Seq = _dafny.Seq({})
        rhs0_ = _dafny.SeqWithoutIsStrInference([])
        rhs1_ = _dafny.SeqWithoutIsStrInference([])
        picked = rhs0_
        standing = rhs1_
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(s)):
            if SchedulePolicy.default__.Chosen(m, (s)[d_0_i_]):
                picked = (picked) + (_dafny.SeqWithoutIsStrInference([(s)[d_0_i_]]))
            elif (((s)[d_0_i_]).slot).is_Dated:
                standing = (standing) + (_dafny.SeqWithoutIsStrInference([SchedulePolicy.Placed_Placed(SchedulePolicy.default__.Names((s)[d_0_i_]), (((s)[d_0_i_]).slot).day)]))
            d_0_i_ = (d_0_i_) + (1)
        return picked, standing
    @staticmethod
    def Tally(s):
        days: _dafny.Map = _dafny.Map({})
        weeks: _dafny.Map = _dafny.Map({})
        rhs0_ = _dafny.Map({})
        rhs1_ = _dafny.Map({})
        days = rhs0_
        weeks = rhs1_
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(s)):
            d_1_p_: SchedulePolicy.Placed
            d_1_p_ = (s)[d_0_i_]
            days = (days).set((d_1_p_).day, (default__.Count(days, (d_1_p_).day)) + (1))
            weeks = (weeks).set(SchedulePolicy.default__.Week((d_1_p_).day), (default__.Groups(weeks, SchedulePolicy.default__.Week((d_1_p_).day))) | (_dafny.Set({(d_1_p_).names})))
            d_0_i_ = (d_0_i_) + (1)
        return days, weeks
    @staticmethod
    def CheckInput(q, m):
        v: Verdict = Verdict.default()()
        if (((q).perDay) < (1)) or (((q).perWeek) < (1)):
            v = Verdict_Rejected(SchedulePolicy.Rule_LimitsPositive(), 0)
            return v
        d_0_files_: _dafny.Set
        d_1_at_: _dafny.Map
        rhs0_ = _dafny.Set({})
        rhs1_ = _dafny.Map({})
        d_0_files_ = rhs0_
        d_1_at_ = rhs1_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len((q).articles)):
            d_3_a_: SchedulePolicy.Article
            d_3_a_ = ((q).articles)[d_2_i_]
            if (((d_3_a_).file) in (d_0_files_)) or (((d_3_a_).path) in (d_1_at_)):
                v = Verdict_Rejected(SchedulePolicy.Rule_PagesDistinct(), d_2_i_)
                return v
            rhs2_ = (d_0_files_) | (_dafny.Set({(d_3_a_).file}))
            rhs3_ = (d_1_at_).set((d_3_a_).path, d_2_i_)
            d_0_files_ = rhs2_
            d_1_at_ = rhs3_
            d_2_i_ = (d_2_i_) + (1)
        if ((SchedulePolicy.default__.First(m)) <= ((q).today)) or (((m).is_Shift) and (((((m).days) == (0)) or (((m).days) < ((0) - (SchedulePolicy.default__.Horizon)))) or (((m).days) > (SchedulePolicy.default__.Horizon)))):
            v = Verdict_Rejected(SchedulePolicy.Rule_MoveValid(), SchedulePolicy.default__.First(m))
            return v
        d_2_i_ = 0
        while (d_2_i_) < (len((q).articles)):
            d_4_a_: SchedulePolicy.Article
            d_4_a_ = ((q).articles)[d_2_i_]
            def lambda0_(exists_var_0_):
                d_5_name_: _dafny.Seq = exists_var_0_
                return ((((d_5_name_) in (SchedulePolicy.default__.Names(d_4_a_))) and ((d_5_name_) in (d_1_at_))) and ((SchedulePolicy.default__.Scoped(m, d_4_a_)) or (SchedulePolicy.default__.Scoped(m, ((q).articles)[(d_1_at_)[d_5_name_]])))) and ((SchedulePolicy.default__.Names(d_4_a_)) != (SchedulePolicy.default__.Names(((q).articles)[(d_1_at_)[d_5_name_]])))
            if _dafny.quantifier((SchedulePolicy.default__.Names(d_4_a_)).Elements, False, lambda0_):
                v = Verdict_Rejected(SchedulePolicy.Rule_AlternatesAgree(), d_2_i_)
                return v
            d_2_i_ = (d_2_i_) + (1)
        d_2_i_ = 0
        while (d_2_i_) < (len((q).articles)):
            d_6_a_: SchedulePolicy.Article
            d_6_a_ = ((q).articles)[d_2_i_]
            def lambda1_(exists_var_1_):
                d_7_name_: _dafny.Seq = exists_var_1_
                return (((d_7_name_) in (SchedulePolicy.default__.Names(d_6_a_))) and ((d_7_name_) not in ((q).routes))) and ((d_7_name_) not in (d_1_at_))
            if (SchedulePolicy.default__.Chosen(m, d_6_a_)) and (_dafny.quantifier((SchedulePolicy.default__.Names(d_6_a_)).Elements, False, lambda1_)):
                v = Verdict_Rejected(SchedulePolicy.Rule_AlternatesKnown(), d_2_i_)
                return v
            d_2_i_ = (d_2_i_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def CheckEntries(q, m, entries, picked):
        v: Verdict = Verdict.default()()
        if (len(entries)) != (len(picked)):
            v = Verdict_Rejected(SchedulePolicy.Rule_EachOnce(), 0)
            return v
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(entries)):
            if ((((entries)[d_0_i_]).file) != (((picked)[d_0_i_]).file)) or ((((entries)[d_0_i_]).path) != (((picked)[d_0_i_]).path)):
                v = Verdict_Rejected(SchedulePolicy.Rule_EachOnce(), d_0_i_)
                return v
            d_0_i_ = (d_0_i_) + (1)
        d_0_i_ = 0
        while (d_0_i_) < (len(entries)):
            if not(SchedulePolicy.default__.DayFits(m, (picked)[d_0_i_], ((entries)[d_0_i_]).day)):
                v = Verdict_Rejected(SchedulePolicy.Rule_DaysRight(), d_0_i_)
                return v
            d_0_i_ = (d_0_i_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def CheckTogether(from_, landing, standing):
        at: int = int(0)
        d_0_days_: _dafny.Map
        d_0_days_ = _dafny.Map({})
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(landing)):
            d_2_l_: SchedulePolicy.Placed
            d_2_l_ = (landing)[d_1_i_]
            if (((d_2_l_).names) in (d_0_days_)) and (((d_0_days_)[(d_2_l_).names]) != ((d_2_l_).day)):
                d_3_j_: int
                with _dafny.label("_ASSIGN_SUCH_THAT_d_0"):
                    assign_such_that_0_: int
                    for assign_such_that_0_ in _dafny.IntegerRange(0, d_1_i_):
                        d_3_j_ = assign_such_that_0_
                        if (((0) <= (d_3_j_)) and ((d_3_j_) < (d_1_i_))) and (((landing)[d_3_j_]) == (SchedulePolicy.Placed_Placed((d_2_l_).names, (d_0_days_)[(d_2_l_).names]))):
                            raise _dafny.Break("_ASSIGN_SUCH_THAT_d_0")
                    raise Exception("assign-such-that search produced no value")
                    pass
                at = d_1_i_
                return at
            d_0_days_ = (d_0_days_).set((d_2_l_).names, (d_2_l_).day)
            d_1_i_ = (d_1_i_) + (1)
        d_1_i_ = 0
        while (d_1_i_) < (len(standing)):
            d_4_p_: SchedulePolicy.Placed
            d_4_p_ = (standing)[d_1_i_]
            if ((((d_4_p_).names) in (d_0_days_)) and (((d_4_p_).day) >= (from_))) and (((d_0_days_)[(d_4_p_).names]) != ((d_4_p_).day)):
                d_5_j_: int
                with _dafny.label("_ASSIGN_SUCH_THAT_d_1"):
                    assign_such_that_1_: int
                    for assign_such_that_1_ in _dafny.IntegerRange(0, len(landing)):
                        d_5_j_ = assign_such_that_1_
                        if (((0) <= (d_5_j_)) and ((d_5_j_) < (len(landing)))) and (((landing)[d_5_j_]) == (SchedulePolicy.Placed_Placed((d_4_p_).names, (d_0_days_)[(d_4_p_).names]))):
                            raise _dafny.Break("_ASSIGN_SUCH_THAT_d_1")
                    raise Exception("assign-such-that search produced no value")
                    pass
                at = d_1_i_
                return at
            d_1_i_ = (d_1_i_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def CheckOrder(landing, standing):
        at: int = int(0)
        if (standing) == (_dafny.SeqWithoutIsStrInference([])):
            at = -1
            return at
        d_0_latest_: SchedulePolicy.Placed
        d_0_latest_ = (standing)[0]
        d_1_i_: int
        d_1_i_ = 1
        while (d_1_i_) < (len(standing)):
            if (((standing)[d_1_i_]).day) > ((d_0_latest_).day):
                d_0_latest_ = (standing)[d_1_i_]
            d_1_i_ = (d_1_i_) + (1)
        d_1_i_ = 0
        while (d_1_i_) < (len(landing)):
            if (((landing)[d_1_i_]).day) < ((d_0_latest_).day):
                at = d_1_i_
                return at
            d_1_i_ = (d_1_i_) + (1)
        at = -1
        return at
        return at
    @staticmethod
    def CheckLimits(q, m, entries, all_):
        v: Verdict = Verdict.default()()
        d_0_days_: _dafny.Map
        d_1_weeks_: _dafny.Map
        out0_: _dafny.Map
        out1_: _dafny.Map
        out0_, out1_ = default__.Tally(all_)
        d_0_days_ = out0_
        d_1_weeks_ = out1_
        def lambda0_(exists_var_0_):
            d_2_day_: int = exists_var_0_
            return (((d_2_day_) in (d_0_days_)) and ((d_2_day_) >= (SchedulePolicy.default__.First(m)))) and (((d_0_days_)[d_2_day_]) > ((q).perDay))
        if _dafny.quantifier((d_0_days_).keys.Elements, False, lambda0_):
            d_3_day_: int
            with _dafny.label("_ASSIGN_SUCH_THAT_d_0"):
                assign_such_that_0_: int
                for assign_such_that_0_ in (d_0_days_).keys.Elements:
                    d_3_day_ = assign_such_that_0_
                    if (((d_3_day_) in (d_0_days_)) and ((d_3_day_) >= (SchedulePolicy.default__.First(m)))) and (((d_0_days_)[d_3_day_]) > ((q).perDay)):
                        raise _dafny.Break("_ASSIGN_SUCH_THAT_d_0")
                raise Exception("assign-such-that search produced no value")
                pass
            v = Verdict_Rejected(SchedulePolicy.Rule_DayLimit(), d_3_day_)
            return v
        def lambda1_(exists_var_1_):
            d_4_week_: int = exists_var_1_
            return (((d_4_week_) in (d_1_weeks_)) and ((d_4_week_) >= (SchedulePolicy.default__.Week(SchedulePolicy.default__.First(m))))) and ((len((d_1_weeks_)[d_4_week_])) > ((q).perWeek))
        if _dafny.quantifier((d_1_weeks_).keys.Elements, False, lambda1_):
            d_5_week_: int
            with _dafny.label("_ASSIGN_SUCH_THAT_d_1"):
                assign_such_that_1_: int
                for assign_such_that_1_ in (d_1_weeks_).keys.Elements:
                    d_5_week_ = assign_such_that_1_
                    if (((d_5_week_) in (d_1_weeks_)) and ((d_5_week_) >= (SchedulePolicy.default__.Week(SchedulePolicy.default__.First(m))))) and ((len((d_1_weeks_)[d_5_week_])) > ((q).perWeek)):
                        raise _dafny.Break("_ASSIGN_SUCH_THAT_d_1")
                raise Exception("assign-such-that search produced no value")
                pass
            v = Verdict_Rejected(SchedulePolicy.Rule_WeekLimit(), d_5_week_)
            return v
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def Check(q, m, entries):
        v: Verdict = Verdict.default()()
        out0_: Verdict
        out0_ = default__.CheckInput(q, m)
        v = out0_
        if (v).is_Rejected:
            return v
        d_0_picked_: _dafny.Seq
        d_1_standing_: _dafny.Seq
        out1_: _dafny.Seq
        out2_: _dafny.Seq
        out1_, out2_ = default__.Split(m, (q).articles)
        d_0_picked_ = out1_
        d_1_standing_ = out2_
        out3_: Verdict
        out3_ = default__.CheckEntries(q, m, entries, d_0_picked_)
        v = out3_
        if (v).is_Rejected:
            return v
        d_2_landing_: _dafny.Seq
        d_2_landing_ = SchedulePolicy.default__.Landing(d_0_picked_, entries)
        if (m).is_Fill:
            d_3_apart_: int
            out4_: int
            out4_ = default__.CheckTogether((m).from_, d_2_landing_, d_1_standing_)
            d_3_apart_ = out4_
            if (d_3_apart_) != (-1):
                v = Verdict_Rejected(SchedulePolicy.Rule_Together(), d_3_apart_)
                return v
        elif True:
            d_4_passing_: int
            out5_: int
            out5_ = default__.CheckOrder(d_2_landing_, d_1_standing_)
            d_4_passing_ = out5_
            if (d_4_passing_) != (-1):
                v = Verdict_Rejected(SchedulePolicy.Rule_OrderKept(), d_4_passing_)
                return v
        out6_: Verdict
        out6_ = default__.CheckLimits(q, m, entries, (d_1_standing_) + (d_2_landing_))
        v = out6_
        if (v).is_Rejected:
            return v
        return v
    @_dafny.classproperty
    def InputRules(instance):
        return _dafny.Set({SchedulePolicy.Rule_LimitsPositive(), SchedulePolicy.Rule_PagesDistinct(), SchedulePolicy.Rule_MoveValid(), SchedulePolicy.Rule_AlternatesAgree(), SchedulePolicy.Rule_AlternatesKnown()})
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
        return f'ScheduleChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScheduleChecker.Verdict.Rejected({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
