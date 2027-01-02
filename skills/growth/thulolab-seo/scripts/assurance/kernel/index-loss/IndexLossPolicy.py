import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
import IndexLossAnswers as IndexLossAnswers
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Classify(f, url):
        if (url) in ((f).removed):
            return IndexLossAnswers.Class_Removed()
        elif (IndexLossSignals.default__.StateAt((f).now, url)) == (IndexLossReadings.State_NotRead()):
            return IndexLossAnswers.Class_Unread()
        elif (IndexLossSignals.default__.StateAt((f).before, url)) == (IndexLossReadings.State_Indexed()):
            if (IndexLossSignals.default__.StateAt((f).now, url)) == (IndexLossReadings.State_Indexed()):
                return IndexLossAnswers.Class_Kept()
            elif True:
                return IndexLossAnswers.Class_Lost()
        elif (IndexLossSignals.default__.StateAt((f).before, url)) == (IndexLossReadings.State_NotRead()):
            if IndexLossSignals.default__.IsNew(f, url):
                return IndexLossAnswers.Class_New()
            elif True:
                return IndexLossAnswers.Class_NoHistory()
        elif (IndexLossSignals.default__.StateAt((f).now, url)) == (IndexLossReadings.State_Indexed()):
            return IndexLossAnswers.Class_Gained()
        elif True:
            return IndexLossAnswers.Class_StillOut()
    @staticmethod
    def StepFor(class__, state, calm):
        source0_ = class__
        if True:
            if source0_.is_Removed:
                return IndexLossAnswers.Step_Nothing()
        if True:
            if source0_.is_Kept:
                return IndexLossAnswers.Step_Nothing()
        if True:
            if source0_.is_Gained:
                return IndexLossAnswers.Step_Nothing()
        if True:
            if source0_.is_Unread:
                return IndexLossAnswers.Step_ReadAgain()
        if True:
            if source0_.is_Lost:
                return IndexLossAnswers.Step_Investigate()
        if True:
            if source0_.is_NoHistory:
                if (state) == (IndexLossReadings.State_Indexed()):
                    return IndexLossAnswers.Step_Nothing()
                elif True:
                    return IndexLossAnswers.Step_FindHistory()
        if True:
            if source0_.is_StillOut:
                if calm:
                    return IndexLossAnswers.Step_FixPage()
                elif True:
                    return IndexLossAnswers.Step_SiteFirst()
        if True:
            if (state) == (IndexLossReadings.State_Indexed()):
                return IndexLossAnswers.Step_Nothing()
            elif not(calm):
                return IndexLossAnswers.Step_SiteFirst()
            elif ((state) == (IndexLossReadings.State_Discovered())) or ((state) == (IndexLossReadings.State_NotKnown())):
                return IndexLossAnswers.Step_Wait()
            elif True:
                return IndexLossAnswers.Step_FixPage()
    @staticmethod
    def Lines(f):
        d_0_calm_ = IndexLossSignals.default__.Calm(f)
        d_1_all_ = IndexLossSignals.default__.Population(f)
        def iife0_():
            coll0_ = _dafny.Map()
            compr_0_: _dafny.Seq
            for compr_0_ in (d_1_all_).Elements:
                d_2_url_: _dafny.Seq = compr_0_
                if (d_2_url_) in (d_1_all_):
                    coll0_[d_2_url_] = IndexLossAnswers.Line_Line(default__.Classify(f, d_2_url_), default__.StepFor(default__.Classify(f, d_2_url_), IndexLossSignals.default__.StateAt((f).now, d_2_url_), d_0_calm_))
            return _dafny.Map(coll0_)
        return iife0_()
    @staticmethod
    def LostPages(f):
        d_0_all_ = IndexLossSignals.default__.Population(f)
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: _dafny.Seq
            for compr_0_ in (d_0_all_).Elements:
                d_1_url_: _dafny.Seq = compr_0_
                if ((d_1_url_) in (d_0_all_)) and ((default__.Classify(f, d_1_url_)) == (IndexLossAnswers.Class_Lost())):
                    coll0_ = coll0_.union(_dafny.Set([d_1_url_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def CountFell(f):
        d_0_count_ = IndexLossSignals.default__.Coverage(f)
        return ((d_0_count_).is_Steady) and ((((d_0_count_).left).high) < (((d_0_count_).was).low))
    @staticmethod
    def Decision(f):
        if IndexLossSignals.default__.AnyFalls(f):
            return IndexLossAnswers.Verdict_InvestigateSite()
        elif ((default__.LostPages(f)) != (_dafny.Set({}))) or (default__.CountFell(f)):
            return IndexLossAnswers.Verdict_InvestigatePages()
        elif ((((IndexLossSignals.default__.Coverage(f)).is_Unknown) or ((IndexLossSignals.default__.Sampled(f)).is_Unknown)) or ((IndexLossSignals.default__.Clicks(f)).is_Unknown)) or ((IndexLossSignals.default__.Impressions(f)).is_Unknown):
            return IndexLossAnswers.Verdict_Undecided()
        elif True:
            return IndexLossAnswers.Verdict_AllSteady()
    @staticmethod
    def Severe(s):
        return ((s).is_Falling) and ((s).severe)
    @staticmethod
    def PeriodFits(t, day):
        return not ((t).is_Some) or ((((((t).value).start) <= (((t).value).end)) and ((((t).value).end) <= (day))) and (((0) <= (((t).value).clicks)) and ((((t).value).clicks) <= (((t).value).impressions))))
    @staticmethod
    def CountFits(i):
        return not ((i).is_Some) or (((((i).value).indexed) >= (0)) and ((((i).value).eligible) >= (0)))
    @staticmethod
    def Valid(q):
        def lambda0_(forall_var_0_):
            d_0_url_: _dafny.Seq = forall_var_0_
            return not ((d_0_url_) in (((q).facts).removed)) or (((((q).facts).removed)[d_0_url_]) <= ((((q).facts).now).day))
        def lambda1_(forall_var_1_):
            d_1_url_: _dafny.Seq = forall_var_1_
            return not ((d_1_url_) in (IndexLossSignals.default__.Pages(((q).facts).now))) or (not ((((IndexLossSignals.default__.Pages(((q).facts).now))[d_1_url_]).published).is_Some) or (((((IndexLossSignals.default__.Pages(((q).facts).now))[d_1_url_]).published).value) <= ((((q).facts).now).day)))
        return ((((((((((((q).facts).before).site) == ((q).site)) and (((((q).facts).now).site) == ((q).site))) and (((((((q).facts).before).day) < ((((q).facts).now).day)) and (((((q).facts).now).day) <= ((q).asOf))) and (((q).asOf) <= (((((q).facts).now).day) + (default__.Fortnight))))) and (default__.CountFits((((q).facts).before).index))) and (default__.CountFits((((q).facts).now).index))) and (default__.PeriodFits((((q).facts).before).traffic, (((q).facts).now).day))) and (default__.PeriodFits((((q).facts).now).traffic, (((q).facts).now).day))) and (_dafny.quantifier((((q).facts).removed).keys.Elements, True, lambda0_))) and (_dafny.quantifier((IndexLossSignals.default__.Pages(((q).facts).now)).keys.Elements, True, lambda1_))
    @staticmethod
    def PlanFits(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        def iife0_(_pat_let0_0):
            def iife1_(d_0_p_):
                return ((((((((1) <= (len((d_0_p_).change))) and ((len((d_0_p_).change)) <= (default__.PlanLimit))) and ((len((d_0_p_).hold)) >= (len((d_0_p_).change)))) and (((d_0_p_).change).isdisjoint((d_0_p_).hold))) and ((((d_0_p_).change) | ((d_0_p_).hold)).issubset(default__.LostPages((pat_let_tv0_).facts)))) and (((d_0_p_).hypothesis) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((d_0_p_).start) >= ((((pat_let_tv1_).facts).now).day))) and (((d_0_p_).review) >= (((d_0_p_).start) + (28)))
            return iife1_(_pat_let0_0)
        return not (((q).plan).is_Some) or (iife0_(((q).plan).value))
    @staticmethod
    def Holds(rule, q, r):
        source0_ = rule
        if True:
            if source0_.is_ReadingsFit:
                return default__.Valid(q)
        if True:
            if source0_.is_PlanRule:
                return default__.PlanFits(q)
        if True:
            if source0_.is_DatesRule:
                return ((((r).before) == ((((q).facts).before).day)) and (((r).now) == ((((q).facts).now).day))) and (((r).recheck) == (((((q).facts).now).day) + (default__.Fortnight)))
        if True:
            if source0_.is_CoverageRule:
                return ((r).coverage) == (IndexLossSignals.default__.Coverage((q).facts))
        if True:
            if source0_.is_SampleRule:
                return ((r).sample) == (IndexLossSignals.default__.Sampled((q).facts))
        if True:
            if source0_.is_TrafficRule:
                return (((r).clicks) == (IndexLossSignals.default__.Clicks((q).facts))) and (((r).impressions) == (IndexLossSignals.default__.Impressions((q).facts)))
        if True:
            if source0_.is_VerdictRule:
                return (((r).verdict) == (default__.Decision((q).facts))) and (((r).severe) == ((((default__.Severe(IndexLossSignals.default__.Coverage((q).facts))) or (default__.Severe(IndexLossSignals.default__.Sampled((q).facts)))) or (default__.Severe(IndexLossSignals.default__.Clicks((q).facts)))) or (default__.Severe(IndexLossSignals.default__.Impressions((q).facts)))))
        if True:
            if source0_.is_PagesRule:
                return ((r).lines) == (default__.Lines((q).facts))
        if True:
            return (((r).cause) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "UNKNOWN")))) and (((r).events) == ((q).events))
    @staticmethod
    def Decide(q):
        return IndexLossAnswers.Report_Report((((q).facts).before).day, (((q).facts).now).day, IndexLossSignals.default__.Coverage((q).facts), IndexLossSignals.default__.Sampled((q).facts), IndexLossSignals.default__.Clicks((q).facts), IndexLossSignals.default__.Impressions((q).facts), default__.Decision((q).facts), (((default__.Severe(IndexLossSignals.default__.Coverage((q).facts))) or (default__.Severe(IndexLossSignals.default__.Sampled((q).facts)))) or (default__.Severe(IndexLossSignals.default__.Clicks((q).facts)))) or (default__.Severe(IndexLossSignals.default__.Impressions((q).facts))), default__.Lines((q).facts), ((((q).facts).now).day) + (default__.Fortnight), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "UNKNOWN")), (q).events)
    @_dafny.classproperty
    def Fortnight(instance):
        return 14
    @_dafny.classproperty
    def PlanLimit(instance):
        return 10
