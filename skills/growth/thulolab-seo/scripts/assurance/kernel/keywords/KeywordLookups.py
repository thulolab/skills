import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import QuotePolicy as QuotePolicy
import KeywordEvidence as KeywordEvidence
import KeywordRecord as KeywordRecord
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def JudgedOn(t, asOf):
        if (((t).approval).is_Approval) and ((((t).approval).on) < (asOf)):
            return ((t).approval).on
        elif True:
            return asOf
    @staticmethod
    def CostHeld(q, c, market, on, rows, target):
        pat_let_tv0_ = on
        pat_let_tv1_ = c
        pat_let_tv2_ = c
        pat_let_tv3_ = market
        pat_let_tv4_ = market
        pat_let_tv5_ = rows
        pat_let_tv6_ = target
        pat_let_tv7_ = target
        source0_ = (c).quote
        if True:
            if source0_.is_Nothing:
                return ((c).charged) == (KeywordEvidence.Maybe_Some(0))
        if True:
            d_0_k_ = source0_.value
            def iife0_(_pat_let0_0):
                def iife1_(d_1_t_):
                    return ((((((QuotePolicy.default__.YesCurrent((d_1_t_).approval, pat_let_tv0_)) and ((((d_1_t_).scope).provider) == ((pat_let_tv1_).provider))) and ((((d_1_t_).scope).lookup) == ((pat_let_tv2_).lookup))) and ((((d_1_t_).scope).country) == ((pat_let_tv3_).country))) and ((((d_1_t_).scope).language) == ((pat_let_tv4_).language))) and ((pat_let_tv5_) <= ((((d_1_t_).scope).requests) * (((d_1_t_).scope).rows)))) and (not ((pat_let_tv6_) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) or ((pat_let_tv7_) in (((d_1_t_).scope).targets)))
                return iife1_(_pat_let0_0)
            return ((((0) <= (d_0_k_)) and ((d_0_k_) < (len((q).quotes)))) and (not (((c).charged).is_Some) or ((((c).charged).value) >= (0)))) and (iife0_(((q).quotes)[d_0_k_]))
    @staticmethod
    def LookupHeld(q, s):
        return default__.CostHeld(q, (s).cost, (s).market, (s).on, (s).rows, ((s).site if ((s).kind) == (KeywordEvidence.Kind_Rival()) else _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
    @staticmethod
    def PageHeld(q, r):
        return default__.CostHeld(q, (r).cost, (r).market, (r).on, len((r).sites), (r).target)
    @staticmethod
    def Costs(q):
        return (_dafny.SeqWithoutIsStrInference([(((q).sources)[d_0_i_]).cost for d_0_i_ in range(len((q).sources))])) + (_dafny.SeqWithoutIsStrInference([(((q).results)[d_1_i_]).cost for d_1_i_ in range(len((q).results))]))
    @staticmethod
    def SameYes(a, b):
        return ((((((((a).is_Approval) and ((b).is_Approval)) and (((a).person) == ((b).person))) and (((a).on) == ((b).on))) and (((a).currency) == ((b).currency))) and (((a).total) == ((b).total))) and (QuotePolicy.default__.Covers((a).scope, (b).scope))) and (QuotePolicy.default__.Covers((b).scope, (a).scope))
    @staticmethod
    def Bill(q, c, k):
        if ((((c).quote).is_Some) and (((0) <= (((c).quote).value)) and ((((c).quote).value) < (len((q).quotes))))) and (default__.SameYes((((q).quotes)[((c).quote).value]).approval, (((q).quotes)[k]).approval)):
            if ((c).charged).is_Some:
                return ((c).charged).value
            elif True:
                return (((q).quotes)[((c).quote).value]).total
        elif True:
            return 0
