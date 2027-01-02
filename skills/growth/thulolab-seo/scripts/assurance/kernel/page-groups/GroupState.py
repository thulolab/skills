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
    def Covers(s, url):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((len((s).path)) <= (d_0_i_)) and ((d_0_i_) < ((len(url)) - (1)))) or (((url)[d_0_i_]) != (_dafny.CodePoint('/')))
        return (((s).path) <= (url)) and (((s).deep) or (_dafny.quantifier(_dafny.IntegerRange(len((s).path), (len(url)) - (1)), True, lambda0_)))
    @staticmethod
    def Reach(scopes, url):
        if (len(scopes)) == (0):
            return -1
        elif True:
            d_0_rest_ = default__.Reach(_dafny.SeqWithoutIsStrInference((scopes)[1::]), url)
            if (default__.Covers((scopes)[0], url)) and ((len(((scopes)[0]).path)) > (d_0_rest_)):
                return len(((scopes)[0]).path)
            elif True:
                return d_0_rest_
    @staticmethod
    def Pick(groups, url):
        if (len(groups)) == (0):
            return -1
        elif True:
            d_0_last_ = (len(groups)) - (1)
            d_1_best_ = default__.Pick(_dafny.SeqWithoutIsStrInference((groups)[:d_0_last_:]), url)
            if (default__.Reach(((groups)[d_0_last_]).scopes, url)) > ((-1 if (d_1_best_) == (-1) else default__.Reach(((groups)[d_1_best_]).scopes, url))):
                return d_0_last_
            elif True:
                return d_1_best_
    @staticmethod
    def GroupAt(groups, url):
        d_0_at_ = default__.Pick(groups, url)
        if (d_0_at_) == (-1):
            return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))
        elif True:
            return ((groups)[d_0_at_]).id_
    @staticmethod
    def Known(entries, url):
        while True:
            with _dafny.label():
                if (len(entries)) == (0):
                    return Option_None()
                elif (((entries)[0]).url) == (url):
                    return Option_Some(((entries)[0]).identity)
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((entries)[1::])
                    in1_ = url
                    entries = in0_
                    url = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Live(pages):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(pages)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len(pages))):
                    coll0_ = coll0_.union(_dafny.Set([((pages)[d_0_i_]).url]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Carried(entries, live, sources):
        while True:
            with _dafny.label():
                if (len(sources)) == (0):
                    return Option_None()
                elif (((sources)[0]) not in (live)) and ((default__.Known(entries, (sources)[0])).is_Some):
                    return default__.Known(entries, (sources)[0])
                elif True:
                    in0_ = entries
                    in1_ = live
                    in2_ = _dafny.SeqWithoutIsStrInference((sources)[1::])
                    entries = in0_
                    live = in1_
                    sources = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Identify(entries, live, page):
        if (default__.Known(entries, (page).url)).is_Some:
            return (default__.Known(entries, (page).url)).value
        elif (default__.Carried(entries, live, (page).sources)).is_Some:
            return (default__.Carried(entries, live, (page).sources)).value
        elif True:
            return (page).url
    @staticmethod
    def SameLine(a, b):
        return ((((a).group) == ((b).group)) and (((a).identity) == ((b).identity))) and (((a).url) == ((b).url))
    @staticmethod
    def DayOf(entries, e):
        while True:
            with _dafny.label():
                if (len(entries)) == (0):
                    return (e).day
                elif default__.SameLine((entries)[0], e):
                    return ((entries)[0]).day
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((entries)[1::])
                    in1_ = e
                    entries = in0_
                    e = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def EntryOf(s, q, page):
        d_0_e_ = Entry_Entry(default__.GroupAt((s).groups, (page).url), default__.Identify((s).entries, default__.Live((q).pages), page), (page).url, (q).today)
        d_1_dt__update__tmp_h0_ = d_0_e_
        d_2_dt__update_hday_h0_ = default__.DayOf((s).entries, d_0_e_)
        return Entry_Entry((d_1_dt__update__tmp_h0_).group, (d_1_dt__update__tmp_h0_).identity, (d_1_dt__update__tmp_h0_).url, d_2_dt__update_hday_h0_)
    @staticmethod
    def Candidates(s, q):
        return _dafny.SeqWithoutIsStrInference([default__.EntryOf(s, q, ((q).pages)[d_0_i_]) for d_0_i_ in range(len((q).pages))])
    @staticmethod
    def After(s, q):
        return ((s).entries) + (default__.Candidates(s, q))
    @staticmethod
    def Population(entries, group):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(entries)):
                d_0_i_: int = compr_0_
                if (((0) <= (d_0_i_)) and ((d_0_i_) < (len(entries)))) and ((((entries)[d_0_i_]).group) == (group)):
                    coll0_ = coll0_.union(_dafny.Set([((entries)[d_0_i_]).identity]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Cohort(entries, group, day):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(entries)):
                d_0_i_: int = compr_0_
                if ((((0) <= (d_0_i_)) and ((d_0_i_) < (len(entries)))) and ((((entries)[d_0_i_]).group) == (group))) and ((((entries)[d_0_i_]).day) <= (day)):
                    coll0_ = coll0_.union(_dafny.Set([((entries)[d_0_i_]).identity]))
            return _dafny.Set(coll0_)
        return iife0_()
    @_dafny.classproperty
    def Migration(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "migrate"))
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
        return f'GroupState.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Scope:
    @classmethod
    def default(cls, ):
        return lambda: Scope_Scope(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Scope(self) -> bool:
        return isinstance(self, Scope_Scope)
class Scope_Scope(Scope, NamedTuple('Scope', [('path', Any), ('key', Any), ('deep', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Scope.Scope({self.path.VerbatimString(True)}, {self.key.VerbatimString(True)}, {_dafny.string_of(self.deep)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Scope) and self.path == __o.path and self.key == __o.key and self.deep == __o.deep
    def __hash__(self) -> int:
        return super().__hash__()
class Group:
    @classmethod
    def default(cls, ):
        return lambda: Group_Group(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Group(self) -> bool:
        return isinstance(self, Group_Group)
class Group_Group(Group, NamedTuple('Group', [('id_', Any), ('scopes', Any), ('frozen', Any), ('opener', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Group.Group({self.id_.VerbatimString(True)}, {_dafny.string_of(self.scopes)}, {_dafny.string_of(self.frozen)}, {self.opener.VerbatimString(True)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Group_Group) and self.id_ == __o.id_ and self.scopes == __o.scopes and self.frozen == __o.frozen and self.opener == __o.opener and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Entry:
    @classmethod
    def default(cls, ):
        return lambda: Entry_Entry(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Entry(self) -> bool:
        return isinstance(self, Entry_Entry)
class Entry_Entry(Entry, NamedTuple('Entry', [('group', Any), ('identity', Any), ('url', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Entry.Entry({self.group.VerbatimString(True)}, {self.identity.VerbatimString(True)}, {self.url.VerbatimString(True)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Entry_Entry) and self.group == __o.group and self.identity == __o.identity and self.url == __o.url and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Evidence:
    @classmethod
    def default(cls, ):
        return lambda: Evidence_Evidence(int(0), int(0), int(0), int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Evidence(self) -> bool:
        return isinstance(self, Evidence_Evidence)
class Evidence_Evidence(Evidence, NamedTuple('Evidence', [('indexed', Any), ('seen', Any), ('start', Any), ('end', Any), ('captured', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Evidence.Evidence({_dafny.string_of(self.indexed)}, {_dafny.string_of(self.seen)}, {_dafny.string_of(self.start)}, {_dafny.string_of(self.end)}, {_dafny.string_of(self.captured)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Evidence_Evidence) and self.indexed == __o.indexed and self.seen == __o.seen and self.start == __o.start and self.end == __o.end and self.captured == __o.captured
    def __hash__(self) -> int:
        return super().__hash__()
class Approval:
    @classmethod
    def default(cls, ):
        return lambda: Approval_Approval(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), int(0), int(0), int(0), False, Evidence.default()(), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Approval(self) -> bool:
        return isinstance(self, Approval_Approval)
class Approval_Approval(Approval, NamedTuple('Approval', [('group', Any), ('scopes', Any), ('size', Any), ('previous', Any), ('day', Any), ('named', Any), ('evidence', Any), ('version', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Approval.Approval({self.group.VerbatimString(True)}, {_dafny.string_of(self.scopes)}, {_dafny.string_of(self.size)}, {_dafny.string_of(self.previous)}, {_dafny.string_of(self.day)}, {_dafny.string_of(self.named)}, {_dafny.string_of(self.evidence)}, {_dafny.string_of(self.version)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Approval_Approval) and self.group == __o.group and self.scopes == __o.scopes and self.size == __o.size and self.previous == __o.previous and self.day == __o.day and self.named == __o.named and self.evidence == __o.evidence and self.version == __o.version
    def __hash__(self) -> int:
        return super().__hash__()
class State:
    @classmethod
    def default(cls, ):
        return lambda: State_State(_dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_State(self) -> bool:
        return isinstance(self, State_State)
class State_State(State, NamedTuple('State', [('groups', Any), ('entries', Any), ('articles', Any), ('approvals', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.State.State({_dafny.string_of(self.groups)}, {_dafny.string_of(self.entries)}, {_dafny.string_of(self.articles)}, {_dafny.string_of(self.approvals)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_State) and self.groups == __o.groups and self.entries == __o.entries and self.articles == __o.articles and self.approvals == __o.approvals
    def __hash__(self) -> int:
        return super().__hash__()
class Record:
    @classmethod
    def default(cls, ):
        return lambda: Record_Missing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Missing(self) -> bool:
        return isinstance(self, Record_Missing)
    @property
    def is_Corrupt(self) -> bool:
        return isinstance(self, Record_Corrupt)
    @property
    def is_Present(self) -> bool:
        return isinstance(self, Record_Present)
class Record_Missing(Record, NamedTuple('Missing', [])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Record.Missing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Missing)
    def __hash__(self) -> int:
        return super().__hash__()
class Record_Corrupt(Record, NamedTuple('Corrupt', [])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Record.Corrupt'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Corrupt)
    def __hash__(self) -> int:
        return super().__hash__()
class Record_Present(Record, NamedTuple('Present', [('state', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Record.Present({_dafny.string_of(self.state)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Present) and self.state == __o.state
    def __hash__(self) -> int:
        return super().__hash__()
class Page:
    @classmethod
    def default(cls, ):
        return lambda: Page_Page(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Page(self) -> bool:
        return isinstance(self, Page_Page)
class Page_Page(Page, NamedTuple('Page', [('url', Any), ('sources', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Page.Page({self.url.VerbatimString(True)}, {_dafny.string_of(self.sources)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Page_Page) and self.url == __o.url and self.sources == __o.sources
    def __hash__(self) -> int:
        return super().__hash__()
class Twin:
    @classmethod
    def default(cls, ):
        return lambda: Twin_Twin(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Twin(self) -> bool:
        return isinstance(self, Twin_Twin)
class Twin_Twin(Twin, NamedTuple('Twin', [('one', Any), ('other', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Twin.Twin({self.one.VerbatimString(True)}, {self.other.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Twin_Twin) and self.one == __o.one and self.other == __o.other
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), False, Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('today', Any), ('published', Any), ('pages', Any), ('twins', Any), ('recording', Any), ('earlier', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupState.Request.Request({_dafny.string_of(self.today)}, {_dafny.string_of(self.published)}, {_dafny.string_of(self.pages)}, {_dafny.string_of(self.twins)}, {_dafny.string_of(self.recording)}, {_dafny.string_of(self.earlier)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.today == __o.today and self.published == __o.published and self.pages == __o.pages and self.twins == __o.twins and self.recording == __o.recording and self.earlier == __o.earlier
    def __hash__(self) -> int:
        return super().__hash__()
