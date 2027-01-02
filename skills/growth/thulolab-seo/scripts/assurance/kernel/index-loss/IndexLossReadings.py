import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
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
        return f'IndexLossReadings.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class State:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [State_Indexed(), State_Discovered(), State_Crawled(), State_NotKnown(), State_Duplicate(), State_Blocked(), State_Broken(), State_Other(), State_NotRead()]
    @classmethod
    def default(cls, ):
        return lambda: State_Indexed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Indexed(self) -> bool:
        return isinstance(self, State_Indexed)
    @property
    def is_Discovered(self) -> bool:
        return isinstance(self, State_Discovered)
    @property
    def is_Crawled(self) -> bool:
        return isinstance(self, State_Crawled)
    @property
    def is_NotKnown(self) -> bool:
        return isinstance(self, State_NotKnown)
    @property
    def is_Duplicate(self) -> bool:
        return isinstance(self, State_Duplicate)
    @property
    def is_Blocked(self) -> bool:
        return isinstance(self, State_Blocked)
    @property
    def is_Broken(self) -> bool:
        return isinstance(self, State_Broken)
    @property
    def is_Other(self) -> bool:
        return isinstance(self, State_Other)
    @property
    def is_NotRead(self) -> bool:
        return isinstance(self, State_NotRead)
