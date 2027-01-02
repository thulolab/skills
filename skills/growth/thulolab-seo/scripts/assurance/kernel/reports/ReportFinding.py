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
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def SourceAt(sources, id_):
        while True:
            with _dafny.label():
                if (sources) == (_dafny.SeqWithoutIsStrInference([])):
                    return ReportTypes.Option_None()
                elif (((sources)[0]).id_) == (id_):
                    return ReportTypes.Option_Some((sources)[0])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((sources)[1::])
                    in1_ = id_
                    sources = in0_
                    id_ = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def OfferAt(offers, say, about):
        while True:
            with _dafny.label():
                if (offers) == (_dafny.SeqWithoutIsStrInference([])):
                    return ReportTypes.Option_None()
                elif ((((offers)[0]).say) == (say)) and ((((offers)[0]).about) == (about)):
                    return ReportTypes.Option_Some((offers)[0])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((offers)[1::])
                    in1_ = say
                    in2_ = about
                    offers = in0_
                    say = in1_
                    about = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def FactAt(facts, id_):
        while True:
            with _dafny.label():
                if (facts) == (_dafny.SeqWithoutIsStrInference([])):
                    return ReportTypes.Option_None()
                elif (((facts)[0]).id_) == (id_):
                    return ReportTypes.Option_Some((facts)[0])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((facts)[1::])
                    in1_ = id_
                    facts = in0_
                    id_ = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Found(q, f):
        d_0_source_ = default__.SourceAt((q).sources, (f).source)
        if (d_0_source_).is_None:
            return ReportTypes.Option_None()
        elif True:
            return default__.OfferAt(((d_0_source_).value).offers, (f).say, (f).about)
    @staticmethod
    def Shown(q, id_):
        d_0_fact_ = default__.FactAt((q).facts, id_)
        if (d_0_fact_).is_None:
            return ReportTypes.Option_None()
        elif True:
            return default__.Found(q, (d_0_fact_).value)
    @staticmethod
    def About(q, a, id_):
        return ((default__.Shown(q, id_)).is_Some) and ((((default__.Shown(q, id_)).value).subject) == ((a).about))
    @staticmethod
    def Backs(q, a, id_):
        return (default__.About(q, a, id_)) and (((a).decision) in (((default__.Shown(q, id_)).value).backs))
    @staticmethod
    def BasisOf(q, a):
        def lambda0_(exists_var_0_):
            d_0_i_: int = exists_var_0_
            return ((((0) <= (d_0_i_)) and ((d_0_i_) < (len((a).evidence)))) and (default__.Backs(q, a, ((a).evidence)[d_0_i_]))) and ((((default__.Shown(q, ((a).evidence)[d_0_i_])).value).basis) == (ReportTypes.Basis_Certified()))
        if _dafny.quantifier(_dafny.IntegerRange(0, len((a).evidence)), False, lambda0_):
            return ReportTypes.Basis_Certified()
        elif True:
            return ReportTypes.Basis_Judged()
    @staticmethod
    def Soonest(q, ids):
        if (ids) == (_dafny.SeqWithoutIsStrInference([])):
            return ReportTypes.Option_None()
        elif True:
            d_0_rest_ = default__.Soonest(q, _dafny.SeqWithoutIsStrInference((ids)[1::]))
            d_1_due_ = (((default__.Shown(q, (ids)[0])).value).due if (default__.Shown(q, (ids)[0])).is_Some else ReportTypes.Option_None())
            if (d_1_due_).is_None:
                return d_0_rest_
            elif ((d_0_rest_).is_None) or ((((d_1_due_).value).at) <= (((d_0_rest_).value).at)):
                return d_1_due_
            elif True:
                return d_0_rest_
    @staticmethod
    def ReviewAt(q, a):
        if (default__.Soonest(q, (a).evidence)).is_Some:
            return (default__.Soonest(q, (a).evidence)).value
        elif True:
            return (q).later
    @staticmethod
    def Mark(basis):
        source0_ = basis
        if True:
            if source0_.is_Certified:
                return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "CERTIFIED"))
        if True:
            if source0_.is_Evidenced:
                return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "EVIDENCED"))
        if True:
            if source0_.is_Tested:
                return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "TESTED"))
        if True:
            return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "JUDGED"))
