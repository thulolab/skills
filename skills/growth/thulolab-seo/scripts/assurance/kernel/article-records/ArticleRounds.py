import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ArticleTypes as ArticleTypes
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Stands(p, text):
        return (((((p).words) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and ((0) <= ((p).at))) and ((((p).at) + (len((p).words))) <= (len(text)))) and ((_dafny.SeqWithoutIsStrInference((text)[(p).at:((p).at) + (len((p).words)):])) == ((p).words))
    @staticmethod
    def Roles(panel, role):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (panel) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if (((panel)[0]).role) == (role) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((panel)[1::])
                    in1_ = role
                    panel = in0_
                    role = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Total(panel):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (panel) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((((panel)[0]).mark if (((panel)[0]).role) == (ArticleTypes.Role_Visitor()) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((panel)[1::])
                    panel = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Failing(panel):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len(panel)))) and ((((panel)[d_0_i_]).held) or (((((panel)[d_0_i_]).role) == (ArticleTypes.Role_Visitor())) and ((not(((panel)[d_0_i_]).passed)) or ((((panel)[d_0_i_]).mark) < (8000)))))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len(panel)), False, lambda0_)) or ((default__.Total(panel)) < ((9250) * (default__.Roles(panel, ArticleTypes.Role_Visitor()))))
    @staticmethod
    def PanelWhole(r):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((r).panel)))) or ((((((r).panel)[d_0_i_]).role) == (ArticleTypes.Role_Facts())) or (((((r).panel)[d_0_i_]).text) == ((r).text)))
        def lambda1_(exists_var_0_):
            def lambda2_(exists_var_1_):
                d_2_j_: int = exists_var_1_
                return ((((((0) <= (d_1_i_)) and ((d_1_i_) < (d_2_j_))) and ((d_2_j_) < (len((r).panel)))) and (((((r).panel)[d_1_i_]).role) == (ArticleTypes.Role_Visitor()))) and (((((r).panel)[d_2_j_]).role) == (ArticleTypes.Role_Visitor()))) and (((((r).panel)[d_1_i_]).task) != ((((r).panel)[d_2_j_]).task))
            d_1_i_: int = exists_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_1_i_) + (1), len((r).panel)), False, lambda2_)
        return (((((((default__.Roles((r).panel, ArticleTypes.Role_Editor())) == (1)) and ((default__.Roles((r).panel, ArticleTypes.Role_Facts())) == (1))) and ((default__.Roles((r).panel, ArticleTypes.Role_Person())) == (1))) and ((default__.Roles((r).panel, ArticleTypes.Role_Listener())) == (1))) and ((default__.Roles((r).panel, ArticleTypes.Role_Visitor())) >= (2))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((r).panel)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((r).panel)), False, lambda1_))
    @staticmethod
    def InPanel(panel, file):
        def lambda0_(exists_var_0_):
            d_0_a_: int = exists_var_0_
            return (((0) <= (d_0_a_)) and ((d_0_a_) < (len(panel)))) and ((((panel)[d_0_a_]).file) == (file))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(panel)), False, lambda0_)
    @staticmethod
    def Assigned(rounds, file):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len(rounds)))) and (default__.InPanel(((rounds)[d_0_i_]).panel, file))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(rounds)), False, lambda0_)
    @staticmethod
    def RoundsWhole(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).rounds)))) or (default__.PanelWhole(((q).rounds)[d_0_i_]))
        def lambda1_(forall_var_1_):
            d_1_f_: int = forall_var_1_
            return not (((0) <= (d_1_f_)) and ((d_1_f_) < (len((q).files)))) or (default__.Assigned((q).rounds, ((q).files)[d_1_f_]))
        return (((len((q).rounds)) >= (2)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).rounds)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).files)), True, lambda1_))
    @staticmethod
    def Later(i, a, j, b):
        return ((i) < (j)) or (((i) == (j)) and ((a) < (b)))
    @staticmethod
    def ReadersApart(q):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                def lambda2_(forall_var_2_):
                    def lambda3_(forall_var_3_):
                        d_3_b_: int = forall_var_3_
                        return not (((0) <= (d_3_b_)) and ((d_3_b_) < (len((((q).rounds)[d_2_j_]).panel)))) or (not (default__.Later(d_0_i_, d_1_a_, d_2_j_, d_3_b_)) or ((((((((q).rounds)[d_0_i_]).panel)[d_1_a_]).who) != ((((((q).rounds)[d_2_j_]).panel)[d_3_b_]).who)) and (((((((q).rounds)[d_0_i_]).panel)[d_1_a_]).file) != ((((((q).rounds)[d_2_j_]).panel)[d_3_b_]).file))))
                    d_2_j_: int = forall_var_2_
                    return not (((d_0_i_) <= (d_2_j_)) and ((d_2_j_) < (len((q).rounds)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((((q).rounds)[d_2_j_]).panel)), True, lambda3_))
                d_1_a_: int = forall_var_1_
                return ((not (((0) <= (d_1_a_)) and ((d_1_a_) < (len((((q).rounds)[d_0_i_]).panel)))) or (((((((q).rounds)[d_0_i_]).panel)[d_1_a_]).who) != ((q).writer))) and (not (((0) <= (d_1_a_)) and ((d_1_a_) < (len((((q).rounds)[d_0_i_]).panel)))) or (((((((q).rounds)[d_0_i_]).panel)[d_1_a_]).who) != ((q).asker)))) and (not (((0) <= (d_1_a_)) and ((d_1_a_) < (len((((q).rounds)[d_0_i_]).panel)))) or (_dafny.quantifier(_dafny.IntegerRange(d_0_i_, len((q).rounds)), True, lambda2_)))
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).rounds)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((((q).rounds)[d_0_i_]).panel)), True, lambda1_))
        return (((q).writer) != ((q).asker)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).rounds)), True, lambda0_))
    @staticmethod
    def FindingsKept(q, i):
        d_0_r_ = ((q).rounds)[i]
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_2_b_: int = forall_var_1_
                return not (((d_1_a_) < (d_2_b_)) and ((d_2_b_) < (len((d_0_r_).findings)))) or (((((d_0_r_).findings)[d_1_a_]).id_) != ((((d_0_r_).findings)[d_2_b_]).id_))
            d_1_a_: int = forall_var_0_
            return not (((0) <= (d_1_a_)) and ((d_1_a_) < (len((d_0_r_).findings)))) or ((default__.Stands((((d_0_r_).findings)[d_1_a_]).told, (d_0_r_).body)) and (_dafny.quantifier(_dafny.IntegerRange((d_1_a_) + (1), len((d_0_r_).findings)), True, lambda1_)))
        def iife0_(_pat_let0_0):
            def iife1_(d_3_past_):
                def lambda2_(forall_var_2_):
                    def lambda3_(exists_var_0_):
                        d_5_b_: int = exists_var_0_
                        return (((0) <= (d_5_b_)) and ((d_5_b_) < (len((d_0_r_).retests)))) and (((((d_0_r_).retests)[d_5_b_]).id_) == ((((d_3_past_).findings)[d_4_a_]).id_))
                    d_4_a_: int = forall_var_2_
                    return not (((0) <= (d_4_a_)) and ((d_4_a_) < (len((d_3_past_).findings)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_r_).retests)), False, lambda3_))
                return (((len((d_0_r_).retests)) == (len((d_3_past_).findings))) and (not (((d_3_past_).findings) != (_dafny.SeqWithoutIsStrInference([]))) or (((d_0_r_).body) != ((d_3_past_).body)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_3_past_).findings)), True, lambda2_))
            return iife1_(_pat_let0_0)
        def lambda4_(forall_var_3_):
            def iife2_(_pat_let1_0):
                def iife3_(d_7_t_):
                    def lambda5_(exists_var_1_):
                        d_8_a_: int = exists_var_1_
                        return (((0) <= (d_8_a_)) and ((d_8_a_) < (len((d_0_r_).panel)))) and (((((d_0_r_).panel)[d_8_a_]).who) == ((d_7_t_).who))
                    def lambda6_(exists_var_2_):
                        d_9_a_: int = exists_var_2_
                        return (((0) <= (d_9_a_)) and ((d_9_a_) < (len((d_0_r_).findings)))) and (((((d_0_r_).findings)[d_9_a_]).id_) == ((d_7_t_).id_))
                    return ((default__.Stands((d_7_t_).shown, (d_0_r_).body)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_r_).panel)), False, lambda5_))) and (not ((d_7_t_).open_) or (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_r_).findings)), False, lambda6_)))
                return iife3_(_pat_let1_0)
            d_6_b_: int = forall_var_3_
            return not (((0) <= (d_6_b_)) and ((d_6_b_) < (len((d_0_r_).retests)))) or (iife2_(((d_0_r_).retests)[d_6_b_]))
        return (((_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_r_).findings)), True, lambda0_)) and (not (default__.Failing((d_0_r_).panel)) or (((d_0_r_).findings) != (_dafny.SeqWithoutIsStrInference([]))))) and ((((d_0_r_).retests) == (_dafny.SeqWithoutIsStrInference([])) if (i) == (0) else iife0_(((q).rounds)[(i) - (1)])))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_0_r_).retests)), True, lambda4_))
    @staticmethod
    def FindingsClosed(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).rounds)))) or (default__.FindingsKept(q, d_0_i_))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len((q).rounds)), True, lambda0_)) and (not (((q).rounds) != (_dafny.SeqWithoutIsStrInference([]))) or (((((q).rounds)[(len((q).rounds)) - (1)]).findings) == (_dafny.SeqWithoutIsStrInference([]))))
