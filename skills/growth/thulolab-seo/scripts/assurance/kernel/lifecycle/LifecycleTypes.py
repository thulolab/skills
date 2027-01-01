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
        return f'LifecycleTypes.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Rung:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rung_Staged(), Rung_Settled(), Rung_Seen(), Rung_Deployed(), Rung_Submitted(), Rung_Indexed(), Rung_Answered()]
    @classmethod
    def default(cls, ):
        return lambda: Rung_Staged()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Staged(self) -> bool:
        return isinstance(self, Rung_Staged)
    @property
    def is_Settled(self) -> bool:
        return isinstance(self, Rung_Settled)
    @property
    def is_Seen(self) -> bool:
        return isinstance(self, Rung_Seen)
    @property
    def is_Deployed(self) -> bool:
        return isinstance(self, Rung_Deployed)
    @property
    def is_Submitted(self) -> bool:
        return isinstance(self, Rung_Submitted)
    @property
    def is_Indexed(self) -> bool:
        return isinstance(self, Rung_Indexed)
    @property
    def is_Answered(self) -> bool:
        return isinstance(self, Rung_Answered)
class Rung_Staged(Rung, NamedTuple('Staged', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Staged'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Staged)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Settled(Rung, NamedTuple('Settled', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Settled'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Settled)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Seen(Rung, NamedTuple('Seen', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Seen'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Seen)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Deployed(Rung, NamedTuple('Deployed', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Deployed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Deployed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Submitted(Rung, NamedTuple('Submitted', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Submitted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Submitted)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Indexed(Rung, NamedTuple('Indexed', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Indexed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Indexed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rung_Answered(Rung, NamedTuple('Answered', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Rung.Answered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rung_Answered)
    def __hash__(self) -> int:
        return super().__hash__()
class Act:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Act_Release(), Act_Submit()]
    @classmethod
    def default(cls, ):
        return lambda: Act_Release()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Release(self) -> bool:
        return isinstance(self, Act_Release)
    @property
    def is_Submit(self) -> bool:
        return isinstance(self, Act_Submit)
class Act_Release(Act, NamedTuple('Release', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Act.Release'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Act_Release)
    def __hash__(self) -> int:
        return super().__hash__()
class Act_Submit(Act, NamedTuple('Submit', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Act.Submit'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Act_Submit)
    def __hash__(self) -> int:
        return super().__hash__()
class Run:
    @classmethod
    def default(cls, ):
        return lambda: Run_Run(False, int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Run(self) -> bool:
        return isinstance(self, Run_Run)
class Run_Run(Run, NamedTuple('Run', [('passed', Any), ('source', Any), ('commit', Any), ('output', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Run.Run({_dafny.string_of(self.passed)}, {_dafny.string_of(self.source)}, {_dafny.string_of(self.commit)}, {_dafny.string_of(self.output)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Run_Run) and self.passed == __o.passed and self.source == __o.source and self.commit == __o.commit and self.output == __o.output and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Build:
    @classmethod
    def default(cls, ):
        return lambda: Build_Build(int(0), int(0), False, Option.default()(), False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Build(self) -> bool:
        return isinstance(self, Build_Build)
class Build_Build(Build, NamedTuple('Build', [('commit', Any), ('output', Any), ('dirty', Any), ('file', Any), ('article', Any), ('held', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Build.Build({_dafny.string_of(self.commit)}, {_dafny.string_of(self.output)}, {_dafny.string_of(self.dirty)}, {_dafny.string_of(self.file)}, {_dafny.string_of(self.article)}, {_dafny.string_of(self.held)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Build_Build) and self.commit == __o.commit and self.output == __o.output and self.dirty == __o.dirty and self.file == __o.file and self.article == __o.article and self.held == __o.held
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict:
    @classmethod
    def default(cls, ):
        return lambda: Verdict_Verdict(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Verdict(self) -> bool:
        return isinstance(self, Verdict_Verdict)
class Verdict_Verdict(Verdict, NamedTuple('Verdict', [('url', Any), ('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Verdict.Verdict({_dafny.string_of(self.url)}, {_dafny.string_of(self.text)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Verdict) and self.url == __o.url and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Look:
    @classmethod
    def default(cls, ):
        return lambda: Look_Look(False, int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Look(self) -> bool:
        return isinstance(self, Look_Look)
class Look_Look(Look, NamedTuple('Look', [('passed', Any), ('file', Any), ('taken', Any), ('judged', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Look.Look({_dafny.string_of(self.passed)}, {_dafny.string_of(self.file)}, {_dafny.string_of(self.taken)}, {_dafny.string_of(self.judged)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Look_Look) and self.passed == __o.passed and self.file == __o.file and self.taken == __o.taken and self.judged == __o.judged
    def __hash__(self) -> int:
        return super().__hash__()
class Yes:
    @classmethod
    def default(cls, ):
        return lambda: Yes_Yes(Act.default()(), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Yes(self) -> bool:
        return isinstance(self, Yes_Yes)
class Yes_Yes(Yes, NamedTuple('Yes', [('act', Any), ('source', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Yes.Yes({_dafny.string_of(self.act)}, {_dafny.string_of(self.source)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Yes_Yes) and self.act == __o.act and self.source == __o.source and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Deployment:
    @classmethod
    def default(cls, ):
        return lambda: Deployment_Deployment(False, int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Deployment(self) -> bool:
        return isinstance(self, Deployment_Deployment)
class Deployment_Deployment(Deployment, NamedTuple('Deployment', [('production', Any), ('commit', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Deployment.Deployment({_dafny.string_of(self.production)}, {_dafny.string_of(self.commit)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Deployment_Deployment) and self.production == __o.production and self.commit == __o.commit and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Live:
    @classmethod
    def default(cls, ):
        return lambda: Live_Live(False, int(0), int(0), False, int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Live(self) -> bool:
        return isinstance(self, Live_Live)
class Live_Live(Live, NamedTuple('Live', [('passed', Any), ('url', Any), ('file', Any), ('same', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Live.Live({_dafny.string_of(self.passed)}, {_dafny.string_of(self.url)}, {_dafny.string_of(self.file)}, {_dafny.string_of(self.same)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Live_Live) and self.passed == __o.passed and self.url == __o.url and self.file == __o.file and self.same == __o.same and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Sent:
    @classmethod
    def default(cls, ):
        return lambda: Sent_Sent(int(0), False, False, int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Sent(self) -> bool:
        return isinstance(self, Sent_Sent)
class Sent_Sent(Sent, NamedTuple('Sent', [('url', Any), ('accepted', Any), ('waiting', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Sent.Sent({_dafny.string_of(self.url)}, {_dafny.string_of(self.accepted)}, {_dafny.string_of(self.waiting)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Sent_Sent) and self.url == __o.url and self.accepted == __o.accepted and self.waiting == __o.waiting and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Reading(int(0), False, int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Reading(self) -> bool:
        return isinstance(self, Reading_Reading)
class Reading_Reading(Reading, NamedTuple('Reading', [('url', Any), ('indexed', Any), ('canonical', Any), ('crawled', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Reading.Reading({_dafny.string_of(self.url)}, {_dafny.string_of(self.indexed)}, {_dafny.string_of(self.canonical)}, {_dafny.string_of(self.crawled)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Reading) and self.url == __o.url and self.indexed == __o.indexed and self.canonical == __o.canonical and self.crawled == __o.crawled and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Link:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Link_Linked(), Link_Unlinked(), Link_Unread()]
    @classmethod
    def default(cls, ):
        return lambda: Link_Linked()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Linked(self) -> bool:
        return isinstance(self, Link_Linked)
    @property
    def is_Unlinked(self) -> bool:
        return isinstance(self, Link_Unlinked)
    @property
    def is_Unread(self) -> bool:
        return isinstance(self, Link_Unread)
class Link_Linked(Link, NamedTuple('Linked', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Link.Linked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Link_Linked)
    def __hash__(self) -> int:
        return super().__hash__()
class Link_Unlinked(Link, NamedTuple('Unlinked', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Link.Unlinked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Link_Unlinked)
    def __hash__(self) -> int:
        return super().__hash__()
class Link_Unread(Link, NamedTuple('Unread', [])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Link.Unread'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Link_Unread)
    def __hash__(self) -> int:
        return super().__hash__()
class Row:
    @classmethod
    def default(cls, ):
        return lambda: Row_Row(int(0), Link.default()(), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Row(self) -> bool:
        return isinstance(self, Row_Row)
class Row_Row(Row, NamedTuple('Row', [('prompt', Any), ('link', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Row.Row({_dafny.string_of(self.prompt)}, {_dafny.string_of(self.link)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Row_Row) and self.prompt == __o.prompt and self.link == __o.link and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Asked:
    @classmethod
    def default(cls, ):
        return lambda: Asked_Asked(int(0), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Asked(self) -> bool:
        return isinstance(self, Asked_Asked)
class Asked_Asked(Asked, NamedTuple('Asked', [('first', Any), ('last', Any), ('rows', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Asked.Asked({_dafny.string_of(self.first)}, {_dafny.string_of(self.last)}, {_dafny.string_of(self.rows)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Asked_Asked) and self.first == __o.first and self.last == __o.last and self.rows == __o.rows
    def __hash__(self) -> int:
        return super().__hash__()
class Skip:
    @classmethod
    def default(cls, ):
        return lambda: Skip_Skip(Rung.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Skip(self) -> bool:
        return isinstance(self, Skip_Skip)
class Skip_Skip(Skip, NamedTuple('Skip', [('rung', Any), ('reasoned', Any)])):
    def __dafnystr__(self) -> str:
        return f'LifecycleTypes.Skip.Skip({_dafny.string_of(self.rung)}, {_dafny.string_of(self.reasoned)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Skip_Skip) and self.rung == __o.rung and self.reasoned == __o.reasoned
    def __hash__(self) -> int:
        return super().__hash__()
