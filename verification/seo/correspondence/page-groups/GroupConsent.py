import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import GroupState as GroupState
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Authorized(limit, g, approvals):
        while True:
            with _dafny.label():
                if (len(approvals)) == (0):
                    if ((g).frozen) > (limit):
                        return (g).frozen
                    elif True:
                        return limit
                elif True:
                    d_0_last_ = (len(approvals)) - (1)
                    if (((approvals)[d_0_last_]).group) == ((g).id_):
                        return ((approvals)[d_0_last_]).size
                    elif True:
                        in0_ = limit
                        in1_ = g
                        in2_ = _dafny.SeqWithoutIsStrInference((approvals)[:d_0_last_:])
                        limit = in0_
                        g = in1_
                        approvals = in2_
                        raise _dafny.TailCall()
                break
    @staticmethod
    def LastDay(group, approvals):
        while True:
            with _dafny.label():
                if (len(approvals)) == (0):
                    return GroupState.Option_None()
                elif True:
                    d_0_last_ = (len(approvals)) - (1)
                    if (((approvals)[d_0_last_]).group) == (group):
                        return GroupState.Option_Some(((approvals)[d_0_last_]).day)
                    elif True:
                        in0_ = group
                        in1_ = _dafny.SeqWithoutIsStrInference((approvals)[:d_0_last_:])
                        group = in0_
                        approvals = in1_
                        raise _dafny.TailCall()
                break
    @staticmethod
    def LastScopes(group, approvals):
        while True:
            with _dafny.label():
                if (len(approvals)) == (0):
                    return GroupState.Option_None()
                elif True:
                    d_0_last_ = (len(approvals)) - (1)
                    if (((approvals)[d_0_last_]).group) == (group):
                        return GroupState.Option_Some(((approvals)[d_0_last_]).scopes)
                    elif True:
                        in0_ = group
                        in1_ = _dafny.SeqWithoutIsStrInference((approvals)[:d_0_last_:])
                        group = in0_
                        approvals = in1_
                        raise _dafny.TailCall()
                break
    @staticmethod
    def InFolders(groups, group, paths, url):
        def lambda0_(exists_var_0_):
            def lambda1_(exists_var_1_):
                d_1_k_: int = exists_var_1_
                return ((((0) <= (d_1_k_)) and ((d_1_k_) < (len(((groups)[d_0_g_]).scopes)))) and ((((((groups)[d_0_g_]).scopes)[d_1_k_]).path) in (paths))) and (GroupState.default__.Covers((((groups)[d_0_g_]).scopes)[d_1_k_], url))
            d_0_g_: int = exists_var_0_
            return ((((0) <= (d_0_g_)) and ((d_0_g_) < (len(groups)))) and ((((groups)[d_0_g_]).id_) == (group))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((groups)[d_0_g_]).scopes)), False, lambda1_))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(groups)), False, lambda0_)
    @staticmethod
    def CameFrom(s, paths, e):
        def lambda0_(exists_var_0_):
            d_0_j_: int = exists_var_0_
            return (((((0) <= (d_0_j_)) and ((d_0_j_) < (len((s).entries)))) and (((((s).entries)[d_0_j_]).group) == ((e).group))) and (((((s).entries)[d_0_j_]).identity) == ((e).identity))) and (default__.InFolders((s).groups, (e).group, paths, (((s).entries)[d_0_j_]).url))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((s).entries)), False, lambda0_)
    @staticmethod
    def Kept(g, earlier):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not ((((0) <= (d_0_k_)) and ((d_0_k_) < (len(earlier)))) and ((((earlier)[d_0_k_]).id_) == ((g).id_))) or ((((((earlier)[d_0_k_]).opener) == ((g).opener)) and ((((earlier)[d_0_k_]).day) == ((g).day))) and ((((earlier)[d_0_k_]).frozen) == ((g).frozen)))
        return (not (((g).opener) == (GroupState.default__.Migration)) or (default__.HasGroup(earlier, (g).id_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(earlier)), True, lambda0_))
    @staticmethod
    def OpenedOk(groups, today, earlier, i):
        return ((((((0) <= (i)) and ((i) < (len(groups)))) and ((((groups)[i]).opener) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((((groups)[i]).day) <= (today))) and (not ((((groups)[i]).frozen) != (0)) or ((((groups)[i]).opener) == (GroupState.default__.Migration)))) and (not ((earlier).is_Some) or (default__.Kept((groups)[i], (earlier).value)))
    @staticmethod
    def HasPath(scopes, path):
        def lambda0_(exists_var_0_):
            d_0_j_: int = exists_var_0_
            return (((0) <= (d_0_j_)) and ((d_0_j_) < (len(scopes)))) and ((((scopes)[d_0_j_]).path) == (path))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(scopes)), False, lambda0_)
    @staticmethod
    def HasGroup(groups, id_):
        def lambda0_(exists_var_0_):
            d_0_g_: int = exists_var_0_
            return (((0) <= (d_0_g_)) and ((d_0_g_) < (len(groups)))) and ((((groups)[d_0_g_]).id_) == (id_))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(groups)), False, lambda0_)
    @staticmethod
    def EvidenceOk(a, before):
        return ((((((a).evidence).captured) and (((0) <= (((a).evidence).indexed)) and ((((a).evidence).indexed) <= ((a).previous)))) and (((1) <= (((a).evidence).seen)) and ((((a).evidence).seen) <= ((a).previous)))) and (((((a).evidence).start) <= (((a).evidence).end)) and ((((a).evidence).end) <= ((a).day)))) and (not ((before).is_Some) or ((((a).evidence).end) > ((before).value)))
    @staticmethod
    def ApprovalFor(limit, s, g, a, earlier):
        d_0_allowed_ = default__.Authorized(limit, g, earlier)
        d_1_before_ = default__.LastDay((g).id_, earlier)
        def lambda0_(forall_var_0_):
            d_2_k_: int = forall_var_0_
            return not (((0) <= (d_2_k_)) and ((d_2_k_) < (len((a).scopes)))) or (default__.HasPath((g).scopes, ((a).scopes)[d_2_k_]))
        return ((((((((((g).id_) == ((a).group)) and (((a).version) == (default__.PolicyVersion))) and ((a).named)) and (((a).size) > (d_0_allowed_))) and (((a).previous) <= (d_0_allowed_))) and (((a).previous) <= (len(GroupState.default__.Cohort((s).entries, (g).id_, ((a).evidence).start))))) and (default__.EvidenceOk(a, d_1_before_))) and ((len((a).scopes)) > (0))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((a).scopes)), True, lambda0_))
    @staticmethod
    def ApprovalOk(limit, s, i):
        def lambda0_(exists_var_0_):
            d_0_g_: int = exists_var_0_
            return (((0) <= (d_0_g_)) and ((d_0_g_) < (len((s).groups)))) and (default__.ApprovalFor(limit, s, ((s).groups)[d_0_g_], ((s).approvals)[i], _dafny.SeqWithoutIsStrInference(((s).approvals)[:i:])))
        return (((0) <= (i)) and ((i) < (len((s).approvals)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((s).groups)), False, lambda0_))
    @staticmethod
    def FolderOk(s, q, i):
        pat_let_tv0_ = s
        pat_let_tv1_ = s
        pat_let_tv2_ = s
        def iife0_(_pat_let0_0):
            def iife1_(d_0_e_):
                def lambda0_():
                    source0_ = default__.LastScopes((d_0_e_).group, (pat_let_tv0_).approvals)
                    if True:
                        if source0_.is_None:
                            return True
                    if True:
                        d_1_paths_ = source0_.value
                        return (default__.InFolders((pat_let_tv1_).groups, (d_0_e_).group, d_1_paths_, (d_0_e_).url)) or (default__.CameFrom(pat_let_tv2_, d_1_paths_, d_0_e_))
                return lambda0_()
            return iife1_(_pat_let0_0)
        return (((0) <= (i)) and ((i) < (len((q).pages)))) and (iife0_((GroupState.default__.Candidates(s, q))[i]))
    @_dafny.classproperty
    def PolicyVersion(instance):
        return 1
