import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import AnswerTypes as AnswerTypes
class Row:
    @classmethod
    def default(cls, ):
        return lambda: Row_Row(AnswerTypes.Slot.default()(), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Row(self) -> bool:
        return isinstance(self, Row_Row)
class Row_Row(Row, NamedTuple('Row', [('slot', Any), ('capture', Any), ('values', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Row.Row({_dafny.string_of(self.slot)}, {_dafny.string_of(self.capture)}, {_dafny.string_of(self.values)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Row_Row) and self.slot == __o.slot and self.capture == __o.capture and self.values == __o.values
    def __hash__(self) -> int:
        return super().__hash__()
class Tally:
    @classmethod
    def default(cls, ):
        return lambda: Tally_Tally(int(0), False, AnswerTypes.Measure.default()(), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Tally(self) -> bool:
        return isinstance(self, Tally_Tally)
class Tally_Tally(Tally, NamedTuple('Tally', [('engine', Any), ('branded', Any), ('measure', Any), ('yes', Any), ('no', Any), ('unseen', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Tally.Tally({_dafny.string_of(self.engine)}, {_dafny.string_of(self.branded)}, {_dafny.string_of(self.measure)}, {_dafny.string_of(self.yes)}, {_dafny.string_of(self.no)}, {_dafny.string_of(self.unseen)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Tally_Tally) and self.engine == __o.engine and self.branded == __o.branded and self.measure == __o.measure and self.yes == __o.yes and self.no == __o.no and self.unseen == __o.unseen
    def __hash__(self) -> int:
        return super().__hash__()
class Plan:
    @classmethod
    def default(cls, ):
        return lambda: Plan_ByFix(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ByFix(self) -> bool:
        return isinstance(self, Plan_ByFix)
    @property
    def is_LeftAlone(self) -> bool:
        return isinstance(self, Plan_LeftAlone)
    @property
    def is_Open(self) -> bool:
        return isinstance(self, Plan_Open)
class Plan_ByFix(Plan, NamedTuple('ByFix', [('fix', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Plan.ByFix({_dafny.string_of(self.fix)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Plan_ByFix) and self.fix == __o.fix
    def __hash__(self) -> int:
        return super().__hash__()
class Plan_LeftAlone(Plan, NamedTuple('LeftAlone', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Plan.LeftAlone'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Plan_LeftAlone)
    def __hash__(self) -> int:
        return super().__hash__()
class Plan_Open(Plan, NamedTuple('Open', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Plan.Open'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Plan_Open)
    def __hash__(self) -> int:
        return super().__hash__()
class Loss:
    @classmethod
    def default(cls, ):
        return lambda: Loss_Loss(int(0), int(0), int(0), Plan.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Loss(self) -> bool:
        return isinstance(self, Loss_Loss)
class Loss_Loss(Loss, NamedTuple('Loss', [('engine', Any), ('prompt', Any), ('capture', Any), ('plan', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Loss.Loss({_dafny.string_of(self.engine)}, {_dafny.string_of(self.prompt)}, {_dafny.string_of(self.capture)}, {_dafny.string_of(self.plan)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Loss_Loss) and self.engine == __o.engine and self.prompt == __o.prompt and self.capture == __o.capture and self.plan == __o.plan
    def __hash__(self) -> int:
        return super().__hash__()
class Silence:
    @classmethod
    def default(cls, ):
        return lambda: Silence_Silence(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Silence(self) -> bool:
        return isinstance(self, Silence_Silence)
class Silence_Silence(Silence, NamedTuple('Silence', [('engine', Any), ('prompt', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Silence.Silence({_dafny.string_of(self.engine)}, {_dafny.string_of(self.prompt)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Silence_Silence) and self.engine == __o.engine and self.prompt == __o.prompt
    def __hash__(self) -> int:
        return super().__hash__()
class Doubt:
    @classmethod
    def default(cls, ):
        return lambda: Doubt_Doubt(int(0), int(0), int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Doubt(self) -> bool:
        return isinstance(self, Doubt_Doubt)
class Doubt_Doubt(Doubt, NamedTuple('Doubt', [('engine', Any), ('prompt', Any), ('capture', Any), ('later', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Doubt.Doubt({_dafny.string_of(self.engine)}, {_dafny.string_of(self.prompt)}, {_dafny.string_of(self.capture)}, {_dafny.string_of(self.later)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Doubt_Doubt) and self.engine == __o.engine and self.prompt == __o.prompt and self.capture == __o.capture and self.later == __o.later
    def __hash__(self) -> int:
        return super().__hash__()
class Due:
    @classmethod
    def default(cls, ):
        return lambda: Due_Due(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Due(self) -> bool:
        return isinstance(self, Due_Due)
class Due_Due(Due, NamedTuple('Due', [('fix', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Due.Due({_dafny.string_of(self.fix)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Due_Due) and self.fix == __o.fix and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Move:
    @classmethod
    def default(cls, ):
        return lambda: Move_Move(AnswerTypes.Measure.default()(), int(0), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Move(self) -> bool:
        return isinstance(self, Move_Move)
class Move_Move(Move, NamedTuple('Move', [('measure', Any), ('joint', Any), ('before', Any), ('after', Any), ('gained', Any), ('lost', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Move.Move({_dafny.string_of(self.measure)}, {_dafny.string_of(self.joint)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.after)}, {_dafny.string_of(self.gained)}, {_dafny.string_of(self.lost)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Move_Move) and self.measure == __o.measure and self.joint == __o.joint and self.before == __o.before and self.after == __o.after and self.gained == __o.gained and self.lost == __o.lost
    def __hash__(self) -> int:
        return super().__hash__()
class Obstacle:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Obstacle_None(), Obstacle_Prompts(), Obstacle_NewEngine(), Obstacle_Settings(), Obstacle_Model()]
    @classmethod
    def default(cls, ):
        return lambda: Obstacle_None()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_None(self) -> bool:
        return isinstance(self, Obstacle_None)
    @property
    def is_Prompts(self) -> bool:
        return isinstance(self, Obstacle_Prompts)
    @property
    def is_NewEngine(self) -> bool:
        return isinstance(self, Obstacle_NewEngine)
    @property
    def is_Settings(self) -> bool:
        return isinstance(self, Obstacle_Settings)
    @property
    def is_Model(self) -> bool:
        return isinstance(self, Obstacle_Model)
class Obstacle_None(Obstacle, NamedTuple('None_', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Obstacle.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Obstacle_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Obstacle_Prompts(Obstacle, NamedTuple('Prompts', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Obstacle.Prompts'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Obstacle_Prompts)
    def __hash__(self) -> int:
        return super().__hash__()
class Obstacle_NewEngine(Obstacle, NamedTuple('NewEngine', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Obstacle.NewEngine'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Obstacle_NewEngine)
    def __hash__(self) -> int:
        return super().__hash__()
class Obstacle_Settings(Obstacle, NamedTuple('Settings', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Obstacle.Settings'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Obstacle_Settings)
    def __hash__(self) -> int:
        return super().__hash__()
class Obstacle_Model(Obstacle, NamedTuple('Model', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Obstacle.Model'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Obstacle_Model)
    def __hash__(self) -> int:
        return super().__hash__()
class Shift:
    @classmethod
    def default(cls, ):
        return lambda: Shift_Shift(int(0), Obstacle.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Shift(self) -> bool:
        return isinstance(self, Shift_Shift)
class Shift_Shift(Shift, NamedTuple('Shift', [('engine', Any), ('obstacle', Any), ('moves', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Shift.Shift({_dafny.string_of(self.engine)}, {_dafny.string_of(self.obstacle)}, {_dafny.string_of(self.moves)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Shift_Shift) and self.engine == __o.engine and self.obstacle == __o.obstacle and self.moves == __o.moves
    def __hash__(self) -> int:
        return super().__hash__()
class Since:
    @classmethod
    def default(cls, ):
        return lambda: Since_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Since_Nothing)
    @property
    def is_Earlier(self) -> bool:
        return isinstance(self, Since_Earlier)
class Since_Nothing(Since, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Since.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Since_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Since_Earlier(Since, NamedTuple('Earlier', [('report', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Since.Earlier({_dafny.string_of(self.report)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Since_Earlier) and self.report == __o.report
    def __hash__(self) -> int:
        return super().__hash__()
class Report:
    @classmethod
    def default(cls, ):
        return lambda: Report_Report(_dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Report(self) -> bool:
        return isinstance(self, Report_Report)
class Report_Report(Report, NamedTuple('Report', [('prompts', Any), ('wrapper', Any), ('cohorts', Any), ('first', Any), ('last', Any), ('rows', Any), ('tallies', Any), ('losses', Any), ('spent', Any), ('shifts', Any), ('silences', Any), ('doubts', Any), ('claims', Any), ('due', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerReport.Report.Report({_dafny.string_of(self.prompts)}, {self.wrapper.VerbatimString(True)}, {_dafny.string_of(self.cohorts)}, {_dafny.string_of(self.first)}, {_dafny.string_of(self.last)}, {_dafny.string_of(self.rows)}, {_dafny.string_of(self.tallies)}, {_dafny.string_of(self.losses)}, {_dafny.string_of(self.spent)}, {_dafny.string_of(self.shifts)}, {_dafny.string_of(self.silences)}, {_dafny.string_of(self.doubts)}, {_dafny.string_of(self.claims)}, {_dafny.string_of(self.due)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Report_Report) and self.prompts == __o.prompts and self.wrapper == __o.wrapper and self.cohorts == __o.cohorts and self.first == __o.first and self.last == __o.last and self.rows == __o.rows and self.tallies == __o.tallies and self.losses == __o.losses and self.spent == __o.spent and self.shifts == __o.shifts and self.silences == __o.silences and self.doubts == __o.doubts and self.claims == __o.claims and self.due == __o.due
    def __hash__(self) -> int:
        return super().__hash__()
