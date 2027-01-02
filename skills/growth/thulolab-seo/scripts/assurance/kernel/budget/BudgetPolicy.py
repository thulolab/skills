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
    def CostOf(a):
        if (a).known:
            return (a).charge
        elif True:
            return (a).hold
    @staticmethod
    def Counts(a, window):
        return (not((a).free)) and ((not((a).known)) or (((a).age) < (window)))
    @staticmethod
    def Live(c, window):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).attempts)))) and (default__.Counts(((c).attempts)[d_0_i_], window))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((c).attempts)), False, lambda0_)
    @staticmethod
    def Spent(attempts):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (len(attempts)) == (0):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (default__.CostOf((attempts)[(len(attempts)) - (1)])) + (d_0___accumulator_)
                    in0_ = _dafny.SeqWithoutIsStrInference((attempts)[:(len(attempts)) - (1):])
                    attempts = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Max(a, b):
        if (a) < (b):
            return b
        elif True:
            return a
    @staticmethod
    def Liability(c, window):
        if not(default__.Live(c, window)):
            return 0
        elif (c).settled:
            return default__.Spent((c).attempts)
        elif True:
            return default__.Max((c).reserved, default__.Spent((c).attempts))
    @staticmethod
    def Total(calls, window):
        hresult_: int = int(0)
        d_0_k_: int
        d_1_sum_: int
        rhs0_ = 0
        rhs1_ = 0
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(calls)):
            d_1_sum_ = (d_1_sum_) + (default__.Liability((calls)[d_0_k_], window))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def LiveCalls(calls, window):
        hresult_: int = int(0)
        d_0_k_: int
        d_1_sum_: int
        rhs0_ = 0
        rhs1_ = 0
        d_0_k_ = rhs0_
        d_1_sum_ = rhs1_
        while (d_0_k_) < (len(calls)):
            if default__.Live((calls)[d_0_k_], window):
                d_1_sum_ = (d_1_sum_) + (1)
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def Over(a):
        return (((a).known) and (((a).charge) > ((a).hold))) and (not((a).confirmed))
    @staticmethod
    def Overrun(c):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).attempts)))) and (default__.Over(((c).attempts)[d_0_i_]))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((c).attempts)), False, lambda0_)
    @staticmethod
    def Tried(attempts):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (len(attempts)) == (0):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = ((0 if ((attempts)[(len(attempts)) - (1)]).free else 1)) + (d_0___accumulator_)
                    in0_ = _dafny.SeqWithoutIsStrInference((attempts)[:(len(attempts)) - (1):])
                    attempts = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Open(c):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).attempts)))) and ((not((((c).attempts)[d_0_i_]).known)) and ((((c).attempts)[d_0_i_]).running))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((c).attempts)), False, lambda0_)
    @staticmethod
    def Others(calls, i):
        if (i) == (len(calls)):
            return calls
        elif True:
            return (_dafny.SeqWithoutIsStrInference((calls)[:i:])) + (_dafny.SeqWithoutIsStrInference((calls)[(i) + (1)::]))
    @staticmethod
    def Needed(calls, i, t):
        if (i) == (len(calls)):
            return ((t).perCall) * ((t).tries)
        elif True:
            return default__.Max(((calls)[i]).reserved, (default__.Spent(((calls)[i]).attempts)) + ((t).perCall))
    @staticmethod
    def Admission(calls, i, t):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return (((0) <= (d_0_k_)) and ((d_0_k_) < (len(calls)))) and (default__.Overrun((calls)[d_0_k_]))
        if _dafny.quantifier(_dafny.IntegerRange(0, len(calls)), False, lambda0_):
            return Answer_Halt()
        elif ((i) < (len(calls))) and (((calls)[i]).settled):
            return Answer_Settled()
        elif ((i) < (len(calls))) and ((default__.Tried(((calls)[i]).attempts)) >= ((t).tries)):
            return Answer_Tries()
        elif ((i) < (len(calls))) and (default__.Open((calls)[i])):
            return Answer_Unknown()
        elif (not(((i) < (len(calls))) and (default__.Live((calls)[i], (t).window)))) and ((default__.LiveCalls(default__.Others(calls, i), (t).window)) >= ((t).prompts)):
            return Answer_Prompts()
        elif ((default__.Total(default__.Others(calls, i), (t).window)) + (default__.Needed(calls, i, t))) > ((t).cap):
            return Answer_Usd()
        elif True:
            return Answer_Ok(default__.Needed(calls, i, t))
    @staticmethod
    def Sent(t):
        return Attempt_Attempt(False, 0, (t).perCall, 0, False, True, False)
    @staticmethod
    def Begin(calls, i, t):
        source0_ = default__.Admission(calls, i, t)
        if True:
            if source0_.is_Ok:
                d_0_reserved_ = source0_.reserved
                if (i) == (len(calls)):
                    return (calls) + (_dafny.SeqWithoutIsStrInference([Call_Call(False, d_0_reserved_, _dafny.SeqWithoutIsStrInference([default__.Sent(t)]))]))
                elif True:
                    return (calls).set(i, Call_Call(False, d_0_reserved_, (((calls)[i]).attempts) + (_dafny.SeqWithoutIsStrInference([default__.Sent(t)]))))
        if True:
            return calls
    @staticmethod
    def Finish(c, j, charge, done):
        pat_let_tv0_ = charge
        d_0_dt__update__tmp_h0_ = c
        d_1_dt__update_hsettled_h0_ = ((c).settled) or (done)
        def iife0_(_pat_let0_0):
            def iife1_(d_3_dt__update__tmp_h1_):
                def iife2_(_pat_let1_0):
                    def iife3_(d_4_dt__update_hrunning_h0_):
                        def iife4_(_pat_let2_0):
                            def iife5_(d_5_dt__update_hage_h0_):
                                def iife6_(_pat_let3_0):
                                    def iife7_(d_6_dt__update_hcharge_h0_):
                                        def iife8_(_pat_let4_0):
                                            def iife9_(d_7_dt__update_hknown_h0_):
                                                return Attempt_Attempt(d_7_dt__update_hknown_h0_, d_6_dt__update_hcharge_h0_, (d_3_dt__update__tmp_h1_).hold, d_5_dt__update_hage_h0_, (d_3_dt__update__tmp_h1_).free, d_4_dt__update_hrunning_h0_, (d_3_dt__update__tmp_h1_).confirmed)
                                            return iife9_(_pat_let4_0)
                                        return iife8_(True)
                                    return iife7_(_pat_let3_0)
                                return iife6_(pat_let_tv0_)
                            return iife5_(_pat_let2_0)
                        return iife4_(0)
                    return iife3_(_pat_let1_0)
                return iife2_(False)
            return iife1_(_pat_let0_0)
        d_2_dt__update_hattempts_h0_ = ((c).attempts).set(j, iife0_(((c).attempts)[j]))
        return Call_Call(d_1_dt__update_hsettled_h0_, (d_0_dt__update__tmp_h0_).reserved, d_2_dt__update_hattempts_h0_)
    @staticmethod
    def KeptAsk(before, after):
        return ((((before).hold) == ((after).hold)) and (not ((before).confirmed) or ((after).confirmed))) and (not ((before).known) or ((((after).known) and (((after).free) == ((before).free))) and ((((after).charge) == ((before).charge)) or ((after).confirmed))))
    @staticmethod
    def KeptCall(before, after):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((before).attempts)))) or (default__.KeptAsk(((before).attempts)[d_0_i_], ((after).attempts)[d_0_i_]))
        return ((((len((before).attempts)) <= (len((after).attempts))) and (not ((before).settled) or ((after).settled))) and (((before).reserved) <= ((after).reserved))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((before).attempts)), True, lambda0_))
    @staticmethod
    def Later(c, days):
        pat_let_tv0_ = c
        pat_let_tv1_ = days
        d_0_dt__update__tmp_h0_ = c
        def iife0_(_pat_let5_0):
            def iife1_(d_3_dt__update__tmp_h1_):
                def iife2_(_pat_let6_0):
                    def iife3_(d_4_dt__update_hage_h0_):
                        return Attempt_Attempt((d_3_dt__update__tmp_h1_).known, (d_3_dt__update__tmp_h1_).charge, (d_3_dt__update__tmp_h1_).hold, d_4_dt__update_hage_h0_, (d_3_dt__update__tmp_h1_).free, (d_3_dt__update__tmp_h1_).running, (d_3_dt__update__tmp_h1_).confirmed)
                    return iife3_(_pat_let6_0)
                return iife2_(((((pat_let_tv0_).attempts)[d_2_k_]).age) + (pat_let_tv1_))
            return iife1_(_pat_let5_0)
        d_1_dt__update_hattempts_h0_ = _dafny.SeqWithoutIsStrInference([iife0_(((c).attempts)[d_2_k_]) for d_2_k_ in range(len((c).attempts))])
        return Call_Call((d_0_dt__update__tmp_h0_).settled, (d_0_dt__update__tmp_h0_).reserved, d_1_dt__update_hattempts_h0_)
