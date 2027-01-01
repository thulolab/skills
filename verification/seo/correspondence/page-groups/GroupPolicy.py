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
    def PathSound(path):
        return (((len(path)) > (0)) and (((path)[0]) == (_dafny.CodePoint('/')))) and (((path)[(len(path)) - (1)]) == (_dafny.CodePoint('/')))
    @staticmethod
    def GroupOk(groups, i):
        def lambda0_(forall_var_0_):
            d_0_a_: int = forall_var_0_
            return not (((0) <= (d_0_a_)) and ((d_0_a_) < (len(((groups)[i]).scopes)))) or (default__.PathSound(((((groups)[i]).scopes)[d_0_a_]).path))
        def lambda1_(forall_var_1_):
            d_1_j_: int = forall_var_1_
            return not (((0) <= (d_1_j_)) and ((d_1_j_) < (i))) or ((((groups)[d_1_j_]).id_) != (((groups)[i]).id_))
        def lambda2_(forall_var_2_):
            def lambda3_(forall_var_3_):
                def lambda4_(forall_var_4_):
                    d_4_b_: int = forall_var_4_
                    return (not ((((0) <= (d_3_a_)) and ((d_3_a_) < (len(((groups)[i]).scopes)))) and (((0) <= (d_4_b_)) and ((d_4_b_) < (len(((groups)[d_2_j_]).scopes))))) or ((((((groups)[i]).scopes)[d_3_a_]).path) != (((((groups)[d_2_j_]).scopes)[d_4_b_]).path))) and (not ((((0) <= (d_3_a_)) and ((d_3_a_) < (len(((groups)[i]).scopes)))) and (((0) <= (d_4_b_)) and ((d_4_b_) < (len(((groups)[d_2_j_]).scopes))))) or ((((((groups)[i]).scopes)[d_3_a_]).key) != (((((groups)[d_2_j_]).scopes)[d_4_b_]).key)))
                d_3_a_: int = forall_var_3_
                return _dafny.quantifier(_dafny.IntegerRange(0, len(((groups)[d_2_j_]).scopes)), True, lambda4_)
            d_2_j_: int = forall_var_2_
            return not (((0) <= (d_2_j_)) and ((d_2_j_) < (i))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(((groups)[i]).scopes)), True, lambda3_))
        return (((((((0) <= (i)) and ((i) < (len(groups)))) and ((((groups)[i]).id_) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((len(((groups)[i]).scopes)) > (0))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((groups)[i]).scopes)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, i), True, lambda1_))) and (_dafny.quantifier(_dafny.IntegerRange(0, i), True, lambda2_))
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
    def EntryOk(s, i):
        return (((((0) <= (i)) and ((i) < (len((s).entries)))) and (default__.HasGroup((s).groups, (((s).entries)[i]).group))) and ((GroupState.default__.Known((s).entries, (((s).entries)[i]).url)) == (GroupState.Option_Some((((s).entries)[i]).identity)))) and ((GroupState.default__.Known((s).entries, (((s).entries)[i]).identity)) == (GroupState.Option_Some((((s).entries)[i]).identity)))
    @staticmethod
    def PublishedOk(s, url):
        return ((url) in ((s).articles)) or ((GroupState.default__.Known((s).entries, url)).is_Some)
    @staticmethod
    def FrozenOk(s, i):
        return (((0) <= (i)) and ((i) < (len((s).groups)))) and (((0) <= ((((s).groups)[i]).frozen)) and (((((s).groups)[i]).frozen) <= (len(GroupState.default__.Population((s).entries, (((s).groups)[i]).id_)))))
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
        return ((((((((((g).id_) == ((a).group)) and (((a).version) == (default__.PolicyVersion))) and ((a).named)) and (((a).size) > (d_0_allowed_))) and (((a).previous) <= (d_0_allowed_))) and (((a).previous) <= (len(GroupState.default__.Population((s).entries, (g).id_))))) and (default__.EvidenceOk(a, d_1_before_))) and ((len((a).scopes)) > (0))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((a).scopes)), True, lambda0_))
    @staticmethod
    def ApprovalOk(limit, s, i):
        def lambda0_(exists_var_0_):
            d_0_g_: int = exists_var_0_
            return (((0) <= (d_0_g_)) and ((d_0_g_) < (len((s).groups)))) and (default__.ApprovalFor(limit, s, ((s).groups)[d_0_g_], ((s).approvals)[i], _dafny.SeqWithoutIsStrInference(((s).approvals)[:i:])))
        return (((0) <= (i)) and ((i) < (len((s).approvals)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((s).groups)), False, lambda0_))
    @staticmethod
    def PageOk(s, q, i):
        return (((0) <= (i)) and ((i) < (len((q).pages)))) and ((GroupState.default__.Pick((s).groups, (((q).pages)[i]).url)) != (-1))
    @staticmethod
    def AloneOk(s, q, i):
        def lambda0_(forall_var_0_):
            d_0_j_: int = forall_var_0_
            return not (((0) <= (d_0_j_)) and ((d_0_j_) < (i))) or ((((((q).pages)[d_0_j_]).url) != ((((q).pages)[i]).url)) and ((((GroupState.default__.Candidates(s, (q).pages))[d_0_j_]).identity) != (((GroupState.default__.Candidates(s, (q).pages))[i]).identity)))
        return (((0) <= (i)) and ((i) < (len((q).pages)))) and (_dafny.quantifier(_dafny.IntegerRange(0, i), True, lambda0_))
    @staticmethod
    def TwinOk(s, q, i):
        return (((0) <= (i)) and ((i) < (len((q).twins)))) and (not ((((((q).twins)[i]).one) in (GroupState.default__.Live((q).pages))) and (((((q).twins)[i]).other) in (GroupState.default__.Live((q).pages)))) or ((GroupState.default__.GroupAt((s).groups, (((q).twins)[i]).one)) == (GroupState.default__.GroupAt((s).groups, (((q).twins)[i]).other))))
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
        return (((0) <= (i)) and ((i) < (len((q).pages)))) and (iife0_((GroupState.default__.Candidates(s, (q).pages))[i]))
    @staticmethod
    def SizeOk(limit, s, q, i):
        return (((0) <= (i)) and ((i) < (len((s).groups)))) and ((len(GroupState.default__.Population(GroupState.default__.After(s, (q).pages), (((s).groups)[i]).id_))) <= (default__.Authorized(limit, ((s).groups)[i], (s).approvals)))
    @staticmethod
    def RecordedOk(s, q, i):
        return (((0) <= (i)) and ((i) < (len((q).pages)))) and (((q).recording) or (((GroupState.default__.Candidates(s, (q).pages))[i]) in ((s).entries)))
    @staticmethod
    def Items(rule, r, q):
        if not((r).is_Present):
            return 1
        elif True:
            source0_ = rule
            if True:
                if source0_.is_StateReadable:
                    return 0
            if True:
                if source0_.is_GroupsSound:
                    return len(((r).state).groups)
            if True:
                if source0_.is_GroupsOpened:
                    return len(((r).state).groups)
            if True:
                if source0_.is_LedgerSound:
                    return len(((r).state).entries)
            if True:
                if source0_.is_InventoryKept:
                    return len((q).published)
            if True:
                if source0_.is_FrozenSound:
                    return len(((r).state).groups)
            if True:
                if source0_.is_ApprovalsSound:
                    return len(((r).state).approvals)
            if True:
                if source0_.is_PagesGrouped:
                    return len((q).pages)
            if True:
                if source0_.is_OneLivePage:
                    return len((q).pages)
            if True:
                if source0_.is_TwinsTogether:
                    return len((q).twins)
            if True:
                if source0_.is_FoldersApproved:
                    return len((q).pages)
            if True:
                if source0_.is_WithinAuthorized:
                    return len(((r).state).groups)
            if True:
                return len((q).pages)
    @staticmethod
    def ItemOk(rule, limit, r, q, i):
        def lambda0_():
            source0_ = rule
            if True:
                if source0_.is_StateReadable:
                    return True
            if True:
                if source0_.is_GroupsSound:
                    return default__.GroupOk(((r).state).groups, i)
            if True:
                if source0_.is_GroupsOpened:
                    return default__.OpenedOk(((r).state).groups, (q).today, (q).earlier, i)
            if True:
                if source0_.is_LedgerSound:
                    return default__.EntryOk((r).state, i)
            if True:
                if source0_.is_InventoryKept:
                    return default__.PublishedOk((r).state, ((q).published)[i])
            if True:
                if source0_.is_FrozenSound:
                    return default__.FrozenOk((r).state, i)
            if True:
                if source0_.is_ApprovalsSound:
                    return (default__.ApprovalOk(limit, (r).state, i)) and ((((((r).state).approvals)[i]).day) <= ((q).today))
            if True:
                if source0_.is_PagesGrouped:
                    return default__.PageOk((r).state, q, i)
            if True:
                if source0_.is_OneLivePage:
                    return default__.AloneOk((r).state, q, i)
            if True:
                if source0_.is_TwinsTogether:
                    return default__.TwinOk((r).state, q, i)
            if True:
                if source0_.is_FoldersApproved:
                    return default__.FolderOk((r).state, q, i)
            if True:
                if source0_.is_WithinAuthorized:
                    return default__.SizeOk(limit, (r).state, q, i)
            if True:
                return default__.RecordedOk((r).state, q, i)
        return (((r).is_Present) and (((0) <= (i)) and ((i) < (default__.Items(rule, r, q))))) and (lambda0_())
    @_dafny.classproperty
    def PolicyVersion(instance):
        return 1
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_StateReadable(), Rule_GroupsSound(), Rule_GroupsOpened(), Rule_LedgerSound(), Rule_InventoryKept(), Rule_FrozenSound(), Rule_ApprovalsSound(), Rule_PagesGrouped(), Rule_OneLivePage(), Rule_TwinsTogether(), Rule_FoldersApproved(), Rule_WithinAuthorized(), Rule_Recorded()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_StateReadable()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_StateReadable(self) -> bool:
        return isinstance(self, Rule_StateReadable)
    @property
    def is_GroupsSound(self) -> bool:
        return isinstance(self, Rule_GroupsSound)
    @property
    def is_GroupsOpened(self) -> bool:
        return isinstance(self, Rule_GroupsOpened)
    @property
    def is_LedgerSound(self) -> bool:
        return isinstance(self, Rule_LedgerSound)
    @property
    def is_InventoryKept(self) -> bool:
        return isinstance(self, Rule_InventoryKept)
    @property
    def is_FrozenSound(self) -> bool:
        return isinstance(self, Rule_FrozenSound)
    @property
    def is_ApprovalsSound(self) -> bool:
        return isinstance(self, Rule_ApprovalsSound)
    @property
    def is_PagesGrouped(self) -> bool:
        return isinstance(self, Rule_PagesGrouped)
    @property
    def is_OneLivePage(self) -> bool:
        return isinstance(self, Rule_OneLivePage)
    @property
    def is_TwinsTogether(self) -> bool:
        return isinstance(self, Rule_TwinsTogether)
    @property
    def is_FoldersApproved(self) -> bool:
        return isinstance(self, Rule_FoldersApproved)
    @property
    def is_WithinAuthorized(self) -> bool:
        return isinstance(self, Rule_WithinAuthorized)
    @property
    def is_Recorded(self) -> bool:
        return isinstance(self, Rule_Recorded)
