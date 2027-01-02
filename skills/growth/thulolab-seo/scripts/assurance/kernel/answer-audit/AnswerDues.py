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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def FixFor(fixes, prompt):
        while True:
            with _dafny.label():
                if (fixes) == (_dafny.SeqWithoutIsStrInference([])):
                    return AnswerReport.Plan_Open()
                elif (prompt) in (((fixes)[0]).prompts):
                    return AnswerReport.Plan_ByFix(((fixes)[0]).id_)
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((fixes)[1::])
                    in1_ = prompt
                    fixes = in0_
                    prompt = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Covers(scope, engine):
        return ((scope) == (AnswerRecord.Scope_Everywhere())) or ((scope) == (AnswerRecord.Scope_Only(engine)))
    @staticmethod
    def PlanFor(q, engine, prompt):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).excuses)))) and (((((q).excuses)[d_0_i_]).prompt) == (prompt))) and (default__.Covers((((q).excuses)[d_0_i_]).scope, engine))) and (((((q).excuses)[d_0_i_]).reason) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
        if (default__.FixFor((q).fixes, prompt)) != (AnswerReport.Plan_Open()):
            return default__.FixFor((q).fixes, prompt)
        elif _dafny.quantifier(_dafny.IntegerRange(0, len((q).excuses)), False, lambda0_):
            return AnswerReport.Plan_LeftAlone()
        elif True:
            return AnswerReport.Plan_Open()
    @staticmethod
    def LossOf(q, row):
        if (((((row).slot).prompt) in (((q).terms).buyers)) and ((len((row).values)) == (4))) and ((((row).values)[3]) == (AnswerTypes.Value_No())):
            return _dafny.SeqWithoutIsStrInference([AnswerReport.Loss_Loss(((row).slot).engine, ((row).slot).prompt, (row).capture, default__.PlanFor(q, ((row).slot).engine, ((row).slot).prompt))])
        elif True:
            return _dafny.SeqWithoutIsStrInference([])
    @staticmethod
    def Losses(q, rows):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (rows) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (default__.LossOf(q, (rows)[0]))
                    in0_ = q
                    in1_ = _dafny.SeqWithoutIsStrInference((rows)[1::])
                    q = in0_
                    rows = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Dated(c, today):
        return ((((c).support) != (AnswerRecord.Support_Unchecked())) and (((c).passage) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((0) < ((c).day)) and (((c).day) <= (today)))
    @staticmethod
    def Sourced(f, today):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return (((0) <= (d_0_k_)) and ((d_0_k_) < (len((f).cites)))) and (default__.Dated(((f).cites)[d_0_k_], today))
        return (((((f).truth) != (AnswerRecord.Truth_Unread())) and ((f).sourced)) and (((0) < ((f).day)) and (((f).day) <= (today)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((f).cites)), False, lambda0_))
    @staticmethod
    def FactsStand(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        pat_let_tv2_ = q
        pat_let_tv3_ = q
        pat_let_tv4_ = q
        pat_let_tv5_ = q
        pat_let_tv6_ = q
        def lambda0_(forall_var_0_):
            def iife0_(_pat_let2_0):
                def iife1_(d_1_f_):
                    def lambda1_(exists_var_0_):
                        d_2_k_: int = exists_var_0_
                        return ((((0) <= (d_2_k_)) and ((d_2_k_) < (len((pat_let_tv1_).captures)))) and (((((pat_let_tv2_).captures)[d_2_k_]).id_) == ((d_1_f_).capture))) and (AnswerRules.default__.Stands((d_1_f_).span, (d_1_f_).at, (((pat_let_tv3_).captures)[d_2_k_]).text))
                    def lambda2_(forall_var_1_):
                        d_3_k_: int = forall_var_1_
                        return not (((0) <= (d_3_k_)) and ((d_3_k_) < (len((d_1_f_).cites)))) or (not (((((d_1_f_).cites)[d_3_k_]).support) != (AnswerRecord.Support_Unchecked())) or ((((((d_1_f_).cites)[d_3_k_]).passage) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((0) < ((((d_1_f_).cites)[d_3_k_]).day)) and (((((d_1_f_).cites)[d_3_k_]).day) <= ((pat_let_tv4_).today)))))
                    return ((((_dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).captures)), False, lambda1_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_1_f_).cites)), True, lambda2_))) and (not (((d_1_f_).truth) != (AnswerRecord.Truth_Unread())) or (((d_1_f_).sourced) and (((0) < ((d_1_f_).day)) and (((d_1_f_).day) <= ((pat_let_tv5_).today)))))) and (default__.Sourced(d_1_f_, (pat_let_tv6_).today))) and (not ((((d_1_f_).truth) == (AnswerRecord.Truth_Wrong())) or (((d_1_f_).truth) == (AnswerRecord.Truth_Outdated()))) or ((d_1_f_).corrected))
                return iife1_(_pat_let2_0)
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).facts)))) or (iife0_(((q).facts)[d_0_i_]))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).facts)), True, lambda0_)
    @staticmethod
    def FixesDated(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        pat_let_tv2_ = q
        def lambda0_(forall_var_0_):
            def iife0_(_pat_let3_0):
                def iife1_(d_2_f_):
                    def lambda1_(forall_var_1_):
                        def lambda2_(exists_var_0_):
                            d_4_p_: int = exists_var_0_
                            return (((0) <= (d_4_p_)) and ((d_4_p_) < (len((pat_let_tv1_).prompts)))) and (((((pat_let_tv2_).prompts)[d_4_p_]).id_) == (((d_2_f_).prompts)[d_3_k_]))
                        d_3_k_: int = forall_var_1_
                        return not (((0) <= (d_3_k_)) and ((d_3_k_) < (len((d_2_f_).prompts)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).prompts)), False, lambda2_))
                    return ((((d_2_f_).whole) and (((d_2_f_).prompts) != (_dafny.SeqWithoutIsStrInference([])))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_2_f_).prompts)), True, lambda1_))) and ((((d_2_f_).recheck) == (0) if ((d_2_f_).ship) == (0) else ((((d_2_f_).ship) + (14)) <= ((d_2_f_).recheck)) and (((d_2_f_).recheck) <= (((d_2_f_).ship) + (28)))))
                return iife1_(_pat_let3_0)
            d_1_i_: int = forall_var_0_
            return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).fixes)))) or (iife0_(((q).fixes)[d_1_i_]))
        return (AnswerRules.default__.Distinct(_dafny.SeqWithoutIsStrInference([(((q).fixes)[d_0_i_]).id_ for d_0_i_ in range(len((q).fixes))]))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).fixes)), True, lambda0_))
    @staticmethod
    def AskedHere(q, f, prompt):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return (((((0) <= (d_0_k_)) and ((d_0_k_) < (len((q).captures)))) and ((((((q).captures)[d_0_k_]).slot).prompt) == (prompt))) and ((((q).captures)[d_0_k_]).clean)) and (((((f).ship) + (14)) <= ((((q).captures)[d_0_k_]).day)) and (((((q).captures)[d_0_k_]).day) <= (((f).ship) + (28))))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), False, lambda0_)
    @staticmethod
    def Fresh(q, c):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((q).captures)))) or (((((q).captures)[d_0_k_]).id_) != ((c).id_))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda0_)
    @staticmethod
    def SaysIt(q, c, prompt):
        def lambda0_(exists_var_0_):
            d_0_p_: int = exists_var_0_
            return ((((0) <= (d_0_p_)) and ((d_0_p_) < (len((q).prompts)))) and (((((q).prompts)[d_0_p_]).id_) == (prompt))) and (AnswerRules.default__.Stands((((q).prompts)[d_0_p_]).words, (c).at, (c).text))
        return (((((((c).slot).prompt) == (prompt)) and ((c).clean)) and ((len((c).text)) >= (AnswerRules.default__.Whole))) and (AnswerRules.default__.Stands((c).stamp, (c).stampAt, (c).text))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).prompts)), False, lambda0_))
    @staticmethod
    def AskedLater(q, f, prompt):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return (((((0) <= (d_0_k_)) and ((d_0_k_) < (len((f).later)))) and (default__.Fresh(q, ((f).later)[d_0_k_]))) and (default__.SaysIt(q, ((f).later)[d_0_k_], prompt))) and (((((f).ship) + (14)) <= ((((f).later)[d_0_k_]).day)) and (((((f).later)[d_0_k_]).day) <= (((q).today) + (1))))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((f).later)), False, lambda0_)
    @staticmethod
    def AskedAgain(q, f):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((f).prompts)))) or ((default__.AskedHere(q, f, ((f).prompts)[d_0_k_])) or (default__.AskedLater(q, f, ((f).prompts)[d_0_k_])))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((f).prompts)), True, lambda0_)
    @staticmethod
    def Overdue(q, f):
        return ((((f).ship) != (0)) and (((f).recheck) < ((q).today))) and (not(default__.AskedAgain(q, f)))
    @staticmethod
    def NothingOverdue(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).fixes)))) or (not(default__.Overdue(q, ((q).fixes)[d_0_i_])))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).fixes)), True, lambda0_)
    @staticmethod
    def Waiting(q, fixes):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (fixes) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([AnswerReport.Due_Due(((fixes)[0]).id_, ((fixes)[0]).recheck)]) if ((((fixes)[0]).ship) != (0)) and (not(default__.AskedAgain(q, (fixes)[0]))) else _dafny.SeqWithoutIsStrInference([])))
                    in0_ = q
                    in1_ = _dafny.SeqWithoutIsStrInference((fixes)[1::])
                    q = in0_
                    fixes = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def LossesPlanned(q, losses):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(losses)))) or ((((losses)[d_0_i_]).plan) != (AnswerReport.Plan_Open()))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(losses)), True, lambda0_)
    @staticmethod
    def Cost(sends):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (sends) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (((sends)[0]).cost)
                    in0_ = _dafny.SeqWithoutIsStrInference((sends)[1::])
                    sends = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Spent(asks):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (asks) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (default__.Cost(((asks)[0]).sends))
                    in0_ = _dafny.SeqWithoutIsStrInference((asks)[1::])
                    asks = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Answers(sends):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (sends) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if ((sends)[0]).answered else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((sends)[1::])
                    sends = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def PaidAccounted(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        pat_let_tv2_ = q
        pat_let_tv3_ = q
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len((q).asks)))) or (((((q).asks)[d_0_i_]).slot) != ((((q).asks)[d_1_j_]).slot))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len((q).asks)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def iife0_(_pat_let4_0):
                def iife1_(d_3_a_):
                    def lambda3_(forall_var_3_):
                        d_4_k_: int = forall_var_3_
                        return (not (((0) <= (d_4_k_)) and ((d_4_k_) < (len((d_3_a_).sends)))) or ((((d_3_a_).sends)[d_4_k_]).known)) and (not (((0) <= (d_4_k_)) and ((d_4_k_) < (len((d_3_a_).sends)))) or (((((d_3_a_).sends)[d_4_k_]).cost) >= (0)))
                    def lambda4_(exists_var_0_):
                        d_5_k_: int = exists_var_0_
                        return ((((0) <= (d_5_k_)) and ((d_5_k_) < (len((pat_let_tv1_).captures)))) and (((((pat_let_tv2_).captures)[d_5_k_]).slot) == ((d_3_a_).slot))) and ((((pat_let_tv3_).captures)[d_5_k_]).paid)
                    return ((_dafny.quantifier(_dafny.IntegerRange(0, len((d_3_a_).sends)), True, lambda3_)) and ((default__.Answers((d_3_a_).sends)) <= (1))) and (not ((default__.Answers((d_3_a_).sends)) == (1)) or (_dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).captures)), False, lambda4_)))
                return iife1_(_pat_let4_0)
            d_2_i_: int = forall_var_2_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).asks)))) or (iife0_(((q).asks)[d_2_i_]))
        def lambda5_(forall_var_4_):
            def lambda6_(exists_var_1_):
                d_7_i_: int = exists_var_1_
                return ((((0) <= (d_7_i_)) and ((d_7_i_) < (len((q).asks)))) and (((((q).asks)[d_7_i_]).slot) == ((((q).captures)[d_6_k_]).slot))) and (((((q).asks)[d_7_i_]).sends) != (_dafny.SeqWithoutIsStrInference([])))
            d_6_k_: int = forall_var_4_
            return not (((0) <= (d_6_k_)) and ((d_6_k_) < (len((q).captures)))) or (not ((((q).captures)[d_6_k_]).paid) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).asks)), False, lambda6_)))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len((q).asks)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).asks)), True, lambda2_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda5_))
