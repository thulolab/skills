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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Newest(list_):
        if (len(list_)) == (1):
            return 0
        elif True:
            d_0_rest_ = default__.Newest(_dafny.SeqWithoutIsStrInference((list_)[:(len(list_)) - (1):]))
            if (((list_)[(len(list_)) - (1)]).date) > (((list_)[d_0_rest_]).date):
                return (len(list_)) - (1)
            elif True:
                return d_0_rest_
    @staticmethod
    def VerdictOf(list_, limit, evidence):
        def lambda0_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return ((((0) <= (d_1_i_)) and ((d_1_i_) < (len(list_)))) and ((((list_)[d_1_i_]).date) == ((d_0_last_).date))) and ((((list_)[d_1_i_]).mark) != ((d_0_last_).mark))
        if (len(list_)) == (0):
            return ScorePolicy.Option_None()
        elif True:
            d_0_last_ = (list_)[default__.Newest(list_)]
            if _dafny.quantifier(_dafny.IntegerRange(0, len(list_)), False, lambda0_):
                return ScorePolicy.Option_None()
            elif (((d_0_last_).mark) == (Mark_Unrated())) or (((d_0_last_).age) >= (limit)):
                return ScorePolicy.Option_None()
            elif (((evidence).is_Some) and (((d_0_last_).evidence).is_Some)) and ((evidence) != ((d_0_last_).evidence)):
                return ScorePolicy.Option_None()
            elif True:
                return ScorePolicy.Option_Some((d_0_last_).mark)
    @staticmethod
    def StandingOf(d, limit):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((d).sources)))) or ((default__.VerdictOf(((d).sources)[d_0_i_], limit, ScorePolicy.Option_None())).is_Some)
        if (d).shared:
            if ((len((d).sources)) > (0)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d).sources)), True, lambda0_)):
                return Standing_TenantRated()
            elif True:
                return Standing_Pending()
        elif True:
            d_1_own_ = ((d).whole if (len((d).whole)) > (0) else ((d).host if ((d).hosts) == (1) else _dafny.SeqWithoutIsStrInference([])))
            d_2_found_ = default__.VerdictOf(d_1_own_, limit, ScorePolicy.Option_Some((d).evidence))
            if (d_2_found_).is_Some:
                return Standing_Rated((d_2_found_).value)
            elif True:
                return Standing_Pending()
    @staticmethod
    def Tally(list_, s):
        hresult_: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        d_1_sum_: int
        d_1_sum_ = 0
        while (d_0_k_) < (len(list_)):
            if ((list_)[d_0_k_]) == (s):
                d_1_sum_ = (d_1_sum_) + (1)
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def SummaryFits(list_, told):
        d_0_good_ = default__.Tally(list_, Standing_Rated(Mark_Good()))
        d_1_okay_ = default__.Tally(list_, Standing_Rated(Mark_Okay()))
        d_2_bad_ = default__.Tally(list_, Standing_Rated(Mark_Bad()))
        return ((((((((told).sampled) == (len(list_))) and (((told).good) == (d_0_good_))) and (((told).okay) == (d_1_okay_))) and (((told).bad) == (d_2_bad_))) and (((told).reviewed) == (((d_0_good_) + (d_1_okay_)) + (d_2_bad_)))) and (((told).pending) == (default__.Tally(list_, Standing_Pending())))) and (ScorePolicy.default__.Agrees((told).quality, (ScorePolicy.Option_Some((_dafny.BigRational(d_0_good_, 1)) / (_dafny.BigRational(((d_0_good_) + (d_1_okay_)) + (d_2_bad_), 1))) if (((d_0_good_) + (d_1_okay_)) + (d_2_bad_)) > (0) else ScorePolicy.Option_None())))
    @staticmethod
    def QueueFits(list_, queue):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(list_)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len(list_)))) and (((list_)[d_0_i_]) == (Standing_Pending())):
                    coll0_ = coll0_.union(_dafny.Set([d_0_i_]))
            return _dafny.Set(coll0_)
        return (_dafny.MultiSet(queue)) == (_dafny.MultiSet(iife0_()
        ))
class Mark:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Mark_Good(), Mark_Okay(), Mark_Bad(), Mark_Unrated()]
    @classmethod
    def default(cls, ):
        return lambda: Mark_Good()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Good(self) -> bool:
        return isinstance(self, Mark_Good)
    @property
    def is_Okay(self) -> bool:
        return isinstance(self, Mark_Okay)
    @property
    def is_Bad(self) -> bool:
        return isinstance(self, Mark_Bad)
    @property
    def is_Unrated(self) -> bool:
        return isinstance(self, Mark_Unrated)
