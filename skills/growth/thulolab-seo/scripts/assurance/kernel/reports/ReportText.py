import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReportTypes as ReportTypes
import ReportRecord as ReportRecord
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Figure(c):
        return (((_dafny.CodePoint('0')) <= (c)) and ((c) <= (_dafny.CodePoint('9')))) or ((c) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "$%\U000020AC\U000000A3\U000000A5\U000020B9"))))
    @staticmethod
    def Letter(c):
        return ((((_dafny.CodePoint('a')) <= (c)) and ((c) <= (_dafny.CodePoint('z')))) or (((_dafny.CodePoint('A')) <= (c)) and ((c) <= (_dafny.CodePoint('Z'))))) or (((((_dafny.CodePoint('\U000000C0')) <= (c)) and ((c) <= (_dafny.CodePoint('\U0000024F')))) and ((c) != (_dafny.CodePoint('\U000000D7')))) and ((c) != (_dafny.CodePoint('\U000000F7'))))
    @staticmethod
    def Writes(c):
        return (default__.Letter(c)) or ((c) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " .,;:'\"()!?-"))))
    @staticmethod
    def Ends(s, at):
        return ((at) == (len(s))) or (((at) < (len(s))) and (((s)[at]) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " \")'")))))
    @staticmethod
    def Bare(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(s)))) or (not(default__.Figure((s)[d_0_i_])))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(s)), True, lambda0_)
    @staticmethod
    def Quiet(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(s)))) or ((default__.Writes((s)[d_0_i_])) and (not ((((s)[d_0_i_]) == (_dafny.CodePoint('.'))) or (((s)[d_0_i_]) == (_dafny.CodePoint(':')))) or (default__.Ends(s, (d_0_i_) + (1)))))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(s)), True, lambda0_)
    @staticmethod
    def Small(c):
        if ((_dafny.CodePoint('A')) <= (c)) and ((c) <= (_dafny.CodePoint('Z'))):
            return _dafny.CodePoint(chr((ord(c)) + (32)))
        elif True:
            return c
    @staticmethod
    def Lowered(s):
        return _dafny.SeqWithoutIsStrInference([default__.Small((s)[d_0_i_]) for d_0_i_ in range(len(s))])
    @staticmethod
    def Words(s, start, at):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (at) == (len(s)):
                    if (start) < (at):
                        return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference((s)[start:at:])]))
                    elif True:
                        return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif default__.Letter((s)[at]):
                    in0_ = s
                    in1_ = start
                    in2_ = (at) + (1)
                    s = in0_
                    start = in1_
                    at = in2_
                    raise _dafny.TailCall()
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference((s)[start:at:])]) if (start) < (at) else _dafny.SeqWithoutIsStrInference([])))
                    in3_ = s
                    in4_ = (at) + (1)
                    in5_ = (at) + (1)
                    s = in3_
                    start = in4_
                    at = in5_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Spoken(s):
        d_0_barred_ = (((default__.NumberWords) | (default__.DayWords)) | (default__.PromiseWords)) | (default__.ResultWords)
        def lambda0_(forall_var_0_):
            d_1_w_: _dafny.Seq = forall_var_0_
            return not ((d_1_w_) in (default__.Words(s, 0, 0))) or (((d_1_w_) not in (default__.MonthNames)) and ((default__.Lowered(d_1_w_)) not in (d_0_barred_)))
        return _dafny.quantifier((default__.Words(s, 0, 0)).UniqueElements, True, lambda0_)
    @staticmethod
    def Plain(s):
        return (default__.Quiet(s)) and (default__.Spoken(s))
    @staticmethod
    def Tag(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((1) <= (d_0_i_)) and ((d_0_i_) < (len(s)))) or (((_dafny.CodePoint('0')) <= ((s)[d_0_i_])) and (((s)[d_0_i_]) <= (_dafny.CodePoint('9'))))
        return ((((2) <= (len(s))) and ((len(s)) <= (4))) and (((_dafny.CodePoint('A')) <= ((s)[0])) and (((s)[0]) <= (_dafny.CodePoint('Z'))))) and (_dafny.quantifier(_dafny.IntegerRange(1, len(s)), True, lambda0_))
    @staticmethod
    def Filled(s):
        return ((s) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((s)[0]) != (_dafny.CodePoint(' ')))
    @staticmethod
    def OneLine(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(s)))) or (((s)[d_0_i_]) >= (_dafny.CodePoint(' ')))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(s)), True, lambda0_)
    @_dafny.classproperty
    def NumberWords(instance):
        return _dafny.Set({_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "zero")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "one")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "two")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "three")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "four")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "five")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "six")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "seven")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "eight")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "nine")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "ten")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "eleven")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "twelve")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thirteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "fourteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "fifteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "sixteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "seventeen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "eighteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "nineteen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "twenty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thirty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "forty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "fifty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "sixty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "seventy")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "eighty")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "ninety")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "hundred")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "hundreds")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thousand")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thousands")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "million")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "millions")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "billion")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "dozen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "dozens")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "half")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "third")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thirds")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "quarter")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "quarters")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "twice")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "double")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "triple")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "percent")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "percentage")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "dollar")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "dollars")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "euro")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "euros")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "cent")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "cents")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "usd")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "eur"))})
    @_dafny.classproperty
    def DayWords(instance):
        return _dafny.Set({_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "january")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "february")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "april")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "june")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "july")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "august")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "september")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "october")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "november")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "december")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "monday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "tuesday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "wednesday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "thursday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "friday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "saturday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "sunday")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "today")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "tomorrow")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "yesterday"))})
    @_dafny.classproperty
    def PromiseWords(instance):
        return _dafny.Set({_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "will")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "ll")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "won")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "shall")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "would")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "gonna")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "guarantee")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "guarantees")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "guaranteed")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "ensure")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "ensures")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "definitely")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "certainly")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "surely")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "undoubtedly")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "inevitably")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "proves")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "proven")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "proved")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "certified")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "verified")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "promise")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "promises"))})
    @_dafny.classproperty
    def ResultWords(instance):
        return _dafny.Set({_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "rose")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "risen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "grew")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "grown")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "increased")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "gained")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "improved")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "climbed")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "surged")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "doubled")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "tripled")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "halved")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "fell")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "fallen")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "dropped")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "declined")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "decreased")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "lost"))})
    @_dafny.classproperty
    def MonthNames(instance):
        return _dafny.Set({_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "March")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "May")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "MARCH")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "MAY"))})
