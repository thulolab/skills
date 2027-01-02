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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Changed(r):
        if (((((r).now).is_Some) and (((r).before).is_Some)) and (((((r).now).value).clicks).is_Some)) and (((((r).before).value).clicks).is_Some):
            return ScorePolicy.Option_Some((((((r).now).value).clicks).value) - (((((r).before).value).clicks).value))
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def MovesIn(rows, up):
        hresult_: _dafny.MultiSet = _dafny.MultiSet({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_all_: _dafny.Seq
        d_1_all_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(rows)):
            d_2_c_: ScorePolicy.Option
            d_2_c_ = default__.Changed((rows)[d_0_k_])
            if ((d_2_c_).is_Some) and ((((d_2_c_).value) > (0) if up else ((d_2_c_).value) < (0))):
                d_1_all_ = (d_1_all_) + (_dafny.SeqWithoutIsStrInference([Move_Move(((rows)[d_0_k_]).key, (d_2_c_).value)]))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = _dafny.MultiSet(d_1_all_)
        return hresult_
        return hresult_
    @staticmethod
    def Unsure(rows):
        hresult_: _dafny.MultiSet = _dafny.MultiSet({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_all_: _dafny.Seq
        d_1_all_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(rows)):
            if (default__.Changed((rows)[d_0_k_])).is_None:
                d_1_all_ = (d_1_all_) + (_dafny.SeqWithoutIsStrInference([((rows)[d_0_k_]).key]))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = _dafny.MultiSet(d_1_all_)
        return hresult_
        return hresult_
    @staticmethod
    def DropOf(r):
        d_0_c_ = default__.Changed(r)
        if (d_0_c_).is_Some:
            if ((d_0_c_).value) < (0):
                return ScorePolicy.Option_Some((0) - ((d_0_c_).value))
            elif True:
                return ScorePolicy.Option_None()
        elif (((((r).before).is_Some) and (((((r).before).value).clicks).is_Some)) and ((((((r).before).value).clicks).value) > (0))) and ((((r).now).is_None) or (((((r).now).value).clicks).is_None)):
            return (((r).before).value).clicks
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def DropsIn(rows):
        hresult_: _dafny.MultiSet = _dafny.MultiSet({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_all_: _dafny.Seq
        d_1_all_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(rows)):
            d_2_d_: ScorePolicy.Option
            d_2_d_ = default__.DropOf((rows)[d_0_k_])
            if (d_2_d_).is_Some:
                d_1_all_ = (d_1_all_) + (_dafny.SeqWithoutIsStrInference([Move_Move(((rows)[d_0_k_]).key, (d_2_d_).value)]))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = _dafny.MultiSet(d_1_all_)
        return hresult_
        return hresult_
    @staticmethod
    def DropsFit(rows, told):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((1) <= (d_0_i_)) and ((d_0_i_) < (len(told)))) or ((((told)[(d_0_i_) - (1)]).change) >= (((told)[d_0_i_]).change))
        return ((_dafny.MultiSet(told)) == (default__.DropsIn(rows))) and (_dafny.quantifier(_dafny.IntegerRange(1, len(told)), True, lambda0_))
    @staticmethod
    def Side(r, now):
        d_0_side_ = ((r).now if now else (r).before)
        if (d_0_side_).is_Some:
            return (d_0_side_).value
        elif True:
            return SourcePolicy.Pair_Pair(ScorePolicy.Option_None(), ScorePolicy.Option_None())
    @staticmethod
    def Sides(rows, now):
        return _dafny.SeqWithoutIsStrInference([default__.Side((rows)[d_0_i_], now) for d_0_i_ in range(len(rows))])
    @staticmethod
    def Kept(raw, rows, now):
        return not (((raw).is_Some) and (SourcePolicy.default__.Known((raw).value))) or (((SourcePolicy.default__.Sum(default__.Sides(rows, now), True)) == (SourcePolicy.default__.Sum((raw).value, True))) and ((SourcePolicy.default__.Sum(default__.Sides(rows, now), False)) == (SourcePolicy.default__.Sum((raw).value, False))))
    @staticmethod
    def PagesFit(f, told):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) < (d_0_i_)) and ((d_0_i_) < (len((told).gains)))) or (((((told).gains)[(d_0_i_) - (1)]).change) >= ((((told).gains)[d_0_i_]).change))
        def lambda1_(forall_var_1_):
            d_1_i_: int = forall_var_1_
            return not (((0) < (d_1_i_)) and ((d_1_i_) < (len((told).losses)))) or (((((told).losses)[(d_1_i_) - (1)]).change) <= ((((told).losses)[d_1_i_]).change))
        return ((default__.Kept(((f).now).pages, (told).rows, True)) and (default__.Kept(((f).before).pages, (told).rows, False))) and (((((((_dafny.MultiSet((told).gains)) == (default__.MovesIn((told).rows, True))) and ((_dafny.MultiSet((told).losses)) == (default__.MovesIn((told).rows, False)))) and ((_dafny.MultiSet((told).unproved)) == (default__.Unsure((told).rows)))) and (_dafny.quantifier(_dafny.IntegerRange((0) + (1), len((told).gains)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange((0) + (1), len((told).losses)), True, lambda1_)) if ((((f).now).pages).is_Some) and ((((f).before).pages).is_Some) else (((len((told).gains)) == (len((told).losses))) and ((len((told).losses)) == (len((told).unproved)))) and ((len((told).unproved)) == (0))))
class Row:
    @classmethod
    def default(cls, ):
        return lambda: Row_Row(int(0), ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Row(self) -> bool:
        return isinstance(self, Row_Row)
class Row_Row(Row, NamedTuple('Row', [('key', Any), ('now', Any), ('before', Any)])):
    def __dafnystr__(self) -> str:
        return f'PagePolicy.Row.Row({_dafny.string_of(self.key)}, {_dafny.string_of(self.now)}, {_dafny.string_of(self.before)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Row_Row) and self.key == __o.key and self.now == __o.now and self.before == __o.before
    def __hash__(self) -> int:
        return super().__hash__()
class Move:
    @classmethod
    def default(cls, ):
        return lambda: Move_Move(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Move(self) -> bool:
        return isinstance(self, Move_Move)
class Move_Move(Move, NamedTuple('Move', [('key', Any), ('change', Any)])):
    def __dafnystr__(self) -> str:
        return f'PagePolicy.Move.Move({_dafny.string_of(self.key)}, {_dafny.string_of(self.change)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Move_Move) and self.key == __o.key and self.change == __o.change
    def __hash__(self) -> int:
        return super().__hash__()
class Pages:
    @classmethod
    def default(cls, ):
        return lambda: Pages_Pages(_dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Pages(self) -> bool:
        return isinstance(self, Pages_Pages)
class Pages_Pages(Pages, NamedTuple('Pages', [('rows', Any), ('gains', Any), ('losses', Any), ('unproved', Any)])):
    def __dafnystr__(self) -> str:
        return f'PagePolicy.Pages.Pages({_dafny.string_of(self.rows)}, {_dafny.string_of(self.gains)}, {_dafny.string_of(self.losses)}, {_dafny.string_of(self.unproved)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Pages_Pages) and self.rows == __o.rows and self.gains == __o.gains and self.losses == __o.losses and self.unproved == __o.unproved
    def __hash__(self) -> int:
        return super().__hash__()
