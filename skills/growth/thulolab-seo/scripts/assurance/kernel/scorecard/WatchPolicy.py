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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Latest(stored, day, whole):
        if (len(stored)) == (0):
            return IndexLossReadings.Option_None()
        elif True:
            d_0_rest_ = default__.Latest(_dafny.SeqWithoutIsStrInference((stored)[:(len(stored)) - (1):]), day, whole)
            d_1_last_ = (stored)[(len(stored)) - (1)]
            if ((((d_1_last_).day) < (day)) and (not (whole) or ((d_1_last_).whole))) and (((d_0_rest_).is_None) or ((((d_0_rest_).value).day) <= ((d_1_last_).day))):
                return IndexLossReadings.Option_Some(d_1_last_)
            elif True:
                return d_0_rest_
    @staticmethod
    def Baseline(stored, day):
        d_0_sound_ = default__.Latest(stored, day, True)
        if (d_0_sound_).is_Some:
            return d_0_sound_
        elif True:
            return default__.Latest(stored, day, False)
    @staticmethod
    def SampleOf(seen):
        if (seen).is_None:
            return IndexLossReadings.Option_None()
        elif True:
            def iife0_():
                coll0_ = _dafny.Map()
                compr_0_: _dafny.Seq
                for compr_0_ in (((seen).value).pages).keys.Elements:
                    d_0_url_: _dafny.Seq = compr_0_
                    if (d_0_url_) in (((seen).value).pages):
                        coll0_[d_0_url_] = IndexLossReadings.Reading_Reading((((seen).value).pages)[d_0_url_], IndexLossReadings.Option_None())
                return _dafny.Map(coll0_)
            return IndexLossReadings.Option_Some(IndexLossReadings.Sample_Sample(default__.Measure, iife0_()
))
    @staticmethod
    def RequestOf(w):
        d_0_base_ = default__.Baseline((w).stored, (w).day)
        d_1_before_ = IndexLossReadings.Snapshot_Snapshot((w).site, (((d_0_base_).value).day if (d_0_base_).is_Some else ((w).day) - (1)), IndexLossReadings.Option_None(), default__.SampleOf(d_0_base_), (w).earlier)
        d_2_now_ = IndexLossReadings.Snapshot_Snapshot((w).site, (w).day, IndexLossReadings.Option_None(), default__.SampleOf((w).now), (w).later)
        def iife0_():
            coll0_ = _dafny.Map()
            compr_0_: _dafny.Seq
            for compr_0_ in ((w).removed).Elements:
                d_3_url_: _dafny.Seq = compr_0_
                if (d_3_url_) in ((w).removed):
                    coll0_[d_3_url_] = (w).day
            return _dafny.Map(coll0_)
        return IndexLossReadings.Request_Request((w).site, (w).asOf, IndexLossReadings.Facts_Facts(d_1_before_, d_2_now_, iife0_()
), _dafny.SeqWithoutIsStrInference([]), IndexLossReadings.Option_None())
    @staticmethod
    def ReportFits(w):
        d_0_q_ = default__.RequestOf(w)
        return (IndexLossPolicy.default__.Valid(d_0_q_)) and (((w).told) == (IndexLossPolicy.default__.Decide(d_0_q_)))
    @staticmethod
    def StateNow(w, url):
        if (((w).now).is_Some) and ((url) in ((((w).now).value).pages)):
            return ((((w).now).value).pages)[url]
        elif True:
            return IndexLossReadings.State_NotRead()
    @staticmethod
    def FateNow(w, url):
        if (url) in ((w).removed):
            return WorkPolicy.Fate_Superseded()
        elif True:
            source0_ = default__.StateNow(w, url)
            if True:
                if source0_.is_Indexed:
                    return WorkPolicy.Fate_Closed()
            if True:
                if source0_.is_NotRead:
                    return WorkPolicy.Fate_Carried()
            if True:
                return WorkPolicy.Fate_Open()
    @staticmethod
    def OpenPages(w):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((w).waiting)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len((w).waiting)))) and ((default__.FateNow(w, (((w).waiting)[d_0_i_]).url)) == (WorkPolicy.Fate_Open())):
                    coll0_ = coll0_.union(_dafny.Set([(((w).waiting)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return (IndexLossPolicy.default__.LostPages((default__.RequestOf(w)).facts)) | (iife0_()
        )
    @staticmethod
    def Why(s):
        if (s).is_Unknown:
            return IndexLossReadings.Option_Some((s).why)
        elif True:
            return IndexLossReadings.Option_None()
    @staticmethod
    def JobOf(r):
        return Job_Job((r).verdict, _dafny.SeqWithoutIsStrInference([default__.Why((r).coverage), default__.Why((r).sample), default__.Why((r).clicks), default__.Why((r).impressions)]))
    @staticmethod
    def NeedsWork(w, open_):
        def lambda0_(exists_var_0_):
            d_0_url_: _dafny.Seq = exists_var_0_
            return ((d_0_url_) in (((w).told).lines)) and ((((((w).told).lines)[d_0_url_]).class__) == (IndexLossAnswers.Class_Unread()))
        return (((((w).told).verdict) == (IndexLossAnswers.Verdict_InvestigateSite())) or ((open_) != (_dafny.Set({})))) or (_dafny.quantifier((((w).told).lines).keys.Elements, False, lambda0_))
    @staticmethod
    def WorkFits(w):
        d_0_open_ = default__.OpenPages(w)
        return (((w).listed) == (d_0_open_)) and (((w).job) == ((IndexLossReadings.Option_Some(default__.JobOf((w).told)) if default__.NeedsWork(w, d_0_open_) else IndexLossReadings.Option_None())))
    @staticmethod
    def PageFits(w, p):
        return (((p).known) and (((p).told) == (_dafny.SeqWithoutIsStrInference([default__.FateNow(w, (p).url)])))) and (((p).kept) == ((IndexLossReadings.Option_Some((p).since) if (((p).told)[0]) in (_dafny.Set({WorkPolicy.Fate_Open(), WorkPolicy.Fate_Carried()})) else IndexLossReadings.Option_None())))
    @staticmethod
    def WholeNow(w, base):
        def lambda0_(forall_var_0_):
            d_0_url_: _dafny.Seq = forall_var_0_
            return not ((d_0_url_) in ((((w).now).value).pages)) or ((((((w).now).value).pages)[d_0_url_]) != (IndexLossReadings.State_NotRead()))
        def lambda1_(forall_var_1_):
            d_1_url_: _dafny.Seq = forall_var_1_
            return not ((d_1_url_) in (((base).value).pages)) or (((d_1_url_) in ((((w).now).value).pages)) or ((d_1_url_) in ((w).removed)))
        return (((((w).now).value).whole) and (_dafny.quantifier(((((w).now).value).pages).keys.Elements, True, lambda0_))) and (not ((base).is_Some) or (_dafny.quantifier((((base).value).pages).keys.Elements, True, lambda1_)))
    @staticmethod
    def NextFits(w):
        pat_let_tv0_ = w
        pat_let_tv1_ = w
        pat_let_tv2_ = w
        pat_let_tv3_ = w
        pat_let_tv4_ = w
        pat_let_tv5_ = w
        pat_let_tv6_ = w
        d_0_base_ = default__.Baseline((w).stored, (w).day)
        if ((w).now).is_None:
            return ((w).next_) == ((w).stored)
        elif True:
            d_1_held_ = (_dafny.SeqWithoutIsStrInference([(d_0_base_).value]) if (d_0_base_).is_Some else _dafny.SeqWithoutIsStrInference([]))
            def iife0_(_pat_let1_0):
                def iife1_(d_2_last_):
                    def lambda0_(forall_var_0_):
                        d_3_url_: _dafny.Seq = forall_var_0_
                        return not ((d_3_url_) in ((d_2_last_).pages)) or ((((d_3_url_) not in ((pat_let_tv2_).removed)) and ((d_3_url_) in ((((pat_let_tv3_).now).value).pages))) and ((((d_2_last_).pages)[d_3_url_]) == (((((pat_let_tv4_).now).value).pages)[d_3_url_])))
                    def lambda1_(forall_var_1_):
                        d_4_url_: _dafny.Seq = forall_var_1_
                        return not ((d_4_url_) in (((d_0_base_).value).pages)) or ((((d_4_url_) in ((pat_let_tv5_).removed)) or ((d_4_url_) not in ((((pat_let_tv6_).now).value).pages))) or ((d_4_url_) in ((d_2_last_).pages)))
                    return (((((d_2_last_).day) == ((pat_let_tv0_).day)) and (((d_2_last_).whole) == (default__.WholeNow(pat_let_tv1_, d_0_base_)))) and (_dafny.quantifier(((d_2_last_).pages).keys.Elements, True, lambda0_))) and (not ((d_0_base_).is_Some) or (_dafny.quantifier((((d_0_base_).value).pages).keys.Elements, True, lambda1_)))
                return iife1_(_pat_let1_0)
            return (((len((w).next_)) == ((len(d_1_held_)) + (1))) and ((_dafny.SeqWithoutIsStrInference(((w).next_)[:len(d_1_held_):])) == (d_1_held_))) and (iife0_(((w).next_)[len(d_1_held_)]))
    @_dafny.classproperty
    def Measure(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "URL Inspection"))
class Seen:
    @classmethod
    def default(cls, ):
        return lambda: Seen_Seen(int(0), False, _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Seen(self) -> bool:
        return isinstance(self, Seen_Seen)
class Seen_Seen(Seen, NamedTuple('Seen', [('day', Any), ('whole', Any), ('pages', Any)])):
    def __dafnystr__(self) -> str:
        return f'WatchPolicy.Seen.Seen({_dafny.string_of(self.day)}, {_dafny.string_of(self.whole)}, {_dafny.string_of(self.pages)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Seen_Seen) and self.day == __o.day and self.whole == __o.whole and self.pages == __o.pages
    def __hash__(self) -> int:
        return super().__hash__()
class Job:
    @classmethod
    def default(cls, ):
        return lambda: Job_Job(IndexLossAnswers.Verdict.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Job(self) -> bool:
        return isinstance(self, Job_Job)
class Job_Job(Job, NamedTuple('Job', [('verdict', Any), ('reasons', Any)])):
    def __dafnystr__(self) -> str:
        return f'WatchPolicy.Job.Job({_dafny.string_of(self.verdict)}, {_dafny.string_of(self.reasons)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Job_Job) and self.verdict == __o.verdict and self.reasons == __o.reasons
    def __hash__(self) -> int:
        return super().__hash__()
class Page:
    @classmethod
    def default(cls, ):
        return lambda: Page_Page(False, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), _dafny.Seq({}), IndexLossReadings.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Page(self) -> bool:
        return isinstance(self, Page_Page)
class Page_Page(Page, NamedTuple('Page', [('known', Any), ('url', Any), ('since', Any), ('told', Any), ('kept', Any)])):
    def __dafnystr__(self) -> str:
        return f'WatchPolicy.Page.Page({_dafny.string_of(self.known)}, {self.url.VerbatimString(True)}, {_dafny.string_of(self.since)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.kept)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Page_Page) and self.known == __o.known and self.url == __o.url and self.since == __o.since and self.told == __o.told and self.kept == __o.kept
    def __hash__(self) -> int:
        return super().__hash__()
class Watch:
    @classmethod
    def default(cls, ):
        return lambda: Watch_Watch(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0), _dafny.Seq({}), IndexLossReadings.Option.default()(), _dafny.Set({}), IndexLossReadings.Option.default()(), IndexLossReadings.Option.default()(), IndexLossAnswers.Report.default()(), _dafny.Seq({}), _dafny.Set({}), IndexLossReadings.Option.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Watch(self) -> bool:
        return isinstance(self, Watch_Watch)
class Watch_Watch(Watch, NamedTuple('Watch', [('site', Any), ('day', Any), ('asOf', Any), ('stored', Any), ('now', Any), ('removed', Any), ('earlier', Any), ('later', Any), ('told', Any), ('waiting', Any), ('listed', Any), ('job', Any), ('next_', Any)])):
    def __dafnystr__(self) -> str:
        return f'WatchPolicy.Watch.Watch({self.site.VerbatimString(True)}, {_dafny.string_of(self.day)}, {_dafny.string_of(self.asOf)}, {_dafny.string_of(self.stored)}, {_dafny.string_of(self.now)}, {_dafny.string_of(self.removed)}, {_dafny.string_of(self.earlier)}, {_dafny.string_of(self.later)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.waiting)}, {_dafny.string_of(self.listed)}, {_dafny.string_of(self.job)}, {_dafny.string_of(self.next_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Watch_Watch) and self.site == __o.site and self.day == __o.day and self.asOf == __o.asOf and self.stored == __o.stored and self.now == __o.now and self.removed == __o.removed and self.earlier == __o.earlier and self.later == __o.later and self.told == __o.told and self.waiting == __o.waiting and self.listed == __o.listed and self.job == __o.job and self.next_ == __o.next_
    def __hash__(self) -> int:
        return super().__hash__()
