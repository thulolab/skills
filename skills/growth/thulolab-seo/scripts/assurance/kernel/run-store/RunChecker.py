import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import RunPolicy as RunPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Sorted(list_):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(list_)))) or ((((list_)[d_0_i_]).place) >= (0))
        def lambda1_(forall_var_1_):
            d_1_i_: int = forall_var_1_
            return not (((0) < (d_1_i_)) and ((d_1_i_) < (len(list_)))) or (RunPolicy.default__.Before((list_)[(d_1_i_) - (1)], (list_)[d_1_i_]))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len(list_)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange((0) + (1), len(list_)), True, lambda1_))
    @staticmethod
    def Ids(list_):
        return _dafny.MultiSet(_dafny.SeqWithoutIsStrInference([((list_)[d_0_i_]).id_ for d_0_i_ in range(len(list_))]))
    @staticmethod
    def Left(list_, gone):
        hresult_: _dafny.Seq = _dafny.Seq({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_kept_: _dafny.Seq
        d_1_kept_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(list_)):
            if (((list_)[d_0_k_]).id_) not in (gone):
                d_1_kept_ = (d_1_kept_) + (_dafny.SeqWithoutIsStrInference([(list_)[d_0_k_]]))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_kept_
        return hresult_
        return hresult_
    @staticmethod
    def Finished(j, since):
        return not (((j).date).is_Some) or ((((((((j).done).value).code) == (0)) and (((((j).done).value).at) == (((j).date).value))) and (((((j).done).value).started) == (((j).date).value)) if ((j).done).is_Some else (((j).date).value) < (since)))
    @staticmethod
    def Highest(top, floor, list_):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(list_)))) or ((((list_)[d_0_i_]).place) <= (top))
        def lambda1_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return (((0) <= (d_1_i_)) and ((d_1_i_) < (len(list_)))) and ((((list_)[d_1_i_]).place) == (top))
        return (((floor) <= (top)) and (_dafny.quantifier(_dafny.IntegerRange(0, len(list_)), True, lambda0_))) and ((((top) == (0)) or ((top) == (floor))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(list_)), False, lambda1_)))
    @staticmethod
    def Holds(r, s):
        source0_ = r
        if True:
            if source0_.is_OrderRule:
                return default__.Sorted((s).before)
        if True:
            if source0_.is_PruneRule:
                return ((s).removed) == (RunPolicy.default__.Doomed((s).before, (s).keep, (s).needed))
        if True:
            if source0_.is_ContentRule:
                return ((s).listing) == (default__.Left((s).before, default__.Ids((s).removed)))
        if True:
            if source0_.is_ReferenceRule:
                d_0_ids_ = default__.Ids((s).listing)
                def lambda0_(forall_var_0_):
                    d_1_i_: int = forall_var_0_
                    return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((s).references)))) or ((((s).references)[d_1_i_]) in (d_0_ids_))
                def lambda1_(forall_var_1_):
                    d_2_id_: int = forall_var_1_
                    return not ((d_2_id_) in ((s).needed)) or ((d_2_id_) in (d_0_ids_))
                return (_dafny.quantifier(_dafny.IntegerRange(0, len((s).references)), True, lambda0_)) and (_dafny.quantifier(((s).needed).Elements, True, lambda1_))
        if True:
            if source0_.is_LatestRule:
                return ((s).latest) == ((Option_None() if (len((s).listing)) == (0) else Option_Some((((s).listing)[(len((s).listing)) - (1)]).id_)))
        if True:
            if source0_.is_JobRule:
                def lambda2_(forall_var_2_):
                    d_3_i_: int = forall_var_2_
                    return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len((s).jobs)))) or (default__.Finished(((s).jobs)[d_3_i_], (s).since))
                return _dafny.quantifier(_dafny.IntegerRange(0, len((s).jobs)), True, lambda2_)
        if True:
            if source0_.is_MissingRule:
                return ((s).missing) == (default__.Left((s).expected, default__.Ids((s).before)))
        if True:
            if source0_.is_PlaceRule:
                return default__.Highest((s).top, (s).floor, ((s).before) + ((s).expected))
        if True:
            def lambda3_(forall_var_3_):
                d_4_i_: int = forall_var_3_
                return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len((s).listing)))) or (RunPolicy.default__.Untouched((s).recorded, (s).found, (((s).listing)[d_4_i_]).id_))
            return _dafny.quantifier(_dafny.IntegerRange(0, len((s).listing)), True, lambda3_)
    @staticmethod
    def Check(s):
        v: Verdict = Verdict.default()()
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(default__.Rules)):
            d_1_held_: bool
            d_1_held_ = default__.Holds((default__.Rules)[d_0_k_], s)
            if not(d_1_held_):
                v = Verdict_Rejected((default__.Rules)[d_0_k_])
                return v
            d_0_k_ = (d_0_k_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @_dafny.classproperty
    def Rules(instance):
        return _dafny.SeqWithoutIsStrInference([Rule_OrderRule(), Rule_PruneRule(), Rule_ContentRule(), Rule_ReferenceRule(), Rule_LatestRule(), Rule_JobRule(), Rule_MissingRule(), Rule_PlaceRule(), Rule_BytesRule()])
class Option:
    @classmethod
    def default(cls, ):
        return lambda: Option_None()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_None(self) -> bool:
        return isinstance(self, Option_None)
    @property
    def is_Some(self) -> bool:
        return isinstance(self, Option_Some)
class Option_None(Option, NamedTuple('None_', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Outcome:
    @classmethod
    def default(cls, ):
        return lambda: Outcome_Outcome(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Outcome(self) -> bool:
        return isinstance(self, Outcome_Outcome)
class Outcome_Outcome(Outcome, NamedTuple('Outcome', [('at', Any), ('started', Any), ('code', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Outcome.Outcome({_dafny.string_of(self.at)}, {_dafny.string_of(self.started)}, {_dafny.string_of(self.code)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outcome_Outcome) and self.at == __o.at and self.started == __o.started and self.code == __o.code
    def __hash__(self) -> int:
        return super().__hash__()
class Job:
    @classmethod
    def default(cls, ):
        return lambda: Job_Job(Option.default()(), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Job(self) -> bool:
        return isinstance(self, Job_Job)
class Job_Job(Job, NamedTuple('Job', [('date', Any), ('done', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Job.Job({_dafny.string_of(self.date)}, {_dafny.string_of(self.done)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Job_Job) and self.date == __o.date and self.done == __o.done
    def __hash__(self) -> int:
        return super().__hash__()
class Store:
    @classmethod
    def default(cls, ):
        return lambda: Store_Store(_dafny.Seq({}), _dafny.Seq({}), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Set({}), Option.default()(), _dafny.Seq({}), int(0), _dafny.Seq({}), _dafny.Seq({}), int(0), int(0), _dafny.Map({}), _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Store(self) -> bool:
        return isinstance(self, Store_Store)
class Store_Store(Store, NamedTuple('Store', [('before', Any), ('listing', Any), ('keep', Any), ('removed', Any), ('references', Any), ('needed', Any), ('latest', Any), ('jobs', Any), ('since', Any), ('expected', Any), ('missing', Any), ('floor', Any), ('top', Any), ('recorded', Any), ('found', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Store.Store({_dafny.string_of(self.before)}, {_dafny.string_of(self.listing)}, {_dafny.string_of(self.keep)}, {_dafny.string_of(self.removed)}, {_dafny.string_of(self.references)}, {_dafny.string_of(self.needed)}, {_dafny.string_of(self.latest)}, {_dafny.string_of(self.jobs)}, {_dafny.string_of(self.since)}, {_dafny.string_of(self.expected)}, {_dafny.string_of(self.missing)}, {_dafny.string_of(self.floor)}, {_dafny.string_of(self.top)}, {_dafny.string_of(self.recorded)}, {_dafny.string_of(self.found)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Store_Store) and self.before == __o.before and self.listing == __o.listing and self.keep == __o.keep and self.removed == __o.removed and self.references == __o.references and self.needed == __o.needed and self.latest == __o.latest and self.jobs == __o.jobs and self.since == __o.since and self.expected == __o.expected and self.missing == __o.missing and self.floor == __o.floor and self.top == __o.top and self.recorded == __o.recorded and self.found == __o.found
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_OrderRule(), Rule_PruneRule(), Rule_ContentRule(), Rule_ReferenceRule(), Rule_LatestRule(), Rule_JobRule(), Rule_MissingRule(), Rule_PlaceRule(), Rule_BytesRule()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_OrderRule()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_OrderRule(self) -> bool:
        return isinstance(self, Rule_OrderRule)
    @property
    def is_PruneRule(self) -> bool:
        return isinstance(self, Rule_PruneRule)
    @property
    def is_ContentRule(self) -> bool:
        return isinstance(self, Rule_ContentRule)
    @property
    def is_ReferenceRule(self) -> bool:
        return isinstance(self, Rule_ReferenceRule)
    @property
    def is_LatestRule(self) -> bool:
        return isinstance(self, Rule_LatestRule)
    @property
    def is_JobRule(self) -> bool:
        return isinstance(self, Rule_JobRule)
    @property
    def is_MissingRule(self) -> bool:
        return isinstance(self, Rule_MissingRule)
    @property
    def is_PlaceRule(self) -> bool:
        return isinstance(self, Rule_PlaceRule)
    @property
    def is_BytesRule(self) -> bool:
        return isinstance(self, Rule_BytesRule)
class Rule_OrderRule(Rule, NamedTuple('OrderRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.OrderRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OrderRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PruneRule(Rule, NamedTuple('PruneRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.PruneRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PruneRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ContentRule(Rule, NamedTuple('ContentRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.ContentRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ContentRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReferenceRule(Rule, NamedTuple('ReferenceRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.ReferenceRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReferenceRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LatestRule(Rule, NamedTuple('LatestRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.LatestRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LatestRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_JobRule(Rule, NamedTuple('JobRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.JobRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_JobRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MissingRule(Rule, NamedTuple('MissingRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.MissingRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MissingRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PlaceRule(Rule, NamedTuple('PlaceRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.PlaceRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PlaceRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_BytesRule(Rule, NamedTuple('BytesRule', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Rule.BytesRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BytesRule)
    def __hash__(self) -> int:
        return super().__hash__()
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
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
