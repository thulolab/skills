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
import KeywordLookups as KeywordLookups
import KeywordPolicy as KeywordPolicy
import QuoteChecker as QuoteChecker
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def PhrasesKeptAt(q, e):
        at: int = int(0)
        if ((len((q).phrases)) == (0)) or ((len((e).lines)) != (len((q).phrases))):
            if (len((e).lines)) < (len((q).phrases)):
                at = len((e).lines)
            elif True:
                at = len((q).phrases)
            return at
        hi0_ = len((q).phrases)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.LineKept(q, e, d_0_i_)):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def PhraseOnceAt(q, e):
        at: int = int(0)
        d_0_met_: _dafny.Set
        d_0_met_ = _dafny.Set({})
        hi0_ = len((q).phrases)
        for d_1_i_ in range(0, hi0_):
            d_2_name_: tuple
            d_2_name_ = ((((q).phrases)[d_1_i_]).text, (((q).phrases)[d_1_i_]).market)
            if (d_2_name_) in (d_0_met_):
                at = d_1_i_
                return at
            d_0_met_ = (d_0_met_) | (_dafny.Set({d_2_name_}))
        at = -1
        return at
        return at
    @staticmethod
    def SourcesKeptAt(q, e):
        at: int = int(0)
        hi0_ = len((q).sources)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.SourceDated(q, ((q).sources)[d_0_i_])):
                at = d_0_i_
                return at
        hi1_ = len((q).phrases)
        for d_1_i_ in range(0, hi1_):
            d_2_p_: KeywordEvidence.Phrase
            d_2_p_ = ((q).phrases)[d_1_i_]
            def lambda0_(forall_var_0_):
                d_3_r_: int = forall_var_0_
                return not (((0) <= (d_3_r_)) and ((d_3_r_) < (len((d_2_p_).seen)))) or (KeywordPolicy.default__.ReadingSourced(q, d_2_p_, ((d_2_p_).seen)[d_3_r_]))
            if not(((len((d_2_p_).seen)) > (0)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_2_p_).seen)), True, lambda0_))):
                at = (len((q).sources)) + (d_1_i_)
                return at
        at = -1
        return at
        return at
    @staticmethod
    def RowsKeptAt(q, e):
        at: int = int(0)
        hi0_ = len((q).sources)
        for d_0_s_ in range(0, hi0_):
            d_1_found_: int
            d_1_found_ = 0
            hi1_ = len((q).phrases)
            for d_2_i_ in range(0, hi1_):
                d_3_here_: int
                d_3_here_ = 0
                hi2_ = len((((q).phrases)[d_2_i_]).seen)
                for d_4_r_ in range(0, hi2_):
                    if ((((((q).phrases)[d_2_i_]).seen)[d_4_r_]).source) == (d_0_s_):
                        d_3_here_ = (d_3_here_) + (1)
                d_1_found_ = (d_1_found_) + (d_3_here_)
            if (d_1_found_) != ((((q).sources)[d_0_s_]).rows):
                at = d_0_s_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def ReadingsRealAt(q, e):
        at: int = int(0)
        hi0_ = len((q).phrases)
        for d_0_i_ in range(0, hi0_):
            def lambda0_(forall_var_0_):
                d_1_r_: int = forall_var_0_
                return not (((0) <= (d_1_r_)) and ((d_1_r_) < (len((((q).phrases)[d_0_i_]).seen)))) or (KeywordPolicy.default__.ReadingReal(((((q).phrases)[d_0_i_]).seen)[d_1_r_]))
            if not(_dafny.quantifier(_dafny.IntegerRange(0, len((((q).phrases)[d_0_i_]).seen)), True, lambda0_)):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def DemandKeptAt(q, e):
        at: int = int(0)
        hi0_ = len((q).phrases)
        for d_0_i_ in range(0, hi0_):
            if not(not ((d_0_i_) < (len((e).lines))) or (KeywordPolicy.default__.DemandHeld(q, ((q).phrases)[d_0_i_], (((e).lines)[d_0_i_]).demand))):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def WindowSoundAt(q, e):
        at: int = int(0)
        hi0_ = len((q).sources)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordEvidence.default__.WindowHeld(((q).sources)[d_0_i_])):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def RecurringShownAt(q, e):
        at: int = int(0)
        hi0_ = len((q).phrases)
        for d_0_i_ in range(0, hi0_):
            if not(not (((d_0_i_) < (len((e).lines))) and ((((e).lines)[d_0_i_]).recurring)) or (KeywordEvidence.default__.ThreeMonths(q, ((q).phrases)[d_0_i_]))):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def AbsenceHeldAt(q, e):
        at: int = int(0)
        hi0_ = len((e).groups)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.AbsenceShown(q, ((e).groups)[d_0_i_])):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def DecisionFollowsAt(q, e):
        at: int = int(0)
        d_0_wanted_: _dafny.Set
        d_0_wanted_ = _dafny.Set({})
        hi0_ = len((q).phrases)
        for d_1_i_ in range(0, hi0_):
            if ((d_1_i_) < (len((e).lines))) and (KeywordPolicy.default__.PhraseWanted(q, ((q).phrases)[d_1_i_])):
                d_0_wanted_ = (d_0_wanted_) | (_dafny.Set({(((e).lines)[d_1_i_]).group}))
        hi1_ = len((e).groups)
        for d_2_g_ in range(0, hi1_):
            if ((((e).groups)[d_2_g_]).decision) != (KeywordRecord.default__.Decide(((e).groups)[d_2_g_], (d_2_g_) in (d_0_wanted_))):
                at = d_2_g_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def PagesConsideredAt(q, e):
        at: int = int(0)
        hi0_ = len((q).phrases)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.HeadsConsidered(q, e, d_0_i_)):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def ResultsSupportAt(q, e):
        at: int = int(0)
        hi0_ = len((e).groups)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.Supported(q, e, d_0_i_)):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def PurposeDistinctAt(q, e):
        at: int = int(0)
        hi0_ = len((e).groups)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.PurposeHeld(q, e, d_0_i_)):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def ReasonGivenAt(q, e):
        at: int = int(0)
        hi0_ = len((e).groups)
        for d_0_i_ in range(0, hi0_):
            if not((((((e).groups)[d_0_i_]).need) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((((e).groups)[d_0_i_]).reason) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def LookupWithinYesAt(q, e):
        at: int = int(0)
        d_0_paid_: _dafny.Seq
        d_0_paid_ = KeywordLookups.default__.AllPaid(q)
        hi0_ = len((q).quotes)
        for d_1_k_ in range(0, hi0_):
            if (((((q).quotes)[d_1_k_]).approval).is_Approval) and ((QuotePolicy.default__.Spent(d_0_paid_, (((q).quotes)[d_1_k_]).approval)) > (((((q).quotes)[d_1_k_]).approval).total)):
                at = d_1_k_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def ReviewSetAt(q, e):
        at: int = int(0)
        hi0_ = len((e).groups)
        for d_0_i_ in range(0, hi0_):
            if not(KeywordPolicy.default__.ReviewHeld(q, ((e).groups)[d_0_i_])):
                at = d_0_i_
                return at
        at = -1
        return at
        return at
    @staticmethod
    def JudgedAt(q, e):
        at: int = int(0)
        if ((((e).judge) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) or (((e).judged) > ((q).asOf))) or ((((q).site).on) > ((e).judged)):
            at = len((q).sources)
            return at
        hi0_ = len((q).sources)
        for d_0_i_ in range(0, hi0_):
            if ((((q).sources)[d_0_i_]).on) > ((e).judged):
                at = d_0_i_
                return at
        hi1_ = len((q).results)
        for d_1_i_ in range(0, hi1_):
            if ((((q).results)[d_1_i_]).on) > ((e).judged):
                at = ((len((q).sources)) + (1)) + (d_1_i_)
                return at
        at = -1
        return at
        return at
    @staticmethod
    def CheckQuotes(q, e):
        v: Verdict = Verdict.default()()
        hi0_ = len((q).quotes)
        for d_0_k_ in range(0, hi0_):
            d_1_one_: QuoteChecker.Verdict
            out0_: QuoteChecker.Verdict
            out0_ = QuoteChecker.default__.Check(((q).quotes)[d_0_k_], KeywordLookups.default__.JudgedOn(((q).quotes)[d_0_k_], (q).asOf), _dafny.SeqWithoutIsStrInference([]))
            d_1_one_ = out0_
            if not((d_1_one_).is_Accepted):
                v = Verdict_QuoteRejected(d_0_k_, d_1_one_)
                return v
        hi1_ = len((q).sources)
        for d_2_i_ in range(0, hi1_):
            if not(KeywordLookups.default__.LookupHeld(q, ((q).sources)[d_2_i_])):
                v = Verdict_Rejected(KeywordPolicy.Rule_LookupCovered(), d_2_i_)
                return v
        hi2_ = len((q).results)
        for d_3_i_ in range(0, hi2_):
            if not(KeywordLookups.default__.PageHeld(q, ((q).results)[d_3_i_])):
                v = Verdict_Rejected(KeywordPolicy.Rule_LookupCovered(), (len((q).sources)) + (d_3_i_))
                return v
        v = Verdict_Accepted()
        return v
        return v
    @staticmethod
    def Check(q, e):
        v: Verdict = Verdict.default()()
        d_0_aPhrasesKept_: int
        out0_: int
        out0_ = default__.PhrasesKeptAt(q, e)
        d_0_aPhrasesKept_ = out0_
        if (d_0_aPhrasesKept_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_PhrasesKept(), d_0_aPhrasesKept_)
            return v
        d_1_aPhraseOnce_: int
        out1_: int
        out1_ = default__.PhraseOnceAt(q, e)
        d_1_aPhraseOnce_ = out1_
        if (d_1_aPhraseOnce_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_PhraseOnce(), d_1_aPhraseOnce_)
            return v
        d_2_aSourcesKept_: int
        out2_: int
        out2_ = default__.SourcesKeptAt(q, e)
        d_2_aSourcesKept_ = out2_
        if (d_2_aSourcesKept_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_SourcesKept(), d_2_aSourcesKept_)
            return v
        d_3_aRowsKept_: int
        out3_: int
        out3_ = default__.RowsKeptAt(q, e)
        d_3_aRowsKept_ = out3_
        if (d_3_aRowsKept_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_RowsKept(), d_3_aRowsKept_)
            return v
        d_4_aReadingsReal_: int
        out4_: int
        out4_ = default__.ReadingsRealAt(q, e)
        d_4_aReadingsReal_ = out4_
        if (d_4_aReadingsReal_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_ReadingsReal(), d_4_aReadingsReal_)
            return v
        d_5_aDemandKept_: int
        out5_: int
        out5_ = default__.DemandKeptAt(q, e)
        d_5_aDemandKept_ = out5_
        if (d_5_aDemandKept_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_DemandKept(), d_5_aDemandKept_)
            return v
        d_6_aWindowSound_: int
        out6_: int
        out6_ = default__.WindowSoundAt(q, e)
        d_6_aWindowSound_ = out6_
        if (d_6_aWindowSound_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_WindowSound(), d_6_aWindowSound_)
            return v
        d_7_aRecurringShown_: int
        out7_: int
        out7_ = default__.RecurringShownAt(q, e)
        d_7_aRecurringShown_ = out7_
        if (d_7_aRecurringShown_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_RecurringShown(), d_7_aRecurringShown_)
            return v
        d_8_quotes_: Verdict
        out8_: Verdict
        out8_ = default__.CheckQuotes(q, e)
        d_8_quotes_ = out8_
        if not((d_8_quotes_).is_Accepted):
            v = d_8_quotes_
            return v
        d_9_aLookupWithinYes_: int
        out9_: int
        out9_ = default__.LookupWithinYesAt(q, e)
        d_9_aLookupWithinYes_ = out9_
        if (d_9_aLookupWithinYes_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_LookupWithinYes(), d_9_aLookupWithinYes_)
            return v
        d_10_aJudged_: int
        out10_: int
        out10_ = default__.JudgedAt(q, e)
        d_10_aJudged_ = out10_
        if (d_10_aJudged_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_Judged(), d_10_aJudged_)
            return v
        d_11_aAbsenceHeld_: int
        out11_: int
        out11_ = default__.AbsenceHeldAt(q, e)
        d_11_aAbsenceHeld_ = out11_
        if (d_11_aAbsenceHeld_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_AbsenceHeld(), d_11_aAbsenceHeld_)
            return v
        d_12_aDecisionFollows_: int
        out12_: int
        out12_ = default__.DecisionFollowsAt(q, e)
        d_12_aDecisionFollows_ = out12_
        if (d_12_aDecisionFollows_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_DecisionFollows(), d_12_aDecisionFollows_)
            return v
        d_13_aPagesConsidered_: int
        out13_: int
        out13_ = default__.PagesConsideredAt(q, e)
        d_13_aPagesConsidered_ = out13_
        if (d_13_aPagesConsidered_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_PagesConsidered(), d_13_aPagesConsidered_)
            return v
        d_14_aResultsSupport_: int
        out14_: int
        out14_ = default__.ResultsSupportAt(q, e)
        d_14_aResultsSupport_ = out14_
        if (d_14_aResultsSupport_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_ResultsSupport(), d_14_aResultsSupport_)
            return v
        d_15_aPurposeDistinct_: int
        out15_: int
        out15_ = default__.PurposeDistinctAt(q, e)
        d_15_aPurposeDistinct_ = out15_
        if (d_15_aPurposeDistinct_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_PurposeDistinct(), d_15_aPurposeDistinct_)
            return v
        d_16_aReasonGiven_: int
        out16_: int
        out16_ = default__.ReasonGivenAt(q, e)
        d_16_aReasonGiven_ = out16_
        if (d_16_aReasonGiven_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_ReasonGiven(), d_16_aReasonGiven_)
            return v
        d_17_aReviewSet_: int
        out17_: int
        out17_ = default__.ReviewSetAt(q, e)
        d_17_aReviewSet_ = out17_
        if (d_17_aReviewSet_) != (-1):
            v = Verdict_Rejected(KeywordPolicy.Rule_ReviewSet(), d_17_aReviewSet_)
            return v
        v = Verdict_Accepted()
        return v
        return v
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
    def is_QuoteRejected(self) -> bool:
        return isinstance(self, Verdict_QuoteRejected)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_QuoteRejected(Verdict, NamedTuple('QuoteRejected', [('quote', Any), ('verdict', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordChecker.Verdict.QuoteRejected({_dafny.string_of(self.quote)}, {_dafny.string_of(self.verdict)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_QuoteRejected) and self.quote == __o.quote and self.verdict == __o.verdict
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordChecker.Verdict.Rejected({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