class State_Indexed(State, NamedTuple('Indexed', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Indexed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Indexed)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Discovered(State, NamedTuple('Discovered', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Discovered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Discovered)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Crawled(State, NamedTuple('Crawled', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Crawled'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Crawled)
    def __hash__(self) -> int:
        return super().__hash__()
class State_NotKnown(State, NamedTuple('NotKnown', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.NotKnown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_NotKnown)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Duplicate(State, NamedTuple('Duplicate', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Duplicate'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Duplicate)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Blocked(State, NamedTuple('Blocked', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Blocked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Blocked)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Broken(State, NamedTuple('Broken', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Broken'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Broken)
    def __hash__(self) -> int:
        return super().__hash__()
class State_Other(State, NamedTuple('Other', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.Other'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_Other)
    def __hash__(self) -> int:
        return super().__hash__()
class State_NotRead(State, NamedTuple('NotRead', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.State.NotRead'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, State_NotRead)
    def __hash__(self) -> int:
        return super().__hash__()
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Reading(State.default()(), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Reading(self) -> bool:
        return isinstance(self, Reading_Reading)
class Reading_Reading(Reading, NamedTuple('Reading', [('state', Any), ('published', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Reading.Reading({_dafny.string_of(self.state)}, {_dafny.string_of(self.published)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Reading) and self.state == __o.state and self.published == __o.published
    def __hash__(self) -> int:
        return super().__hash__()
class Index:
    @classmethod
    def default(cls, ):
        return lambda: Index_Index(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), False, int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Index(self) -> bool:
        return isinstance(self, Index_Index)
class Index_Index(Index, NamedTuple('Index', [('measure', Any), ('complete', Any), ('indexed', Any), ('eligible', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Index.Index({self.measure.VerbatimString(True)}, {_dafny.string_of(self.complete)}, {_dafny.string_of(self.indexed)}, {_dafny.string_of(self.eligible)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Index_Index) and self.measure == __o.measure and self.complete == __o.complete and self.indexed == __o.indexed and self.eligible == __o.eligible
    def __hash__(self) -> int:
        return super().__hash__()
class Sample:
    @classmethod
    def default(cls, ):
        return lambda: Sample_Sample(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Sample(self) -> bool:
        return isinstance(self, Sample_Sample)
class Sample_Sample(Sample, NamedTuple('Sample', [('measure', Any), ('pages', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Sample.Sample({self.measure.VerbatimString(True)}, {_dafny.string_of(self.pages)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Sample_Sample) and self.measure == __o.measure and self.pages == __o.pages
    def __hash__(self) -> int:
        return super().__hash__()
class Traffic:
    @classmethod
    def default(cls, ):
        return lambda: Traffic_Traffic(_dafny.Seq({}), False, int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Traffic(self) -> bool:
        return isinstance(self, Traffic_Traffic)
class Traffic_Traffic(Traffic, NamedTuple('Traffic', [('scope', Any), ('complete', Any), ('start', Any), ('end', Any), ('clicks', Any), ('impressions', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Traffic.Traffic({_dafny.string_of(self.scope)}, {_dafny.string_of(self.complete)}, {_dafny.string_of(self.start)}, {_dafny.string_of(self.end)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Traffic_Traffic) and self.scope == __o.scope and self.complete == __o.complete and self.start == __o.start and self.end == __o.end and self.clicks == __o.clicks and self.impressions == __o.impressions
    def __hash__(self) -> int:
        return super().__hash__()
class Snapshot:
    @classmethod
    def default(cls, ):
        return lambda: Snapshot_Snapshot(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), Option.default()(), Option.default()(), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Snapshot(self) -> bool:
        return isinstance(self, Snapshot_Snapshot)
class Snapshot_Snapshot(Snapshot, NamedTuple('Snapshot', [('site', Any), ('day', Any), ('index', Any), ('sample', Any), ('traffic', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Snapshot.Snapshot({self.site.VerbatimString(True)}, {_dafny.string_of(self.day)}, {_dafny.string_of(self.index)}, {_dafny.string_of(self.sample)}, {_dafny.string_of(self.traffic)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Snapshot_Snapshot) and self.site == __o.site and self.day == __o.day and self.index == __o.index and self.sample == __o.sample and self.traffic == __o.traffic
    def __hash__(self) -> int:
        return super().__hash__()
class Event:
    @classmethod
    def default(cls, ):
        return lambda: Event_Event(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Event(self) -> bool:
        return isinstance(self, Event_Event)
class Event_Event(Event, NamedTuple('Event', [('day', Any), ('topic', Any), ('what', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Event.Event({_dafny.string_of(self.day)}, {self.topic.VerbatimString(True)}, {self.what.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Event_Event) and self.day == __o.day and self.topic == __o.topic and self.what == __o.what
    def __hash__(self) -> int:
        return super().__hash__()
class Plan:
    @classmethod
    def default(cls, ):
        return lambda: Plan_Plan(_dafny.Set({}), _dafny.Set({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Plan(self) -> bool:
        return isinstance(self, Plan_Plan)
class Plan_Plan(Plan, NamedTuple('Plan', [('change', Any), ('hold', Any), ('hypothesis', Any), ('start', Any), ('review', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Plan.Plan({_dafny.string_of(self.change)}, {_dafny.string_of(self.hold)}, {self.hypothesis.VerbatimString(True)}, {_dafny.string_of(self.start)}, {_dafny.string_of(self.review)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Plan_Plan) and self.change == __o.change and self.hold == __o.hold and self.hypothesis == __o.hypothesis and self.start == __o.start and self.review == __o.review
    def __hash__(self) -> int:
        return super().__hash__()
class Facts:
    @classmethod
    def default(cls, ):
        return lambda: Facts_Facts(Snapshot.default()(), Snapshot.default()(), _dafny.Map({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Facts(self) -> bool:
        return isinstance(self, Facts_Facts)
class Facts_Facts(Facts, NamedTuple('Facts', [('before', Any), ('now', Any), ('removed', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Facts.Facts({_dafny.string_of(self.before)}, {_dafny.string_of(self.now)}, {_dafny.string_of(self.removed)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Facts_Facts) and self.before == __o.before and self.now == __o.now and self.removed == __o.removed
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), Facts.default()(), _dafny.Seq({}), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('site', Any), ('asOf', Any), ('facts', Any), ('events', Any), ('plan', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossReadings.Request.Request({self.site.VerbatimString(True)}, {_dafny.string_of(self.asOf)}, {_dafny.string_of(self.facts)}, {_dafny.string_of(self.events)}, {_dafny.string_of(self.plan)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.site == __o.site and self.asOf == __o.asOf and self.facts == __o.facts and self.events == __o.events and self.plan == __o.plan
    def __hash__(self) -> int:
        return super().__hash__()
