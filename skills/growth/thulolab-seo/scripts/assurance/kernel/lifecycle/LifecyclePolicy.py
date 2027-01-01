import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import LifecycleTypes as LifecycleTypes
import LifecycleRecord as LifecycleRecord
import LifecycleDays as LifecycleDays
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Midnight(at):
        return (_dafny.euclidian_division(at, default__.DayLong)) * (default__.DayLong)
    @staticmethod
    def Allowed(q, act, at):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).yeses)))) and (((((q).yeses)[d_0_i_]).act) == (act))) and (((((q).yeses)[d_0_i_]).source) == ((q).source))) and (((((q).yeses)[d_0_i_]).at) <= (at))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).yeses)), False, lambda0_)
    @staticmethod
    def Since(q, at):
        return (((q).deployment).is_Some) and (((((q).deployment).value).at) <= (at))
    @staticmethod
    def Asks(q, rows):
        def lambda0_(forall_var_0_):
            def lambda1_(exists_var_0_):
                d_1_k_: int = exists_var_0_
                return (((0) <= (d_1_k_)) and ((d_1_k_) < (len(rows)))) and ((((rows)[d_1_k_]).prompt) == (((q).prompts)[d_0_i_]))
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).prompts)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(rows)), False, lambda1_))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).prompts)), True, lambda0_)
    @staticmethod
    def OwnStaged(q):
        if ((q).staged).is_None:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif not((((q).staged).value).passed):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_DidNotPass())
        elif ((((q).staged).value).source) != ((q).source):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherText())
        elif True:
            return LifecycleRecord.State_Done()
    @staticmethod
    def OwnSettled(q):
        if ((q).settled).is_None:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif True:
            d_0_run_ = ((q).settled).value
            if not((d_0_run_).passed):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_DidNotPass())
            elif ((d_0_run_).source) != ((q).source):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherText())
            elif ((q).build).is_None:
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
            elif True:
                return default__.OwnBuild(q, d_0_run_, ((q).build).value)
    @staticmethod
    def OwnBuild(q, run, build):
        if (((run).commit) != ((build).commit)) or (((run).output) != ((build).output)):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherBuild())
        elif (build).dirty:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_Uncommitted())
        elif ((build).article) and ((((q).verdict).is_None) or ((((q).verdict).value) != (LifecycleTypes.Verdict_Verdict((q).url, (q).text)))):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoVerdict())
        elif (((build).file).is_None) and (not((build).held)):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NotBuilt())
        elif True:
            return LifecycleRecord.State_Done()
    @staticmethod
    def OwnSeen(q):
        if (((q).build).is_Some) and ((((q).build).value).held):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_HeldBack())
        elif (((q).look).is_None) or (((q).build).is_None):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif not((((q).look).value).passed):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_DidNotPass())
        elif ((((q).build).value).file) != (LifecycleTypes.Option_Some((((q).look).value).file)):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherBuild())
        elif ((((q).look).value).judged) < ((((q).look).value).taken):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_TooEarly())
        elif True:
            return LifecycleRecord.State_Done()
    @staticmethod
    def OwnDeployed(q):
        if (((q).build).is_Some) and ((((q).build).value).held):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_HeldBack())
        elif ((((q).build).is_None) or (((q).deployment).is_None)) or (((q).live).is_None):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif True:
            d_0_build_ = ((q).build).value
            d_1_out_ = ((q).deployment).value
            d_2_live_ = ((q).live).value
            if not((d_1_out_).production):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_Preview())
            elif ((d_1_out_).commit) != ((d_0_build_).commit):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherBuild())
            elif (((q).plan).is_Some) and (((d_1_out_).at) < (((q).plan).value)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_HeldBack())
            elif ((d_2_live_).url) != ((q).url):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherAddress())
            elif ((d_0_build_).file) != (LifecycleTypes.Option_Some((d_2_live_).file)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherBuild())
            elif not((d_2_live_).same):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherText())
            elif not((d_2_live_).passed):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_DidNotPass())
            elif ((d_2_live_).at) < ((d_1_out_).at):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_TooEarly())
            elif not(default__.Allowed(q, LifecycleTypes.Act_Release(), (d_1_out_).at)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoYes())
            elif True:
                return LifecycleRecord.State_Done()
    @staticmethod
    def OwnSubmitted(q):
        if ((q).sent).is_None:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif True:
            d_0_sent_ = ((q).sent).value
            if ((d_0_sent_).url) != ((q).url):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherAddress())
            elif (d_0_sent_).waiting:
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_StillWaiting())
            elif not((d_0_sent_).accepted):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_DidNotPass())
            elif not(default__.Since(q, (d_0_sent_).at)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_TooEarly())
            elif not(default__.Allowed(q, LifecycleTypes.Act_Submit(), (d_0_sent_).at)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoYes())
            elif True:
                return LifecycleRecord.State_Done()
    @staticmethod
    def OwnIndexed(q):
        if ((q).reading).is_None:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif True:
            d_0_reading_ = ((q).reading).value
            if ((d_0_reading_).url) != ((q).url):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherAddress())
            elif not((d_0_reading_).indexed):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NotIndexed())
            elif ((d_0_reading_).canonical) != ((q).url):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_OtherAddress())
            elif not(default__.Since(q, (d_0_reading_).crawled)):
                return LifecycleRecord.State_Lacks(LifecycleRecord.Why_TooEarly())
            elif True:
                return LifecycleRecord.State_Done()
    @staticmethod
    def OwnAnswered(q):
        if ((q).asked).is_None:
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NoRecord())
        elif not(default__.Asks(q, (((q).asked).value).rows)):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_NotAsked())
        elif (((q).deployment).is_None) or (((((q).asked).value).first) < ((default__.Midnight((((q).deployment).value).at)) + ((default__.AskDays) * (default__.DayLong)))):
            return LifecycleRecord.State_Lacks(LifecycleRecord.Why_TooEarly())
        elif True:
            return LifecycleRecord.State_Done()
    @staticmethod
    def Own(q, rung):
        source0_ = rung
        if True:
            if source0_.is_Staged:
                return default__.OwnStaged(q)
        if True:
            if source0_.is_Settled:
                return default__.OwnSettled(q)
        if True:
            if source0_.is_Seen:
                return default__.OwnSeen(q)
        if True:
            if source0_.is_Deployed:
                return default__.OwnDeployed(q)
        if True:
            if source0_.is_Submitted:
                return default__.OwnSubmitted(q)
        if True:
            if source0_.is_Indexed:
                return default__.OwnIndexed(q)
        if True:
            return default__.OwnAnswered(q)
    @staticmethod
    def LeftOut(q, rung):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).skips)))) and (((((q).skips)[d_0_i_]).rung) == (rung))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((q).skips)), False, lambda0_)
    @staticmethod
    def Clear(q, place):
        return ((place) == (0)) or ((default__.Clear(q, (place) - (1))) and (((default__.StateAt(q, (place) - (1))) == (LifecycleRecord.State_Done())) or ((default__.StateAt(q, (place) - (1))) == (LifecycleRecord.State_Skipped()))))
    @staticmethod
    def StateAt(q, place):
        if default__.LeftOut(q, (default__.Ladder)[place]):
            return LifecycleRecord.State_Skipped()
        elif (default__.Own(q, (default__.Ladder)[place])) != (LifecycleRecord.State_Done()):
            return default__.Own(q, (default__.Ladder)[place])
        elif default__.Clear(q, place):
            return LifecycleRecord.State_Done()
        elif True:
            return LifecycleRecord.State_Blocked()
    @staticmethod
    def Top(q, below):
        while True:
            with _dafny.label():
                if (below) == (0):
                    return LifecycleTypes.Option_None()
                elif (default__.StateAt(q, (below) - (1))) == (LifecycleRecord.State_Done()):
                    return LifecycleTypes.Option_Some((default__.Ladder)[(below) - (1)])
                elif True:
                    in0_ = q
                    in1_ = (below) - (1)
                    q = in0_
                    below = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Later(q, days):
        if ((default__.StateAt(q, 3)) == (LifecycleRecord.State_Done())) and (((q).deployment).is_Some):
            return LifecycleTypes.Option_Some((default__.Midnight((((q).deployment).value).at)) + ((days) * (default__.DayLong)))
        elif True:
            return LifecycleTypes.Option_None()
    @staticmethod
    def DueAt(q, place):
        if ((default__.StateAt(q, place)) == (LifecycleRecord.State_Done())) or ((default__.StateAt(q, place)) == (LifecycleRecord.State_Skipped())):
            return LifecycleTypes.Option_None()
        elif True:
            source0_ = (default__.Ladder)[place]
            if True:
                if source0_.is_Deployed:
                    return (q).plan
            if True:
                if source0_.is_Submitted:
                    return default__.Later(q, 0)
            if True:
                if source0_.is_Indexed:
                    return default__.Later(q, default__.IndexDays)
            if True:
                if source0_.is_Answered:
                    return default__.Later(q, default__.AskDays)
            if True:
                return LifecycleTypes.Option_None()
    @staticmethod
    def Counted(prompts, rows):
        if (rows) == (_dafny.SeqWithoutIsStrInference([])):
            return LifecycleRecord.Cites_Cites(0, 0, 0)
        elif True:
            d_0_rest_ = default__.Counted(prompts, _dafny.SeqWithoutIsStrInference((rows)[1::]))
            if (((rows)[0]).prompt) not in (prompts):
                return d_0_rest_
            elif True:
                return LifecycleRecord.Cites_Cites(((d_0_rest_).answers) + (1), ((d_0_rest_).cited) + ((1 if (((rows)[0]).link) == (LifecycleTypes.Link_Linked()) else 0)), ((d_0_rest_).unread) + ((1 if (((rows)[0]).link) == (LifecycleTypes.Link_Unread()) else 0)))
    @staticmethod
    def ReadOn(q):
        d_0_top_ = default__.Top(q, len(default__.Ladder))
        d_1_held_ = (default__.OwnIndexed(q)) == (LifecycleRecord.State_Done())
        if ((d_0_top_).is_None) or ((LifecycleDays.default__.MomentOf(q, (d_0_top_).value, d_1_held_)).is_None):
            return LifecycleTypes.Option_None()
        elif True:
            return LifecycleTypes.Option_Some(default__.Midnight((LifecycleDays.default__.MomentOf(q, (d_0_top_).value, d_1_held_)).value))
    @staticmethod
    def Written(q):
        return LifecycleRecord.Report_Report((q).url, (q).source, _dafny.SeqWithoutIsStrInference([default__.StateAt(q, d_0_i_) for d_0_i_ in range(len(default__.Ladder))]), default__.Top(q, len(default__.Ladder)), _dafny.SeqWithoutIsStrInference([default__.DueAt(q, d_1_i_) for d_1_i_ in range(len(default__.Ladder))]), (LifecycleTypes.Option_Some(default__.Counted((q).prompts, (((q).asked).value).rows)) if ((default__.StateAt(q, 6)) == (LifecycleRecord.State_Done())) and (((q).asked).is_Some) else LifecycleTypes.Option_None()), default__.ReadOn(q))
    @staticmethod
    def ScopeSound(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).skips)))) or (((((q).skips)[d_0_i_]).reasoned) and (((((q).skips)[d_0_i_]).rung) in (_dafny.Set({LifecycleTypes.Rung_Submitted(), LifecycleTypes.Rung_Indexed(), LifecycleTypes.Rung_Answered()}))))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len((q).skips)), True, lambda0_)) and ((((q).prompts) == (_dafny.SeqWithoutIsStrInference([]))) == (default__.LeftOut(q, LifecycleTypes.Rung_Answered())))
    @staticmethod
    def InTime(q, at):
        return (at) < (((q).today) + ((2) * (default__.DayLong)))
    @staticmethod
    def TimesReal(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).yeses)))) or (default__.InTime(q, (((q).yeses)[d_0_i_]).at))
        return ((((((((not (((q).staged).is_Some) or (default__.InTime(q, (((q).staged).value).at))) and (not (((q).settled).is_Some) or (default__.InTime(q, (((q).settled).value).at)))) and (not (((q).look).is_Some) or (default__.InTime(q, (((q).look).value).judged)))) and (not (((q).deployment).is_Some) or (default__.InTime(q, (((q).deployment).value).at)))) and (not (((q).live).is_Some) or (default__.InTime(q, (((q).live).value).at)))) and (not (((q).sent).is_Some) or (default__.InTime(q, (((q).sent).value).at)))) and (not (((q).reading).is_Some) or (((default__.InTime(q, (((q).reading).value).day)) and (default__.InTime(q, (((q).reading).value).crawled))) and (((((q).reading).value).crawled) < (((((q).reading).value).day) + ((2) * (default__.DayLong))))))) and (not (((q).asked).is_Some) or ((default__.InTime(q, (((q).asked).value).last)) and (((((q).asked).value).first) <= ((((q).asked).value).last))))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).yeses)), True, lambda0_))
    @_dafny.classproperty
    def DayLong(instance):
        return 86400000
    @_dafny.classproperty
    def AskDays(instance):
        return 14
    @_dafny.classproperty
    def Ladder(instance):
        return _dafny.SeqWithoutIsStrInference([LifecycleTypes.Rung_Staged(), LifecycleTypes.Rung_Settled(), LifecycleTypes.Rung_Seen(), LifecycleTypes.Rung_Deployed(), LifecycleTypes.Rung_Submitted(), LifecycleTypes.Rung_Indexed(), LifecycleTypes.Rung_Answered()])
    @_dafny.classproperty
    def IndexDays(instance):
        return 7
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_OwnSite(), Rule_Scoped(), Rule_Dated(), Rule_Followed()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_OwnSite()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_OwnSite(self) -> bool:
        return isinstance(self, Rule_OwnSite)
    @property
    def is_Scoped(self) -> bool:
        return isinstance(self, Rule_Scoped)
    @property
    def is_Dated(self) -> bool:
        return isinstance(self, Rule_Dated)
    @property
    def is_Followed(self) -> bool:
        return isinstance(self, Rule_Followed)
class Rule_OwnSite(Rule, NamedTuple('OwnSite', [])):
    def __dafnystr__(self) -> str:
        return f'LifecyclePolicy.Rule.OwnSite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OwnSite)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Scoped(Rule, NamedTuple('Scoped', [])):
    def __dafnystr__(self) -> str:
        return f'LifecyclePolicy.Rule.Scoped'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Scoped)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Dated(Rule, NamedTuple('Dated', [])):
    def __dafnystr__(self) -> str:
        return f'LifecyclePolicy.Rule.Dated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Dated)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Followed(Rule, NamedTuple('Followed', [])):
    def __dafnystr__(self) -> str:
        return f'LifecyclePolicy.Rule.Followed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Followed)
    def __hash__(self) -> int:
        return super().__hash__()