class Rule_StateReadable(Rule, NamedTuple('StateReadable', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.StateReadable'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_StateReadable)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_GroupsSound(Rule, NamedTuple('GroupsSound', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.GroupsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_GroupsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_GroupsOpened(Rule, NamedTuple('GroupsOpened', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.GroupsOpened'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_GroupsOpened)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LedgerSound(Rule, NamedTuple('LedgerSound', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.LedgerSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LedgerSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_InventoryKept(Rule, NamedTuple('InventoryKept', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.InventoryKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_InventoryKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FrozenSound(Rule, NamedTuple('FrozenSound', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.FrozenSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FrozenSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ApprovalsSound(Rule, NamedTuple('ApprovalsSound', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.ApprovalsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ApprovalsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PagesGrouped(Rule, NamedTuple('PagesGrouped', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.PagesGrouped'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PagesGrouped)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OneLivePage(Rule, NamedTuple('OneLivePage', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.OneLivePage'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OneLivePage)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TwinsTogether(Rule, NamedTuple('TwinsTogether', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.TwinsTogether'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TwinsTogether)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FoldersApproved(Rule, NamedTuple('FoldersApproved', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.FoldersApproved'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FoldersApproved)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_WithinAuthorized(Rule, NamedTuple('WithinAuthorized', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.WithinAuthorized'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_WithinAuthorized)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Recorded(Rule, NamedTuple('Recorded', [])):
    def __dafnystr__(self) -> str:
        return f'GroupPolicy.Rule.Recorded'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Recorded)
    def __hash__(self) -> int:
        return super().__hash__()
