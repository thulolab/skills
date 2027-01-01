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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def First(l, m):
        if (m) == (AnswerTypes.Measure_Named()):
            return (l).named
        elif True:
            return (l).recommended
    @staticmethod
    def Other(k, m):
        if (m) == (AnswerTypes.Measure_Named()):
            return (k).named
        elif True:
            return (k).recommended
    @staticmethod
    def Disputed(v, l, m):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((((0) <= (d_0_i_)) and ((d_0_i_) < (len((v).seconds)))) and (((((v).seconds)[d_0_i_]).capture) == ((l).capture))) and (((((v).seconds)[d_0_i_]).reader) != ((v).reader))) and ((default__.Other(((v).seconds)[d_0_i_], m)) != (default__.First(l, m)))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((v).seconds)), False, lambda0_)
    @staticmethod
    def Ruling(settled, capture, m):
        while True:
            with _dafny.label():
                if (settled) == (_dafny.SeqWithoutIsStrInference([])):
                    return AnswerTypes.Value_Unseen()
                elif ((((settled)[0]).capture) == (capture)) and ((((settled)[0]).measure) == (m)):
                    return ((settled)[0]).value
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((settled)[1::])
                    in1_ = capture
                    in2_ = m
                    settled = in0_
                    capture = in1_
                    m = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Judged(v, l, m):
        if default__.Disputed(v, l, m):
            return default__.Ruling((v).settled, (l).capture, m)
        elif True:
            return default__.First(l, m)
    @staticmethod
    def Found(c):
        if (c).ownFound:
            return AnswerTypes.Value_Yes()
        elif (c).traceWhole:
            return AnswerTypes.Value_No()
        elif True:
            return AnswerTypes.Value_Unseen()
    @staticmethod
    def Linked(c):
        if not((c).linksRead):
            return AnswerTypes.Value_Unseen()
        elif (c).ownLinked:
            return AnswerTypes.Value_Yes()
        elif True:
            return AnswerTypes.Value_No()
    @staticmethod
    def ValuesOf(q, i):
        d_0_c_ = ((q).captures)[i]
        d_1_l_ = (((q).review).labels)[i]
        return _dafny.SeqWithoutIsStrInference([default__.Found(d_0_c_), default__.Linked(d_0_c_), default__.Judged((q).review, d_1_l_, AnswerTypes.Measure_Named()), default__.Judged((q).review, d_1_l_, AnswerTypes.Measure_Recommended())])
    @staticmethod
    def Primary(c):
        return ((((c).slot).sample) == (1)) and ((c).clean)
    @staticmethod
    def Rows(q, n):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (n) == (0):
                    return (_dafny.SeqWithoutIsStrInference([])) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = ((_dafny.SeqWithoutIsStrInference([AnswerReport.Row_Row((((q).captures)[(n) - (1)]).slot, (((q).captures)[(n) - (1)]).id_, default__.ValuesOf(q, (n) - (1)))]) if default__.Primary(((q).captures)[(n) - (1)]) else _dafny.SeqWithoutIsStrInference([]))) + (d_0___accumulator_)
                    in0_ = q
                    in1_ = (n) - (1)
                    q = in0_
                    n = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Index(m):
        source0_ = m
        if True:
            if source0_.is_Retrieved:
                return 0
        if True:
            if source0_.is_Cited:
                return 1
        if True:
            if source0_.is_Named:
                return 2
        if True:
            return 3
    @staticmethod
    def Look(rows, engine, prompt, m):
        while True:
            with _dafny.label():
                if (rows) == (_dafny.SeqWithoutIsStrInference([])):
                    return AnswerTypes.Value_Unseen()
                elif ((((((rows)[0]).slot).engine) == (engine)) and (((((rows)[0]).slot).prompt) == (prompt))) and ((len(((rows)[0]).values)) == (4)):
                    return (((rows)[0]).values)[default__.Index(m)]
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((rows)[1::])
                    in1_ = engine
                    in2_ = prompt
                    in3_ = m
                    rows = in0_
                    engine = in1_
                    prompt = in2_
                    m = in3_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Votes(prompts, rows, engine, branded, m, value):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (prompts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if ((((prompts)[0]).branded) == (branded)) and ((default__.Look(rows, engine, ((prompts)[0]).id_, m)) == (value)) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((prompts)[1::])
                    in1_ = rows
                    in2_ = engine
                    in3_ = branded
                    in4_ = m
                    in5_ = value
                    prompts = in0_
                    rows = in1_
                    engine = in2_
                    branded = in3_
                    m = in4_
                    value = in5_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def TallyOf(prompts, rows, engine, branded, m):
        return AnswerReport.Tally_Tally(engine, branded, m, default__.Votes(prompts, rows, engine, branded, m, AnswerTypes.Value_Yes()), default__.Votes(prompts, rows, engine, branded, m, AnswerTypes.Value_No()), default__.Votes(prompts, rows, engine, branded, m, AnswerTypes.Value_Unseen()))
    @staticmethod
    def Half(prompts, rows, engine, branded):
        return _dafny.SeqWithoutIsStrInference([default__.TallyOf(prompts, rows, engine, branded, AnswerTypes.Measure_Retrieved()), default__.TallyOf(prompts, rows, engine, branded, AnswerTypes.Measure_Cited()), default__.TallyOf(prompts, rows, engine, branded, AnswerTypes.Measure_Named()), default__.TallyOf(prompts, rows, engine, branded, AnswerTypes.Measure_Recommended())])
    @staticmethod
    def Tallies(prompts, rows, cohorts):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (cohorts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((default__.Half(prompts, rows, ((cohorts)[0]).engine, False)) + (default__.Half(prompts, rows, ((cohorts)[0]).engine, True)))
                    in0_ = prompts
                    in1_ = rows
                    in2_ = _dafny.SeqWithoutIsStrInference((cohorts)[1::])
                    prompts = in0_
                    rows = in1_
                    cohorts = in2_
                    raise _dafny.TailCall()
                break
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
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).captures)))) and (default__.Primary(((q).captures)[d_0_i_]))) and ((((((q).captures)[d_0_i_]).slot).prompt) in (((q).terms).buyers))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), False, lambda0_)
    @staticmethod
    def CohortOf(cohorts, engine):
        while True:
            with _dafny.label():
                if (cohorts) == (_dafny.SeqWithoutIsStrInference([])):
                    return _dafny.SeqWithoutIsStrInference([])
                elif (((cohorts)[0]).engine) == (engine):
                    return _dafny.SeqWithoutIsStrInference([(cohorts)[0]])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((cohorts)[1::])
                    in1_ = engine
                    cohorts = in0_
                    engine = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Blocked(q, r, c):
        if (((q).prompts) != ((r).prompts)) or (((q).wrapper) != ((r).wrapper)):
            return AnswerReport.Obstacle_Prompts()
        elif True:
            d_0_then___ = default__.CohortOf((r).cohorts, (c).engine)
            if (d_0_then___) == (_dafny.SeqWithoutIsStrInference([])):
                return AnswerReport.Obstacle_NewEngine()
            elif (((d_0_then___)[0]).setting) != ((c).setting):
                return AnswerReport.Obstacle_Settings()
            elif (((d_0_then___)[0]).models) != ((c).models):
                return AnswerReport.Obstacle_Model()
            elif True:
                return AnswerReport.Obstacle_None()
    @staticmethod
    def Both(prompts, rows, past, engine, m, before, after):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (prompts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if ((not(((prompts)[0]).branded)) and ((default__.Look(past, engine, ((prompts)[0]).id_, m)) == (before))) and ((default__.Look(rows, engine, ((prompts)[0]).id_, m)) == (after)) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((prompts)[1::])
                    in1_ = rows
                    in2_ = past
                    in3_ = engine
                    in4_ = m
                    in5_ = before
                    in6_ = after
                    prompts = in0_
                    rows = in1_
                    past = in2_
                    engine = in3_
                    m = in4_
                    before = in5_
                    after = in6_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def MoveOf(prompts, rows, past, engine, m):
        d_0_yy_ = default__.Both(prompts, rows, past, engine, m, AnswerTypes.Value_Yes(), AnswerTypes.Value_Yes())
        d_1_nn_ = default__.Both(prompts, rows, past, engine, m, AnswerTypes.Value_No(), AnswerTypes.Value_No())
        d_2_gained_ = default__.Both(prompts, rows, past, engine, m, AnswerTypes.Value_No(), AnswerTypes.Value_Yes())
        d_3_lost_ = default__.Both(prompts, rows, past, engine, m, AnswerTypes.Value_Yes(), AnswerTypes.Value_No())
        return AnswerReport.Move_Move(m, (((d_0_yy_) + (d_1_nn_)) + (d_2_gained_)) + (d_3_lost_), (d_0_yy_) + (d_3_lost_), (d_0_yy_) + (d_2_gained_), d_2_gained_, d_3_lost_)
    @staticmethod
    def ShiftOf(q, rows, r, c):
        d_0_why_ = default__.Blocked(q, r, c)
        return AnswerReport.Shift_Shift((c).engine, d_0_why_, (_dafny.SeqWithoutIsStrInference([]) if (d_0_why_) != (AnswerReport.Obstacle_None()) else _dafny.SeqWithoutIsStrInference([default__.MoveOf((q).prompts, rows, (r).rows, (c).engine, AnswerTypes.Measure_Retrieved()), default__.MoveOf((q).prompts, rows, (r).rows, (c).engine, AnswerTypes.Measure_Cited()), default__.MoveOf((q).prompts, rows, (r).rows, (c).engine, AnswerTypes.Measure_Named()), default__.MoveOf((q).prompts, rows, (r).rows, (c).engine, AnswerTypes.Measure_Recommended())])))
    @staticmethod
    def Shifts(q, rows, r, cohorts):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (cohorts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([default__.ShiftOf(q, rows, r, (cohorts)[0])]))
                    in0_ = q
                    in1_ = rows
                    in2_ = r
                    in3_ = _dafny.SeqWithoutIsStrInference((cohorts)[1::])
                    q = in0_
                    rows = in1_
                    r = in2_
                    cohorts = in3_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def EarlierApart(q, rows):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (len(rows)))) and (((0) <= (d_1_j_)) and ((d_1_j_) < (len((((q).since).report).rows))))) or ((((rows)[d_0_i_]).capture) != ((((((q).since).report).rows)[d_1_j_]).capture))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange(0, len((((q).since).report).rows)), True, lambda1_)
        return (((q).since).is_Nothing) or ((((((q).since).report).last) <= (default__.FirstDay((q).captures))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(rows)), True, lambda0_)))
    @staticmethod
    def FirstDay(captures):
        if (captures) == (_dafny.SeqWithoutIsStrInference([])):
            return 0
        elif (len(captures)) == (1):
            return ((captures)[0]).day
        elif True:
            return AnswerRules.default__.Least(((captures)[0]).day, default__.FirstDay(_dafny.SeqWithoutIsStrInference((captures)[1::])))
    @staticmethod
    def LastDay(captures):
        if (captures) == (_dafny.SeqWithoutIsStrInference([])):
            return 0
        elif (len(captures)) == (1):
            return ((captures)[0]).day
        elif True:
            return (0) - (AnswerRules.default__.Least((0) - (((captures)[0]).day), (0) - (default__.LastDay(_dafny.SeqWithoutIsStrInference((captures)[1::])))))
    @staticmethod
    def Written(q):
        d_0_rows_ = default__.Rows(q, len((q).captures))
        return AnswerReport.Report_Report((q).prompts, (q).wrapper, (q).cohorts, default__.FirstDay((q).captures), default__.LastDay((q).captures), d_0_rows_, default__.Tallies((q).prompts, d_0_rows_, (q).cohorts), AnswerDues.default__.Losses(q, d_0_rows_), AnswerDues.default__.Spent((q).asks), (_dafny.SeqWithoutIsStrInference([]) if ((q).since).is_Nothing else default__.Shifts(q, d_0_rows_, ((q).since).report, (q).cohorts)), default__.Silences((q).prompts, d_0_rows_, (q).cohorts))
