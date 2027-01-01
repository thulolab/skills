import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import AnswerTypes as AnswerTypes
import AnswerReport as AnswerReport
import AnswerRecord as AnswerRecord
import AnswerRules as AnswerRules
import AnswerDues as AnswerDues
import AnswerCounts as AnswerCounts
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Heard(rows, engine, prompt):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len(rows)))) and (((((rows)[d_0_i_]).slot).engine) == (engine))) and (((((rows)[d_0_i_]).slot).prompt) == (prompt))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(rows)), False, lambda0_)
    @staticmethod
    def Quiet(prompts, rows, engine):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (prompts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([]) if default__.Heard(rows, engine, ((prompts)[0]).id_) else _dafny.SeqWithoutIsStrInference([AnswerReport.Silence_Silence(engine, ((prompts)[0]).id_)])))
                    in0_ = _dafny.SeqWithoutIsStrInference((prompts)[1::])
                    in1_ = rows
                    in2_ = engine
                    prompts = in0_
                    rows = in1_
                    engine = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Silences(prompts, rows, cohorts):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (cohorts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (default__.Quiet(prompts, rows, ((cohorts)[0]).engine))
                    in0_ = prompts
                    in1_ = rows
                    in2_ = _dafny.SeqWithoutIsStrInference((cohorts)[1::])
                    prompts = in0_
                    rows = in1_
                    cohorts = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def BuyersHeard(q):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).captures)))) and (AnswerCounts.default__.Primary(((q).captures)[d_0_i_]))) and ((((((q).captures)[d_0_i_]).slot).prompt) in (((q).terms).buyers))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), False, lambda0_)
    @staticmethod
    def Bought(q, i):
        return ((((q).captures)[i]).clean) and ((((((q).captures)[i]).slot).prompt) in (((q).terms).buyers))
    @staticmethod
    def Ruled(settled, capture):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return ((((0) <= (d_0_k_)) and ((d_0_k_) < (len(settled)))) and ((((settled)[d_0_k_]).capture) == (capture))) and ((((settled)[d_0_k_]).measure) == (AnswerTypes.Measure_Recommended()))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(settled)), False, lambda0_)
    @staticmethod
    def Contested(q, i):
        return ((default__.Bought(q, i)) and (AnswerCounts.default__.Disputed((q).review, (((q).review).labels)[i], AnswerTypes.Measure_Recommended()))) and (not(default__.Ruled(((q).review).settled, (((q).captures)[i]).id_)))
    @staticmethod
    def BuyersSettled(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).captures)))) or (not(default__.Contested(q, d_0_i_)))
        return ((((q).terms).buyers) != (_dafny.SeqWithoutIsStrInference([]))) and (not ((len(((q).review).labels)) == (len((q).captures))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda0_)))
    @staticmethod
    def DoubtOf(q, rows, i):
        d_0_c_ = ((q).captures)[i]
        d_1_value_ = AnswerCounts.default__.Judged((q).review, (((q).review).labels)[i], AnswerTypes.Measure_Recommended())
        if not(default__.Bought(q, i)):
            return _dafny.SeqWithoutIsStrInference([])
        elif ((((d_0_c_).slot).sample) == (1)) and ((d_1_value_) == (AnswerTypes.Value_Unseen())):
            return _dafny.SeqWithoutIsStrInference([AnswerReport.Doubt_Doubt(((d_0_c_).slot).engine, ((d_0_c_).slot).prompt, (d_0_c_).id_, False)])
        elif (((((d_0_c_).slot).sample) != (1)) and ((d_1_value_) == (AnswerTypes.Value_No()))) and ((AnswerCounts.default__.Look(rows, ((d_0_c_).slot).engine, ((d_0_c_).slot).prompt, AnswerTypes.Measure_Recommended())) != (AnswerTypes.Value_No())):
            return _dafny.SeqWithoutIsStrInference([AnswerReport.Doubt_Doubt(((d_0_c_).slot).engine, ((d_0_c_).slot).prompt, (d_0_c_).id_, True)])
        elif True:
            return _dafny.SeqWithoutIsStrInference([])
    @staticmethod
    def Doubts(q, rows, n):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (n) == (0):
                    return (_dafny.SeqWithoutIsStrInference([])) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (default__.DoubtOf(q, rows, (n) - (1))) + (d_0___accumulator_)
                    in0_ = q
                    in1_ = rows
                    in2_ = (n) - (1)
                    q = in0_
                    rows = in1_
                    n = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Written(q):
        d_0_rows_ = AnswerCounts.default__.Rows(q, len((q).captures))
        return AnswerReport.Report_Report((q).prompts, (q).wrapper, (q).cohorts, AnswerCounts.default__.FirstDay((q).captures), AnswerCounts.default__.LastDay((q).captures), d_0_rows_, AnswerCounts.default__.Tallies((q).prompts, d_0_rows_, (q).cohorts), AnswerDues.default__.Losses(q, d_0_rows_), AnswerDues.default__.Spent((q).asks), (_dafny.SeqWithoutIsStrInference([]) if ((q).since).is_Nothing else AnswerCounts.default__.Shifts(q, d_0_rows_, ((q).since).report, (q).cohorts)), default__.Silences((q).prompts, d_0_rows_, (q).cohorts), default__.Doubts(q, d_0_rows_, len((q).captures)), len((q).facts), AnswerDues.default__.Waiting(q, (q).fixes))
