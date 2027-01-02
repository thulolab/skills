import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import LifecycleTypes as LifecycleTypes
class Record:
    @classmethod
    def default(cls, ):
        return lambda: Record_Record(int(0), int(0), int(0), int(0), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Record(self) -> bool:
        return isinstance(self, Record_Record)
class Record_Record(Record, NamedTuple('Record', [('today', Any), ('site', Any), ('host', Any), ('url', Any), ('source', Any), ('text', Any), ('prompts', Any), ('skips', Any), ('yeses', Any), ('plan', Any), ('verdict', Any), ('staged', Any), ('settled', Any), ('build', Any), ('look', Any), ('deployment', Any), ('live', Any), ('sent', Any), ('reading', Any), ('asked', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Record.Record({_dafny.string_of(self.today)}, {_dafny.string_of(self.site)}, {_dafny.string_of(self.host)}, {_dafny.string_of(self.url)}, {_dafny.string_of(self.source)}, {_dafny.string_of(self.text)}, {_dafny.string_of(self.prompts)}, {_dafny.string_of(self.skips)}, {_dafny.string_of(self.yeses)}, {_dafny.string_of(self.plan)}, {_dafny.string_of(self.verdict)}, {_dafny.string_of(self.staged)}, {_dafny.string_of(self.settled)}, {_dafny.string_of(self.build)}, {_dafny.string_of(self.look)}, {_dafny.string_of(self.deployment)}, {_dafny.string_of(self.live)}, {_dafny.string_of(self.sent)}, {_dafny.string_of(self.reading)}, {_dafny.string_of(self.asked)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Record) and self.today == __o.today and self.site == __o.site and self.host == __o.host and self.url == __o.url and self.source == __o.source and self.text == __o.text and self.prompts == __o.prompts and self.skips == __o.skips and self.yeses == __o.yeses and self.plan == __o.plan and self.verdict == __o.verdict and self.staged == __o.staged and self.settled == __o.settled and self.build == __o.build and self.look == __o.look and self.deployment == __o.deployment and self.live == __o.live and self.sent == __o.sent and self.reading == __o.reading and self.asked == __o.asked
    def __hash__(self) -> int:
        return super().__hash__()
class Why:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Why_NoRecord(), Why_DidNotPass(), Why_OtherText(), Why_OtherBuild(), Why_Uncommitted(), Why_NoVerdict(), Why_NotBuilt(), Why_HeldBack(), Why_Preview(), Why_OtherAddress(), Why_TooEarly(), Why_NoYes(), Why_StillWaiting(), Why_NotIndexed(), Why_NotAsked()]
    @classmethod
    def default(cls, ):
        return lambda: Why_NoRecord()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoRecord(self) -> bool:
        return isinstance(self, Why_NoRecord)
    @property
    def is_DidNotPass(self) -> bool:
        return isinstance(self, Why_DidNotPass)
    @property
    def is_OtherText(self) -> bool:
        return isinstance(self, Why_OtherText)
    @property
    def is_OtherBuild(self) -> bool:
        return isinstance(self, Why_OtherBuild)
    @property
    def is_Uncommitted(self) -> bool:
        return isinstance(self, Why_Uncommitted)
    @property
    def is_NoVerdict(self) -> bool:
        return isinstance(self, Why_NoVerdict)
    @property
    def is_NotBuilt(self) -> bool:
        return isinstance(self, Why_NotBuilt)
    @property
    def is_HeldBack(self) -> bool:
        return isinstance(self, Why_HeldBack)
    @property
    def is_Preview(self) -> bool:
        return isinstance(self, Why_Preview)
    @property
    def is_OtherAddress(self) -> bool:
        return isinstance(self, Why_OtherAddress)
    @property
    def is_TooEarly(self) -> bool:
        return isinstance(self, Why_TooEarly)
    @property
    def is_NoYes(self) -> bool:
        return isinstance(self, Why_NoYes)
    @property
    def is_StillWaiting(self) -> bool:
        return isinstance(self, Why_StillWaiting)
    @property
    def is_NotIndexed(self) -> bool:
        return isinstance(self, Why_NotIndexed)
    @property
    def is_NotAsked(self) -> bool:
        return isinstance(self, Why_NotAsked)
class Why_NoRecord(Why, NamedTuple('NoRecord', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NoRecord'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NoRecord)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_DidNotPass(Why, NamedTuple('DidNotPass', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.DidNotPass'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_DidNotPass)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_OtherText(Why, NamedTuple('OtherText', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.OtherText'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_OtherText)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_OtherBuild(Why, NamedTuple('OtherBuild', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.OtherBuild'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_OtherBuild)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_Uncommitted(Why, NamedTuple('Uncommitted', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.Uncommitted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_Uncommitted)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_NoVerdict(Why, NamedTuple('NoVerdict', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NoVerdict'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NoVerdict)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_NotBuilt(Why, NamedTuple('NotBuilt', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NotBuilt'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NotBuilt)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_HeldBack(Why, NamedTuple('HeldBack', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.HeldBack'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_HeldBack)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_Preview(Why, NamedTuple('Preview', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.Preview'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_Preview)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_OtherAddress(Why, NamedTuple('OtherAddress', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.OtherAddress'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_OtherAddress)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_TooEarly(Why, NamedTuple('TooEarly', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.TooEarly'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_TooEarly)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_NoYes(Why, NamedTuple('NoYes', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NoYes'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NoYes)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_StillWaiting(Why, NamedTuple('StillWaiting', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.StillWaiting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_StillWaiting)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_NotIndexed(Why, NamedTuple('NotIndexed', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NotIndexed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NotIndexed)
    def __hash__(self) -> int:
        return super().__hash__()
class Why_NotAsked(Why, NamedTuple('NotAsked', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Why.NotAsked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Why_NotAsked)
    def __hash__(self) -> int:
        return super().__hash__()
class State:
    @classmethod
    def default(cls, ):
        return lambda: State_Done()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Done(self) -> bool:
        return isinstance(self, State_Done)
    @property
    def is_Skipped(self) -> bool:
        return isinstance(self, State_Skipped)
    @property
    def is_Blocked(self) -> bool:
        return isinstance(self, State_Blocked)
    @property
    def is_Lacks(self) -> bool:
        return isinstance(self, State_Lacks)
class State_Done(State, NamedTuple('Done', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.State.Done'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Done)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Skipped(State, NamedTuple('Skipped', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.State.Skipped'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Skipped)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Blocked(State, NamedTuple('Blocked', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.State.Blocked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Blocked)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Lacks(State, NamedTuple('Lacks', [('why', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.State.Lacks({_dafny.string_of(self.why)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Lacks) and self.why == __o.why
    def __hash__(self) -> int:
        return super().__hash__()
class Cites:
    @classmethod
    def default(cls, ):
        return lambda: Cites_Cites(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Cites(self) -> bool:
        return isinstance(self, Cites_Cites)
class Cites_Cites(Cites, NamedTuple('Cites', [('answers', Any), ('cited', Any), ('unread', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Cites.Cites({_dafny.string_of(self.answers)}, {_dafny.string_of(self.cited)}, {_dafny.string_of(self.unread)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Cites_Cites) and self.answers == __o.answers and self.cited == __o.cited and self.unread == __o.unread
    def __hash__(self) -> int:
        return super().__hash__()
class Report:
    @classmethod
    def default(cls, ):
        return lambda: Report_Report(int(0), int(0), _dafny.Seq({}), LifecycleTypes.Option.default()(), _dafny.Seq({}), LifecycleTypes.Option.default()(), LifecycleTypes.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Report(self) -> bool:
        return isinstance(self, Report_Report)
class Report_Report(Report, NamedTuple('Report', [('url', Any), ('source', Any), ('states', Any), ('reached', Any), ('dues', Any), ('cites', Any), ('read', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleRecord.Report.Report({_dafny.string_of(self.url)}, {_dafny.string_of(self.source)}, {_dafny.string_of(self.states)}, {_dafny.string_of(self.reached)}, {_dafny.string_of(self.dues)}, {_dafny.string_of(self.cites)}, {_dafny.string_of(self.read)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Report_Report) and self.url == __o.url and self.source == __o.source and self.states == __o.states and self.reached == __o.reached and self.dues == __o.dues and self.cites == __o.cites and self.read == __o.read
    def __hash__(self) -> int:
        return super().__hash__()
