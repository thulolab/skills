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
    def ShowsDemand(q, r):
        return (((r).value).is_Some) or (KeywordEvidence.default__.From(q, r, KeywordEvidence.Kind_Suggestion()))
    @staticmethod
    def PhraseWanted(q, p):
        def lambda0_(exists_var_0_):
            d_0_r_: int = exists_var_0_
            return (((0) <= (d_0_r_)) and ((d_0_r_) < (len((p).seen)))) and (default__.ShowsDemand(q, ((p).seen)[d_0_r_]))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((p).seen)), False, lambda0_)
    @staticmethod
    def LineKept(q, e, i):
        d_0_l_ = ((e).lines)[i]
        d_1_p_ = ((q).phrases)[i]
        return (((((d_0_l_).text) == ((d_1_p_).text)) and (((d_0_l_).market) == ((d_1_p_).market))) and (((0) <= ((d_0_l_).group)) and (((d_0_l_).group) < (len((e).groups))))) and (((((e).groups)[(d_0_l_).group]).market) == ((d_1_p_).market))
    @staticmethod
    def ReadingSourced(q, p, r):
        return ((((0) <= ((r).source)) and (((r).source) < (len((q).sources)))) and (((((q).sources)[(r).source]).market) == ((p).market))) and (not (((((q).sources)[(r).source]).kind) == (KeywordEvidence.Kind_Rival())) or ((((r).page) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((r).rank).is_Some)))
    @staticmethod
    def SourceDated(q, s):
        return ((((s).on) <= ((q).asOf)) and (not (((s).kind) == (KeywordEvidence.Kind_Forum())) or ((((s).posted).is_Some) and ((((s).posted).value) <= ((s).on))))) and (not (((s).kind) == (KeywordEvidence.Kind_Rival())) or (((s).site) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))))
    @staticmethod
    def ReadingReal(r):
        return (not (((r).value).is_Some) or ((((r).value).value) >= (1))) and (not (((r).rank).is_Some) or ((((r).rank).value) >= (1)))
    @staticmethod
    def DemandHeld(q, p, d):
        source0_ = d
        if True:
            if source0_.is_Observed:
                d_0_v_ = source0_.value
                def lambda0_(exists_var_0_):
                    d_1_r_: int = exists_var_0_
                    return ((((0) <= (d_1_r_)) and ((d_1_r_) < (len((p).seen)))) and (KeywordEvidence.default__.From(q, ((p).seen)[d_1_r_], KeywordEvidence.Kind_SearchConsole()))) and (((((p).seen)[d_1_r_]).value) == (KeywordEvidence.Maybe_Some(d_0_v_)))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((p).seen)), False, lambda0_)
        if True:
            if source0_.is_Estimated:
                d_2_v_ = source0_.value
                def lambda1_(exists_var_1_):
                    d_3_r_: int = exists_var_1_
                    return ((((0) <= (d_3_r_)) and ((d_3_r_) < (len((p).seen)))) and (not(KeywordEvidence.default__.From(q, ((p).seen)[d_3_r_], KeywordEvidence.Kind_SearchConsole())))) and (((((p).seen)[d_3_r_]).value) == (KeywordEvidence.Maybe_Some(d_2_v_)))
                def lambda2_(forall_var_0_):
                    d_4_r_: int = forall_var_0_
                    return not ((((0) <= (d_4_r_)) and ((d_4_r_) < (len((p).seen)))) and (KeywordEvidence.default__.From(q, ((p).seen)[d_4_r_], KeywordEvidence.Kind_SearchConsole()))) or (((((p).seen)[d_4_r_]).value).is_Nothing)
                return (_dafny.quantifier(_dafny.IntegerRange(0, len((p).seen)), False, lambda1_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((p).seen)), True, lambda2_))
        if True:
            def lambda3_(forall_var_1_):
                d_5_r_: int = forall_var_1_
                return not (((0) <= (d_5_r_)) and ((d_5_r_) < (len((p).seen)))) or (((((p).seen)[d_5_r_]).value).is_Nothing)
            return _dafny.quantifier(_dafny.IntegerRange(0, len((p).seen)), True, lambda3_)
    @staticmethod
    def Recent(q, on):
        return ((((q).asOf) - (30)) <= (on)) and ((on) <= ((q).asOf))
    @staticmethod
    def AbsenceShown(q, g):
        source0_ = (g).served
        if True:
            if source0_.is_ByPages:
                d_0_urls_ = source0_.urls
                def lambda0_(forall_var_0_):
                    d_1_i_: int = forall_var_0_
                    return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len(d_0_urls_)))) or ((((d_0_urls_)[d_1_i_]) in (((q).site).pages)) and (((d_0_urls_)[d_1_i_]) not in (_dafny.SeqWithoutIsStrInference((d_0_urls_)[:d_1_i_:]))))
                return _dafny.quantifier(_dafny.IntegerRange(0, len(d_0_urls_)), True, lambda0_)
        if True:
            if source0_.is_NoPageBySite:
                return (((len(((q).site).pages)) > (0)) and ((((q).site).unread) == (0))) and (default__.Recent(q, ((q).site).on))
        if True:
            if source0_.is_NoPageByExport:
                d_2_s_ = source0_.source
                return ((((0) <= (d_2_s_)) and ((d_2_s_) < (len((q).sources)))) and (KeywordEvidence.default__.Complete(((q).sources)[d_2_s_]))) and (((((q).sources)[d_2_s_]).market) == ((g).market))
        if True:
            return True
    @staticmethod
    def HeadsConsidered(q, e, i):
        def lambda0_(forall_var_0_):
            d_0_h_: int = forall_var_0_
            return not (((0) <= (d_0_h_)) and ((d_0_h_) < (len((((q).phrases)[i]).heads)))) or ((((((q).phrases)[i]).heads)[d_0_h_]) in ((((e).groups)[(((e).lines)[i]).group]).considered))
        return not ((((i) < (len((e).lines))) and (((0) <= ((((e).lines)[i]).group)) and (((((e).lines)[i]).group) < (len((e).groups))))) and (KeywordRecord.default__.Creates((((e).groups)[(((e).lines)[i]).group]).decision))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((((q).phrases)[i]).heads)), True, lambda0_))
    @staticmethod
    def SearchedFor(q, e, j, query):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).phrases)))) and ((d_0_i_) < (len((e).lines)))) and (((((e).lines)[d_0_i_]).group) == (j))) and (((((q).phrases)[d_0_i_]).text) == (query))
        return ((query) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((query) == ((((e).groups)[j]).need)) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).phrases)), False, lambda0_)))
    @staticmethod
    def Supported(q, e, j):
        pat_let_tv0_ = q
        pat_let_tv1_ = e
        pat_let_tv2_ = j
        pat_let_tv3_ = q
        d_0_g_ = ((e).groups)[j]
        def iife0_(_pat_let0_0):
            def iife1_(d_1_r_):
                def iife2_():
                    coll0_ = _dafny.Set()
                    compr_0_: int
                    for compr_0_ in _dafny.IntegerRange(0, len((d_1_r_).sites)):
                        d_2_i_: int = compr_0_
                        if ((0) <= (d_2_i_)) and ((d_2_i_) < (len((d_1_r_).sites))):
                            coll0_ = coll0_.union(_dafny.Set([((d_1_r_).sites)[d_2_i_]]))
                    return _dafny.Set(coll0_)
                return ((((default__.SearchedFor(pat_let_tv0_, pat_let_tv1_, pat_let_tv2_, (d_1_r_).query)) and (((d_1_r_).market) == ((d_0_g_).market))) and (default__.Recent(pat_let_tv3_, (d_1_r_).on))) and ((KeywordRecord.default__.ShapeOf((d_0_g_).decision)) in ((d_1_r_).shapes))) and ((len(iife2_()
                )) >= (3))
            return iife1_(_pat_let0_0)
        return not (KeywordRecord.default__.Creates((d_0_g_).decision)) or ((((0) <= ((d_0_g_).results)) and (((d_0_g_).results) < (len((q).results)))) and (iife0_(((q).results)[(d_0_g_).results])))
    @staticmethod
    def Distinct(a, b):
        return (not (((a).market) == ((b).market)) or (((a).need) != ((b).need))) and (not ((KeywordRecord.default__.Creates((a).decision)) and (KeywordRecord.default__.Creates((b).decision))) or (((a).page) != ((b).page)))
    @staticmethod
    def PurposeHeld(q, e, j):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (j))) or (default__.Distinct(((e).groups)[d_0_i_], ((e).groups)[j]))
        return (not (KeywordRecord.default__.Creates((((e).groups)[j]).decision)) or ((((((e).groups)[j]).page) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((((e).groups)[j]).page) not in (((q).site).pages)))) and (_dafny.quantifier(_dafny.IntegerRange(0, j), True, lambda0_))
    @staticmethod
    def JudgedOn(t, asOf):
        if (((t).approval).is_Approval) and ((((t).approval).on) < (asOf)):
            return ((t).approval).on
        elif True:
            return asOf
    @staticmethod
    def LookupHeld(q, s):
        pat_let_tv0_ = s
        pat_let_tv1_ = s
        pat_let_tv2_ = s
        pat_let_tv3_ = s
        pat_let_tv4_ = s
        pat_let_tv5_ = s
        source0_ = (s).quote
        if True:
            if source0_.is_Nothing:
                return ((s).charged) == (KeywordEvidence.Maybe_Some(0))
        if True:
            d_0_k_ = source0_.value
            def iife0_(_pat_let1_0):
                def iife1_(d_1_t_):
                    return ((((QuotePolicy.default__.YesCurrent((d_1_t_).approval, (pat_let_tv0_).on)) and ((((d_1_t_).scope).country) == (((pat_let_tv1_).market).country))) and ((((d_1_t_).scope).language) == (((pat_let_tv2_).market).language))) and (((pat_let_tv3_).rows) <= ((((d_1_t_).scope).requests) * (((d_1_t_).scope).rows)))) and (not (((pat_let_tv4_).kind) == (KeywordEvidence.Kind_Rival())) or (((pat_let_tv5_).site) in (((d_1_t_).scope).targets)))
                return iife1_(_pat_let1_0)
            return ((((0) <= (d_0_k_)) and ((d_0_k_) < (len((q).quotes)))) and (not (((s).charged).is_Some) or ((((s).charged).value) >= (0)))) and (iife0_(((q).quotes)[d_0_k_]))
    @staticmethod
    def SameYes(a, b):
        return ((((((((a).is_Approval) and ((b).is_Approval)) and (((a).person) == ((b).person))) and (((a).on) == ((b).on))) and (((a).currency) == ((b).currency))) and (((a).total) == ((b).total))) and (QuotePolicy.default__.Covers((a).scope, (b).scope))) and (QuotePolicy.default__.Covers((b).scope, (a).scope))
    @staticmethod
    def Bill(q, s, k):
        if ((((s).quote).is_Some) and (((0) <= (((s).quote).value)) and ((((s).quote).value) < (len((q).quotes))))) and (default__.SameYes((((q).quotes)[((s).quote).value]).approval, (((q).quotes)[k]).approval)):
            if ((s).charged).is_Some:
                return ((s).charged).value
            elif True:
                return (((q).quotes)[((s).quote).value]).total
        elif True:
            return 0
    @staticmethod
    def ReviewHeld(q, g):
        if KeywordRecord.default__.Acts((g).decision):
            return (((((g).action) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((g).measure) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((g).review).is_Some)) and ((((g).review).value) >= (((q).asOf) + (28)))
        elif ((g).decision) == (KeywordRecord.Decision_Reject()):
            return True
        elif True:
            return ((((g).action) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((g).review).is_Some)) and ((((g).review).value) > ((q).asOf))
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_PhrasesKept(), Rule_PhraseOnce(), Rule_SourcesKept(), Rule_RowsKept(), Rule_ReadingsReal(), Rule_DemandKept(), Rule_WindowSound(), Rule_RecurringShown(), Rule_AbsenceHeld(), Rule_DecisionFollows(), Rule_PagesConsidered(), Rule_ResultsSupport(), Rule_PurposeDistinct(), Rule_ReasonGiven(), Rule_LookupCovered(), Rule_LookupWithinYes(), Rule_ReviewSet(), Rule_Judged()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_PhrasesKept()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_PhrasesKept(self) -> bool:
        return isinstance(self, Rule_PhrasesKept)
    @property
    def is_PhraseOnce(self) -> bool:
        return isinstance(self, Rule_PhraseOnce)
    @property
    def is_SourcesKept(self) -> bool:
        return isinstance(self, Rule_SourcesKept)
    @property
    def is_RowsKept(self) -> bool:
        return isinstance(self, Rule_RowsKept)
    @property
    def is_ReadingsReal(self) -> bool:
        return isinstance(self, Rule_ReadingsReal)
    @property
    def is_DemandKept(self) -> bool:
        return isinstance(self, Rule_DemandKept)
    @property
    def is_WindowSound(self) -> bool:
        return isinstance(self, Rule_WindowSound)
    @property
    def is_RecurringShown(self) -> bool:
        return isinstance(self, Rule_RecurringShown)
    @property
    def is_AbsenceHeld(self) -> bool:
        return isinstance(self, Rule_AbsenceHeld)
    @property
    def is_DecisionFollows(self) -> bool:
        return isinstance(self, Rule_DecisionFollows)
    @property
    def is_PagesConsidered(self) -> bool:
        return isinstance(self, Rule_PagesConsidered)
    @property
    def is_ResultsSupport(self) -> bool:
        return isinstance(self, Rule_ResultsSupport)
    @property
    def is_PurposeDistinct(self) -> bool:
        return isinstance(self, Rule_PurposeDistinct)
    @property
    def is_ReasonGiven(self) -> bool:
        return isinstance(self, Rule_ReasonGiven)
    @property
    def is_LookupCovered(self) -> bool:
        return isinstance(self, Rule_LookupCovered)
    @property
    def is_LookupWithinYes(self) -> bool:
        return isinstance(self, Rule_LookupWithinYes)
    @property
    def is_ReviewSet(self) -> bool:
        return isinstance(self, Rule_ReviewSet)
    @property
    def is_Judged(self) -> bool:
        return isinstance(self, Rule_Judged)
class Rule_PhrasesKept(Rule, NamedTuple('PhrasesKept', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.PhrasesKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PhrasesKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PhraseOnce(Rule, NamedTuple('PhraseOnce', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.PhraseOnce'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PhraseOnce)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SourcesKept(Rule, NamedTuple('SourcesKept', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.SourcesKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SourcesKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_RowsKept(Rule, NamedTuple('RowsKept', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.RowsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_RowsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReadingsReal(Rule, NamedTuple('ReadingsReal', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.ReadingsReal'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReadingsReal)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DemandKept(Rule, NamedTuple('DemandKept', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.DemandKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DemandKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_WindowSound(Rule, NamedTuple('WindowSound', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.WindowSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_WindowSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_RecurringShown(Rule, NamedTuple('RecurringShown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.RecurringShown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_RecurringShown)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AbsenceHeld(Rule, NamedTuple('AbsenceHeld', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.AbsenceHeld'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AbsenceHeld)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DecisionFollows(Rule, NamedTuple('DecisionFollows', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.DecisionFollows'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DecisionFollows)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PagesConsidered(Rule, NamedTuple('PagesConsidered', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.PagesConsidered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PagesConsidered)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ResultsSupport(Rule, NamedTuple('ResultsSupport', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.ResultsSupport'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ResultsSupport)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PurposeDistinct(Rule, NamedTuple('PurposeDistinct', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.PurposeDistinct'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PurposeDistinct)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReasonGiven(Rule, NamedTuple('ReasonGiven', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.ReasonGiven'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReasonGiven)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LookupCovered(Rule, NamedTuple('LookupCovered', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.LookupCovered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LookupCovered)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LookupWithinYes(Rule, NamedTuple('LookupWithinYes', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.LookupWithinYes'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LookupWithinYes)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReviewSet(Rule, NamedTuple('ReviewSet', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.ReviewSet'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReviewSet)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Judged(Rule, NamedTuple('Judged', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordPolicy.Rule.Judged'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Judged)
    def __hash__(self) -> int:
        return super().__hash__()