class Mark_Good(Mark, NamedTuple('Good', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Mark.Good'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Mark_Good)
    def __hash__(self) -> int:
        return super().__hash__()
class Mark_Okay(Mark, NamedTuple('Okay', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Mark.Okay'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Mark_Okay)
    def __hash__(self) -> int:
        return super().__hash__()
class Mark_Bad(Mark, NamedTuple('Bad', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Mark.Bad'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Mark_Bad)
    def __hash__(self) -> int:
        return super().__hash__()
class Mark_Unrated(Mark, NamedTuple('Unrated', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Mark.Unrated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Mark_Unrated)
    def __hash__(self) -> int:
        return super().__hash__()
class Rating:
    @classmethod
    def default(cls, ):
        return lambda: Rating_Rating(Mark.default()(), int(0), int(0), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Rating(self) -> bool:
        return isinstance(self, Rating_Rating)
class Rating_Rating(Rating, NamedTuple('Rating', [('mark', Any), ('date', Any), ('age', Any), ('evidence', Any)])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Rating.Rating({_dafny.string_of(self.mark)}, {_dafny.string_of(self.date)}, {_dafny.string_of(self.age)}, {_dafny.string_of(self.evidence)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rating_Rating) and self.mark == __o.mark and self.date == __o.date and self.age == __o.age and self.evidence == __o.evidence
    def __hash__(self) -> int:
        return super().__hash__()
class Domain:
    @classmethod
    def default(cls, ):
        return lambda: Domain_Domain(False, int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Domain(self) -> bool:
        return isinstance(self, Domain_Domain)
class Domain_Domain(Domain, NamedTuple('Domain', [('shared', Any), ('hosts', Any), ('evidence', Any), ('whole', Any), ('host', Any), ('sources', Any)])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Domain.Domain({_dafny.string_of(self.shared)}, {_dafny.string_of(self.hosts)}, {_dafny.string_of(self.evidence)}, {_dafny.string_of(self.whole)}, {_dafny.string_of(self.host)}, {_dafny.string_of(self.sources)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Domain_Domain) and self.shared == __o.shared and self.hosts == __o.hosts and self.evidence == __o.evidence and self.whole == __o.whole and self.host == __o.host and self.sources == __o.sources
    def __hash__(self) -> int:
        return super().__hash__()
class Standing:
    @classmethod
    def default(cls, ):
        return lambda: Standing_Rated(Mark.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Rated(self) -> bool:
        return isinstance(self, Standing_Rated)
    @property
    def is_TenantRated(self) -> bool:
        return isinstance(self, Standing_TenantRated)
    @property
    def is_Pending(self) -> bool:
        return isinstance(self, Standing_Pending)
class Standing_Rated(Standing, NamedTuple('Rated', [('mark', Any)])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Standing.Rated({_dafny.string_of(self.mark)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Standing_Rated) and self.mark == __o.mark
    def __hash__(self) -> int:
        return super().__hash__()
class Standing_TenantRated(Standing, NamedTuple('TenantRated', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Standing.TenantRated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Standing_TenantRated)
    def __hash__(self) -> int:
        return super().__hash__()
class Standing_Pending(Standing, NamedTuple('Pending', [])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Standing.Pending'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Standing_Pending)
    def __hash__(self) -> int:
        return super().__hash__()
class Summary:
    @classmethod
    def default(cls, ):
        return lambda: Summary_Summary(int(0), int(0), int(0), int(0), int(0), int(0), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Summary(self) -> bool:
        return isinstance(self, Summary_Summary)
class Summary_Summary(Summary, NamedTuple('Summary', [('sampled', Any), ('reviewed', Any), ('good', Any), ('okay', Any), ('bad', Any), ('pending', Any), ('quality', Any)])):
    def __dafnystr__(self) -> str:
        return f'LinkPolicy.Summary.Summary({_dafny.string_of(self.sampled)}, {_dafny.string_of(self.reviewed)}, {_dafny.string_of(self.good)}, {_dafny.string_of(self.okay)}, {_dafny.string_of(self.bad)}, {_dafny.string_of(self.pending)}, {_dafny.string_of(self.quality)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Summary_Summary) and self.sampled == __o.sampled and self.reviewed == __o.reviewed and self.good == __o.good and self.okay == __o.okay and self.bad == __o.bad and self.pending == __o.pending and self.quality == __o.quality
    def __hash__(self) -> int:
        return super().__hash__()
