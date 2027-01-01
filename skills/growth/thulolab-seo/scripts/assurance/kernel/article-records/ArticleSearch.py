import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ArticlePlaces as ArticlePlaces
import ArticleTypes as ArticleTypes
import ArticleRounds as ArticleRounds
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Recent(today, day):
        return (((today) - (31)) <= (day)) and ((day) <= ((today) + (1)))
    @staticmethod
    def SitesReadLately(today, rows):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(rows)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len(rows)))) and (default__.Recent(today, ((rows)[d_0_i_]).day)):
                    coll0_ = coll0_.union(_dafny.Set([((rows)[d_0_i_]).host]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def SearchKept(today, s):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((s).hosts)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len((s).hosts))):
                    coll0_ = coll0_.union(_dafny.Set([((s).hosts)[d_0_i_]]))
            return _dafny.Set(coll0_)
        def lambda0_(forall_var_0_):
            d_1_i_: int = forall_var_0_
            return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len((s).hosts)))) or ((((s).hosts)[d_1_i_]) in (default__.SitesReadLately(today, (s).shown)))
        def lambda1_(exists_var_0_):
            d_2_i_: int = exists_var_0_
            return (((0) <= (d_2_i_)) and ((d_2_i_) < (len((s).counted)))) and (default__.Recent(today, ((s).counted)[d_2_i_]))
        return ((((((((s).asked) == ((s).saved)) and (((s).land) == ((s).savedLand))) and ((len(iife0_()
        )) >= (3))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((s).hosts)), True, lambda0_))) and ((len(default__.SitesReadLately(today, (s).listed))) >= (5))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((s).counted)), False, lambda1_))) and (default__.Recent(today, (s).day))
