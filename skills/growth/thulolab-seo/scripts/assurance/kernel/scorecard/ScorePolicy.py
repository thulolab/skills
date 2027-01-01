import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Failed(c):
        return ((c).faults).keys
    @staticmethod
    def Tested(c):
        return ((((c).crashes) == (0)) and (((c).eligible).issubset((c).evaluated))) and ((default__.Failed(c)).issubset((c).eligible))
    @staticmethod
    def Within(pages, s):
        source0_ = s
        if True:
            if source0_.is_Everywhere:
                return pages
        if True:
            d_0_kept_ = source0_.pages
            return (pages).intersection(d_0_kept_)
    @staticmethod
    def Applies(c, s):
        return (default__.Within((c).eligible, s)) != (_dafny.Set({}))
    @staticmethod
    def Over(top, n):
        return (top) * ((_dafny.BigRational('1e0')) / (_dafny.BigRational(n, 1)))
    @staticmethod
    def Share(part, whole):
        return default__.Over(_dafny.BigRational(len(part), 1), len(whole))
    @staticmethod
    def PassRate(c, s):
        return (_dafny.BigRational('1e0')) - (default__.Share(default__.Within(default__.Failed(c), s), default__.Within((c).eligible, s)))
    @staticmethod
    def Count(checks, s):
        hresult_: int = int(0)
        d_0_k_: int
        d_1_sum_: int
        rhs0_ = 0
        rhs1_ = 0
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(checks)):
            if default__.Applies((checks)[d_0_k_], s):
                d_1_sum_ = (d_1_sum_) + (1)
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def Passes(checks, s):
        hresult_: _dafny.BigRational = _dafny.BigRational()
        d_0_k_: int
        d_1_sum_: _dafny.BigRational
        rhs0_ = 0
        rhs1_ = _dafny.BigRational('0e0')
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(checks)):
            if default__.Applies((checks)[d_0_k_], s):
                d_1_sum_ = (d_1_sum_) + (default__.PassRate((checks)[d_0_k_], s))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def AllTested(checks):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(checks)))) or (default__.Tested((checks)[d_0_i_]))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(checks)), True, lambda0_)
    @staticmethod
    def GradeOf(checks, s):
        if not(default__.AllTested(checks)):
            return Grade_Incomplete()
        elif (default__.Count(checks, s)) == (0):
            return Grade_Empty()
        elif True:
            return Grade_Scored((_dafny.BigRational('1e2')) * (default__.Over(default__.Passes(checks, s), default__.Count(checks, s))))
    @staticmethod
    def Repaired(c, cleared):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in ((c).faults).keys.Elements:
                d_0_p_: int = compr_0_
                if ((d_0_p_) in ((c).faults)) and ((((c).faults)[d_0_p_]).issubset(cleared)):
                    coll0_ = coll0_.union(_dafny.Set([d_0_p_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Repairs(checks, cleared):
        hresult_: _dafny.BigRational = _dafny.BigRational()
        d_0_k_: int
        d_1_sum_: _dafny.BigRational
        rhs0_ = 0
        rhs1_ = _dafny.BigRational('0e0')
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(checks)):
            if default__.Applies((checks)[d_0_k_], Scope_Everywhere()):
                d_1_sum_ = (d_1_sum_) + (default__.Share(default__.Repaired((checks)[d_0_k_], cleared), ((checks)[d_0_k_]).eligible))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def Ready(checks):
        return (default__.AllTested(checks)) and ((default__.Count(checks, Scope_Everywhere())) > (0))
    @staticmethod
    def GainWhen(ready, checks, cleared):
        if ready:
            return Option_Some((_dafny.BigRational('1e2')) * (default__.Over(default__.Repairs(checks, cleared), default__.Count(checks, Scope_Everywhere()))))
        elif True:
            return Option_None()
    @staticmethod
    def Gain(checks, cleared):
        return default__.GainWhen(default__.Ready(checks), checks, cleared)
    @staticmethod
    def Both(was, now, s):
        return (default__.Within((now).eligible, s)).intersection((was).eligible)
    @staticmethod
    def Mended(was, now, s):
        return ((default__.Both(was, now, s)).intersection(default__.Failed(was))) - (default__.Failed(now))
    @staticmethod
    def Broken(was, now, s):
        return ((default__.Both(was, now, s)).intersection(default__.Failed(now))) - (default__.Failed(was))
    @staticmethod
    def MovesOf(before, after, s):
        hresult_: Moves = Moves.default()()
        d_0_k_: int
        d_0_k_ = 0
        d_1_sum_: Moves
        d_1_sum_ = Moves_Moves(0, _dafny.BigRational('0e0'), _dafny.BigRational('0e0'))
        while (d_0_k_) < (len(after)):
            d_2_now_: Check
            d_2_now_ = (after)[d_0_k_]
            if (((d_2_now_).id_) in (before)) and ((default__.Both((before)[(d_2_now_).id_], d_2_now_, s)) != (_dafny.Set({}))):
                d_3_was_: Check
                d_3_was_ = (before)[(d_2_now_).id_]
                d_1_sum_ = Moves_Moves(((d_1_sum_).pairs) + (1), ((d_1_sum_).repairs) + (default__.Share(default__.Mended(d_3_was_, d_2_now_, s), default__.Both(d_3_was_, d_2_now_, s))), ((d_1_sum_).regressions) + (default__.Share(default__.Broken(d_3_was_, d_2_now_, s), default__.Both(d_3_was_, d_2_now_, s))))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def ChangeOf(earlier, after, s):
        if not((earlier).is_Build):
            return default__.Nothing
        elif True:
            d_0_now_ = default__.GradeOf(after, s)
            d_1_then___ = default__.GradeOf((earlier).checks, s)
            if (not((d_0_now_).is_Scored)) or (not((d_1_then___).is_Scored)):
                return default__.Nothing
            elif True:
                d_2_raw_ = ((d_0_now_).value) - ((d_1_then___).value)
                d_3_moves_ = default__.MovesOf((earlier).all_, after, s)
                if ((d_3_moves_).pairs) == (0):
                    d_4_dt__update__tmp_h0_ = default__.Nothing
                    d_5_dt__update_hraw_h0_ = Option_Some(d_2_raw_)
                    return Change_Change(d_5_dt__update_hraw_h0_, (d_4_dt__update__tmp_h0_).matched, (d_4_dt__update__tmp_h0_).residual, (d_4_dt__update__tmp_h0_).repairs, (d_4_dt__update__tmp_h0_).regressions)
                elif True:
                    d_6_repairs_ = (_dafny.BigRational('1e2')) * (default__.Over((d_3_moves_).repairs, (d_3_moves_).pairs))
                    d_7_regressions_ = (_dafny.BigRational('-1e2')) * (default__.Over((d_3_moves_).regressions, (d_3_moves_).pairs))
                    return Change_Change(Option_Some(d_2_raw_), Option_Some((d_6_repairs_) + (d_7_regressions_)), Option_Some(((d_2_raw_) - (d_6_repairs_)) - (d_7_regressions_)), Option_Some(d_6_repairs_), Option_Some(d_7_regressions_))
    @staticmethod
    def Near(told, exact):
        return (((_dafny.BigRational('0e0')) - (default__.Tolerance)) <= ((told) - (exact))) and (((told) - (exact)) <= (default__.Tolerance))
    @staticmethod
    def Agrees(told, exact):
        return (((told).is_None) and ((exact).is_None)) or ((((told).is_Some) and ((exact).is_Some)) and (default__.Near((told).value, (exact).value)))
    @staticmethod
    def ValueOf(g):
        if (g).is_Scored:
            return Option_Some((g).value)
        elif True:
            return Option_None()
    @staticmethod
    def SameGrade(told, exact):
        return ((((told).is_Incomplete) and ((exact).is_Incomplete)) or (((told).is_Empty) and ((exact).is_Empty))) or (((((told).is_Scored) and ((exact).is_Scored)) and (default__.Near((told).value, (exact).value))) and (((_dafny.BigRational('0e0')) <= ((told).value)) and (((told).value) <= (_dafny.BigRational('1e2')))))
    @staticmethod
    def SameChange(told, exact):
        return ((((default__.Agrees((told).raw, (exact).raw)) and (default__.Agrees((told).matched, (exact).matched))) and (default__.Agrees((told).residual, (exact).residual))) and (default__.Agrees((told).repairs, (exact).repairs))) and (default__.Agrees((told).regressions, (exact).regressions))
    @_dafny.classproperty
    def Nothing(instance):
        return Change_Change(Option_None(), Option_None(), Option_None(), Option_None(), Option_None())
    @_dafny.classproperty
    def Tolerance(instance):
        return _dafny.BigRational('1e-9')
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
        return f'ScorePolicy.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Check:
    @classmethod
    def default(cls, ):
        return lambda: Check_Check(int(0), _dafny.Set({}), _dafny.Set({}), int(0), _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Check(self) -> bool:
        return isinstance(self, Check_Check)
class Check_Check(Check, NamedTuple('Check', [('id_', Any), ('eligible', Any), ('evaluated', Any), ('crashes', Any), ('faults', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Check.Check({_dafny.string_of(self.id_)}, {_dafny.string_of(self.eligible)}, {_dafny.string_of(self.evaluated)}, {_dafny.string_of(self.crashes)}, {_dafny.string_of(self.faults)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Check_Check) and self.id_ == __o.id_ and self.eligible == __o.eligible and self.evaluated == __o.evaluated and self.crashes == __o.crashes and self.faults == __o.faults
    def __hash__(self) -> int:
        return super().__hash__()
class Grade:
    @classmethod
    def default(cls, ):
        return lambda: Grade_Incomplete()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Incomplete(self) -> bool:
        return isinstance(self, Grade_Incomplete)
    @property
    def is_Empty(self) -> bool:
        return isinstance(self, Grade_Empty)
    @property
    def is_Scored(self) -> bool:
        return isinstance(self, Grade_Scored)
class Grade_Incomplete(Grade, NamedTuple('Incomplete', [])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Grade.Incomplete'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Grade_Incomplete)
    def __hash__(self) -> int:
        return super().__hash__()
class Grade_Empty(Grade, NamedTuple('Empty', [])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Grade.Empty'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Grade_Empty)
    def __hash__(self) -> int:
        return super().__hash__()
class Grade_Scored(Grade, NamedTuple('Scored', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Grade.Scored({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Grade_Scored) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Scope:
    @classmethod
    def default(cls, ):
        return lambda: Scope_Everywhere()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Everywhere(self) -> bool:
        return isinstance(self, Scope_Everywhere)
    @property
    def is_Only(self) -> bool:
        return isinstance(self, Scope_Only)
class Scope_Everywhere(Scope, NamedTuple('Everywhere', [])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Scope.Everywhere'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Everywhere)
    def __hash__(self) -> int:
        return super().__hash__()
class Scope_Only(Scope, NamedTuple('Only', [('pages', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Scope.Only({_dafny.string_of(self.pages)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Only) and self.pages == __o.pages
    def __hash__(self) -> int:
        return super().__hash__()
class Moves:
    @classmethod
    def default(cls, ):
        return lambda: Moves_Moves(int(0), _dafny.BigRational(), _dafny.BigRational())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Moves(self) -> bool:
        return isinstance(self, Moves_Moves)
class Moves_Moves(Moves, NamedTuple('Moves', [('pairs', Any), ('repairs', Any), ('regressions', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Moves.Moves({_dafny.string_of(self.pairs)}, {_dafny.string_of(self.repairs)}, {_dafny.string_of(self.regressions)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Moves_Moves) and self.pairs == __o.pairs and self.repairs == __o.repairs and self.regressions == __o.regressions
    def __hash__(self) -> int:
        return super().__hash__()
class Change:
    @classmethod
    def default(cls, ):
        return lambda: Change_Change(Option.default()(), Option.default()(), Option.default()(), Option.default()(), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Change(self) -> bool:
        return isinstance(self, Change_Change)
class Change_Change(Change, NamedTuple('Change', [('raw', Any), ('matched', Any), ('residual', Any), ('repairs', Any), ('regressions', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Change.Change({_dafny.string_of(self.raw)}, {_dafny.string_of(self.matched)}, {_dafny.string_of(self.residual)}, {_dafny.string_of(self.repairs)}, {_dafny.string_of(self.regressions)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Change_Change) and self.raw == __o.raw and self.matched == __o.matched and self.residual == __o.residual and self.repairs == __o.repairs and self.regressions == __o.regressions
    def __hash__(self) -> int:
        return super().__hash__()
class Earlier:
    @classmethod
    def default(cls, ):
        return lambda: Earlier_NoBuild()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoBuild(self) -> bool:
        return isinstance(self, Earlier_NoBuild)
    @property
    def is_OtherChecks(self) -> bool:
        return isinstance(self, Earlier_OtherChecks)
    @property
    def is_Build(self) -> bool:
        return isinstance(self, Earlier_Build)
class Earlier_NoBuild(Earlier, NamedTuple('NoBuild', [])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Earlier.NoBuild'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Earlier_NoBuild)
    def __hash__(self) -> int:
        return super().__hash__()
class Earlier_OtherChecks(Earlier, NamedTuple('OtherChecks', [])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Earlier.OtherChecks'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Earlier_OtherChecks)
    def __hash__(self) -> int:
        return super().__hash__()
class Earlier_Build(Earlier, NamedTuple('Build', [('all_', Any), ('checks', Any)])):
    def __dafnystr__(self) -> str:
        return f'ScorePolicy.Earlier.Build({_dafny.string_of(self.all_)}, {_dafny.string_of(self.checks)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Earlier_Build) and self.all_ == __o.all_ and self.checks == __o.checks
    def __hash__(self) -> int:
        return super().__hash__()
