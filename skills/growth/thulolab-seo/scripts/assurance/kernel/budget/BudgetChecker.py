import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import BudgetPolicy as BudgetPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Part(attempts, known, window):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (len(attempts)) == (0):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_1_a_ = (attempts)[(len(attempts)) - (1)]
                    d_0___accumulator_ = ((BudgetPolicy.default__.CostOf(d_1_a_) if (BudgetPolicy.default__.Counts(d_1_a_, window)) and (((d_1_a_).known) == (known)) else 0)) + (d_0___accumulator_)
                    in0_ = _dafny.SeqWithoutIsStrInference((attempts)[:(len(attempts)) - (1):])
                    in1_ = known
                    in2_ = window
                    attempts = in0_
                    known = in1_
                    window = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Sum(calls, known, window):
        hresult_: int = int(0)
        d_0_k_: int
        d_1_sum_: int
        rhs0_ = 0
        rhs1_ = 0
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(calls)):
            d_1_sum_ = (d_1_sum_) + (default__.Part(((calls)[d_0_k_]).attempts, known, window))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def Unsettled(c):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).attempts)))) and ((not((((c).attempts)[d_0_i_]).confirmed)) and ((not((((c).attempts)[d_0_i_]).known)) or (((((c).attempts)[d_0_i_]).charge) > ((((c).attempts)[d_0_i_]).hold))))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((c).attempts)), False, lambda0_)
    @staticmethod
    def Holds(r, l, s):
        source0_ = r
        if True:
            if source0_.is_ChargedRule:
                return ((s).charged) == (default__.Sum((l).calls, True, (l).window))
        if True:
            if source0_.is_HeldRule:
                return ((s).held) == (default__.Sum((l).calls, False, (l).window))
        if True:
            if source0_.is_CommittedRule:
                return (((s).committed) == (BudgetPolicy.default__.Total((l).calls, (l).window))) and (((s).cap) == ((l).cap))
        if True:
            if source0_.is_LiveRule:
                return ((s).live) == (BudgetPolicy.default__.LiveCalls((l).calls, (l).window))
        if True:
            if source0_.is_HaltRule:
                def lambda0_(exists_var_0_):
                    d_0_k_: int = exists_var_0_
                    return (((0) <= (d_0_k_)) and ((d_0_k_) < (len((l).calls)))) and (BudgetPolicy.default__.Overrun(((l).calls)[d_0_k_]))
                return ((s).halted) == (_dafny.quantifier(_dafny.IntegerRange(0, len((l).calls)), False, lambda0_))
        if True:
            if source0_.is_AskRule:
                def iife0_():
                    coll0_ = _dafny.Set()
                    compr_0_: int
                    for compr_0_ in _dafny.IntegerRange(0, len((l).calls)):
                        d_1_k_: int = compr_0_
                        if System_.nat._Is(d_1_k_):
                            if ((d_1_k_) < (len((l).calls))) and (default__.Unsettled(((l).calls)[d_1_k_])):
                                coll0_ = coll0_.union(_dafny.Set([d_1_k_]))
                    return _dafny.Set(coll0_)
                return (_dafny.MultiSet((s).unsettled)) == (_dafny.MultiSet(iife0_()
                ))
        if True:
            return ((s).clear) == (((not((s).halted)) and (((s).committed) <= ((s).cap))) and ((len((s).unsettled)) == (0)))
    @staticmethod
    def Check(l, s):
        v: Verdict = Verdict.default()()
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(default__.Rules)):
            d_1_held_: bool
            d_1_held_ = default__.Holds((default__.Rules)[d_0_k_], l, s)
            if not(d_1_held_):
                v = Verdict_Rejected((default__.Rules)[d_0_k_])
                return v
            d_0_k_ = (d_0_k_) + (1)
        v = Verdict_Accepted()
        return v
        return v
    @_dafny.classproperty
    def Rules(instance):
        return _dafny.SeqWithoutIsStrInference([Rule_ChargedRule(), Rule_HeldRule(), Rule_CommittedRule(), Rule_LiveRule(), Rule_HaltRule(), Rule_AskRule(), Rule_ClearRule()])
class Statement:
    @classmethod
    def default(cls, ):
        return lambda: Statement_Statement(int(0), int(0), int(0), int(0), int(0), False, _dafny.Seq({}), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Statement(self) -> bool:
        return isinstance(self, Statement_Statement)
class Statement_Statement(Statement, NamedTuple('Statement', [('charged', Any), ('held', Any), ('committed', Any), ('cap', Any), ('live', Any), ('halted', Any), ('unsettled', Any), ('clear', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Statement.Statement({_dafny.string_of(self.charged)}, {_dafny.string_of(self.held)}, {_dafny.string_of(self.committed)}, {_dafny.string_of(self.cap)}, {_dafny.string_of(self.live)}, {_dafny.string_of(self.halted)}, {_dafny.string_of(self.unsettled)}, {_dafny.string_of(self.clear)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Statement_Statement) and self.charged == __o.charged and self.held == __o.held and self.committed == __o.committed and self.cap == __o.cap and self.live == __o.live and self.halted == __o.halted and self.unsettled == __o.unsettled and self.clear == __o.clear
    def __hash__(self) -> int:
        return super().__hash__()
class Ledger:
    @classmethod
    def default(cls, ):
        return lambda: Ledger_Ledger(_dafny.Seq({}), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Ledger(self) -> bool:
        return isinstance(self, Ledger_Ledger)
class Ledger_Ledger(Ledger, NamedTuple('Ledger', [('calls', Any), ('cap', Any), ('window', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Ledger.Ledger({_dafny.string_of(self.calls)}, {_dafny.string_of(self.cap)}, {_dafny.string_of(self.window)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ledger_Ledger) and self.calls == __o.calls and self.cap == __o.cap and self.window == __o.window
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ChargedRule(), Rule_HeldRule(), Rule_CommittedRule(), Rule_LiveRule(), Rule_HaltRule(), Rule_AskRule(), Rule_ClearRule()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ChargedRule()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ChargedRule(self) -> bool:
        return isinstance(self, Rule_ChargedRule)
    @property
    def is_HeldRule(self) -> bool:
        return isinstance(self, Rule_HeldRule)
    @property
    def is_CommittedRule(self) -> bool:
        return isinstance(self, Rule_CommittedRule)
    @property
    def is_LiveRule(self) -> bool:
        return isinstance(self, Rule_LiveRule)
    @property
    def is_HaltRule(self) -> bool:
        return isinstance(self, Rule_HaltRule)
    @property
    def is_AskRule(self) -> bool:
        return isinstance(self, Rule_AskRule)
    @property
    def is_ClearRule(self) -> bool:
        return isinstance(self, Rule_ClearRule)
class Rule_ChargedRule(Rule, NamedTuple('ChargedRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.ChargedRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ChargedRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_HeldRule(Rule, NamedTuple('HeldRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.HeldRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_HeldRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CommittedRule(Rule, NamedTuple('CommittedRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.CommittedRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CommittedRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LiveRule(Rule, NamedTuple('LiveRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.LiveRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LiveRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_HaltRule(Rule, NamedTuple('HaltRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.HaltRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_HaltRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AskRule(Rule, NamedTuple('AskRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.AskRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AskRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ClearRule(Rule, NamedTuple('ClearRule', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Rule.ClearRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ClearRule)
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
        return f'BudgetChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
