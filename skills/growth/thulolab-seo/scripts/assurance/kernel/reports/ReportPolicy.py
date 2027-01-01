import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReportTypes as ReportTypes
import ReportRecord as ReportRecord
import ReportText as ReportText
import ReportFinding as ReportFinding
import ReportLayout as ReportLayout
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def IdsOf(q):
        return ((((_dafny.SeqWithoutIsStrInference([(((q).sources)[d_0_i_]).id_ for d_0_i_ in range(len((q).sources))])) + (_dafny.SeqWithoutIsStrInference([(((q).facts)[d_1_i_]).id_ for d_1_i_ in range(len((q).facts))]))) + (_dafny.SeqWithoutIsStrInference([(((q).advice)[d_2_i_]).id_ for d_2_i_ in range(len((q).advice))]))) + (_dafny.SeqWithoutIsStrInference([(((q).opinions)[d_3_i_]).id_ for d_3_i_ in range(len((q).opinions))]))) + (_dafny.SeqWithoutIsStrInference([(((q).doubts)[d_4_i_]).id_ for d_4_i_ in range(len((q).doubts))]))
    @staticmethod
    def Once(names):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(names)))) or (((names)[d_0_i_]) != ((names)[d_1_j_]))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(names)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(names)), True, lambda0_)
    @staticmethod
    def Holding(bits, kind):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len(bits)))) and (((bits)[d_0_i_]).is_Cell)) and ((((bits)[d_0_i_]).kind) == (kind))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(bits)), False, lambda0_)
    @staticmethod
    def BitsSound(bits):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(bits)))) or ((ReportText.default__.Plain(((bits)[d_0_i_]).text) if ((bits)[d_0_i_]).is_Word else (ReportText.default__.Filled(((bits)[d_0_i_]).text)) and (ReportText.default__.OneLine(((bits)[d_0_i_]).text))))
        return ((((bits) != (_dafny.SeqWithoutIsStrInference([]))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(bits)), True, lambda0_))) and (not (default__.Holding(bits, ReportTypes.Kind_Part())) or (default__.Holding(bits, ReportTypes.Kind_Whole())))) and (not (default__.Holding(bits, ReportTypes.Kind_Now())) or (default__.Holding(bits, ReportTypes.Kind_Before())))
    @staticmethod
    def SourceSound(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((s).offers)))) or (default__.BitsSound((((s).offers)[d_0_i_]).bits))
        def lambda1_(forall_var_1_):
            d_1_i_: int = forall_var_1_
            return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((s).gaps)))) or (((default__.BitsSound((((s).gaps)[d_1_i_]).bits)) and (ReportText.default__.Filled((((s).gaps)[d_1_i_]).next_))) and (ReportText.default__.Plain((((s).gaps)[d_1_i_]).next_)))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len((s).offers)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((s).gaps)), True, lambda1_))) and (ReportText.default__.Filled((s).digest))
    @staticmethod
    def AllBound(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).facts)))) or ((ReportFinding.default__.Found(q, ((q).facts)[d_0_i_])).is_Some)
        return (((q).facts) != (_dafny.SeqWithoutIsStrInference([]))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).facts)), True, lambda0_))
    @staticmethod
    def Recent(q, id_):
        pat_let_tv0_ = q
        d_0_fact_ = ReportFinding.default__.FactAt((q).facts, id_)
        def iife0_(_pat_let0_0):
            def iife1_(d_1_source_):
                return (((d_1_source_).is_Some) and (((d_1_source_).value).dated)) and ((((pat_let_tv0_).today).at) <= (((((d_1_source_).value).asOf).at) + (default__.RecentDays)))
            return iife1_(_pat_let0_0)
        return ((d_0_fact_).is_Some) and (iife0_(ReportFinding.default__.SourceAt((q).sources, ((d_0_fact_).value).source)))
    @staticmethod
    def InTime(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).sources)))) or ((((((q).sources)[d_0_i_]).asOf).at) <= (((q).today).at))
        def lambda1_(forall_var_1_):
            def lambda2_(forall_var_2_):
                d_2_k_: int = forall_var_2_
                return not (((0) <= (d_2_k_)) and ((d_2_k_) < (len((((q).advice)[d_1_i_]).evidence)))) or (default__.Recent(q, ((((q).advice)[d_1_i_]).evidence)[d_2_k_]))
            d_1_i_: int = forall_var_1_
            return not ((((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).advice)))) and (((((q).advice)[d_1_i_]).status).is_Recommended)) or (_dafny.quantifier(_dafny.IntegerRange(0, len((((q).advice)[d_1_i_]).evidence)), True, lambda2_))
        return (((((q).later).at) == ((((q).today).at) + (default__.ReviewDays))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).sources)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).advice)), True, lambda1_))
    @staticmethod
    def AdviceComplete(q, a):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((a).evidence)))) or ((ReportFinding.default__.Shown(q, ((a).evidence)[d_0_k_])).is_Some)
        def lambda1_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).opinions)))) and (((((q).opinions)[d_1_i_]).id_) == (((a).judgement).value))
        return (((_dafny.quantifier(_dafny.IntegerRange(0, len((a).evidence)), True, lambda0_)) and (ReportText.default__.Filled((a).decision))) and ((((ReportText.default__.Filled((a).reason)) and (((a).action) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((a).measure) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) if ((a).status).is_Rejected else ((ReportText.default__.Filled((a).action)) and (ReportText.default__.Filled((a).measure))) and (((a).reason) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))))) and (not (((a).judgement).is_Some) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).opinions)), False, lambda1_)))
    @staticmethod
    def AdviceBacked(q, a):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return (((0) <= (d_0_k_)) and ((d_0_k_) < (len((a).evidence)))) and (ReportFinding.default__.About(q, a, ((a).evidence)[d_0_k_]))
        def lambda1_(exists_var_1_):
            d_1_k_: int = exists_var_1_
            return (((0) <= (d_1_k_)) and ((d_1_k_) < (len((a).evidence)))) and (ReportFinding.default__.Backs(q, a, ((a).evidence)[d_1_k_]))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len((a).evidence)), False, lambda0_)) and ((((a).judgement).is_Some) or (_dafny.quantifier(_dafny.IntegerRange(0, len((a).evidence)), False, lambda1_)))
    @staticmethod
    def AdviceLive(q, a):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return ((((0) <= (d_0_k_)) and ((d_0_k_) < (len((a).evidence)))) and (ReportFinding.default__.About(q, a, ((a).evidence)[d_0_k_]))) and (((ReportFinding.default__.Shown(q, ((a).evidence)[d_0_k_])).value).live)
        return not (((a).status).is_Finished) or (_dafny.quantifier(_dafny.IntegerRange(0, len((a).evidence)), False, lambda0_))
    @staticmethod
    def AdvicePlain(a):
        return (((ReportText.default__.Plain((a).decision)) and (ReportText.default__.Plain((a).action))) and (ReportText.default__.Plain((a).measure))) and (ReportText.default__.Plain((a).reason))
    @staticmethod
    def AllVoiced(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).advice)))) or (default__.AdvicePlain(((q).advice)[d_0_i_]))
        def lambda1_(forall_var_1_):
            d_1_i_: int = forall_var_1_
            return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).opinions)))) or ((ReportText.default__.Filled((((q).opinions)[d_1_i_]).text)) and (ReportText.default__.Plain((((q).opinions)[d_1_i_]).text)))
        def lambda2_(forall_var_2_):
            def iife0_(_pat_let1_0):
                def iife1_(d_3_d_):
                    return (((((ReportText.default__.Filled((d_3_d_).text)) and (ReportText.default__.Plain((d_3_d_).text))) and (ReportText.default__.Filled((d_3_d_).blocks))) and (ReportText.default__.Plain((d_3_d_).blocks))) and (ReportText.default__.Filled((d_3_d_).next_))) and (ReportText.default__.Plain((d_3_d_).next_))
                return iife1_(_pat_let1_0)
            d_2_i_: int = forall_var_2_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).doubts)))) or (iife0_(((q).doubts)[d_2_i_]))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len((q).advice)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).opinions)), True, lambda1_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).doubts)), True, lambda2_))
    @staticmethod
    def TwoReaders(q):
        return not (ReportLayout.default__.Opines(q)) or ((((((ReportText.default__.Filled((q).writer)) and (ReportText.default__.Filled((q).reader))) and (ReportText.default__.Quiet((q).writer))) and (ReportText.default__.Quiet((q).reader))) and ((ReportText.default__.Lowered((q).writer)) != (ReportText.default__.Lowered((q).reader)))) and (((q).hand) != ((q).eye)))
    @staticmethod
    def Holds(rule, q, told):
        source0_ = rule
        if True:
            if source0_.is_OwnSite:
                def lambda0_(forall_var_0_):
                    d_0_i_: int = forall_var_0_
                    return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).sources)))) or (((((q).sources)[d_0_i_]).site) == ((q).site))
                return (((q).sources) != (_dafny.SeqWithoutIsStrInference([]))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).sources)), True, lambda0_))
        if True:
            if source0_.is_Named:
                def lambda1_(forall_var_1_):
                    d_1_i_: int = forall_var_1_
                    return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len(default__.IdsOf(q))))) or (ReportText.default__.Tag((default__.IdsOf(q))[d_1_i_]))
                return (default__.Once(default__.IdsOf(q))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(default__.IdsOf(q))), True, lambda1_))
        if True:
            if source0_.is_Bound:
                return default__.AllBound(q)
        if True:
            if source0_.is_Sound:
                def lambda2_(forall_var_2_):
                    d_2_i_: int = forall_var_2_
                    return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).sources)))) or (default__.SourceSound(((q).sources)[d_2_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((q).sources)), True, lambda2_)
        if True:
            if source0_.is_Timely:
                return default__.InTime(q)
        if True:
            if source0_.is_Complete:
                def lambda3_(forall_var_3_):
                    d_3_i_: int = forall_var_3_
                    return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((q).advice)))) or (default__.AdviceComplete(q, ((q).advice)[d_3_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((q).advice)), True, lambda3_)
        if True:
            if source0_.is_Backed:
                def lambda4_(forall_var_4_):
                    d_4_i_: int = forall_var_4_
                    return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len((q).advice)))) or (default__.AdviceBacked(q, ((q).advice)[d_4_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((q).advice)), True, lambda4_)
        if True:
            if source0_.is_Live:
                def lambda5_(forall_var_5_):
                    d_5_i_: int = forall_var_5_
                    return not (((0) <= (d_5_i_)) and ((d_5_i_) < (len((q).advice)))) or (default__.AdviceLive(q, ((q).advice)[d_5_i_]))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((q).advice)), True, lambda5_)
        if True:
            if source0_.is_Voiced:
                return default__.AllVoiced(q)
        if True:
            if source0_.is_ReadTwice:
                return default__.TwoReaders(q)
        if True:
            return (told) == (ReportLayout.default__.Printed(ReportLayout.default__.Written(q)))
    @_dafny.classproperty
    def RecentDays(instance):
        return 35
    @_dafny.classproperty
    def ReviewDays(instance):
        return 28
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_OwnSite(), Rule_Named(), Rule_Bound(), Rule_Sound(), Rule_Timely(), Rule_Complete(), Rule_Backed(), Rule_Live(), Rule_Voiced(), Rule_ReadTwice(), Rule_Followed()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_OwnSite()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_OwnSite(self) -> bool:
        return isinstance(self, Rule_OwnSite)
    @property
    def is_Named(self) -> bool:
        return isinstance(self, Rule_Named)
    @property
    def is_Bound(self) -> bool:
        return isinstance(self, Rule_Bound)
    @property
    def is_Sound(self) -> bool:
        return isinstance(self, Rule_Sound)
    @property
    def is_Timely(self) -> bool:
        return isinstance(self, Rule_Timely)
    @property
    def is_Complete(self) -> bool:
        return isinstance(self, Rule_Complete)
    @property
    def is_Backed(self) -> bool:
        return isinstance(self, Rule_Backed)
    @property
    def is_Live(self) -> bool:
        return isinstance(self, Rule_Live)
    @property
    def is_Voiced(self) -> bool:
        return isinstance(self, Rule_Voiced)
    @property
    def is_ReadTwice(self) -> bool:
        return isinstance(self, Rule_ReadTwice)
    @property
    def is_Followed(self) -> bool:
        return isinstance(self, Rule_Followed)
class Rule_OwnSite(Rule, NamedTuple('OwnSite', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.OwnSite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OwnSite)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Named(Rule, NamedTuple('Named', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Named'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Named)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Bound(Rule, NamedTuple('Bound', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Bound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Bound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Sound(Rule, NamedTuple('Sound', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Sound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Sound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Timely(Rule, NamedTuple('Timely', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Timely'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Timely)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Complete(Rule, NamedTuple('Complete', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Complete'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Complete)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Backed(Rule, NamedTuple('Backed', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Backed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Backed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Live(Rule, NamedTuple('Live', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Live'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Live)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Voiced(Rule, NamedTuple('Voiced', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Voiced'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Voiced)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReadTwice(Rule, NamedTuple('ReadTwice', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.ReadTwice'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReadTwice)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Followed(Rule, NamedTuple('Followed', [])):
    def __dafnystr__(self) -> str:
        return f'ReportPolicy.Rule.Followed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Followed)
    def __hash__(self) -> int:
        return super().__hash__()
