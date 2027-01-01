import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
import TaskPolicy as TaskPolicy
import WorkPolicy as WorkPolicy
import SourcePolicy as SourcePolicy
import PagePolicy as PagePolicy
import LinkPolicy as LinkPolicy
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
import IndexLossAnswers as IndexLossAnswers
import IndexLossPolicy as IndexLossPolicy
import WatchPolicy as WatchPolicy
import ScorecardBoard as ScorecardBoard
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def ScoreHolds(c, built):
        if built:
            return (((c).told).is_Some) and (ScorePolicy.default__.SameGrade(((c).told).value, ScorePolicy.default__.GradeOf((c).checks, ScorePolicy.Scope_Everywhere())))
        elif True:
            return ((c).told).is_None
    @staticmethod
    def Typed(types):
        d_0___accumulator_ = _dafny.Set({})
        while True:
            with _dafny.label():
                if (len(types)) == (0):
                    return (_dafny.Set({})) | (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (((types)[(len(types)) - (1)]).scope) | (d_0___accumulator_)
                    in0_ = _dafny.SeqWithoutIsStrInference((types)[:(len(types)) - (1):])
                    types = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def TypesHold(c, built):
        pat_let_tv0_ = c
        pat_let_tv1_ = c
        pat_let_tv2_ = c
        if not(built):
            return (len((c).types)) == (0)
        elif True:
            def lambda0_(forall_var_0_):
                d_0_i_: int = forall_var_0_
                return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).types)))) or (ScorePolicy.default__.SameGrade((((c).types)[d_0_i_]).told, ScorePolicy.default__.GradeOf((c).checks, ScorePolicy.Scope_Only((((c).types)[d_0_i_]).scope))))
            def iife0_(_pat_let2_0):
                def iife1_(d_1_typed_):
                    def lambda1_(forall_var_1_):
                        d_2_k_: int = forall_var_1_
                        return not (((0) <= (d_2_k_)) and ((d_2_k_) < (len((pat_let_tv1_).checks)))) or (((((pat_let_tv2_).checks)[d_2_k_]).eligible).issubset(d_1_typed_))
                    return _dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).checks)), True, lambda1_)
                return iife1_(_pat_let2_0)
            return (_dafny.quantifier(_dafny.IntegerRange(0, len((c).types)), True, lambda0_)) and (iife0_(default__.Typed((c).types)))
    @staticmethod
    def ChangeHolds(c, built):
        if not(built):
            return ((c).change) == (ScorePolicy.default__.Nothing)
        elif True:
            def lambda0_(forall_var_0_):
                d_0_i_: int = forall_var_0_
                return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).types)))) or (ScorePolicy.default__.Agrees((((c).types)[d_0_i_]).matched, (ScorePolicy.default__.ChangeOf((c).earlier, (c).checks, ScorePolicy.Scope_Only((((c).types)[d_0_i_]).still))).matched))
            return (ScorePolicy.default__.SameChange((c).change, ScorePolicy.default__.ChangeOf((c).earlier, (c).checks, ScorePolicy.Scope_Everywhere()))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((c).types)), True, lambda0_))
    @staticmethod
    def SiteOf(b):
        return TaskPolicy.Site_Site(((b).technical).checks, ((b).content).checks, (b).built, (b).priority, (b).table)
    @staticmethod
    def GainsHold(b):
        pat_let_tv0_ = b
        pat_let_tv1_ = b
        pat_let_tv2_ = b
        pat_let_tv3_ = b
        d_0_site_ = default__.SiteOf(b)
        d_1_technical_ = ScorePolicy.default__.Ready(((b).technical).checks)
        d_2_content_ = ScorePolicy.default__.Ready(((b).content).checks)
        def lambda0_(forall_var_0_):
            d_3_i_: int = forall_var_0_
            return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((b).tasks)))) or (TaskPolicy.default__.SameGains((((b).tasks)[d_3_i_]).gains, TaskPolicy.default__.GainsWith(d_0_site_, d_1_technical_, d_2_content_, (((b).tasks)[d_3_i_]).findings)))
        def lambda1_(forall_var_1_):
            def iife0_(_pat_let3_0):
                def iife1_(d_5_ids_):
                    return (ScorePolicy.default__.Agrees(((((pat_let_tv0_).batches)[d_4_i_]).told).technical, ScorePolicy.default__.GainWhen(d_1_technical_, ((pat_let_tv1_).technical).checks, d_5_ids_))) and (ScorePolicy.default__.Agrees(((((pat_let_tv2_).batches)[d_4_i_]).told).content, ScorePolicy.default__.GainWhen(d_2_content_, ((pat_let_tv3_).content).checks, d_5_ids_)))
                return iife1_(_pat_let3_0)
            d_4_i_: int = forall_var_1_
            return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len((b).batches)))) or (iife0_(TaskPolicy.default__.Ids((((b).batches)[d_4_i_]).findings)))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len((b).tasks)), True, lambda0_)) and (not (not((b).built)) or ((len((b).batches)) == (0)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((b).batches)), True, lambda1_))
    @staticmethod
    def PagesHold(p):
        return not (((p).is_Some) and ((((p).value).pages).is_Some)) or (PagePolicy.default__.PagesFit(((p).value).feed, (((p).value).pages).value))
    @staticmethod
    def FeedIn(p):
        if (p).is_Some:
            return ScorePolicy.Option_Some(((p).value).feed)
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def Counting(b):
        if (((((b).counted) and (((b).search).is_Some)) and (((((b).search).value).pages).is_Some)) and (((((((b).search).value).feed).now).pages).is_Some)) and (((((((b).search).value).feed).before).pages).is_Some):
            return (((((b).search).value).pages).value).rows
        elif True:
            return _dafny.SeqWithoutIsStrInference([])
