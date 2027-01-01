import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReleasePolicy as ReleasePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Decide(gate, s, now):
        out: _dafny.Seq = _dafny.Seq({})
        w: ReleasePolicy.Waiting = ReleasePolicy.Waiting.default()()
        out = _dafny.SeqWithoutIsStrInference([ReleasePolicy.default__.Out(gate, (s)[d_0_i_], now) for d_0_i_ in range(len(s))])
        w = ReleasePolicy.Waiting_Nothing()
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(s)):
            if ReleasePolicy.default__.Broken((s)[d_1_i_]):
                rhs0_ = out
                rhs1_ = ReleasePolicy.Waiting_Unreadable(d_1_i_)
                out = rhs0_
                w = rhs1_
                return out, w
            if (ReleasePolicy.default__.Waits(gate, (s)[d_1_i_], now)) and (((w).is_Nothing) or (((w).day) < ((((s)[d_1_i_]).published).day))):
                w = ReleasePolicy.Waiting_Last((((s)[d_1_i_]).published).day)
            d_1_i_ = (d_1_i_) + (1)
        return out, w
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
    def Pace(s, perDay, perWeek):
        days: _dafny.Set = _dafny.Set({})
        weeks: _dafny.Set = _dafny.Set({})
        d_0_counts_: _dafny.Map
        d_1_groups_: _dafny.Map
        rhs0_ = _dafny.Map({})
        rhs1_ = _dafny.Map({})
        d_0_counts_ = rhs0_
        d_1_groups_ = rhs1_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(s)):
            d_3_p_: ReleasePolicy.Placed
            d_3_p_ = (s)[d_2_i_]
            if ((d_3_p_).place).is_Day:
                d_0_counts_ = (d_0_counts_).set(((d_3_p_).place).day, (default__.Count(d_0_counts_, ((d_3_p_).place).day)) + (1))
                d_1_groups_ = (d_1_groups_).set(ReleasePolicy.default__.Week(((d_3_p_).place).day), (default__.Groups(d_1_groups_, ReleasePolicy.default__.Week(((d_3_p_).place).day))) | (_dafny.Set({(d_3_p_).group})))
            d_2_i_ = (d_2_i_) + (1)
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in (d_0_counts_).keys.Elements:
                d_4_day_: int = compr_0_
                if ((d_4_day_) in (d_0_counts_)) and (((d_0_counts_)[d_4_day_]) > (perDay)):
                    coll0_ = coll0_.union(_dafny.Set([d_4_day_]))
            return _dafny.Set(coll0_)
        days = iife0_()
        def iife1_():
            coll1_ = _dafny.Set()
            compr_1_: int
            for compr_1_ in (d_1_groups_).keys.Elements:
                d_5_week_: int = compr_1_
                if ((d_5_week_) in (d_1_groups_)) and ((len((d_1_groups_)[d_5_week_])) > (perWeek)):
                    coll1_ = coll1_.union(_dafny.Set([d_5_week_]))
            return _dafny.Set(coll1_)
        weeks = iife1_()
        return days, weeks
