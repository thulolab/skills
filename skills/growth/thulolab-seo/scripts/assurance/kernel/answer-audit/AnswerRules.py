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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Least(a, b):
        if (a) < (b):
            return a
        elif True:
            return b
    @staticmethod
    def Samples(t, prompt):
        if (prompt) in ((t).buyers):
            return (1) + ((t).repeats)
        elif True:
            return 1
    @staticmethod
    def Taken(q, s):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).captures)))) and (((((q).captures)[d_0_i_]).slot) == (s))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), False, lambda0_)
    @staticmethod
    def Excused(q, s):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).gaps)))) and (((((q).gaps)[d_0_i_]).slot) == (s))) and (((((q).gaps)[d_0_i_]).reason) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).gaps)), False, lambda0_)
    @staticmethod
    def Distinct(list_):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(list_)))) or (((list_)[d_0_i_]) != ((list_)[d_1_j_]))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(list_)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(list_)), True, lambda0_)
    @staticmethod
    def Stands(words, at, text):
        return ((((words) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and ((0) <= (at))) and (((at) + (len(words))) <= (len(text)))) and ((_dafny.SeqWithoutIsStrInference((text)[at:(at) + (len(words)):])) == (words))
    @staticmethod
    def Count(prompts, branded):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (prompts) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if (((prompts)[0]).branded) == (branded) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((prompts)[1::])
                    in1_ = branded
                    prompts = in0_
                    branded = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def PanelSound(q):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len((q).prompts)))) or ((((((q).prompts)[d_0_i_]).id_) != ((((q).prompts)[d_1_j_]).id_)) and (((((q).prompts)[d_0_i_]).words) != ((((q).prompts)[d_1_j_]).words)))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len((q).prompts)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def lambda3_(forall_var_3_):
                d_3_j_: int = forall_var_3_
                return not ((((0) <= (d_2_i_)) and ((d_2_i_) < (d_3_j_))) and ((d_3_j_) < (len((q).cohorts)))) or (((((q).cohorts)[d_2_i_]).engine) != ((((q).cohorts)[d_3_j_]).engine))
            d_2_i_: int = forall_var_2_
            return _dafny.quantifier(_dafny.IntegerRange((d_2_i_) + (1), len((q).cohorts)), True, lambda3_)
        def lambda4_(forall_var_4_):
            def lambda5_(exists_var_0_):
                d_5_k_: int = exists_var_0_
                return ((((0) <= (d_5_k_)) and ((d_5_k_) < (len((q).prompts)))) and (((((q).prompts)[d_5_k_]).id_) == ((((q).terms).buyers)[d_4_i_]))) and (not((((q).prompts)[d_5_k_]).branded))
            d_4_i_: int = forall_var_4_
            return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len(((q).terms).buyers)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).prompts)), False, lambda5_))
        return (((((((((_dafny.quantifier(_dafny.IntegerRange(0, len((q).prompts)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).cohorts)), True, lambda2_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((q).terms).buyers)), True, lambda4_))) and (default__.Distinct(((q).terms).buyers))) and ((((q).terms).repeats) >= (0))) and (((((q).terms).low) <= (default__.Count((q).prompts, False))) and ((default__.Count((q).prompts, False)) <= (((q).terms).high)))) and ((((((q).terms).branded) - (2)) <= (default__.Count((q).prompts, True))) and ((default__.Count((q).prompts, True)) <= ((((q).terms).branded) + (2))))) and (((q).prompts) != (_dafny.SeqWithoutIsStrInference([])))) and (((q).cohorts) != (_dafny.SeqWithoutIsStrInference([])))) and (((q).captures) != (_dafny.SeqWithoutIsStrInference([])))
    @staticmethod
    def PlanMet(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                def lambda2_(forall_var_2_):
                    def iife0_(_pat_let0_0):
                        def iife1_(d_3_slot_):
                            return (default__.Taken(pat_let_tv0_, d_3_slot_)) != (default__.Excused(pat_let_tv1_, d_3_slot_))
                        return iife1_(_pat_let0_0)
                    d_2_s_: int = forall_var_2_
                    return not (((1) <= (d_2_s_)) and ((d_2_s_) < ((1) + (default__.Samples((q).terms, (((q).prompts)[d_1_p_]).id_))))) or (iife0_(AnswerTypes.Slot_Slot((((q).cohorts)[d_0_e_]).engine, (((q).prompts)[d_1_p_]).id_, d_2_s_)))
                d_1_p_: int = forall_var_1_
                return not ((((0) <= (d_0_e_)) and ((d_0_e_) < (len((q).cohorts)))) and (((0) <= (d_1_p_)) and ((d_1_p_) < (len((q).prompts))))) or (_dafny.quantifier(_dafny.IntegerRange(1, (1) + (default__.Samples((q).terms, (((q).prompts)[d_1_p_]).id_))), True, lambda2_))
            d_0_e_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange(0, len((q).prompts)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).cohorts)), True, lambda0_)
    @staticmethod
    def CapturesBound(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        pat_let_tv2_ = q
        pat_let_tv3_ = q
        pat_let_tv4_ = q
        pat_let_tv5_ = q
        pat_let_tv6_ = q
        pat_let_tv7_ = q
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len((q).captures)))) or ((((((q).captures)[d_0_i_]).id_) != ((((q).captures)[d_1_j_]).id_)) and (((((q).captures)[d_0_i_]).slot) != ((((q).captures)[d_1_j_]).slot)))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len((q).captures)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def iife0_(_pat_let1_0):
                def iife1_(d_3_c_):
                    def lambda3_(exists_var_0_):
                        d_4_e_: int = exists_var_0_
                        return ((((0) <= (d_4_e_)) and ((d_4_e_) < (len((pat_let_tv1_).cohorts)))) and (((((pat_let_tv2_).cohorts)[d_4_e_]).engine) == (((d_3_c_).slot).engine))) and (((d_3_c_).model) in ((((pat_let_tv3_).cohorts)[d_4_e_]).models))
                    def lambda4_(exists_var_1_):
                        d_5_p_: int = exists_var_1_
                        return ((((0) <= (d_5_p_)) and ((d_5_p_) < (len((pat_let_tv5_).prompts)))) and (((((pat_let_tv6_).prompts)[d_5_p_]).id_) == (((d_3_c_).slot).prompt))) and (default__.Stands((((pat_let_tv7_).prompts)[d_5_p_]).words, (d_3_c_).at, (d_3_c_).text))
                    return ((((len((d_3_c_).text)) >= (default__.Whole)) and (default__.Stands((d_3_c_).stamp, (d_3_c_).stampAt, (d_3_c_).text))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv0_).cohorts)), False, lambda3_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((pat_let_tv4_).prompts)), False, lambda4_))
                return iife1_(_pat_let1_0)
            d_2_i_: int = forall_var_2_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).captures)))) or (iife0_(((q).captures)[d_2_i_]))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda2_))
    @staticmethod
    def Seconds(v):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((v).seconds)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len((v).seconds)))) and (((((v).seconds)[d_0_i_]).reader) != ((v).reader)):
                    coll0_ = coll0_.union(_dafny.Set([(((v).seconds)[d_0_i_]).capture]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def ReviewWhole(q):
        d_0_v_ = (q).review
        def lambda0_(forall_var_0_):
            d_1_i_: int = forall_var_0_
            return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).captures)))) or ((((((d_0_v_).labels)[d_1_i_]).capture) == ((((q).captures)[d_1_i_]).id_)) and (((((q).captures)[d_1_i_]).day) <= (((d_0_v_).day) + (1))))
        def lambda1_(forall_var_1_):
            d_2_i_: int = forall_var_1_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((d_0_v_).labels)))) or (not (((((d_0_v_).labels)[d_2_i_]).recommended) == (AnswerTypes.Value_Yes())) or (((((d_0_v_).labels)[d_2_i_]).named) == (AnswerTypes.Value_Yes())))
        def lambda2_(forall_var_2_):
            def lambda3_(exists_var_0_):
                d_4_k_: int = exists_var_0_
                return (((0) <= (d_4_k_)) and ((d_4_k_) < (len((q).captures)))) and (((((q).captures)[d_4_k_]).id_) == ((((d_0_v_).seconds)[d_3_i_]).capture))
            d_3_i_: int = forall_var_2_
            return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((d_0_v_).seconds)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), False, lambda3_))
        def lambda4_(forall_var_3_):
            d_5_i_: int = forall_var_3_
            return not (((0) <= (d_5_i_)) and ((d_5_i_) < (len((d_0_v_).settled)))) or (((((d_0_v_).settled)[d_5_i_]).reason) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
        return ((((((((d_0_v_).clean) and (((d_0_v_).day) <= ((q).today))) and ((len((d_0_v_).labels)) == (len((q).captures)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).captures)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_v_).labels)), True, lambda1_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_v_).seconds)), True, lambda2_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_v_).settled)), True, lambda4_))) and ((len(default__.Seconds(d_0_v_))) >= (default__.Least(5, len((q).captures))))
    @_dafny.classproperty
    def Whole(instance):
        return 200