class Attempt:
    @classmethod
    def default(cls, ):
        return lambda: Attempt_Attempt(False, int(0), int(0), int(0), False, False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Attempt(self) -> bool:
        return isinstance(self, Attempt_Attempt)
class Attempt_Attempt(Attempt, NamedTuple('Attempt', [('known', Any), ('charge', Any), ('hold', Any), ('age', Any), ('free', Any), ('running', Any), ('confirmed', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Attempt.Attempt({_dafny.string_of(self.known)}, {_dafny.string_of(self.charge)}, {_dafny.string_of(self.hold)}, {_dafny.string_of(self.age)}, {_dafny.string_of(self.free)}, {_dafny.string_of(self.running)}, {_dafny.string_of(self.confirmed)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Attempt_Attempt) and self.known == __o.known and self.charge == __o.charge and self.hold == __o.hold and self.age == __o.age and self.free == __o.free and self.running == __o.running and self.confirmed == __o.confirmed
    def __hash__(self) -> int:
        return super().__hash__()
class Call:
    @classmethod
    def default(cls, ):
        return lambda: Call_Call(False, int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Call(self) -> bool:
        return isinstance(self, Call_Call)
class Call_Call(Call, NamedTuple('Call', [('settled', Any), ('reserved', Any), ('attempts', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Call.Call({_dafny.string_of(self.settled)}, {_dafny.string_of(self.reserved)}, {_dafny.string_of(self.attempts)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Call_Call) and self.settled == __o.settled and self.reserved == __o.reserved and self.attempts == __o.attempts
    def __hash__(self) -> int:
        return super().__hash__()
class Terms:
    @classmethod
    def default(cls, ):
        return lambda: Terms_Terms(int(0), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Terms(self) -> bool:
        return isinstance(self, Terms_Terms)
class Terms_Terms(Terms, NamedTuple('Terms', [('cap', Any), ('prompts', Any), ('perCall', Any), ('tries', Any), ('window', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Terms.Terms({_dafny.string_of(self.cap)}, {_dafny.string_of(self.prompts)}, {_dafny.string_of(self.perCall)}, {_dafny.string_of(self.tries)}, {_dafny.string_of(self.window)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Terms_Terms) and self.cap == __o.cap and self.prompts == __o.prompts and self.perCall == __o.perCall and self.tries == __o.tries and self.window == __o.window
    def __hash__(self) -> int:
        return super().__hash__()
class Answer:
    @classmethod
    def default(cls, ):
        return lambda: Answer_Ok(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Ok(self) -> bool:
        return isinstance(self, Answer_Ok)
    @property
    def is_Halt(self) -> bool:
        return isinstance(self, Answer_Halt)
    @property
    def is_Settled(self) -> bool:
        return isinstance(self, Answer_Settled)
    @property
    def is_Tries(self) -> bool:
        return isinstance(self, Answer_Tries)
    @property
    def is_Unknown(self) -> bool:
        return isinstance(self, Answer_Unknown)
    @property
    def is_Prompts(self) -> bool:
        return isinstance(self, Answer_Prompts)
    @property
    def is_Usd(self) -> bool:
        return isinstance(self, Answer_Usd)
class Answer_Ok(Answer, NamedTuple('Ok', [('reserved', Any)])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Ok({_dafny.string_of(self.reserved)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Ok) and self.reserved == __o.reserved
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Halt(Answer, NamedTuple('Halt', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Halt'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Halt)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Settled(Answer, NamedTuple('Settled', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Settled'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Settled)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Tries(Answer, NamedTuple('Tries', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Tries'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Tries)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Unknown(Answer, NamedTuple('Unknown', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Unknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Unknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Prompts(Answer, NamedTuple('Prompts', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Prompts'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Prompts)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Usd(Answer, NamedTuple('Usd', [])):
    def __dafnystr__(self) -> str:
        return f'BudgetPolicy.Answer.Usd'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Usd)
    def __hash__(self) -> int:
        return super().__hash__()
