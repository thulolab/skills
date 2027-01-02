import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def TierOf(g):
        source0_ = g
        if True:
            if source0_.is_Blocker:
                return 0
        if True:
            if source0_.is_Missing:
                return 0
        if True:
            if source0_.is_Chain:
                return 2
        if True:
            if source0_.is_Outside:
                return 2
        if True:
            if source0_.is_Fault:
                d_0_weight_ = source0_.weight
                if (d_0_weight_) == (0):
                    return 2
                elif True:
                    return d_0_weight_
        if True:
            return 1
    @staticmethod
    def TierHolds(t):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((t).grounds)))) or ((default__.TierOf(((t).grounds)[d_0_i_])) == ((t).tier))
        return ((len((t).grounds)) > (0)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((t).grounds)), True, lambda0_))
    @staticmethod
    def Counted(o):
        if (o).is_Some:
            return (o).value
        elif True:
            return 0
    @staticmethod
    def Total(routes, table, now):
        hresult_: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        d_1_sum_: int
        d_1_sum_ = 0
        while (d_0_k_) < (len(routes)):
            d_1_sum_ = (d_1_sum_) + (default__.ClicksAt((routes)[d_0_k_], table, now))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def ClicksAt(route, table, now):
        if (route) not in ((table).rows):
            return 0
        elif True:
            return default__.Counted(((((table).rows)[route]).now if now else (((table).rows)[route]).before))
    @staticmethod
    def Max(a, b):
        if (a) < (b):
            return b
        elif True:
            return a
    @staticmethod
    def ExposureOf(routes, table):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(routes)))) or (((routes)[d_0_i_]) not in (((table).value).rows))
        if (((table).is_None) or (not((((table).value).now) or (((table).value).before)))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(routes)), True, lambda0_)):
            return Exposure_NoData()
        elif True:
            d_1_t_ = (table).value
            d_2_now_ = (ScorePolicy.Option_Some(default__.Total(routes, d_1_t_, True)) if (d_1_t_).now else ScorePolicy.Option_None())
            d_3_before_ = (ScorePolicy.Option_Some(default__.Total(routes, d_1_t_, False)) if (d_1_t_).before else ScorePolicy.Option_None())
            def lambda1_(forall_var_1_):
                d_4_i_: int = forall_var_1_
                return not (((0) <= (d_4_i_)) and ((d_4_i_) < (len(routes)))) or (((routes)[d_4_i_]) in ((d_1_t_).rows))
            return Exposure_Seen(default__.Max(default__.Counted(d_2_now_), default__.Counted(d_3_before_)), d_2_now_, d_3_before_, _dafny.quantifier(_dafny.IntegerRange(0, len(routes)), True, lambda1_))
    @staticmethod
    def Even(tasks, tier):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(tasks)))) or (not ((((tasks)[d_0_i_]).tier) == (tier)) or (((((tasks)[d_0_i_]).exposure).is_Seen) and ((((tasks)[d_0_i_]).exposure).whole)))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(tasks)), True, lambda0_)
    @staticmethod
    def Weight(t):
        if ((t).exposure).is_Seen:
            return ((t).exposure).clicks
        elif True:
            return 0
    @staticmethod
    def First(a, b, even):
        if ((a).tier) != ((b).tier):
            return ((a).tier) < ((b).tier)
        elif ((a).critical) != ((b).critical):
            return (a).critical
        elif (even) and ((default__.Weight(a)) != (default__.Weight(b))):
            return (default__.Weight(a)) > (default__.Weight(b))
        elif (len((a).routes)) != (len((b).routes)):
            return (len((a).routes)) > (len((b).routes))
        elif True:
            return ((a).id_) < ((b).id_)
    @staticmethod
    def Ordered(tasks):
        hresult_: bool = False
        d_0_k_: int
        d_0_k_ = 1
        d_1_even_: bool
        d_1_even_ = True
        if (len(tasks)) > (0):
            d_1_even_ = default__.Even(tasks, ((tasks)[0]).tier)
        while (d_0_k_) < (len(tasks)):
            if not(default__.First((tasks)[(d_0_k_) - (1)], (tasks)[d_0_k_], d_1_even_)):
                hresult_ = False
                return hresult_
            if (((tasks)[d_0_k_]).tier) != (((tasks)[(d_0_k_) - (1)]).tier):
                d_1_even_ = default__.Even(tasks, ((tasks)[d_0_k_]).tier)
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = True
        return hresult_
        return hresult_
    @staticmethod
    def Listed(tasks):
        hresult_: _dafny.MultiSet = _dafny.MultiSet({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_all_: _dafny.Seq
        d_1_all_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(tasks)):
            d_1_all_ = (d_1_all_) + (((tasks)[d_0_k_]).findings)
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = _dafny.MultiSet(d_1_all_)
        return hresult_
        return hresult_
    @staticmethod
    def Ids(findings):
        d_0_all_ = _dafny.MultiSet(findings)
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in (d_0_all_).Elements:
                d_1_f_: int = compr_0_
                if (d_1_f_) in (d_0_all_):
                    coll0_ = coll0_.union(_dafny.Set([d_1_f_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def GainsWith(site, technical, content, findings):
        if ((site).built) and ((len(findings)) > (0)):
            d_0_ids_ = default__.Ids(findings)
            return ScorePolicy.Option_Some(Gains_Gains(ScorePolicy.default__.GainWhen(technical, (site).technical, d_0_ids_), ScorePolicy.default__.GainWhen(content, (site).content, d_0_ids_)))
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def GainsOf(site, findings):
        return default__.GainsWith(site, ScorePolicy.default__.Ready((site).technical), ScorePolicy.default__.Ready((site).content), findings)
    @staticmethod
    def SameGains(told, exact):
        return (((told).is_None) and ((exact).is_None)) or (((((told).is_Some) and ((exact).is_Some)) and (ScorePolicy.default__.Agrees(((told).value).technical, ((exact).value).technical))) and (ScorePolicy.default__.Agrees(((told).value).content, ((exact).value).content)))
    @staticmethod
    def FactsHold(site, tasks, t):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((t).routes)))) and ((((t).routes)[d_0_i_]) in ((site).priority))
        return (((((0) <= ((t).tier)) and (((t).tier) <= (2))) and (((t).critical) == (_dafny.quantifier(_dafny.IntegerRange(0, len((t).routes)), False, lambda0_)))) and (((t).exposure) == (default__.ExposureOf((t).routes, (site).table)))) and (((t).ranked) == ((((t).exposure).is_Seen) and (default__.Even(tasks, (t).tier))))
class Clicks:
    @classmethod
    def default(cls, ):
        return lambda: Clicks_Clicks(ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Clicks(self) -> bool:
        return isinstance(self, Clicks_Clicks)
class Clicks_Clicks(Clicks, NamedTuple('Clicks', [('now', Any), ('before', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Clicks.Clicks({_dafny.string_of(self.now)}, {_dafny.string_of(self.before)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Clicks_Clicks) and self.now == __o.now and self.before == __o.before
    def __hash__(self) -> int:
        return super().__hash__()
class Table:
    @classmethod
    def default(cls, ):
        return lambda: Table_Table(False, False, _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Table(self) -> bool:
        return isinstance(self, Table_Table)
class Table_Table(Table, NamedTuple('Table', [('now', Any), ('before', Any), ('rows', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Table.Table({_dafny.string_of(self.now)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.rows)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Table_Table) and self.now == __o.now and self.before == __o.before and self.rows == __o.rows
    def __hash__(self) -> int:
        return super().__hash__()
class Exposure:
    @classmethod
    def default(cls, ):
        return lambda: Exposure_NoData()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoData(self) -> bool:
        return isinstance(self, Exposure_NoData)
    @property
    def is_Seen(self) -> bool:
        return isinstance(self, Exposure_Seen)
class Exposure_NoData(Exposure, NamedTuple('NoData', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Exposure.NoData'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Exposure_NoData)
    def __hash__(self) -> int:
        return super().__hash__()
class Exposure_Seen(Exposure, NamedTuple('Seen', [('clicks', Any), ('now', Any), ('before', Any), ('whole', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Exposure.Seen({_dafny.string_of(self.clicks)}, {_dafny.string_of(self.now)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.whole)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Exposure_Seen) and self.clicks == __o.clicks and self.now == __o.now and self.before == __o.before and self.whole == __o.whole
    def __hash__(self) -> int:
        return super().__hash__()
class Gains:
    @classmethod
    def default(cls, ):
        return lambda: Gains_Gains(ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Gains(self) -> bool:
        return isinstance(self, Gains_Gains)
class Gains_Gains(Gains, NamedTuple('Gains', [('technical', Any), ('content', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Gains.Gains({_dafny.string_of(self.technical)}, {_dafny.string_of(self.content)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Gains_Gains) and self.technical == __o.technical and self.content == __o.content
    def __hash__(self) -> int:
        return super().__hash__()
class Task:
    @classmethod
    def default(cls, ):
        return lambda: Task_Task(int(0), int(0), False, _dafny.Seq({}), _dafny.Seq({}), Exposure.default()(), False, ScorePolicy.Option.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Task(self) -> bool:
        return isinstance(self, Task_Task)
class Task_Task(Task, NamedTuple('Task', [('id_', Any), ('tier', Any), ('critical', Any), ('routes', Any), ('findings', Any), ('exposure', Any), ('ranked', Any), ('gains', Any), ('grounds', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Task.Task({_dafny.string_of(self.id_)}, {_dafny.string_of(self.tier)}, {_dafny.string_of(self.critical)}, {_dafny.string_of(self.routes)}, {_dafny.string_of(self.findings)}, {_dafny.string_of(self.exposure)}, {_dafny.string_of(self.ranked)}, {_dafny.string_of(self.gains)}, {_dafny.string_of(self.grounds)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Task_Task) and self.id_ == __o.id_ and self.tier == __o.tier and self.critical == __o.critical and self.routes == __o.routes and self.findings == __o.findings and self.exposure == __o.exposure and self.ranked == __o.ranked and self.gains == __o.gains and self.grounds == __o.grounds
    def __hash__(self) -> int:
        return super().__hash__()
class Ground:
    @classmethod
    def default(cls, ):
        return lambda: Ground_Blocker()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Blocker(self) -> bool:
        return isinstance(self, Ground_Blocker)
    @property
    def is_Missing(self) -> bool:
        return isinstance(self, Ground_Missing)
    @property
    def is_Gone(self) -> bool:
        return isinstance(self, Ground_Gone)
    @property
    def is_Broken(self) -> bool:
        return isinstance(self, Ground_Broken)
    @property
    def is_Chain(self) -> bool:
        return isinstance(self, Ground_Chain)
    @property
    def is_Outside(self) -> bool:
        return isinstance(self, Ground_Outside)
    @property
    def is_Wrong(self) -> bool:
        return isinstance(self, Ground_Wrong)
    @property
    def is_Lost(self) -> bool:
        return isinstance(self, Ground_Lost)
    @property
    def is_Fault(self) -> bool:
        return isinstance(self, Ground_Fault)
class Ground_Blocker(Ground, NamedTuple('Blocker', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Blocker'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Blocker)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Missing(Ground, NamedTuple('Missing', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Missing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Missing)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Gone(Ground, NamedTuple('Gone', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Gone'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Gone)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Broken(Ground, NamedTuple('Broken', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Broken'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Broken)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Chain(Ground, NamedTuple('Chain', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Chain'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Chain)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Outside(Ground, NamedTuple('Outside', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Outside'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Outside)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Wrong(Ground, NamedTuple('Wrong', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Wrong'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Wrong)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Lost(Ground, NamedTuple('Lost', [])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Lost'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Lost)
    def __hash__(self) -> int:
        return super().__hash__()
class Ground_Fault(Ground, NamedTuple('Fault', [('weight', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Ground.Fault({_dafny.string_of(self.weight)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ground_Fault) and self.weight == __o.weight
    def __hash__(self) -> int:
        return super().__hash__()
class Site:
    @classmethod
    def default(cls, ):
        return lambda: Site_Site(_dafny.Seq({}), _dafny.Seq({}), False, _dafny.Set({}), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Site(self) -> bool:
        return isinstance(self, Site_Site)
class Site_Site(Site, NamedTuple('Site', [('technical', Any), ('content', Any), ('built', Any), ('priority', Any), ('table', Any)])):
    def __dafnystr__(self) -> str:
        return f'TaskPolicy.Site.Site({_dafny.string_of(self.technical)}, {_dafny.string_of(self.content)}, {_dafny.string_of(self.built)}, {_dafny.string_of(self.priority)}, {_dafny.string_of(self.table)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Site_Site) and self.technical == __o.technical and self.content == __o.content and self.built == __o.built and self.priority == __o.priority and self.table == __o.table
    def __hash__(self) -> int:
        return super().__hash__()
